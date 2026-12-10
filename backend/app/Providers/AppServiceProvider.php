<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $key = strtolower($request->input('email', '')) . '|' . $request->ip();
            return Limit::perMinute(5)->by($key);
        });

        RateLimiter::for('login-ip', function (Request $request) {
            return Limit::perHour(20)->by($request->ip())->response(function() {
                return response()->json(['success'=>false,'message'=>'Terlalu banyak percobaan dari IP ini. Coba lagi nanti.','code'=>'IP_RATE_LIMITED'], 429);
            });
        });

        RateLimiter::for('2fa', function (Request $request) {
            return Limit::perMinute(5)->by(($request->user()?->id ?? $request->ip()).'|2fa');
        });

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });
    }
}
