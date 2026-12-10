<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\Response;

class AbsoluteSessionTimeout
{
    private const ABSOLUTE_HOURS = 8;

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $token = $user?->currentAccessToken();

        if ($token && $token->created_at) {
            $created = $token->created_at instanceof Carbon ? $token->created_at : Carbon::parse($token->created_at);
            if ($created->lt(now()->subHours(self::ABSOLUTE_HOURS))) {
                $token->delete();
                try {
                    \App\Models\AuditLog::log('SESSION_EXPIRED', 'Absolute timeout 8 jam', null, ['token_id' => $token->id]);
                } catch (\Throwable $e) {}
                return response()->json([
                    'success' => false,
                    'message' => 'Sesi telah melebihi batas maksimal 8 jam. Silakan login kembali.',
                    'code' => 'ABSOLUTE_TIMEOUT',
                ], 401);
            }
        }

        return $next($request);
    }
}
