<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AbsensiInsentifSetting;
use App\Models\ProductivityIncentive;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\PeriodLockService;

class ProductivityIncentiveController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = ProductivityIncentive::with('employee');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        if ($keterangan = $request->keterangan) {
            $query->where('keterangan', $keterangan);
        }

        $data = $query->orderBy('created_at', 'desc')->paginate($request->per_page ?? 200);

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
            'nama_nasabah' => 'required|string|max:255',
            'plafond' => 'required|numeric|min:0',
            'fund_adm' => 'required|numeric|min:0',
            'pend_adm' => 'required|numeric|min:0',
            'persentase_rate' => 'nullable|numeric|min:0|max:100',
            'keterangan' => 'nullable|string|max:255',
        ]);

        PeriodLockService::guard($validated['periode'], 'Insentif produktivitas');

        $keterangan = $validated['keterangan'] ?? 'Nasabah Lama';
        $persen = $validated['persentase_rate'] ?? null;
        if ($persen === null || (float) $persen <= 0) {
            $values = AbsensiInsentifSetting::values();
            $persen = stripos($keterangan, 'baru') !== false
                ? $values['rate_insentif_nasabah_baru']
                : $values['rate_insentif_nasabah_lama'];
        }
        $validated['persentase_rate'] = $persen;
        $validated['keterangan'] = $keterangan;

        $validated['nilai_insentif'] = round(
            (float) $validated['pend_adm'] * (float) $validated['persentase_rate'] / 100, 2
        );

        $record = ProductivityIncentive::create($validated);

        return response()->json([
            'success' => true,
            'data' => $record->load('employee'),
        ], 201);
    }

    public function show(Request $request, ProductivityIncentive $productivityIncentive): JsonResponse
    {
        $this->denyIfNotOwnData($request, $productivityIncentive);
        return response()->json([
            'success' => true,
            'data' => $productivityIncentive->load('employee'),
        ]);
    }

    public function update(Request $request, ProductivityIncentive $productivityIncentive): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'nama_nasabah' => 'required|string|max:255',
            'plafond' => 'required|numeric|min:0',
            'fund_adm' => 'required|numeric|min:0',
            'pend_adm' => 'required|numeric|min:0',
            'persentase_rate' => 'nullable|numeric|min:0|max:100',
            'keterangan' => 'nullable|string|max:255',
        ]);

        PeriodLockService::guard($validated['periode'], 'Insentif produktivitas');

        $keterangan = $validated['keterangan'] ?? 'Nasabah Lama';
        $persen = $validated['persentase_rate'] ?? null;
        if ($persen === null || (float) $persen <= 0) {
            $values = AbsensiInsentifSetting::values();
            $persen = stripos($keterangan, 'baru') !== false
                ? $values['rate_insentif_nasabah_baru']
                : $values['rate_insentif_nasabah_lama'];
        }
        $validated['persentase_rate'] = $persen;
        $validated['keterangan'] = $keterangan;

        $validated['nilai_insentif'] = round(
            (float) $validated['pend_adm'] * (float) $validated['persentase_rate'] / 100, 2
        );

        $productivityIncentive->update($validated);

        return response()->json([
            'success' => true,
            'data' => $productivityIncentive->fresh()->load('employee'),
        ]);
    }

    public function destroy(ProductivityIncentive $productivityIncentive): JsonResponse
    {
        $productivityIncentive->delete();

        return response()->json([
            'success' => true,
            'message' => 'Productivity incentive deleted successfully.',
        ]);
    }
}
