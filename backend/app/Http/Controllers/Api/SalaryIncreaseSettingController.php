<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalaryIncreaseSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalaryIncreaseSettingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = SalaryIncreaseSetting::query();

        if ($request->filled('based_on')) {
            $query->where('based_on', $request->based_on);
        }

        if ($request->filled('mode')) {
            $query->where('mode', $request->mode);
        }

        if ($request->filled('increase_type')) {
            $query->where('increase_type', $request->increase_type);
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('description', 'like', "%{$s}%");
            });
        }

        $settings = $query->orderBy('based_on')->orderBy('sort_order')->get();

        return response()->json(['success' => true, 'data' => $settings]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:200',
            'description' => 'nullable|string',
            'based_on' => 'required|in:masa_kerja,grade,jabatan,penilaian_kinerja,kpi,performance,promosi,mutasi',
            'increase_type' => 'required|in:nominal,persentase',
            'mode' => 'required|in:otomatis,manual',
            'value' => 'required|numeric|min:0',
            'min_value' => 'nullable|numeric|min:0',
            'max_value' => 'nullable|numeric|min:0',
            'period' => 'required|in:tahunan,semester,kuartal,bulanan',
            'condition_label' => 'nullable|string|max:100',
            'condition_operator' => 'nullable|string|max:10',
            'condition_value' => 'nullable|string|max:100',
            'reference_type' => 'nullable|string|max:50',
            'reference_id' => 'nullable|integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $setting = SalaryIncreaseSetting::create($validated);

        return response()->json(['success' => true, 'data' => $setting], 201);
    }

    public function show(SalaryIncreaseSetting $salaryIncreaseSetting): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $salaryIncreaseSetting]);
    }

    public function update(Request $request, SalaryIncreaseSetting $salaryIncreaseSetting): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:200',
            'description' => 'nullable|string',
            'based_on' => 'sometimes|in:masa_kerja,grade,jabatan,penilaian_kinerja,kpi,performance,promosi,mutasi',
            'increase_type' => 'sometimes|in:nominal,persentase',
            'mode' => 'sometimes|in:otomatis,manual',
            'value' => 'sometimes|numeric|min:0',
            'min_value' => 'nullable|numeric|min:0',
            'max_value' => 'nullable|numeric|min:0',
            'period' => 'sometimes|in:tahunan,semester,kuartal,bulanan',
            'condition_label' => 'nullable|string|max:100',
            'condition_operator' => 'nullable|string|max:10',
            'condition_value' => 'nullable|string|max:100',
            'reference_type' => 'nullable|string|max:50',
            'reference_id' => 'nullable|integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $salaryIncreaseSetting->update($validated);

        return response()->json(['success' => true, 'data' => $salaryIncreaseSetting]);
    }

    public function toggleActive(SalaryIncreaseSetting $salaryIncreaseSetting): JsonResponse
    {
        $salaryIncreaseSetting->update(['is_active' => !$salaryIncreaseSetting->is_active]);

        return response()->json([
            'success' => true,
            'data' => $salaryIncreaseSetting,
            'message' => $salaryIncreaseSetting->is_active ? 'Diaktifkan' : 'Dinonaktifkan',
        ]);
    }

    public function destroy(SalaryIncreaseSetting $salaryIncreaseSetting): JsonResponse
    {
        $salaryIncreaseSetting->delete();

        return response()->json(['success' => true, 'message' => 'Setting kenaikan gaji dihapus']);
    }
}
