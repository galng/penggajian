<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MappingGradeJabatan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MappingGradeJabatanController extends Controller
{
    public function index(): JsonResponse
    {
        $data = MappingGradeJabatan::with('position')->orderBy('position_id')->get();
        return response()->json(['success' => true, 'data' => $data]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'required|exists:positions,id',
            'grade_code' => 'required|string|max:20',
            'is_active' => 'nullable|boolean',
        ]);

        $exists = MappingGradeJabatan::where('position_id', $validated['position_id'])
            ->where('grade_code', $validated['grade_code'])->exists();
        if ($exists) {
            return response()->json(['success' => false, 'message' => 'Mapping sudah ada'], 422);
        }

        $mapping = MappingGradeJabatan::create($validated);
        return response()->json(['success' => true, 'data' => $mapping->load('position')], 201);
    }

    public function show(MappingGradeJabatan $mappingGradeJabatan): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $mappingGradeJabatan->load('position')]);
    }

    public function update(Request $request, MappingGradeJabatan $mappingGradeJabatan): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'sometimes|exists:positions,id',
            'grade_code' => 'sometimes|string|max:20',
            'is_active' => 'nullable|boolean',
        ]);

        if (isset($validated['position_id']) || isset($validated['grade_code'])) {
            $pid = $validated['position_id'] ?? $mappingGradeJabatan->position_id;
            $gc = $validated['grade_code'] ?? $mappingGradeJabatan->grade_code;
            $duplicate = MappingGradeJabatan::where('position_id', $pid)
                ->where('grade_code', $gc)
                ->where('id', '!=', $mappingGradeJabatan->id)->exists();
            if ($duplicate) {
                return response()->json(['success' => false, 'message' => 'Mapping sudah ada'], 422);
            }
        }

        $mappingGradeJabatan->update($validated);
        return response()->json(['success' => true, 'data' => $mappingGradeJabatan->load('position')]);
    }

    public function toggleActive(MappingGradeJabatan $mappingGradeJabatan): JsonResponse
    {
        $mappingGradeJabatan->update(['is_active' => !$mappingGradeJabatan->is_active]);
        return response()->json(['success' => true, 'data' => $mappingGradeJabatan->load('position')]);
    }

    public function destroy(MappingGradeJabatan $mappingGradeJabatan): JsonResponse
    {
        $mappingGradeJabatan->delete();
        return response()->json(['success' => true, 'message' => 'Mapping berhasil dihapus.']);
    }
}
