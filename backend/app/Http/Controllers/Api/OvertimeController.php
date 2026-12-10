<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Overtime;
use App\Models\OvertimeSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class OvertimeController extends Controller
{
    use ScopesPegawaiData;

    private function calcSetting(): array
    {
        $setting = OvertimeSetting::where('is_active', true)->orderBy('id')->first();
        return $setting ? $setting->toArray() : [];
    }

    public function index(Request $request): JsonResponse
    {
        $query = Overtime::with('employee');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        $data = $query->paginate($request->per_page ?? 10);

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
            'total_jam_lembur' => 'required|numeric|min:0',
            'gaji_diterima' => 'required|numeric|min:0',
            'status_hari' => 'nullable|in:kerja,libur',
            'notes' => 'nullable|string',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data lembur');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Detail Lembur');

        $gajiDiterima = (float) $validated['gaji_diterima'];
        $totalJamLembur = (float) $validated['total_jam_lembur'];
        $statusHari = $validated['status_hari'] ?? 'kerja';

        $s = $this->calcSetting();
        $divisor = (float) ($s['divisor_upah_per_jam'] ?? 173) ?: 173;
        $uuJam1Mult = (float) ($s['uu_jam1_multiplier'] ?? 1) ?: 1;
        $uuLanjutMult = (float) ($s['uu_selanjutnya_multiplier'] ?? 2) ?: 2;
        $peraturanMult = (float) ($s['peraturan_jam1_multiplier'] ?? 1) ?: 1;
        $bonusMakanValue = (float) ($s['bonus_makan'] ?? 50000);
        $bonusMakanMinJam = (float) ($s['bonus_makan_min_jam'] ?? 3) ?: 3;

        $upahPerJam = $gajiDiterima / $divisor;

        $lemburJam1 = $totalJamLembur >= 1 ? round($upahPerJam * $uuJam1Mult, 2) : 0;
        $lemburSelanjutnya = $totalJamLembur >= 1 ? round($upahPerJam * $uuLanjutMult, 2) : 0;
        $totalLemburUu = $lemburJam1 + $lemburSelanjutnya;

        $bonusMakan = $totalJamLembur >= $bonusMakanMinJam;

        $lemburHariKerja8jam = 0;
        $lemburHariKerja9jam = 0;
        $lemburHariKerja10_12jam = 0;
        $lemburLuarHariKerja = 0;

        if ($statusHari === 'kerja') {
            $lemburHariKerja8jam = min($totalJamLembur, 8);
            $lemburHariKerja9jam = $totalJamLembur >= 9 ? 1 : 0;
            $lemburHariKerja10_12jam = max(0, $totalJamLembur - 9);
        } else {
            $lemburLuarHariKerja = $totalJamLembur;
        }

        $totalLemburPerusahaan = $totalJamLembur > 0
            ? round(($upahPerJam * $peraturanMult) * $totalJamLembur, 2)
            : 0;

        $validated['upah_perjam'] = round($upahPerJam, 2);
        $validated['lembur_uu_jam1'] = $lemburJam1;
        $validated['lembur_uu_selanjutnya'] = $lemburSelanjutnya;
        $validated['total_lembur_uu'] = round($totalLemburUu, 2);
        $validated['lembur_hari_kerja_8jam'] = $lemburHariKerja8jam;
        $validated['lembur_hari_kerja_9jam'] = $lemburHariKerja9jam;
        $validated['lembur_hari_kerja_10_12jam'] = $lemburHariKerja10_12jam;
        $validated['lembur_luar_hari_kerja'] = $lemburLuarHariKerja;
        $validated['total_lembur_perusahaan'] = $totalLemburPerusahaan;
        $validated['bonus_makan'] = $bonusMakan;
        $validated['bonus_makan_amount'] = $bonusMakan ? $bonusMakanValue : 0;

        $overtime = Overtime::create($validated);

        return response()->json([
            'success' => true,
            'data' => $overtime->load('employee'),
        ], 201);
    }

    public function show(Request $request, Overtime $overtime): JsonResponse
    {
        $this->denyIfNotOwnData($request, $overtime);
        return response()->json([
            'success' => true,
            'data' => $overtime->load('employee'),
        ]);
    }

    public function update(Request $request, Overtime $overtime): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'total_jam_lembur' => 'required|numeric|min:0',
            'gaji_diterima' => 'required|numeric|min:0',
            'status_hari' => 'nullable|in:kerja,libur',
            'notes' => 'nullable|string',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data lembur');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Detail Lembur');

        $gajiDiterima = (float) $validated['gaji_diterima'];
        $totalJamLembur = (float) $validated['total_jam_lembur'];
        $statusHari = $validated['status_hari'] ?? 'kerja';

        $s = $this->calcSetting();
        $divisor = (float) ($s['divisor_upah_per_jam'] ?? 173) ?: 173;
        $uuJam1Mult = (float) ($s['uu_jam1_multiplier'] ?? 1) ?: 1;
        $uuLanjutMult = (float) ($s['uu_selanjutnya_multiplier'] ?? 2) ?: 2;
        $peraturanMult = (float) ($s['peraturan_jam1_multiplier'] ?? 1) ?: 1;
        $bonusMakanValue = (float) ($s['bonus_makan'] ?? 50000);
        $bonusMakanMinJam = (float) ($s['bonus_makan_min_jam'] ?? 3) ?: 3;

        $upahPerJam = $gajiDiterima / $divisor;

        $lemburJam1 = $totalJamLembur >= 1 ? round($upahPerJam * $uuJam1Mult, 2) : 0;
        $lemburSelanjutnya = $totalJamLembur >= 1 ? round($upahPerJam * $uuLanjutMult, 2) : 0;
        $totalLemburUu = $lemburJam1 + $lemburSelanjutnya;

        $bonusMakan = $totalJamLembur >= $bonusMakanMinJam;

        $lemburHariKerja8jam = 0;
        $lemburHariKerja9jam = 0;
        $lemburHariKerja10_12jam = 0;
        $lemburLuarHariKerja = 0;

        if ($statusHari === 'kerja') {
            $lemburHariKerja8jam = min($totalJamLembur, 8);
            $lemburHariKerja9jam = $totalJamLembur >= 9 ? 1 : 0;
            $lemburHariKerja10_12jam = max(0, $totalJamLembur - 9);
        } else {
            $lemburLuarHariKerja = $totalJamLembur;
        }

        $totalLemburPerusahaan = $totalJamLembur > 0
            ? round(($upahPerJam * $peraturanMult) * $totalJamLembur, 2)
            : 0;

        $validated['upah_perjam'] = round($upahPerJam, 2);
        $validated['lembur_uu_jam1'] = $lemburJam1;
        $validated['lembur_uu_selanjutnya'] = $lemburSelanjutnya;
        $validated['total_lembur_uu'] = round($totalLemburUu, 2);
        $validated['lembur_hari_kerja_8jam'] = $lemburHariKerja8jam;
        $validated['lembur_hari_kerja_9jam'] = $lemburHariKerja9jam;
        $validated['lembur_hari_kerja_10_12jam'] = $lemburHariKerja10_12jam;
        $validated['lembur_luar_hari_kerja'] = $lemburLuarHariKerja;
        $validated['total_lembur_perusahaan'] = $totalLemburPerusahaan;
        $validated['bonus_makan'] = $bonusMakan;
        $validated['bonus_makan_amount'] = $bonusMakan ? $bonusMakanValue : 0;

        $overtime->update($validated);

        return response()->json([
            'success' => true,
            'data' => $overtime->load('employee'),
        ]);
    }

    public function destroy(Overtime $overtime): JsonResponse
    {
        $overtime->delete();

        return response()->json([
            'success' => true,
            'message' => 'Overtime deleted successfully.',
        ]);
    }
}
