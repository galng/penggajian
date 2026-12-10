<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\TrustedDevice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeviceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $devices = TrustedDevice::where('user_id', $request->user()->id)->orderByDesc('last_seen_at')->get();
        return response()->json(['success'=>true,'data'=>$devices]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $device = TrustedDevice::where('id',$id)->where('user_id',$request->user()->id)->first();
        if (!$device) return response()->json(['success'=>false,'message'=>'Device tidak ditemukan.'],404);
        $device->forceFill(['revoked_at'=>now()])->save();
        $device->delete();
        try { AuditLog::log('DEVICE_REVOKED', 'Device dicabut', $request->user(), null, ['device_id'=>$id]); } catch (\Throwable $e) {}
        return response()->json(['success'=>true,'message'=>'Device dicabut.']);
    }
}
