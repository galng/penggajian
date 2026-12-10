<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\Response;

class IdleTimeout
{
    private const IDLE_MINUTES = 15;

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $token = $user?->currentAccessToken();

        if ($token && isset($token->last_active_at) && $token->last_active_at) {
            $lastActive = $token->last_active_at instanceof Carbon ? $token->last_active_at : Carbon::parse($token->last_active_at);
            if ($lastActive->lt(now()->subMinutes(self::IDLE_MINUTES))) {
                $token->delete();
                try {
                    \App\Models\AuditLog::log('SESSION_IDLE_EXPIRED', 'Idle timeout 15 menit', null, ['token_id' => $token->id, 'user_id' => $user->id]);
                } catch (\Throwable $e) {}
                return response()->json([
                    'success' => false,
                    'message' => 'Sesi berakhir karena tidak ada aktivitas selama 15 menit. Silakan login kembali.',
                    'code' => 'IDLE_TIMEOUT',
                ], 401);
            }
        }

        /** @var Response $response */
        $response = $next($request);

        if ($token && $user) {
            try {
                $token->forceFill(['last_active_at' => now()])->save();
            } catch (\Throwable $e) {}
        }

        return $response;
    }
}
