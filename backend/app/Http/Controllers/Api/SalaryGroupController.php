<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalaryGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Models\Attendance;
use App\Models\BpjsCalculation;
use App\Models\Employee;
use App\Models\Incentive;
use App\Models\InsentifTambahan;
use App\Models\Loan;
use App\Models\MonthlyAttendance;
use App\Models\Overtime;
use App\Models\PPH21Calculation;
use App\Models\ProductivityIncentive;
use App\Models\Thr;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class SalaryGroupController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = SalaryGroup::with('employee');

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        $salaryGroups = $query->paginate($request->per_page ?? 10);

        $this->attachModuleData($salaryGroups->getCollection(), $request->periode);

        return response()->json([
            'success' => true,
            'data' => $salaryGroups,
        ]);
    }

    /**
     * Enrich salary group list with data from the related modules
     * (PPh21, BPJS, absensi+insentif, lembur, insentif deposito, pinjaman)
     * and recompute net figures the same way as the payslip generator.
     */
    private function attachModuleData($items, ?string $periode): void
    {
        if ($items->isEmpty() || !$periode) {
            return;
        }

        $employeeIds = $items->pluck('employee_id')->all();
        [$year, $month] = array_map('intval', explode('-', $periode));

        $pph21Map = PPH21Calculation::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->keyBy('employee_id');
        $bpjsMap = BpjsCalculation::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->keyBy('employee_id');
        $monthlyMap = MonthlyAttendance::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->keyBy('employee_id');
        $overtimeMap = Overtime::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->groupBy('employee_id');
        $incentiveMap = Incentive::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->groupBy('employee_id');
        $prodMap = ProductivityIncentive::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->groupBy('employee_id');
        $insTambahMap = InsentifTambahan::whereIn('employee_id', $employeeIds)->where('periode', $periode)->get()->groupBy('employee_id');
        $loanMap = Loan::whereIn('employee_id', $employeeIds)->where('status', 'active')->get()->groupBy('employee_id');
        $thrMap = Thr::whereIn('employee_id', $employeeIds)
            ->where('periode', $periode)
            ->where('status', '!=', 'dibatalkan')
            ->where('jumlah', '>', 0)
            ->get()
            ->keyBy('employee_id');
        $attendanceMap = Attendance::whereIn('employee_id', $employeeIds)
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->get()
            ->groupBy('employee_id');

        foreach ($items as $sg) {
            $employeeId = $sg->employee_id;

            $pph21 = $pph21Map->get($employeeId);
            $bpjs = $bpjsMap->get($employeeId);
            $monthly = $monthlyMap->get($employeeId);
            $attendances = $attendanceMap->get($employeeId, collect());

            $totalMeal = $monthly
                ? (float) $monthly->total_meal_allowance
                : (float) $attendances->sum('meal_allowance_amount');
            $totalTransport = $monthly
                ? (float) $monthly->total_transport
                : (float) $attendances->sum('transport_allowance');

            $overtimes = $overtimeMap->get($employeeId, collect());
            $lembur = (float) $overtimes->sum('total_lembur_perusahaan');
            $bonusMakan = (float) $overtimes->sum('bonus_makan_amount');

            $insentifDeposito = (float) $incentiveMap->get($employeeId, collect())->sum('insentif_diterima');
            $insentifProduktivitas = (float) $prodMap->get($employeeId, collect())->sum('nilai_insentif');
            $insentifTambahan = (float) $insTambahMap->get($employeeId, collect())->sum('jumlah');

            $loans = $loanMap->get($employeeId, collect());
            $angsuranQardhul = (float) $loans->where('jenis_pinjaman', 'qardhul_hasan')->sum('angsuran_perbulan');
            $angsuranReguler = (float) $loans->where('jenis_pinjaman', '!=', 'qardhul_hasan')->sum('angsuran_perbulan');
            $totalAngsuran = (float) $loans->sum('angsuran_perbulan');

            $pphPerbulan = $pph21 ? (float) $pph21->pph_perbulan : 0;
            $jht = $bpjs ? (float) $bpjs->jht_pegawai : 0;
            $jp = $bpjs ? (float) $bpjs->jp_pegawai : 0;

            $totalBruto = (float) ($sg->total_bruto ?? 0);
            $totalPendapatan = $totalBruto
                + $totalMeal
                + $totalTransport
                + $insentifProduktivitas
                + $insentifDeposito
                + $insentifTambahan
                + $lembur
                + $bonusMakan;
            $totalPotongan = $angsuranQardhul + $pphPerbulan + $jht + $jp;

            $sg->setAttribute('modul', [
                'tunj_makan_absensi' => round($totalMeal, 2),
                'transport_absensi' => round($totalTransport, 2),
                'lembur' => round($lembur, 2),
                'bonus_makan_lembur' => round($bonusMakan, 2),
                'insentif_produktivitas' => round($insentifProduktivitas, 2),
                'insentif_deposito' => round($insentifDeposito, 2),
                'insentif_tambahan' => round($insentifTambahan, 2),
                'pph_perbulan' => round($pphPerbulan, 2),
                'jht_pegawai' => round($jht, 2),
                'jp_pegawai' => round($jp, 2),
                'bpjs_pegawai' => round($jht + $jp, 2),
                'angsuran_qardhul' => round($angsuranQardhul, 2),
                'angsuran_reguler' => round($angsuranReguler, 2),
                'angsuran_pinjaman' => round($totalAngsuran, 2),
            ]);
            $sg->setAttribute('total_pendapatan', round($totalPendapatan, 2));
            $sg->setAttribute('total_potongan_net', round($totalPotongan, 2));
            $sg->setAttribute('gaji_bersih', round($totalPendapatan - $totalPotongan, 2));

            $sg->setAttribute('kelengkapan', SalaryCompletenessService::build([
                'salary_group' => true,
                'pph21' => $pph21Map->get($employeeId),
                'bpjs' => $bpjsMap->get($employeeId),
                'absensi_monthly' => $monthlyMap->get($employeeId),
                'absensi_harian' => $attendances->isNotEmpty(),
                'lembur' => $overtimeMap->get($employeeId, collect()),
                'thr' => $thrMap->get($employeeId),
                'insentif_deposito' => $incentiveMap->get($employeeId, collect()),
                'pinjaman' => ($loanMap->get($employeeId, collect()))->isNotEmpty(),
            ]));
        }
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'gaji_pokok' => 'required|numeric|min:0',
            'tunj_fungsional' => 'nullable|numeric|min:0',
            'tunj_komunikasi' => 'nullable|numeric|min:0',
            'tunj_struktural' => 'nullable|numeric|min:0',
            'tunj_jobdesc' => 'nullable|numeric|min:0',
            'tunj_kendaraan' => 'nullable|numeric|min:0',
            'tunj_pendidikan' => 'nullable|numeric|min:0',
            'tunj_masakerja' => 'nullable|numeric|min:0',
            'tunj_insentif' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'tunj_jamsostek' => 'nullable|numeric|min:0',
            'pot_angsuran' => 'nullable|numeric|min:0',
            'pot_pph' => 'nullable|numeric|min:0',
            'pot_bpjs' => 'nullable|numeric|min:0',
            'bpjs_pegawai' => 'nullable|numeric|min:0',
            'status' => 'nullable|string|max:50',
            'notes' => 'nullable|string',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data gaji (Salary Group)');

        $gajiPokok = (float) ($validated['gaji_pokok'] ?? 0);
        $tunjangan = [
            $validated['tunj_fungsional'] ?? 0,
            $validated['tunj_komunikasi'] ?? 0,
            $validated['tunj_struktural'] ?? 0,
            $validated['tunj_jobdesc'] ?? 0,
            $validated['tunj_kendaraan'] ?? 0,
            $validated['tunj_pendidikan'] ?? 0,
            $validated['tunj_masakerja'] ?? 0,
            $validated['tunj_insentif'] ?? 0,
            $validated['tunj_makan'] ?? 0,
            $validated['tunj_pph'] ?? 0,
            $validated['tunj_jamsostek'] ?? 0,
        ];

        $totalBruto = $gajiPokok + array_sum($tunjangan);
        $potongan = [
            $validated['pot_angsuran'] ?? 0,
            $validated['pot_pph'] ?? 0,
            $validated['pot_bpjs'] ?? 0,
            $validated['bpjs_pegawai'] ?? 0,
        ];
        $totalPotongan = array_sum($potongan);

        $validated['total_bruto'] = round($totalBruto, 2);
        $validated['total_potongan'] = round($totalPotongan, 2);
        $validated['take_home_pay'] = round($totalBruto - $totalPotongan, 2);

        $salaryGroup = SalaryGroup::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Data gaji berhasil ditambahkan. Nilai default dari master jabatan telah diterapkan.',
            'data' => $salaryGroup->load('employee'),
        ], 201);
    }

    public function show(Request $request, SalaryGroup $salaryGroup): JsonResponse
    {
        $this->denyIfNotOwnData($request, $salaryGroup);
        return response()->json([
            'success' => true,
            'data' => $salaryGroup->load('employee'),
        ]);
    }

    public function update(Request $request, SalaryGroup $salaryGroup): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'gaji_pokok' => 'required|numeric|min:0',
            'tunj_fungsional' => 'nullable|numeric|min:0',
            'tunj_komunikasi' => 'nullable|numeric|min:0',
            'tunj_struktural' => 'nullable|numeric|min:0',
            'tunj_jobdesc' => 'nullable|numeric|min:0',
            'tunj_kendaraan' => 'nullable|numeric|min:0',
            'tunj_pendidikan' => 'nullable|numeric|min:0',
            'tunj_masakerja' => 'nullable|numeric|min:0',
            'tunj_insentif' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'tunj_jamsostek' => 'nullable|numeric|min:0',
            'pot_angsuran' => 'nullable|numeric|min:0',
            'pot_pph' => 'nullable|numeric|min:0',
            'pot_bpjs' => 'nullable|numeric|min:0',
            'bpjs_pegawai' => 'nullable|numeric|min:0',
            'status' => 'nullable|string|max:50',
            'notes' => 'nullable|string',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data gaji (Salary Group)');

        $gajiPokok = (float) ($validated['gaji_pokok'] ?? 0);
        $tunjangan = [
            $validated['tunj_fungsional'] ?? 0,
            $validated['tunj_komunikasi'] ?? 0,
            $validated['tunj_struktural'] ?? 0,
            $validated['tunj_jobdesc'] ?? 0,
            $validated['tunj_kendaraan'] ?? 0,
            $validated['tunj_pendidikan'] ?? 0,
            $validated['tunj_masakerja'] ?? 0,
            $validated['tunj_insentif'] ?? 0,
            $validated['tunj_makan'] ?? 0,
            $validated['tunj_pph'] ?? 0,
            $validated['tunj_jamsostek'] ?? 0,
        ];

        $totalBruto = $gajiPokok + array_sum($tunjangan);
        $potongan = [
            $validated['pot_angsuran'] ?? 0,
            $validated['pot_pph'] ?? 0,
            $validated['pot_bpjs'] ?? 0,
            $validated['bpjs_pegawai'] ?? 0,
        ];
        $totalPotongan = array_sum($potongan);

        $validated['total_bruto'] = round($totalBruto, 2);
        $validated['total_potongan'] = round($totalPotongan, 2);
        $validated['take_home_pay'] = round($totalBruto - $totalPotongan, 2);

        $salaryGroup->update($validated);

        return response()->json([
            'success' => true,
            'data' => $salaryGroup->load('employee'),
        ]);
    }

    public function destroy(SalaryGroup $salaryGroup): JsonResponse
    {
        $salaryGroup->delete();

        return response()->json([
            'success' => true,
            'message' => 'Salary group deleted successfully.',
        ]);
    }

    public function generateNextPeriod(Request $request): JsonResponse
    {
        $request->validate([
            'from_periode' => 'required|string|max:7',
        ]);

        $fromPeriode = $request->input('from_periode');
        $nextPeriode = $this->nextPeriode($fromPeriode);

        $records = SalaryGroup::where('periode', $fromPeriode)->get();

        if ($records->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Tidak ada data gaji di periode {$fromPeriode}.",
            ], 404);
        }

        $created = 0;
        $skipped = 0;

        foreach ($records as $record) {
            $exists = SalaryGroup::where('employee_id', $record->employee_id)
                ->where('periode', $nextPeriode)
                ->exists();

            if ($exists) {
                $skipped++;
                continue;
            }

            $newRecord = $record->replicate();
            $newRecord->periode = $nextPeriode;
            $newRecord->status = 'draft';
            $newRecord->notes = "Disalin dari {$fromPeriode}";
            $newRecord->verified_by = null;
            $newRecord->verified_at = null;
            $newRecord->approved_by = null;
            $newRecord->approved_at = null;
            $newRecord->save();
            $created++;
        }

        return response()->json([
            'success' => true,
            'message' => "Berhasil menyalin {$created} data gaji ke {$nextPeriode}" . ($skipped > 0 ? ", {$skipped} sudah ada (dilewati)." : "."),
            'data' => [
                'next_periode' => $nextPeriode,
                'created' => $created,
                'skipped' => $skipped,
            ],
        ]);
    }

    private function nextPeriode(string $periode): string
    {
        [$year, $month] = explode('-', $periode);
        $month = (int) $month + 1;
        if ($month > 12) {
            $month = 1;
            $year = (int) $year + 1;
        }
        return sprintf('%04d-%02d', $year, $month);
    }

    public function calculateAll(string $periode): JsonResponse
    {
        PeriodLockService::guard($periode, 'Perhitungan gaji (Salary Group)');

        $salaryGroups = SalaryGroup::where('periode', $periode)->get();
        $updated = 0;

        foreach ($salaryGroups as $sg) {
            $gajiPokok = (float) $sg->gaji_pokok;
            $tunjangan = [
                $sg->tunj_fungsional ?? 0,
                $sg->tunj_komunikasi ?? 0,
                $sg->tunj_struktural ?? 0,
                $sg->tunj_jobdesc ?? 0,
                $sg->tunj_kendaraan ?? 0,
                $sg->tunj_pendidikan ?? 0,
                $sg->tunj_masakerja ?? 0,
                $sg->tunj_insentif ?? 0,
                $sg->tunj_makan ?? 0,
                $sg->tunj_pph ?? 0,
                $sg->tunj_jamsostek ?? 0,
            ];
            $totalBruto = $gajiPokok + array_sum($tunjangan);

            $potongan = [
                $sg->pot_angsuran ?? 0,
                $sg->pot_pph ?? 0,
                $sg->pot_bpjs ?? 0,
                $sg->bpjs_pegawai ?? 0,
            ];
            $totalPotongan = array_sum($potongan);

            $sg->update([
                'total_bruto' => round($totalBruto, 2),
                'total_potongan' => round($totalPotongan, 2),
                'take_home_pay' => round($totalBruto - $totalPotongan, 2),
            ]);

            $updated++;
        }

        return response()->json([
            'success' => true,
            'message' => "Calculated {$updated} salary groups for periode {$periode}.",
        ]);
    }
}
