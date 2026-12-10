<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Incentive;
use App\Models\InsentifDepositoSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class IncentiveController extends Controller
{
    use ScopesPegawaiData;

    private function validatePayload(Request $request): array
    {
        return $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'nama_nasabah' => 'required|string|max:255',
            'periode' => 'required|string|max:7',
            'nominal_depo' => 'required|numeric|min:0',
            'persentase_rate' => 'nullable|numeric|min:0|max:100',
            'tenor' => 'nullable|string|max:50',
            'kelompok' => 'nullable|string|max:255',
            'supervisor' => 'nullable|string|max:255',
            'status' => 'nullable|string|max:20',
            'keterangan' => 'nullable|string',
        ]);
    }

    private function resolveCalculation(array $validated): array
    {
        $values = InsentifDepositoSetting::values();
        $rate = $validated['persentase_rate'] ?? null;
        if ($rate === null || (float) $rate <= 0) {
            $rate = $values['rate_default'];
        }
        $rate = (float) $rate;

        if ($rate < (float) $values['rate_min'] || $rate > (float) $values['rate_max']) {
            abort(422, sprintf(
                'Rate harus berada di antara %s%% dan %s%% (sesuai setting insentif deposito).',
                rtrim(rtrim(number_format($values['rate_min'], 2), '0'), '.'),
                rtrim(rtrim(number_format($values['rate_max'], 2), '0'), '.')
            ));
        }

        $pembagi = (float) $values['pembagi_per_tahun'] > 0 ? (float) $values['pembagi_per_tahun'] : 12;

        $validated['persentase_rate'] = $rate;
        $validated['insentif_diterima'] = round(
            (float) $validated['nominal_depo'] * $rate / 100 / $pembagi, 2
        );

        return $validated;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Incentive::with('employee');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($supervisor = $request->supervisor) {
            $query->where('supervisor', $supervisor);
        }

        if ($status = $request->status) {
            $query->where('status', $status);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        $data = $query->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validatePayload($request);

        PeriodLockService::guard($validated['periode'], 'Insentif deposito');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Insentif Deposito');

        $validated = $this->resolveCalculation($validated);

        $incentive = Incentive::create($validated);

        return response()->json([
            'success' => true,
            'data' => $incentive->load('employee'),
        ], 201);
    }

    public function show(Request $request, Incentive $incentive): JsonResponse
    {
        $this->denyIfNotOwnData($request, $incentive);
        return response()->json([
            'success' => true,
            'data' => $incentive->load('employee'),
        ]);
    }

    public function update(Request $request, Incentive $incentive): JsonResponse
    {
        $validated = $this->validatePayload($request);

        PeriodLockService::guard($validated['periode'], 'Insentif deposito');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Insentif Deposito');

        $validated = $this->resolveCalculation($validated);

        $incentive->update($validated);

        return response()->json([
            'success' => true,
            'data' => $incentive->load('employee'),
        ]);
    }

    public function destroy(Incentive $incentive): JsonResponse
    {
        $incentive->delete();

        return response()->json([
            'success' => true,
            'message' => 'Incentive deleted successfully.',
        ]);
    }
}