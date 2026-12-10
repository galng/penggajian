<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\IncomeComponent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IncomeComponentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = IncomeComponent::query();

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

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

        $components = $query->orderBy('sort_order')->orderBy('code')->get();

        return response()->json(['success' => true, 'data' => $components]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'required|in:tetap,tidak_tetap',
            'code' => 'required|string|max:50|unique:income_components,code',
            'name' => 'required|string|max:200',
            'description' => 'nullable|string',
            'formula' => 'nullable|string',
            'has_formula' => 'boolean',
            'is_active' => 'boolean',
            'applies_to_grade' => 'boolean',
            'applies_to_branch' => 'boolean',
            'applies_to_position' => 'boolean',
            'applies_to_division' => 'boolean',
            'default_value' => 'numeric|min:0',
            'sort_order' => 'integer|min:0',
        ]);

        $component = IncomeComponent::create($validated);

        return response()->json(['success' => true, 'data' => $component], 201);
    }

    public function show(IncomeComponent $incomeComponent): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $incomeComponent]);
    }

    public function update(Request $request, IncomeComponent $incomeComponent): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'sometimes|in:tetap,tidak_tetap',
            'code' => 'sometimes|string|max:50|unique:income_components,code,' . $incomeComponent->id,
            'name' => 'sometimes|string|max:200',
            'description' => 'nullable|string',
            'formula' => 'nullable|string',
            'has_formula' => 'boolean',
            'is_active' => 'boolean',
            'applies_to_grade' => 'boolean',
            'applies_to_branch' => 'boolean',
            'applies_to_position' => 'boolean',
            'applies_to_division' => 'boolean',
            'default_value' => 'numeric|min:0',
            'sort_order' => 'integer|min:0',
        ]);

        $incomeComponent->update($validated);

        return response()->json(['success' => true, 'data' => $incomeComponent]);
    }

    public function toggleActive(IncomeComponent $incomeComponent): JsonResponse
    {
        $incomeComponent->update(['is_active' => !$incomeComponent->is_active]);

        return response()->json([
            'success' => true,
            'data' => $incomeComponent,
            'message' => $incomeComponent->is_active ? 'Komponen diaktifkan' : 'Komponen dinonaktifkan',
        ]);
    }

    public function destroy(IncomeComponent $incomeComponent): JsonResponse
    {
        $incomeComponent->delete();

        return response()->json(['success' => true, 'message' => 'Komponen penghasilan dihapus']);
    }
}
