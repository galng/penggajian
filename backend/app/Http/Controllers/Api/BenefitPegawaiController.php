<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BenefitPegawai;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BenefitPegawaiController extends Controller
{
    public function index(): JsonResponse
    {
        $data = BenefitPegawai::orderBy('grade_range')->orderBy('sort_order')->orderBy('benefit_name')->get();
        return response()->json(['success' => true, 'data' => $data]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'grade_range' => 'required|string|max:50',
            'benefit_name' => 'required|string|max:100',
            'description' => 'nullable|string',
            'nominal_value' => 'nullable|numeric|min:0',
            'benefit_type' => 'nullable|string|max:50',
            'category' => 'nullable|string|max:50',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $benefit = BenefitPegawai::create($validated);
        return response()->json(['success' => true, 'data' => $benefit], 201);
    }

    public function show(BenefitPegawai $benefitPegawai): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $benefitPegawai]);
    }

    public function update(Request $request, BenefitPegawai $benefitPegawai): JsonResponse
    {
        $validated = $request->validate([
            'grade_range' => 'sometimes|string|max:50',
            'benefit_name' => 'sometimes|string|max:100',
            'description' => 'nullable|string',
            'nominal_value' => 'nullable|numeric|min:0',
            'benefit_type' => 'nullable|string|max:50',
            'category' => 'nullable|string|max:50',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $benefitPegawai->update($validated);
        return response()->json(['success' => true, 'data' => $benefitPegawai]);
    }

    public function toggleActive(BenefitPegawai $benefitPegawai): JsonResponse
    {
        $benefitPegawai->update(['is_active' => !$benefitPegawai->is_active]);
        return response()->json(['success' => true, 'data' => $benefitPegawai]);
    }

    public function destroy(BenefitPegawai $benefitPegawai): JsonResponse
    {
        $benefitPegawai->delete();
        return response()->json(['success' => true, 'message' => 'Benefit berhasil dihapus.']);
    }
}
