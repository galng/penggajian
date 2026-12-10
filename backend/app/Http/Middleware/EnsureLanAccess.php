<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureLanAccess
{
    /**
     * Allowed CIDR / IPs — LAN ONLY.
     * 192.168.2.0/24 = production, plus localhost for dev/test.
     */
    private const ALLOWED_RANGES = [
        '192.168.2.0/24',
        '127.0.0.1/32',
        '::1/128',
        '10.0.2.0/24', // emulator
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $ip = $request->ip();

        // X-Forwarded-For behind proxy may be spoofed; trust only if app behind trusted proxy.
        // For XAMPP direct, ip() is sufficient.
        if (!$this->isAllowed($ip)) {
            \Illuminate\Support\Facades\Log::warning('LAN blocked', ['ip' => $ip, 'path' => $request->path(), 'ua' => $request->userAgent()]);
            // Auditable 403
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Akses ditolak. Sistem hanya dapat diakses dari jaringan internal kantor.',
                    'code' => 'LAN_ONLY',
                ], 403);
            }
            abort(403, 'Akses hanya dari jaringan internal.');
        }

        return $next($request);
    }

    private function isAllowed(?string $ip): bool
    {
        if (!$ip) return false;
        // In testing, allow 127.0.0.1 explicitly if range check fails due to php impl.
        foreach (self::ALLOWED_RANGES as $range) {
            if ($this->cidrMatch($ip, $range)) return true;
        }
        // Extra: allow 192.168.56.1, 10.0.2.2 for dev VirtualBox
        if (in_array($ip, ['192.168.56.1', '10.0.2.2'])) return true;
        return false;
    }

    private function cidrMatch(string $ip, string $cidr): bool
    {
        [$subnet, $mask] = array_pad(explode('/', $cidr), 2, '32');
        if (!filter_var($ip, FILTER_VALIDATE_IP) || !filter_var($subnet, FILTER_VALIDATE_IP)) return false;

        // IPv6 simple exact match for ::1
        if (str_contains($ip, ':') || str_contains($subnet, ':')) {
            return $ip === $subnet && $mask === '128';
        }

        $ipLong = ip2long($ip);
        $subnetLong = ip2long($subnet);
        if ($ipLong === false || $subnetLong === false) return false;
        $maskLong = -1 << (32 - (int)$mask);
        return ($ipLong & $maskLong) === ($subnetLong & $maskLong);
    }
}
