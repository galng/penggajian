<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InsentifTambahan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class InsentifTambahanController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = InsentifTambahan::with('employee');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        if ($jenis = $request->jenis) {
            $query->where('jenis', $jenis);
        }

        $data = $query->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'jenis' => 'required|string|in:bonus,reward,thr,khusus',
            'keterangan' => 'nullable|string',
            'jumlah' => 'required|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Insentif tambahan');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Insentif Tambahan');

        $insentif = InsentifTambahan::create($validated);

        return response()->json([
            'success' => true,
            'data' => $insentif->load('employee'),
        ], 201);
    }

    public function show(Request $request, InsentifTambahan $insentifTambahan): JsonResponse
    {
        $this->denyIfNotOwnData($request, $insentifTambahan);
        return response()->json([
            'success' => true,
            'data' => $insentifTambahan->load('employee'),
        ]);
    }

    public function update(Request $request, InsentifTambahan $insentifTambahan): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'jenis' => 'required|string|in:bonus,reward,thr,khusus',
            'keterangan' => 'nullable|string',
            'jumlah' => 'required|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Insentif tambahan');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Insentif Tambahan');

        $insentifTambahan->update($validated);

        return response()->json([
            'success' => true,
            'data' => $insentifTambahan->load('employee'),
        ]);
    }

    public function destroy(InsentifTambahan $insentifTambahan): JsonResponse
    {
        $insentifTambahan->delete();

        return response()->json([
            'success' => true,
            'message' => 'Insentif tambahan deleted successfully.',
        ]);
    }
}
