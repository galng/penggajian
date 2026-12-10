<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeductionComponent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeductionComponentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = DeductionComponent::query();

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('code', 'like', "%{$s}%");
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        if ($request->filled('is_auto_payroll')) {
            $query->where('is_auto_payroll', $request->boolean('is_auto_payroll'));
        }

        $components = $query->orderBy('sort_order')->orderBy('code')->get();

        return response()->json(['success' => true, 'data' => $components]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => 'required|string|max:50|unique:deduction_components,code',
            'name' => 'required|string|max:200',
            'description' => 'nullable|string',
            'formula_type' => 'required|in:percentage,fixed,formula',
            'percentage_value' => 'numeric|min:0|max:100',
            'fixed_amount' => 'numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0',
            'formula' => 'nullable|string',
            'is_auto_payroll' => 'boolean',
            'is_active' => 'boolean',
            'applies_to_grade' => 'boolean',
            'applies_to_branch' => 'boolean',
            'applies_to_position' => 'boolean',
            'applies_to_division' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $component = DeductionComponent::create($validated);

        return response()->json(['success' => true, 'data' => $component], 201);
    }

    public function show(DeductionComponent $deductionComponent): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $deductionComponent]);
    }

    public function update(Request $request, DeductionComponent $deductionComponent): JsonResponse
    {
        $validated = $request->validate([
            'code' => 'sometimes|string|max:50|unique:deduction_components,code,' . $deductionComponent->id,
            'name' => 'sometimes|string|max:200',
            'description' => 'nullable|string',
            'formula_type' => 'sometimes|in:percentage,fixed,formula',
            'percentage_value' => 'numeric|min:0|max:100',
            'fixed_amount' => 'numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0',
            'formula' => 'nullable|string',
            'is_auto_payroll' => 'boolean',
            'is_active' => 'boolean',
            'applies_to_grade' => 'boolean',
            'applies_to_branch' => 'boolean',
            'applies_to_position' => 'boolean',
            'applies_to_division' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $deductionComponent->update($validated);

        return response()->json(['success' => true, 'data' => $deductionComponent]);
    }

    public function toggleActive(DeductionComponent $deductionComponent): JsonResponse
    {
        $deductionComponent->update(['is_active' => !$deductionComponent->is_active]);

        return response()->json([
            'success' => true,
            'data' => $deductionComponent,
            'message' => $deductionComponent->is_active ? 'Potongan diaktifkan' : 'Potongan dinonaktifkan',
        ]);
    }

    public function destroy(DeductionComponent $deductionComponent): JsonResponse
    {
        $deductionComponent->delete();

        return response()->json(['success' => true, 'message' => 'Komponen potongan dihapus']);
    }
}
