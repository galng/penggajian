<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && isset($user->is_active) && !$user->is_active) {
            // Instant revoke token
            try {
                $request->user()->currentAccessToken()?->delete();
            } catch (\Throwable $e) {}
            return response()->json([
                'success' => false,
                'message' => 'Akun dinonaktifkan. Hubungi IT Administrator.',
                'code' => 'ACCOUNT_INACTIVE',
            ], 401);
        }
        return $next($request);
    }
}
