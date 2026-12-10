<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SettingsController extends Controller
{
    public function index(): JsonResponse
    {
        $settings = Setting::pluck('value', 'key');

        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    public function upload(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'key' => 'required|string|in:favicon,logo,logo_light',
            'file' => 'required|image|mimes:png,ico,jpg,jpeg,svg|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $file = $request->file('file');
        $mime = $file->getMimeType();
        $data = base64_encode(file_get_contents($file->getRealPath()));
        $value = "data:{$mime};base64,{$data}";

        Setting::updateOrCreate(['key' => $request->key], ['value' => $value]);

        return response()->json([
            'success' => true,
            'data' => ['key' => $request->key, 'value' => $value],
            'message' => 'File berhasil diupload.',
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*' => 'nullable|string|max:2000000',
        ]);

        foreach ($validated['settings'] as $key => $value) {
            Setting::updateOrCreate(['key' => $key], ['value' => $value]);
        }

        $settings = Setting::pluck('value', 'key');

        return response()->json([
            'success' => true,
            'data' => $settings,
            'message' => 'Pengaturan berhasil disimpan.',
        ]);
    }
}
