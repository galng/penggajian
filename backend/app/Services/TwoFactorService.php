<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class TwoFactorService
{
    public const RECOVERY_COUNT = 8;

    /**
     * Generate base32 secret (16 chars = 80 bits)
     */
    public static function generateSecret(int $length = 16): string
    {
        $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $secret = '';
        for ($i = 0; $i < $length; $i++) {
            $secret .= $chars[random_int(0, 31)];
        }
        return $secret;
    }

    public static function base32Decode(string $b32): string
    {
        $b32 = strtoupper($b32);
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $bits = '';
        foreach (str_split($b32) as $char) {
            $pos = strpos($alphabet, $char);
            if ($pos === false) continue;
            $bits .= str_pad(decbin($pos), 5, '0', STR_PAD_LEFT);
        }
        $out = '';
        for ($i = 0; $i + 8 <= strlen($bits); $i += 8) {
            $out .= chr(bindec(substr($bits, $i, 8)));
        }
        return $out;
    }

    public static function totp(string $secret, ?int $time = null, int $step = 30, int $digits = 6): string
    {
        $time = $time ?? time();
        $counter = intdiv($time, $step);
        $key = self::base32Decode($secret);
        $binary = pack('N*', 0) . pack('N*', $counter);
        $hash = hash_hmac('sha1', $binary, $key, true);
        $offset = ord($hash[19]) & 0x0f;
        $code = ((ord($hash[$offset]) & 0x7f) << 24)
              | ((ord($hash[$offset+1]) & 0xff) << 16)
              | ((ord($hash[$offset+2]) & 0xff) << 8)
              | (ord($hash[$offset+3]) & 0xff);
        $code = $code % (10 ** $digits);
        return str_pad((string)$code, $digits, '0', STR_PAD_LEFT);
    }

    public static function verify(string $secret, string $code, int $window = 1): bool
    {
        $code = trim($code);
        if (!preg_match('/^\d{6}$/', $code)) return false;
        $now = time();
        for ($i = -$window; $i <= $window; $i++) {
            if (hash_equals(self::totp($secret, $now + ($i*30)), $code)) return true;
        }
        return false;
    }

    public static function generateRecoveryCodes(): array
    {
        $codes = [];
        for ($i=0; $i<self::RECOVERY_COUNT; $i++) {
            $codes[] = strtoupper(Str::random(4).'-'.Str::random(4));
        }
        return $codes;
    }

    public static function enableForUser(User $user, string $secret, array $recoveryCodes): void
    {
        // encrypt secret, hash recovery codes
        $user->forceFill([
            'two_factor_secret' => Crypt::encryptString($secret),
            'two_factor_recovery_codes' => Crypt::encryptString(json_encode(
                array_map(fn($c) => Hash::make($c), $recoveryCodes)
            )),
            'two_factor_confirmed_at' => null,
        ])->save();
    }

    public static function confirmForUser(User $user): void
    {
        $user->forceFill(['two_factor_confirmed_at' => now()])->save();
    }

    public static function disableForUser(User $user): void
    {
        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_confirmed_at' => null,
            'two_factor_recovery_codes' => null,
        ])->save();
    }

    public static function getSecret(User $user): ?string
    {
        if (!$user->two_factor_secret) return null;
        try {
            return Crypt::decryptString($user->two_factor_secret);
        } catch (\Throwable $e) {
            return null;
        }
    }

    public static function hasRecoveryCode(User $user, string $code): bool|int
    {
        if (!$user->two_factor_recovery_codes) return false;
        try {
            $hashes = json_decode(Crypt::decryptString($user->two_factor_recovery_codes), true);
        } catch (\Throwable $e) { return false; }
        if (!is_array($hashes)) return false;
        foreach ($hashes as $idx => $hash) {
            if (Hash::check($code, $hash)) return $idx;
        }
        return false;
    }

    public static function consumeRecoveryCode(User $user, int $index): void
    {
        try {
            $hashes = json_decode(Crypt::decryptString($user->two_factor_recovery_codes), true);
            if (!is_array($hashes)) return;
            array_splice($hashes, $index, 1);
            $user->forceFill([
                'two_factor_recovery_codes' => Crypt::encryptString(json_encode($hashes))
            ])->save();
        } catch (\Throwable $e) {}
    }

    public static function otpauthUrl(User $user, string $secret): string
    {
        $issuer = config('app.name', 'Penggajian');
        $label = $issuer . ':' . $user->email;
        return 'otpauth://totp/' . rawurlencode($label) . '?secret=' . $secret . '&issuer=' . rawurlencode($issuer) . '&algorithm=SHA1&digits=6&period=30';
    }
}
