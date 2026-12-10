<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\SalaryGroup;
use App\Models\Setting;
use App\Models\Thr;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ThrController extends Controller
{
    public function settings(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->getSettings(),
        ]);
    }

    public function saveSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'thr_pengali' => 'required|numeric|min:0|max:24',
            'thr_proporsional' => 'required|in:0,1',
            'thr_batas_bulan' => 'required|integer|min:1|max:36',
        ]);

        foreach ($validated as $key => $value) {
            Setting::updateOrCreate(['key' => $key], ['value' => (string) $value]);
        }

        return response()->json([
            'success' => true,
            'data' => $this->getSettings(),
            'message' => 'Pengaturan THR berhasil disimpan.',
        ]);
    }

    public function calculate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'periode' => 'required|string|max:7',
        ]);

        $periode = $validated['periode'];
        PeriodLockService::guard($periode, 'Hitung otomatis THR');

        $groups = SalaryGroup::where('periode', $periode)
            ->with('employee.user', 'employee')
            ->get();

        if ($groups->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Tidak ada data gaji (Salary Group) untuk periode {$periode}. Input data gaji terlebih dahulu.",
            ], 404);
        }

        $created = 0;
        $updated = 0;
        $skipped = 0;
        $noGaji = 0;
        $details = [];

        foreach ($groups as $group) {
            $employee = $group->employee;

            if (!$employee || (int) $employee->is_active === 0) {
                $skipped++;
                continue;
            }

            $formula = $this->hitungFormulaThr($employee, (float) $group->total_bruto, $periode);
            $gajiBruto = $formula['gajiBruto'];
            $masaKerja = $formula['masaKerja'];
            $pengali = $formula['pengali'];
            $ratio = $formula['ratio'];
            $jumlah = $formula['jumlah'];

            if ($gajiBruto <= 0) {
                $noGaji++;
                $skipped++;
                continue;
            }

            $nama = $employee->user?->name ?? $employee->nik ?? "ID #{$employee->id}";

            $existing = Thr::where('employee_id', $employee->id)
                ->where('periode', $periode)
                ->first();

            if ($existing && $existing->status === 'dibayar') {
                $skipped++;
                $details[] = [
                    'employee_id' => $employee->id,
                    'nama' => $nama,
                    'masa_kerja' => $masaKerja,
                    'gaji_bruto' => round($gajiBruto, 2),
                    'pengali' => $pengali,
                    'ratio' => $ratio,
                    'jumlah' => (float) $existing->jumlah,
                    'status' => 'already_paid',
                ];
                continue;
            }

            $hadExisting = (bool) $existing;

            Thr::updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                [
                    'jumlah' => $jumlah,
                    'keterangan' => "Otomatis: masa kerja {$masaKerja} bulan, gaji bruto " . number_format($gajiBruto, 0, ',', '.') . ", pengali {$pengali}x, rasio " . rtrim(rtrim(number_format($ratio, 4), '0'), '.'),
                    'status' => $existing?->status ?? 'pending',
                    'created_by' => $request->user()?->id,
                    'verified_by' => null,
                    'verified_at' => null,
                ]
            );

            if ($hadExisting) {
                $updated++;
            } else {
                $created++;
            }

            $details[] = [
                'employee_id' => $employee->id,
                'nama' => $nama,
                'masa_kerja' => $masaKerja,
                'gaji_bruto' => round($gajiBruto, 2),
                'pengali' => $pengali,
                'ratio' => $ratio,
                'jumlah' => $jumlah,
                'status' => $hadExisting ? 'updated' : 'created',
            ];
        }

        return response()->json([
            'success' => true,
            'message' => "Perhitungan THR selesai: {$created} dibuat, {$updated} diperbarui, {$skipped} dilewati" . ($noGaji > 0 ? " (termasuk {$noGaji} tanpa gaji)." : '.'),
            'data' => [
                'periode' => $periode,
                'created' => $created,
                'updated' => $updated,
                'skipped' => $skipped,
                'no_gaji' => $noGaji,
                'details' => $details,
            ],
        ]);
    }

    public function preview(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
        ]);

        $employee = Employee::findOrFail($validated['employee_id']);
        $periode = $validated['periode'];

        $group = SalaryGroup::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        $gajiBruto = $group
            ? (float) $group->total_bruto
            : $this->estimasiGajiBruto($employee);

        $formula = $this->hitungFormulaThr($employee, $gajiBruto, $periode);

        return response()->json([
            'success' => true,
            'data' => [
                'employee_id' => $employee->id,
                'nama' => $employee->user?->name ?? $employee->nik ?? "ID #{$employee->id}",
                'gaji_bruto' => round($formula['gajiBruto'], 2),
                'masa_kerja' => $formula['masaKerja'],
                'pengali' => $formula['pengali'],
                'ratio' => $formula['ratio'],
                'batas_bulan' => $formula['batasBulan'],
                'proporsional' => $formula['proporsional'],
                'jumlah' => $formula['jumlah'],
                'sumber' => $group ? 'salary_group' : 'estimasi',
            ],
        ]);
    }

    public function slip(Thr $thr): JsonResponse
    {
        if ($thr->status !== 'dibayar') {
            return response()->json([
                'success' => false,
                'message' => 'Slip THR hanya dapat dilihat setelah status dibayar.',
            ], 422);
        }

        $thr->load('employee.user', 'creator', 'verifier');

        $employee = $thr->employee;
        $periode = $thr->periode;

        $salaryGroup = $employee
            ? SalaryGroup::where('employee_id', $employee->id)
                ->where('periode', $periode)
                ->first()
            : null;

        $gajiBruto = $salaryGroup
            ? (float) $salaryGroup->total_bruto
            : ($employee ? $this->estimasiGajiBruto($employee) : 0.0);

        $formula = $employee
            ? $this->hitungFormulaThr($employee, $gajiBruto, $periode)
            : [];

        $data = $thr->toArray();
        $data['employee'] = $employee
            ? array_merge($employee->toArray(), [
                'nama' => $employee->user?->name ?? $employee->nik,
            ])
            : null;
        $data['formula'] = $formula;

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Thr::with('employee.user');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        if ($status = $request->status) {
            $query->where('status', $status);
        }

        $data = $query->orderBy('created_at', 'desc')->paginate($request->per_page ?? 50);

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
            'jumlah' => 'required|numeric|min:0',
            'tanggal_bayar' => 'nullable|date',
            'status' => 'nullable|in:pending,dibayar,dibatalkan',
            'keterangan' => 'nullable|string|max:500',
        ]);

        PeriodLockService::guard($validated['periode'], 'Data THR');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'THR');

        $validated['status'] ??= 'pending';
        $validated['created_by'] = $request->user()?->id;

        $thr = Thr::create($validated);

        return response()->json([
            'success' => true,
            'data' => $thr->load('employee.user'),
        ], 201);
    }

    public function show(Thr $thr): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $thr->load('employee.user', 'creator', 'verifier'),
        ]);
    }

    public function update(Request $request, Thr $thr): JsonResponse
    {
        $validated = $request->validate([
            'jumlah' => 'sometimes|numeric|min:0',
            'tanggal_bayar' => 'nullable|date',
            'status' => 'nullable|in:pending,dibayar,dibatalkan',
            'keterangan' => 'nullable|string|max:500',
        ]);

        PeriodLockService::guard($thr->periode, 'Data THR');

        SalaryCompletenessService::assertSalaryGroup((int) $thr->employee_id, $thr->periode, 'THR');

        if ($request->has('status') && $request->status === 'dibayar') {
            $validated['verified_by'] = $request->user()?->id;
            $validated['verified_at'] = now();
        }

        $thr->update($validated);

        return response()->json([
            'success' => true,
            'data' => $thr->fresh()->load('employee.user'),
        ]);
    }

    public function destroy(Thr $thr): JsonResponse
    {
        $thr->delete();

        return response()->json([
            'success' => true,
            'message' => 'THR berhasil dihapus.',
        ]);
    }

    public function generateNextPeriod(Request $request): JsonResponse
    {
        $request->validate([
            'from_periode' => 'required|string|max:7',
        ]);

        $fromPeriode = $request->input('from_periode');
        $nextPeriode = $this->nextPeriode($fromPeriode);

        $records = Thr::where('periode', $fromPeriode)->get();

        if ($records->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Tidak ada data THR di periode {$fromPeriode}.",
            ], 404);
        }

        $created = 0;
        $skipped = 0;

        foreach ($records as $record) {
            $exists = Thr::where('employee_id', $record->employee_id)
                ->where('periode', $nextPeriode)
                ->exists();

            if ($exists) {
                $skipped++;
                continue;
            }

            $newRecord = $record->replicate();
            $newRecord->periode = $nextPeriode;
            $newRecord->created_by = $request->user()?->id;
            $newRecord->verified_by = null;
            $newRecord->verified_at = null;
            $newRecord->status = 'pending';
            $newRecord->save();
            $created++;
        }

        return response()->json([
            'success' => true,
            'message' => "Berhasil menyalin {$created} data THR ke {$nextPeriode}" . ($skipped > 0 ? ", {$skipped} sudah ada (dilewati)." : "."),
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

    private function getSettings(): array
    {
        $values = Setting::whereIn('key', ['thr_pengali', 'thr_proporsional', 'thr_batas_bulan'])
            ->pluck('value', 'key');

        return [
            'thr_pengali' => (float) ($values['thr_pengali'] ?? 1.5),
            'thr_proporsional' => (int) ($values['thr_proporsional'] ?? 1),
            'thr_batas_bulan' => (int) ($values['thr_batas_bulan'] ?? 12),
        ];
    }

    private function hitungFormulaThr(Employee $employee, float $gajiBruto, string $periode): array
    {
        $s = $this->getSettings();
        $pengali = (float) $s['thr_pengali'];
        $proporsional = (int) $s['thr_proporsional'] === 1;
        $batasBulan = (int) $s['thr_batas_bulan'];

        [$year, $month] = explode('-', $periode);
        $endOfPeriode = Carbon::create((int) $year, (int) $month, 1)->endOfMonth();

        $masaKerja = $this->hitungMasaKerjaBulan($employee, $endOfPeriode);

        $ratio = ($proporsional && $masaKerja < $batasBulan)
            ? round($masaKerja / max(1, $batasBulan), 4)
            : 1.0;

        $jumlah = round($gajiBruto * $pengali * $ratio, 2);

        return compact('pengali', 'proporsional', 'batasBulan', 'masaKerja', 'gajiBruto', 'ratio', 'jumlah');
    }

    private function estimasiGajiBruto(Employee $employee): float
    {
        $bruto = (float) $employee->getGradeGajiPokok();

        if ($employee->jobPosition) {
            $p = $employee->jobPosition;
            $bruto += (float) $p->tunj_fungsional
                + (float) $p->tunj_komunikasi
                + (float) $p->tunj_struktural
                + (float) $p->tunj_jobdesc
                + (float) $p->tunj_kendaraan
                + (float) $p->tunj_pendidikan
                + (float) $p->tunj_masakerja
                + (float) $p->tunj_insentif
                + (float) $p->tunj_makan;
        }

        return $bruto;
    }

    private function hitungMasaKerjaBulan(Employee $employee, Carbon $endOfPeriode): int
    {
        $joinDate = $employee->join_date ? Carbon::parse($employee->join_date) : null;

        if (!$joinDate && $employee->pkwt_mulai) {
            $joinDate = Carbon::parse($employee->pkwt_mulai);
        }
        if (!$joinDate && $employee->tanggal_pkwt) {
            $joinDate = Carbon::parse($employee->tanggal_pkwt);
        }
        if (!$joinDate && $employee->training_mulai) {
            $joinDate = Carbon::parse($employee->training_mulai);
        }

        if (!$joinDate || $joinDate->greaterThan($endOfPeriode)) {
            return 0;
        }

        $months = ($endOfPeriode->year - $joinDate->year) * 12
            + ($endOfPeriode->month - $joinDate->month);

        if ($endOfPeriode->day < $joinDate->day) {
            $months = $months - 1;
        }

        return max(0, $months);
    }
}
