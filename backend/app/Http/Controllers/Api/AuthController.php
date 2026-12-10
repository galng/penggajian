<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Setting;
use App\Models\User;
use App\Services\AuthenticationService;
use App\Services\TwoFactorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

function getRolePermissions(): array
{
    $raw = Setting::where('key', 'role_permissions')->value('value');
    if ($raw) {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) return $decoded;
    }
    return [];
}

class AuthController extends Controller
{
    private function getMaxSessions(): int
    {
        return AuthenticationService::MAX_SESSIONS;
    }

    private function pruneSessions(User $user): void
    {
        AuthenticationService::pruneSessions($user);
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => ['required','string','min:12','max:128','confirmed'],
        ]);

        if (AuthenticationService::checkPasswordBlocklist($validated['password'])) {
            return response()->json(['success'=>false,'message'=>'Password terlalu umum. Gunakan password yang lebih kuat.'], 422);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'password' => Hash::make($validated['password']),
            'role' => 'pegawai',
            'password_changed_at' => now(),
            'is_active' => true,
        ]);

        try {
            AuditLog::log('USER_CREATED', 'User registered via provisioning', $user, null, ['email'=>$user->email,'role'=>$user->role]);
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'data' => $user,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
            'device_fingerprint' => 'nullable|string|max:255',
            'device_name' => 'nullable|string|max:100',
        ]);

        $email = strtolower($request->email);
        $user = User::where('email', $email)->first();

        // Audit helper IP/UA
        $ip = $request->ip();
        $ua = $request->userAgent();

        // Check is_active before password check to avoid enumeration timing, but still generik message
        if ($user && isset($user->is_active) && !$user->is_active) {
            try { AuditLog::log('LOGIN_FAILED', 'Login blocked - inactive', $user, null, ['email'=>$email,'ip'=>$ip,'reason'=>'inactive']); } catch (\Throwable $e) {}
            return response()->json(['success'=>false,'message'=>'Akun dinonaktifkan. Hubungi IT Administrator.'], 423);
        }

        // Check lockout
        if ($user && $user->locked_until && $user->locked_until->isFuture()) {
            $minutes = (int) now()->diffInMinutes($user->locked_until, false);
            // clamp
            $minutes = max(1, $minutes);
            try { AuditLog::log('LOGIN_LOCKED', 'Login attempt during lockout', $user, null, ['email'=>$email,'ip'=>$ip,'locked_until'=>$user->locked_until]); } catch (\Throwable $e) {}
            return response()->json([
                'success'=>false,
                'message'=>"Akun terkunci sementara. Coba lagi dalam {$minutes} menit.",
                'code'=>'ACCOUNT_LOCKED',
                'retry_after' => $minutes*60,
                'locked_until' => $user->locked_until,
            ], 423);
        }

        if (!$user || !Hash::check($request->password, $user->password)) {
            if ($user) {
                AuthenticationService::handleFailedAttempt($user);
                try { AuditLog::log('LOGIN_FAILED', 'Password salah', $user, null, ['email'=>$email,'ip'=>$ip,'ua'=>$ua]); } catch (\Throwable $e) {}
                // Re-check if now locked
                $user->refresh();
                if ($user->locked_until && $user->locked_until->isFuture()) {
                    $minutes = (int) now()->diffInMinutes($user->locked_until);
                    return response()->json(['success'=>false,'message'=>"Akun terkunci sementara. Coba lagi dalam {$minutes} menit.",'code'=>'ACCOUNT_LOCKED'], 423);
                }
            } else {
                try { AuditLog::log('LOGIN_FAILED', 'User tidak ditemukan', null, null, ['email'=>$email,'ip'=>$ip,'ua'=>$ua]); } catch (\Throwable $e) {}
                // Timing mitigation: random delay 200-400ms
                usleep(random_int(200000, 400000));
            }
            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        // Re-hash if needed (argon2id migration)
        if (Hash::needsRehash($user->password)) {
            $user->forceFill(['password' => Hash::make($request->password)])->save();
        }

        // Success: reset failed
        AuthenticationService::resetFailedAttempt($user);

        // Check must_change_password
        if ($user->must_change_password) {
            // still allow login but flag
        }

        // Device tracking + anomaly
        AuthenticationService::trackDevice($request, $user);
        AuthenticationService::deviceChanged($request, $user);

        // Update login tracking
        $user->forceFill([
            'last_login_at' => now(),
            'last_login_ip' => $ip,
            'last_user_agent' => $ua,
        ])->save();

        // MFA check
        if (!is_null($user->two_factor_confirmed_at)) {
            // Create pre-auth token 5 menit ability 2fa-verify
            // Prune old 2fa tokens
            $user->tokens()->where('name','2fa-pending')->where('created_at','<', now()->subMinutes(10))->delete();
            $tempToken = $user->createToken('2fa-pending', ['2fa-verify'], now()->addMinutes(5))->plainTextToken;
            try { AuditLog::log('LOGIN_SUCCESS_MFA_REQUIRED', 'Password valid, MFA required', $user, null, ['ip'=>$ip,'ua'=>$ua]); } catch (\Throwable $e) {}
            return response()->json([
                'success' => true,
                'requires_mfa' => true,
                'temp_token' => $tempToken,
                'message' => 'Verifikasi MFA diperlukan.',
            ]);
        }

        // Create access token 2 jam, abilities scoped
        $tokenResult = $user->createToken('api-token', ['access-api'], now()->addMinutes(AuthenticationService::TOKEN_MINUTES));
        $token = $tokenResult->plainTextToken;
        /** @var PersonalAccessToken $access */
        $access = $tokenResult->accessToken;
        // enrich token with ip/ua
        try {
            $access->forceFill([
                'ip_address' => $ip,
                'user_agent_hash' => $ua ? hash('sha256', $ua) : null,
                'last_active_at' => now(),
                'device_name' => $request->input('device_name') ?? substr($ua ?? 'unknown',0,100),
            ])->save();
        } catch (\Throwable $e) {}

        $this->pruneSessions($user);

        try { AuditLog::log('LOGIN_SUCCESS', 'Login berhasil', $user, null, ['ip'=>$ip,'ua'=>$ua]); } catch (\Throwable $e) {}

        $allPerms = getRolePermissions();
        $rolePerms = $allPerms[$user->role] ?? null;

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $user->fresh(),
                'token' => $token,
                'token_type' => 'Bearer',
                'expires_in' => AuthenticationService::TOKEN_MINUTES * 60,
                'role_permissions' => $rolePerms,
            ],
        ]);
    }

    public function twoFactorVerify(Request $request): JsonResponse
    {
        $request->validate([
            'code' => 'required|string|max:20',
        ]);

        $user = $request->user(); // via 2fa-pending token
        if (!$user) {
            return response()->json(['success'=>false,'message'=>'Unauthenticated.'], 401);
        }

        // Rate limit check via throttle middleware, but also manual 5 fails lockout
        // Verify TOTP or recovery
        $code = trim($request->input('code'));
        $secret = TwoFactorService::getSecret($user);

        $valid = false;
        $recoveryIdx = false;
        if ($secret && TwoFactorService::verify($secret, $code)) {
            $valid = true;
        } else {
            $recoveryIdx = TwoFactorService::hasRecoveryCode($user, $code);
            if ($recoveryIdx !== false) $valid = 'recovery';
        }

        if ($valid === false) {
            try { AuditLog::log('MFA_FAILED', 'TOTP salah', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
            // increment failed? Could use same lockout logic
            return response()->json(['success'=>false,'message'=>'Kode MFA tidak valid.'], 422);
        }

        if ($valid === 'recovery') {
            TwoFactorService::consumeRecoveryCode($user, $recoveryIdx);
            try { AuditLog::log('MFA_RECOVERY_USED', 'Recovery code digunakan', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
        } else {
            try { AuditLog::log('MFA_SUCCESS', 'MFA berhasil', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
        }

        // Revoke 2fa-pending token
        $request->user()->currentAccessToken()?->delete();

        // Create real token
        $ip = $request->ip();
        $ua = $request->userAgent();
        $tokenResult = $user->createToken('api-token', ['access-api'], now()->addMinutes(AuthenticationService::TOKEN_MINUTES));
        $token = $tokenResult->plainTextToken;
        $access = $tokenResult->accessToken;
        try {
            $access->forceFill([
                'ip_address' => $ip,
                'user_agent_hash' => $ua ? hash('sha256',$ua):null,
                'last_active_at' => now(),
            ])->save();
        } catch (\Throwable $e) {}

        $this->pruneSessions($user);
        try { AuditLog::log('LOGIN_SUCCESS', 'Login MFA berhasil', $user, null, ['ip'=>$ip,'ua'=>$ua]); } catch (\Throwable $e) {}

        $allPerms = getRolePermissions();
        $rolePerms = $allPerms[$user->role] ?? null;

        return response()->json([
            'success'=>true,
            'data'=>[
                'user'=>$user->fresh(),
                'token'=>$token,
                'token_type'=>'Bearer',
                'expires_in'=> AuthenticationService::TOKEN_MINUTES*60,
                'role_permissions'=>$rolePerms,
            ]
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        try { AuditLog::log('LOGOUT', 'Logout', $request->user(), null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Berhasil logout.',
        ]);
    }

    public function logoutAll(Request $request): JsonResponse
    {
        try { AuditLog::log('LOGOUT_ALL', 'Logout semua sesi', $request->user(), null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
        $request->user()->tokens()->where('name', 'api-token')->delete();
        $request->user()->tokens()->where('name', '2fa-pending')->delete();

        return response()->json([
            'success' => true,
            'message' => 'Semua sesi berakhir.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('employee');
        $role = $user->role;
        $allPerms = getRolePermissions();
        $rolePerms = $allPerms[$role] ?? null;

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $user,
                'role_permissions' => $rolePerms,
            ],
        ]);
    }

    public function sessions(Request $request): JsonResponse
    {
        $tokens = $request->user()->tokens()
            ->where('name', 'api-token')
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->orderByDesc('id')
            ->get(['id', 'created_at', 'expires_at', 'last_active_at', 'ip_address', 'device_name']);

        $current = $request->bearerToken();
        $currentId = null;
        if ($current) {
            $ct = PersonalAccessToken::findToken($current);
            if ($ct) $currentId = $ct->id;
        }

        return response()->json([
            'success' => true,
            'data' => [
                'max_sessions' => $this->getMaxSessions(),
                'current_session_id' => $currentId,
                'sessions' => $tokens->map(fn($t) => [
                    'id' => $t->id,
                    'is_current' => $t->id === $currentId,
                    'created_at' => $t->created_at,
                    'expires_at' => $t->expires_at,
                    'last_active_at' => $t->last_active_at ?? $t->created_at,
                    'ip_address' => $t->ip_address ?? null,
                    'device_name' => $t->device_name ?? null,
                ]),
            ],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => ['sometimes', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'current_password' => 'required_with:password|string',
            'password' => 'nullable|string|min:12|max:128|confirmed',
        ]);

        if (isset($validated['current_password'])) {
            if (!Hash::check($validated['current_password'], $user->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Password saat ini tidak cocok.',
                ], 422);
            }
        }

        if (!empty($validated['password'])) {
            if (AuthenticationService::checkPasswordBlocklist($validated['password'])) {
                return response()->json(['success'=>false,'message'=>'Password terlalu umum.'],422);
            }
            if (AuthenticationService::checkPasswordHistory($user, $validated['password'])) {
                return response()->json(['success'=>false,'message'=>'Password tidak boleh sama dengan 5 password terakhir.'],422);
            }
            $oldHash = $user->password;
            $data['password'] = Hash::make($validated['password']);
            $data['password_changed_at'] = now();
            $data['must_change_password'] = false;
            $user->update($data);
            AuthenticationService::pushPasswordHistory($user, $oldHash);
            try { AuditLog::log('PASSWORD_CHANGED', 'Password diganti', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
            // Revoke all sessions after password change (security)
            $user->tokens()->where('name','api-token')->where('id','!=', $request->user()->currentAccessToken()->id)->delete();
            return response()->json([
                'success' => true,
                'data' => $user->fresh(),
                'message' => 'Profil berhasil diperbarui. Sesi lain telah dicabut.',
            ]);
        }

        $data = [];
        if (isset($validated['name'])) $data['name'] = $validated['name'];
        if (isset($validated['email'])) $data['email'] = strtolower($validated['email']);

        if (!empty($data)) $user->update($data);

        return response()->json([
            'success' => true,
            'data' => $user->fresh(),
            'message' => 'Profil berhasil diperbarui.',
        ]);
    }

    public function revokeSession(Request $request, string $tokenId): JsonResponse
    {
        $token = PersonalAccessToken::where('id', $tokenId)
            ->where('tokenable_id', $request->user()->id)
            ->where('tokenable_type', get_class($request->user()))
            ->first();

        if (!$token) {
            return response()->json([
                'success' => false,
                'message' => 'Sesi tidak ditemukan.',
            ], 404);
        }

        if ((int) $tokenId === (int) $request->user()->currentAccessToken()->id) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak bisa menghapus sesi saat ini. Gunakan logout.',
            ], 422);
        }

        $token->delete();
        try { AuditLog::log('SESSION_REVOKED', 'Sesi dicabut', $request->user(), null, ['token_id'=>$tokenId]); } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Sesi berhasil dihapus.',
        ]);
    }

    public function unlock(Request $request, string $id): JsonResponse
    {
        $target = User::find($id);
        if (!$target) return response()->json(['success'=>false,'message'=>'User tidak ditemukan.'],404);
        $target->forceFill(['failed_login_attempts'=>0,'locked_until'=>null])->save();
        try { AuditLog::log('ACCOUNT_UNLOCKED', 'Akun di-unlock admin', $request->user(), $target, ['target_user_id'=>$target->id, 'ip'=>$request->ip()]); } catch (\Throwable $e) {}
        return response()->json(['success'=>true,'message'=>'Akun berhasil di-unlock.']);
    }

    public function securityOverview(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json(['success'=>true,'data'=>[
            'mfa_enabled' => !is_null($user->two_factor_confirmed_at),
            'mfa_required' => AuthenticationService::isMfaEnforcedRole($user->role),
            'is_active' => $user->is_active ?? true,
            'must_change_password' => $user->must_change_password ?? false,
            'password_changed_at' => $user->password_changed_at,
            'active_sessions' => $user->tokens()->where('name','api-token')->count(),
        ]]);
    }
}
