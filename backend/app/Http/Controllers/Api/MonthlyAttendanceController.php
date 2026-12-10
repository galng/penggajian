<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AbsensiInsentifSetting;
use App\Models\Employee;
use App\Models\MonthlyAttendance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class MonthlyAttendanceController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = MonthlyAttendance::with('employee');

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        $data = $query->paginate($request->per_page ?? 200);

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
            'jumlah_hadir' => 'required|integer|min:0',
            'jumlah_sakit' => 'nullable|integer|min:0',
            'jumlah_cuti' => 'nullable|integer|min:0',
            'jumlah_dinas' => 'nullable|integer|min:0',
            'jumlah_terlambat' => 'nullable|integer|min:0',
            'jumlah_tidak_absen_sore' => 'nullable|integer|min:0',
            'jumlah_lembur' => 'nullable|integer|min:0',
            'tunj_per_hari' => 'nullable|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data absensi bulanan');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Absensi + Insentif');

        $validated['jumlah_sakit'] = $validated['jumlah_sakit'] ?? 0;
        $validated['jumlah_cuti'] = $validated['jumlah_cuti'] ?? 0;
        $validated['jumlah_dinas'] = $validated['jumlah_dinas'] ?? 0;
        $validated['jumlah_terlambat'] = $validated['jumlah_terlambat'] ?? 0;
        $validated['jumlah_tidak_absen_sore'] = $validated['jumlah_tidak_absen_sore'] ?? 0;
        $validated['jumlah_lembur'] = $validated['jumlah_lembur'] ?? 0;

        $tunj = (float) ($validated['tunj_per_hari'] ?? 0);
        if ($tunj <= 0) {
            $employee = Employee::find($validated['employee_id']);
            $tunj = $employee ? $employee->getGradeTunjMakan() : (float) AbsensiInsentifSetting::values()['tunjangan_makan_per_hari'];
            $validated['tunj_per_hari'] = $tunj;
        }
        $hadir = (int) $validated['jumlah_hadir'];
        $dinas = (int) $validated['jumlah_dinas'];
        $tidakAbsenSore = (int) $validated['jumlah_tidak_absen_sore'];
        $sakit = (int) $validated['jumlah_sakit'];
        $cuti = (int) $validated['jumlah_cuti'];
        $terlambat = (int) $validated['jumlah_terlambat'];
        $lembur = (int) $validated['jumlah_lembur'];

        $hariKerja = $hadir + $dinas;
        $potonganPersen = (float) AbsensiInsentifSetting::values()['potongan_tidak_absen_sore_persen'];
        $potongan = $tidakAbsenSore * $tunj * ($potonganPersen / 100);
        $total = ($hariKerja * $tunj) - $potongan;

        $validated['total_diterima'] = max(0, round($total));

        $keterangan = [];
        if ($dinas > 0) $keterangan[] = "Perjalanan Dinas $dinas hari";
        if ($terlambat > 0) $keterangan[] = "Terlambat {$terlambat}x";
        if ($tidakAbsenSore > 0) $keterangan[] = "Tidak absen sore {$tidakAbsenSore}x";
        if ($sakit > 0) $keterangan[] = "Sakit $sakit hari";
        if ($cuti > 0) $keterangan[] = "Cuti $cuti hari";
        if ($lembur > 0) $keterangan[] = "Lembur $lembur kali";
        $validated['keterangan'] = count($keterangan) > 0 ? implode(', ', $keterangan) : '-';

        $record = MonthlyAttendance::updateOrCreate(
            ['employee_id' => $validated['employee_id'], 'periode' => $validated['periode']],
            $validated
        );

        return response()->json([
            'success' => true,
            'data' => $record->load('employee'),
        ], 201);
    }

    public function show(Request $request, MonthlyAttendance $monthlyAttendance): JsonResponse
    {
        $this->denyIfNotOwnData($request, $monthlyAttendance);
        return response()->json([
            'success' => true,
            'data' => $monthlyAttendance->load('employee'),
        ]);
    }

    public function update(Request $request, MonthlyAttendance $monthlyAttendance): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'jumlah_hadir' => 'required|integer|min:0',
            'jumlah_sakit' => 'nullable|integer|min:0',
            'jumlah_cuti' => 'nullable|integer|min:0',
            'jumlah_dinas' => 'nullable|integer|min:0',
            'jumlah_terlambat' => 'nullable|integer|min:0',
            'jumlah_tidak_absen_sore' => 'nullable|integer|min:0',
            'jumlah_lembur' => 'nullable|integer|min:0',
            'tunj_per_hari' => 'nullable|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data absensi bulanan');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'Absensi + Insentif');

        $validated['jumlah_sakit'] = $validated['jumlah_sakit'] ?? 0;
        $validated['jumlah_cuti'] = $validated['jumlah_cuti'] ?? 0;
        $validated['jumlah_dinas'] = $validated['jumlah_dinas'] ?? 0;
        $validated['jumlah_terlambat'] = $validated['jumlah_terlambat'] ?? 0;
        $validated['jumlah_tidak_absen_sore'] = $validated['jumlah_tidak_absen_sore'] ?? 0;
        $validated['jumlah_lembur'] = $validated['jumlah_lembur'] ?? 0;

        $tunj = (float) ($validated['tunj_per_hari'] ?? 0);
        if ($tunj <= 0) {
            $employee = Employee::find($validated['employee_id']);
            $tunj = $employee ? $employee->getGradeTunjMakan() : (float) AbsensiInsentifSetting::values()['tunjangan_makan_per_hari'];
            $validated['tunj_per_hari'] = $tunj;
        }
        $hadir = (int) $validated['jumlah_hadir'];
        $dinas = (int) $validated['jumlah_dinas'];
        $tidakAbsenSore = (int) $validated['jumlah_tidak_absen_sore'];
        $sakit = (int) $validated['jumlah_sakit'];
        $cuti = (int) $validated['jumlah_cuti'];
        $terlambat = (int) $validated['jumlah_terlambat'];
        $lembur = (int) $validated['jumlah_lembur'];

        $hariKerja = $hadir + $dinas;
        $potonganPersen = (float) AbsensiInsentifSetting::values()['potongan_tidak_absen_sore_persen'];
        $potongan = $tidakAbsenSore * $tunj * ($potonganPersen / 100);
        $total = ($hariKerja * $tunj) - $potongan;

        $validated['total_diterima'] = max(0, round($total));

        $keterangan = [];
        if ($dinas > 0) $keterangan[] = "Perjalanan Dinas $dinas hari";
        if ($terlambat > 0) $keterangan[] = "Terlambat {$terlambat}x";
        if ($tidakAbsenSore > 0) $keterangan[] = "Tidak absen sore {$tidakAbsenSore}x";
        if ($sakit > 0) $keterangan[] = "Sakit $sakit hari";
        if ($cuti > 0) $keterangan[] = "Cuti $cuti hari";
        if ($lembur > 0) $keterangan[] = "Lembur $lembur kali";
        $validated['keterangan'] = count($keterangan) > 0 ? implode(', ', $keterangan) : '-';

        $monthlyAttendance->update($validated);

        return response()->json([
            'success' => true,
            'data' => $monthlyAttendance->fresh()->load('employee'),
        ]);
    }

    public function generateNextPeriod(Request $request): JsonResponse
    {
        $request->validate([
            'from_periode' => 'required|string|max:7',
        ]);

        $fromPeriode = $request->input('from_periode');
        $nextPeriode = $this->nextPeriode($fromPeriode);

        $records = MonthlyAttendance::where('periode', $fromPeriode)->get();

        if ($records->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Tidak ada data absensi di periode {$fromPeriode}.",
            ], 404);
        }

        $created = 0;
        $skipped = 0;

        foreach ($records as $record) {
            $exists = MonthlyAttendance::where('employee_id', $record->employee_id)
                ->where('periode', $nextPeriode)
                ->exists();

            if ($exists) {
                $skipped++;
                continue;
            }

            $newRecord = $record->replicate();
            $newRecord->periode = $nextPeriode;
            $newRecord->jumlah_hadir = 0;
            $newRecord->jumlah_sakit = 0;
            $newRecord->jumlah_cuti = 0;
            $newRecord->jumlah_dinas = 0;
            $newRecord->jumlah_terlambat = 0;
            $newRecord->jumlah_tidak_absen_sore = 0;
            $newRecord->jumlah_lembur = 0;
            $newRecord->total_diterima = 0;
            $newRecord->keterangan = '-';
            $newRecord->verified_by = null;
            $newRecord->verified_at = null;
            $newRecord->approved_by = null;
            $newRecord->approved_at = null;
            $newRecord->save();
            $created++;
        }

        return response()->json([
            'success' => true,
            'message' => "Berhasil menyiapkan {$created} absensi untuk {$nextPeriode}" . ($skipped > 0 ? ", {$skipped} sudah ada (dilewati)." : "."),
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

    public function destroy(MonthlyAttendance $monthlyAttendance): JsonResponse
    {
        $monthlyAttendance->delete();

        return response()->json([
            'success' => true,
            'message' => 'Monthly attendance deleted successfully.',
        ]);
    }
}
