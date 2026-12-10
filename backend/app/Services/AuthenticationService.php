<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\TrustedDevice;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class AuthenticationService
{
    public const MAX_SESSIONS = 2;
    public const IDLE_MINUTES = 15;
    public const ABSOLUTE_HOURS = 8;
    public const TOKEN_MINUTES = 120; // 2 jam

    // roles that MUST have MFA
    public const MFA_ROLES = ['super_administrator','it_administrator','finance','manager_operational','manager_marketing'];

    public static function isMfaRequired(User $user): bool
    {
        return in_array($user->role, self::MFA_ROLES) && !is_null($user->two_factor_confirmed_at);
    }

    public static function isMfaEnforcedRole(string $role): bool
    {
        return in_array($role, self::MFA_ROLES);
    }

    public static function checkPasswordBlocklist(string $password): bool
    {
        $pw = strtolower(trim($password));
        $path = storage_path('security/password-blocklist.txt');
        if (!file_exists($path)) return false;
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            if (strtolower(trim($line)) === $pw) return true;
            if (str_contains($pw, strtolower(trim($line))) && strlen(trim($line)) >= 6) {
                // contains blocked word like "password" inside longer string still weak
                // but allow if password is long enough (>16) and not exact
            }
        }
        return false;
    }

    public static function checkPasswordHistory(User $user, string $newPassword): bool
    {
        $history = $user->password_history ?? [];
        if (!is_array($history)) $history = json_decode($history, true) ?? [];
        foreach ($history as $hash) {
            if (Hash::check($newPassword, $hash)) return true;
        }
        return false;
    }

    public static function pushPasswordHistory(User $user, string $oldHash): void
    {
        $history = $user->password_history ?? [];
        if (!is_array($history)) $history = json_decode($history, true) ?? [];
        array_unshift($history, $oldHash);
        $history = array_slice($history, 0, 5);
        $user->forceFill(['password_history' => $history])->save();
    }

    public static function handleFailedAttempt(User $user): void
    {
        $attempts = ($user->failed_login_attempts ?? 0) + 1;
        $user->forceFill(['failed_login_attempts' => $attempts])->save();

        if ($attempts >= 5) {
            // exponential: 5->15m, 6->30m, 7->60m, 8->120m, 9->240m, 10+->1440m (24h)
            $exponent = $attempts - 5;
            $minutes = min(15 * (2 ** $exponent), 1440);
            $user->forceFill(['locked_until' => now()->addMinutes($minutes)])->save();
            try {
                AuditLog::log('ACCOUNT_LOCKED', "Lockout {$minutes} menit setelah {$attempts} gagal", $user, null, ['minutes'=>$minutes,'attempts'=>$attempts]);
            } catch (\Throwable $e) {}
        }
    }

    public static function resetFailedAttempt(User $user): void
    {
        $user->forceFill(['failed_login_attempts' => 0, 'locked_until' => null])->save();
    }

    public static function calculateLockoutMinutes(int $attempts): int
    {
        if ($attempts < 5) return 0;
        return min(15 * (2 ** ($attempts - 5)), 1440);
    }

    public static function pruneSessions(User $user): void
    {
        // idle prune also
        $tokens = $user->tokens()->where('name', 'api-token')->orderBy('id')->get();
        // idle expiry
        foreach ($tokens as $t) {
            $last = $t->last_active_at ? \Illuminate\Support\Carbon::parse($t->last_active_at) : null;
            if ($last && $last->lt(now()->subMinutes(self::IDLE_MINUTES))) {
                try { AuditLog::log('SESSION_IDLE_EXPIRED', 'Idle 15 menit', null, ['token_id'=>$t->id]); } catch (\Throwable $e) {}
                $t->delete();
            }
        }
        // absolute 8h prune
        foreach ($user->tokens()->where('name','api-token')->get() as $t) {
            $created = $t->created_at ? \Illuminate\Support\Carbon::parse($t->created_at) : null;
            if ($created && $created->lt(now()->subHours(self::ABSOLUTE_HOURS))) {
                try { AuditLog::log('SESSION_EXPIRED', 'Absolute 8 jam', null, ['token_id'=>$t->id]); } catch (\Throwable $e) {}
                $t->delete();
            }
        }
        // max 2
        $tokens = $user->tokens()->where('name','api-token')->orderBy('id')->get();
        if ($tokens->count() > self::MAX_SESSIONS) {
            $toDelete = $tokens->take($tokens->count() - self::MAX_SESSIONS);
            \Laravel\Sanctum\PersonalAccessToken::whereIn('id', $toDelete->pluck('id'))->delete();
        }
    }

    public static function trackDevice(Request $request, User $user): void
    {
        $fingerprint = $request->input('device_fingerprint') ?? $request->header('X-Device-Fingerprint');
        $ip = $request->ip();
        $ua = $request->userAgent();
        $deviceName = $request->input('device_name') ?? substr($ua ?? 'unknown', 0, 100);

        // simple hash: sha256(ua+ip+fingerprint)
        $hashInput = ($ua ?? '') . '|' . ($fingerprint ?? '') . '|' . $ip;
        $hash = hash('sha256', $hashInput);

        $existing = TrustedDevice::where('user_id', $user->id)->where('fingerprint_hash', $hash)->first();
        if ($existing) {
            $existing->update(['last_seen_at' => now(), 'ip_address' => $ip, 'user_agent' => $ua]);
        } else {
            TrustedDevice::create([
                'user_id' => $user->id,
                'device_name' => $deviceName,
                'fingerprint_hash' => $hash,
                'ip_address' => $ip,
                'user_agent' => $ua,
                'trusted_at' => now(),
                'last_seen_at' => now(),
            ]);
            try {
                AuditLog::log('DEVICE_NEW', 'Device baru terdeteksi', $user, null, ['ip'=>$ip,'ua'=>$ua,'device'=>$deviceName]);
            } catch (\Throwable $e) {}
            // also log to windows event? Log::warning
            Log::warning('DEVICE_NEW', ['user_id'=>$user->id,'ip'=>$ip,'ua'=>$ua]);
        }
    }

    public static function deviceChanged(Request $request, User $user): bool
    {
        // check if ip/ua drastis berbeda dari last_login
        if ($user->last_login_ip && $user->last_login_ip !== $request->ip()) {
            try {
                AuditLog::log('DEVICE_CHANGED', 'IP berubah', $user, null, ['old_ip'=>$user->last_login_ip,'new_ip'=>$request->ip()]);
            } catch (\Throwable $e) {}
            return true;
        }
        return false;
    }
}
