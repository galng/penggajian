<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PPH21ComponentMapping;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PPH21ComponentMappingController extends Controller
{
    public function index(): JsonResponse
    {
        $data = PPH21ComponentMapping::orderBy('urutan')->get();

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'komponen_pph21' => 'required|string|max:100|unique:pph21_component_mappings,komponen_pph21',
            'label' => 'required|string|max:100',
            'sumber_data' => 'required|in:salary_tier,employee,bpjs,thr,manual',
            'field_sumber' => 'nullable|string|max:100',
            'formula_tooltip' => 'nullable|string|max:255',
            'is_auto' => 'boolean',
            'is_active' => 'boolean',
            'urutan' => 'nullable|integer|min:0',
        ]);

        $validated['is_auto'] = $validated['is_auto'] ?? true;
        $validated['is_active'] = $validated['is_active'] ?? true;
        $validated['urutan'] = $validated['urutan']
            ?? (int) PPH21ComponentMapping::max('urutan') + 1;

        $mapping = PPH21ComponentMapping::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Komponen berhasil ditambahkan.',
            'data' => $mapping,
        ], 201);
    }

    public function updateBulk(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mappings' => 'required|array',
            'mappings.*.id' => 'required|exists:pph21_component_mappings,id',
            'mappings.*.sumber_data' => 'required|in:salary_tier,employee,bpjs,thr,manual',
            'mappings.*.field_sumber' => 'nullable|string|max:100',
            'mappings.*.is_auto' => 'boolean',
            'mappings.*.is_active' => 'boolean',
        ]);

        foreach ($validated['mappings'] as $mapping) {
            PPH21ComponentMapping::where('id', $mapping['id'])->update([
                'sumber_data' => $mapping['sumber_data'],
                'field_sumber' => $mapping['field_sumber'] ?? null,
                'is_auto' => $mapping['is_auto'] ?? true,
                'is_active' => $mapping['is_active'] ?? true,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Mapping berhasil diperbarui.',
            'data' => PPH21ComponentMapping::orderBy('urutan')->get(),
        ]);
    }

    public function destroy(PPH21ComponentMapping $mapping): JsonResponse
    {
        $mapping->delete();

        return response()->json([
            'success' => true,
            'message' => 'Komponen berhasil dihapus.',
        ]);
    }

    public function autoFillPreview(Request $request): JsonResponse
    {
        $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
        ]);

        $employee = \App\Models\Employee::with('jobPosition')->findOrFail($request->employee_id);
        $mappings = PPH21ComponentMapping::where('is_active', true)->orderBy('urutan')->get();
        $result = [];

        $bpjs = \App\Models\BpjsCalculation::where('employee_id', $employee->id)
            ->where('periode', $request->periode)->first();

        $thr = \App\Models\Thr::where('employee_id', $employee->id)
            ->where('periode', $request->periode)
            ->where('status', 'dibayar')
            ->first();

        $tahunKerja = $employee->join_date
            ? \Carbon\Carbon::parse($employee->join_date)->diffInYears(\Carbon\Carbon::now())
            : 0;

        $tier = null;
        if ($employee->position_id) {
            $tier = \App\Models\SalaryTier::where('position_id', $employee->position_id)
                ->where('min_tahun', '<=', $tahunKerja)
                ->where(function ($q) use ($tahunKerja) {
                    $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
                })
                ->where('is_active', true)
                ->first();
        }

        foreach ($mappings as $m) {
            $nilai = 0;
            $terisi = false;
            $sumberLabel = '';

            switch ($m->sumber_data) {
                case 'salary_tier':
                    if ($tier && $m->field_sumber && isset($tier->{$m->field_sumber})) {
                        $nilai = (float) $tier->{$m->field_sumber};
                        $terisi = true;
                        $sumberLabel = 'Grade Gaji: ' . $tier->grade_code;
                    }
                    break;
                case 'employee':
                    if ($m->field_sumber && isset($employee->{$m->field_sumber})) {
                        $nilai = $employee->{$m->field_sumber};
                        $terisi = true;
                        $sumberLabel = 'Data Pegawai';
                    }
                    break;
                case 'bpjs':
                    if ($bpjs && $m->field_sumber && isset($bpjs->{$m->field_sumber})) {
                        $nilai = (float) $bpjs->{$m->field_sumber};
                        $terisi = true;
                        $sumberLabel = 'BPJS ' . $bpjs->periode;
                    }
                    break;
                case 'thr':
                    if ($thr) {
                        $nilai = (float) $thr->jumlah;
                        $terisi = true;
                        $sumberLabel = 'THR ' . $thr->periode . ' (' . $thr->status . ')';
                    }
                    break;
                case 'manual':
                    $terisi = false;
                    $sumberLabel = 'Manual (input langsung)';
                    break;
            }

            $result[] = [
                'id' => $m->id,
                'komponen_pph21' => $m->komponen_pph21,
                'label' => $m->label,
                'sumber_data' => $m->sumber_data,
                'field_sumber' => $m->field_sumber,
                'nilai' => $nilai,
                'terisi' => $terisi,
                'sumber_label' => $sumberLabel,
                'is_auto' => $m->is_auto,
                'formula_tooltip' => $m->formula_tooltip,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }
}
