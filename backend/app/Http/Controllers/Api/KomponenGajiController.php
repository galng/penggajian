<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KomponenGaji;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KomponenGajiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = KomponenGaji::orderBy('kode');

        if ($request->filled('jenis')) {
            $query->where('jenis', $request->jenis);
        }

        return response()->json([
            'success' => true,
            'data' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'kode' => 'required|string|max:50|unique:komponen_gaji,kode',
            'label' => 'required|string|max:150',
            'jenis' => 'required|in:penghasilan,potongan',
            'kategori' => 'nullable|in:tetap,tidak-tetap',
            'tipe' => 'nullable|string|max:50',
            'formula' => 'nullable|string|max:200',
            'max_value' => 'nullable|string|max:100',
            'is_auto' => 'nullable|boolean',
            'is_active' => 'nullable|boolean',
        ]);

        $komponen = KomponenGaji::create($validated);
        return response()->json(['success' => true, 'data' => $komponen], 201);
    }

    public function show(KomponenGaji $komponenGaji): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $komponenGaji]);
    }

    public function update(Request $request, KomponenGaji $komponenGaji): JsonResponse
    {
        $validated = $request->validate([
            'kode' => 'sometimes|string|max:50|unique:komponen_gaji,kode,' . $komponenGaji->id,
            'label' => 'sometimes|string|max:150',
            'jenis' => 'sometimes|in:penghasilan,potongan',
            'kategori' => 'nullable|in:tetap,tidak-tetap',
            'tipe' => 'nullable|string|max:50',
            'formula' => 'nullable|string|max:200',
            'max_value' => 'nullable|string|max:100',
            'is_auto' => 'nullable|boolean',
            'is_active' => 'nullable|boolean',
        ]);

        $komponenGaji->update($validated);
        return response()->json(['success' => true, 'data' => $komponenGaji]);
    }

    public function toggleActive(KomponenGaji $komponenGaji): JsonResponse
    {
        $komponenGaji->update(['is_active' => !$komponenGaji->is_active]);
        return response()->json(['success' => true, 'data' => $komponenGaji]);
    }

    public function destroy(KomponenGaji $komponenGaji): JsonResponse
    {
        $komponenGaji->delete();
        return response()->json(['success' => true, 'message' => 'Komponen gaji berhasil dihapus.']);
    }
}
