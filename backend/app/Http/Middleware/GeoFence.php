<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class GeoFence
{
    public function handle(Request $request, Closure $next): Response
    {
        $enabled = Setting::where('key', 'geo_fencing_enabled')->value('value');

        if ($enabled !== 'true') {
            return $next($request);
        }

        $lat = $request->input('latitude') ?? $request->header('X-Geo-Latitude');
        $lng = $request->input('longitude') ?? $request->header('X-Geo-Longitude');

        if (!$lat || !$lng) {
            return response()->json([
                'success' => false,
                'message' => 'Lokasi Anda tidak terdeteksi. Silakan aktifkan GPS.',
            ], 403);
        }

        $officeLat = (float) (Setting::where('key', 'office_latitude')->value('value') ?? '-5.4500');
        $officeLng = (float) (Setting::where('key', 'office_longitude')->value('value') ?? '105.2667');
        $radius = (float) (Setting::where('key', 'geo_radius_meters')->value('value') ?? '100');

        $distance = $this->haversineDistance(
            (float) $lat, (float) $lng,
            $officeLat, $officeLng
        );

        if ($distance > $radius) {
            return response()->json([
                'success' => false,
                'message' => 'Anda berada di luar area kantor. Jarak: ' . round($distance, 1) . 'm. Maksimal: ' . $radius . 'm.',
            ], 403);
        }

        return $next($request);
    }

    private function haversineDistance(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadius = 6371000;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        return $earthRadius * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }
}
