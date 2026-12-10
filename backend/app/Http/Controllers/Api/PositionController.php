<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Position;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PositionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Position::query();

        if ($search = $request->search) {
            $query->where('nama', 'like', "%{$search}%");
        }

        $positions = $query->paginate($request->per_page ?? 10);

        return response()->json([
            'success' => true,
            'data' => $positions,
        ]);
    }

    public function list(Request $request): JsonResponse
    {
        $positions = Position::where('is_active', true)->get(['id', 'nama', 'kategori', 'gaji_pokok', 'tunj_fungsional', 'tunj_komunikasi', 'tunj_struktural', 'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek', 'pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai']);

        return response()->json([
            'success' => true,
            'data' => $positions,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nama' => 'required|string|max:255',
            'kategori' => 'nullable|string|in:eksekutif,staff,non_staff,training',
            'gaji_pokok' => 'nullable|numeric|min:0',
            'tunj_fungsional' => 'nullable|numeric|min:0',
            'tunj_komunikasi' => 'nullable|numeric|min:0',
            'tunj_struktural' => 'nullable|numeric|min:0',
            'tunj_jobdesc' => 'nullable|numeric|min:0',
            'tunj_kendaraan' => 'nullable|numeric|min:0',
            'tunj_pendidikan' => 'nullable|numeric|min:0',
            'tunj_masakerja' => 'nullable|numeric|min:0',
            'tunj_insentif' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'tunj_jamsostek' => 'nullable|numeric|min:0',
            'pot_angsuran' => 'nullable|numeric|min:0',
            'pot_pph' => 'nullable|numeric|min:0',
            'pot_bpjs' => 'nullable|numeric|min:0',
            'bpjs_pegawai' => 'nullable|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        foreach ($validated as $key => $value) {
            if (in_array($key, ['gaji_pokok', 'tunj_fungsional', 'tunj_komunikasi', 'tunj_struktural', 'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek', 'pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai'])) {
                $validated[$key] = (float) ($value ?? 0);
            }
        }

        $position = Position::create($validated);

        return response()->json([
            'success' => true,
            'data' => $position,
        ], 201);
    }

    public function show(Position $position): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $position,
        ]);
    }

    public function update(Request $request, Position $position): JsonResponse
    {
        $validated = $request->validate([
            'nama' => 'required|string|max:255',
            'kategori' => 'nullable|string|in:eksekutif,staff,non_staff,training',
            'gaji_pokok' => 'nullable|numeric|min:0',
            'tunj_fungsional' => 'nullable|numeric|min:0',
            'tunj_komunikasi' => 'nullable|numeric|min:0',
            'tunj_struktural' => 'nullable|numeric|min:0',
            'tunj_jobdesc' => 'nullable|numeric|min:0',
            'tunj_kendaraan' => 'nullable|numeric|min:0',
            'tunj_pendidikan' => 'nullable|numeric|min:0',
            'tunj_masakerja' => 'nullable|numeric|min:0',
            'tunj_insentif' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'tunj_jamsostek' => 'nullable|numeric|min:0',
            'pot_angsuran' => 'nullable|numeric|min:0',
            'pot_pph' => 'nullable|numeric|min:0',
            'pot_bpjs' => 'nullable|numeric|min:0',
            'bpjs_pegawai' => 'nullable|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        foreach ($validated as $key => $value) {
            if (in_array($key, ['gaji_pokok', 'tunj_fungsional', 'tunj_komunikasi', 'tunj_struktural', 'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek', 'pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai'])) {
                $validated[$key] = (float) ($value ?? 0);
            }
        }

        $position->update($validated);

        return response()->json([
            'success' => true,
            'data' => $position,
        ]);
    }

    public function destroy(Position $position): JsonResponse
    {
        $position->delete();

        return response()->json([
            'success' => true,
            'message' => 'Position deleted successfully.',
        ]);
    }
}
