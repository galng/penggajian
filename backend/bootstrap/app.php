<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => \App\Http\Middleware\CheckRole::class,
            'audit' => \App\Http\Middleware\AuditLog::class,
            'geo-fence' => \App\Http\Middleware\GeoFence::class,
            'scope-pegawai' => \App\Http\Middleware\ScopePegawaiData::class,
            'lan' => \App\Http\Middleware\EnsureLanAccess::class,
            'active' => \App\Http\Middleware\EnsureUserIsActive::class,
            'idle' => \App\Http\Middleware\IdleTimeout::class,
            'absolute' => \App\Http\Middleware\AbsoluteSessionTimeout::class,
            'sec-headers' => \App\Http\Middleware\SecurityHeaders::class,
        ]);

        $middleware->api(prepend: [
            \App\Http\Middleware\SecurityHeaders::class,
            \App\Http\Middleware\EnsureLanAccess::class,
            \Illuminate\Routing\Middleware\ThrottleRequests::class.':api',
        ]);
        // Sanctum auth group will add idle+absolute via routes
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(function (Request $request) {
            return $request->is('api/*') || $request->wantsJson();
        });

        $exceptions->render(function (MethodNotAllowedHttpException $e, Request $request) {
            $fullUrl = $request->fullUrl();
            $method = $request->method();
            $allowed = implode(', ', $e->getHeaders()['Allow'] ?? []);
            \Illuminate\Support\Facades\Log::error('405 MethodNotAllowedHttpException', [
                'url' => $fullUrl,
                'method' => $method,
                'allowed_methods' => $allowed,
                'headers' => $request->headers->all(),
                'payload' => $request->all(),
            ]);

            if ($request->is('api/*') || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Method tidak diizinkan untuk URL ini.',
                    'debug' => config('app.debug') ? [
                        'url' => $fullUrl,
                        'method' => $method,
                        'allowed' => $allowed,
                    ] : null,
                ], 405);
            }
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data tidak ditemukan.',
                ], 404);
            }
        });

        $exceptions->render(function (\Illuminate\Validation\ValidationException $e, Request $request) {
            if ($request->is('api/*')) {
                $errors = $e->errors();
                $firstError = collect($errors)->flatten()->first() ?? 'Validasi gagal.';
                return response()->json([
                    'success' => false,
                    'message' => $firstError,
                    'errors' => $errors,
                ], 422);
            }
        });

        $exceptions->render(function (\Illuminate\Auth\AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated.',
                ], 401);
            }
        });

        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\HttpException $e, Request $request) {
            if ($request->is('api/*') && $e->getStatusCode() === 429) {
                return response()->json([
                    'success' => false,
                    'message' => 'Terlalu banyak permintaan. Silakan coba lagi nanti.',
                ], 429);
            }
        });

        $exceptions->render(function (\Throwable $e, Request $request) {
            if ($request->is('api/*')) {
                $message = config('app.debug') ? $e->getMessage() : 'Terjadi kesalahan server.';
                return response()->json([
                    'success' => false,
                    'message' => $message,
                ], 500);
            }
        });
    })->create();
