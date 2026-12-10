<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Services\TwoFactorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class TwoFactorController extends Controller
{
    public function setup(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->validate(['password' => 'required|string']);

        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['success'=>false,'message'=>'Password tidak valid.'], 422);
        }

        $secret = TwoFactorService::generateSecret();
        $codes = TwoFactorService::generateRecoveryCodes();
        TwoFactorService::enableForUser($user, $secret, $codes);

        $url = TwoFactorService::otpauthUrl($user, $secret);

        try { AuditLog::log('MFA_ENABLED', 'Setup MFA dimulai', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}

        return response()->json([
            'success'=>true,
            'data'=>[
                'secret' => $secret,
                'otpauth_url' => $url,
                'recovery_codes' => $codes,
            ],
            'message' => 'Simpan recovery codes — hanya tampil sekali.'
        ]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $request->validate(['code' => 'required|string']);
        $user = $request->user();
        $secret = TwoFactorService::getSecret($user);
        if (!$secret) return response()->json(['success'=>false,'message'=>'MFA belum di-setup.'],422);
        if (!TwoFactorService::verify($secret, $request->code)) {
            try { AuditLog::log('MFA_FAILED', 'Konfirmasi MFA gagal', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
            return response()->json(['success'=>false,'message'=>'Kode tidak valid.'],422);
        }
        TwoFactorService::confirmForUser($user);
        try { AuditLog::log('MFA_SUCCESS', 'MFA dikonfirmasi', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
        return response()->json(['success'=>true,'message'=>'MFA berhasil diaktifkan.']);
    }

    public function disable(Request $request): JsonResponse
    {
        $request->validate(['password' => 'required|string']);
        $user = $request->user();
        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['success'=>false,'message'=>'Password tidak valid.'],422);
        }
        TwoFactorService::disableForUser($user);
        try { AuditLog::log('MFA_DISABLED', 'MFA dimatikan', $user, null, ['ip'=>$request->ip()]); } catch (\Throwable $e) {}
        return response()->json(['success'=>true,'message'=>'MFA dimatikan.']);
    }

    public function status(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json(['success'=>true,'data'=>[
            'enabled' => !is_null($user->two_factor_confirmed_at),
            'confirmed_at' => $user->two_factor_confirmed_at,
            'secret_set' => !is_null($user->two_factor_secret),
        ]]);
    }
}
