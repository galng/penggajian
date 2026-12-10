<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Incentive;
use App\Models\Loan;
use App\Models\MonthlyAttendance;
use App\Models\Overtime;
use App\Models\AuditLog;
use App\Models\Payroll;
use App\Models\PPH21Calculation;
use App\Models\BpjsCalculation;
use App\Models\ProductivityIncentive;
use App\Models\InsentifTambahan;
use App\Models\SalaryGroup;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class PayrollController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = Payroll::with('employee.user');

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        $data = $query->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function show(Request $request, Payroll $payroll): JsonResponse
    {
        $this->denyIfNotOwnData($request, $payroll);
        return response()->json([
            'success' => true,
            'data' => $payroll->load('employee'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->generate($request);
    }

    public function update(Request $request, Payroll $payroll): JsonResponse
    {
        $validated = $request->validate([
            'notes' => 'nullable|string',
        ]);

        $old = $payroll->toArray();
        $payroll->update($validated);

        AuditLog::log('PAYROLL_UPDATE', "Update notes payroll #{$payroll->id} periode {$payroll->periode}", $payroll, $old, $payroll->toArray());

        return response()->json([
            'success' => true,
            'data' => $payroll->load('employee'),
        ]);
    }

    public function destroy(Payroll $payroll): JsonResponse
    {
        if (!in_array($payroll->status, ['draft', 'verified'])) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya payroll draft atau verified yang bisa dihapus.',
            ], 422);
        }

        $old = $payroll->toArray();
        AuditLog::log('PAYROLL_DELETE', "Hapus payroll #{$payroll->id} periode {$payroll->periode} karyawan #{$payroll->employee_id}", $payroll, $old, null);
        $payroll->delete();

        return response()->json([
            'success' => true,
            'message' => 'Payroll deleted successfully.',
        ]);
    }

    public function generateAll(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'periode' => 'required|string|max:7',
            'employee_ids' => 'nullable|array',
            'employee_ids.*' => 'exists:employees,id',
        ]);

        $periode = $validated['periode'];
        PeriodLockService::guard($periode, 'Generate payroll');

        $employees = Employee::when($request->employee_ids, fn($q) => $q->whereIn('id', $validated['employee_ids']))
            ->get();

        $created = [];
        $incomplete = [];
        foreach ($employees as $employee) {
            $existing = Payroll::where('employee_id', $employee->id)
                ->where('periode', $periode)
                ->first();

            if ($existing) {
                $created[] = $existing->load('employee.user');
                continue;
            }

            $cloneReq = new Request([
                'employee_id' => $employee->id,
                'periode' => $periode,
            ]);

            $result = $this->generate($cloneReq);

            if ($result->getStatusCode() === 200) {
                $created[] = $result->getData()->data;
            } else {
                $incomplete[] = $employee->load('employee.user');
            }
        }

        AuditLog::log('PAYROLL_GENERATE_BULK', "Generate bulk {$periode}: " . count($created) . " slip berhasil" . (count($incomplete) ? ", " . count($incomplete) . " dilewati (modul belum lengkap)" : ""));

        $message = count($created) . ' slip gaji berhasil dibuat.';
        if (count($incomplete) > 0) {
            $namaIncomplete = collect($incomplete)
                ->take(5)
                ->map(fn ($e) => $e->user?->name ?? "#{$e->id}")
                ->implode(', ');
            $message .= ' ' . count($incomplete) . ' pegawai dilewati karena data modul belum lengkap: ' . $namaIncomplete
                . (count($incomplete) > 5 ? ', dan lainnya.' : '.');
        }

        return response()->json([
            'success' => true,
            'data' => $created,
            'message' => $message,
        ]);
    }

    public function publishAll(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'periode' => 'required|string|max:7',
            'employee_ids' => 'nullable|array',
            'employee_ids.*' => 'exists:employees,id',
        ]);

        $periode = $validated['periode'];

        $query = Payroll::where('periode', $periode)
            ->where('status', 'approved');

        if ($request->employee_ids) {
            $query->whereIn('employee_id', $validated['employee_ids']);
        }

        $payrolls = $query->get();

        // Check PPH21 is approved for each payroll before bulk pay
        $blocked = [];
        foreach ($payrolls as $payroll) {
            $pph21 = PPH21Calculation::where('employee_id', $payroll->employee_id)
                ->where('periode', $periode)
                ->first();
            if (!$pph21 || !$pph21->approved_by) {
                $empName = $payroll->employee?->user?->name ?? "ID #{$payroll->employee_id}";
                $blocked[] = $empName;
            }
        }

        if (!empty($blocked)) {
            return response()->json([
                'success' => false,
                'message' => 'PPh 21 (Pajak) harus disetujui terlebih dahulu sebelum dibayarkan untuk: ' . implode(', ', array_slice($blocked, 0, 10)) . (count($blocked) > 10 ? ', dan ' . (count($blocked) - 10) . ' lainnya.' : '.'),
                'blocked_employees' => $blocked,
            ], 422);
        }

        $user = $request->user();
        $now = now();
        $updated = Payroll::whereIn('id', $payrolls->pluck('id'))->update([
            'status' => 'paid',
            'paid_by' => $user->id,
            'paid_at' => $now,
        ]);

        AuditLog::log('PAYROLL_BULK_PAY', "Bayar bulk {$periode}: {$updated} slip gaji", null, null, [
            'periode' => $periode,
            'jumlah' => $updated,
            'paid_by' => $user->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => $updated . ' slip gaji berhasil dibayarkan.',
        ]);
    }

    public function syncStatus(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'periode' => 'required|string|max:7',
        ]);

        $periode = $validated['periode'];

        $payrolls = Payroll::where('periode', $periode)->get();
        $total = $payrolls->count();
        $updated = 0;
        $details = [];

        foreach ($payrolls as $payroll) {
            $salaryGroup = SalaryGroup::where('employee_id', $payroll->employee_id)
                ->where('periode', $periode)
                ->first();

            $target = $this->resolveStatus(
                $salaryGroup?->status ?? 'draft',
                $payroll->status
            );

            if ($target === $payroll->status) {
                continue;
            }

            $fields = ['status' => $target];
            if ($salaryGroup) {
                if (in_array($target, ['verified', 'approved', 'paid'])) {
                    $fields['verified_by'] = $salaryGroup->verified_by;
                    $fields['verified_at'] = $salaryGroup->verified_at;
                }
                if (in_array($target, ['approved', 'paid'])) {
                    $fields['approved_by'] = $salaryGroup->approved_by;
                    $fields['approved_at'] = $salaryGroup->approved_at;
                }
            }

            $oldStatus = $payroll->status;
            $payroll->update($fields);
            $updated++;

            AuditLog::log('PAYROLL_SYNC_STATUS', "Sinkron status payroll #{$payroll->id} periode {$periode} karyawan #{$payroll->employee_id}: {$oldStatus} -> {$target}", $payroll, null, $payroll->fresh()->toArray());

            $details[] = [
                'employee_id' => $payroll->employee_id,
                'old_status' => $oldStatus,
                'new_status' => $target,
            ];
        }

        return response()->json([
            'success' => true,
            'message' => "Sinkronisasi status selesai: {$updated} dari {$total} slip diperbarui.",
            'data' => [
                'periode' => $periode,
                'total' => $total,
                'updated' => $updated,
                'details' => $details,
            ],
        ]);
    }

    public function generate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'notes' => 'nullable|string',
        ]);

        $employeeId = $validated['employee_id'];
        $periode = $validated['periode'];

        PeriodLockService::guard($periode, 'Generate payroll');

        $existingPayroll = Payroll::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->first();

        if ($existingPayroll && in_array($existingPayroll->status, ['approved', 'paid'])) {
            return response()->json([
                'success' => false,
                'message' => "Payroll periode {$periode} sudah berstatus {$existingPayroll->status}. Payroll yang sudah disetujui/dibayar tidak dapat di-generate ulang agar datanya tidak berubah.",
            ], 422);
        }

        $employee = Employee::findOrFail($employeeId);

        $salaryGroup = SalaryGroup::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->first();

        if (!$salaryGroup) {
            return response()->json([
                'success' => false,
                'message' => 'Data komponen gaji (Salary Group) belum tersedia untuk periode ini. Silakan input gaji terlebih dahulu.',
            ], 422);
        }

        $completeness = SalaryCompletenessService::check((int) $employeeId, $periode);

        if (!$completeness['terisi']) {
            $kurang = implode(', ', $completeness['kurang'] ?: ['Data modul']);
            return response()->json([
                'success' => false,
                'message' => 'Slip gaji tidak dapat dibuat karena data modul belum lengkap untuk periode ini: ' . $kurang . '. Lengkapi modul wajib (PPh 21, BPJS, Absensi + Insentif, Detail Lembur) terlebih dahulu.',
                'data' => ['kelengkapan' => $completeness],
            ], 422);
        }

        $pph21 = PPH21Calculation::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->first();

        $bpjs = BpjsCalculation::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->first();

        [$year, $month] = explode('-', $periode);
        $attendances = Attendance::where('employee_id', $employeeId)
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->get();

        $monthlyAttendance = MonthlyAttendance::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->first();

        if ($monthlyAttendance) {
            $totalTunjanganMakan = $monthlyAttendance->total_meal_allowance ?? 0;
            $totalTransport = $monthlyAttendance->total_transport ?? 0;
        } else {
            $totalTunjanganMakan = $attendances->sum('meal_allowance_amount');
            $totalTransport = $attendances->sum('transport_allowance');
        }

        $incentives = Incentive::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->get();

        $insentifTambahan = InsentifTambahan::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->get();

        $overtimes = Overtime::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->get();

        $loans = Loan::where('employee_id', $employeeId)
            ->where('status', 'active')
            ->get();

        $angsuranQardhul = $loans->where('jenis_pinjaman', 'qardhul_hasan')->sum('angsuran_perbulan');
        $angsuranReguler = $loans->where('jenis_pinjaman', '!=', 'qardhul_hasan')->sum('angsuran_perbulan');
        $totalAngsuran = $loans->sum('angsuran_perbulan');

        $gajiPokok = $salaryGroup?->gaji_pokok ?? 0;

        $productivityIncentives = ProductivityIncentive::where('employee_id', $employeeId)
            ->where('periode', $periode)
            ->get();

        $bonusMakanAmount = $overtimes->sum('bonus_makan_amount');
        $lemburAmount = $overtimes->sum('total_lembur_perusahaan');
        $totalLembur = $lemburAmount + $bonusMakanAmount;

        $detailTunjangan = [
            'tunj_fungsional' => $salaryGroup?->tunj_fungsional ?? 0,
            'tunj_komunikasi' => $salaryGroup?->tunj_komunikasi ?? 0,
            'tunj_struktural' => $salaryGroup?->tunj_struktural ?? 0,
            'tunj_jobdesc' => $salaryGroup?->tunj_jobdesc ?? 0,
            'tunj_kendaraan' => $salaryGroup?->tunj_kendaraan ?? 0,
            'tunj_pendidikan' => $salaryGroup?->tunj_pendidikan ?? 0,
            'tunj_masakerja' => $salaryGroup?->tunj_masakerja ?? 0,
            'tunj_insentif' => $salaryGroup?->tunj_insentif ?? 0,
            'tunj_makan' => $salaryGroup?->tunj_makan ?? 0,
            'tunj_pph' => $salaryGroup?->tunj_pph ?? 0,
            'tunj_jamsostek' => $salaryGroup?->tunj_jamsostek ?? 0,
        ];

        $detailPendapatan = array_merge(
            ['gaji_pokok' => $gajiPokok],
            $detailTunjangan,
            [
                'total_bruto' => $salaryGroup?->total_bruto ?? 0,
                'tunj_makan_absensi' => $totalTunjanganMakan,
                'transport_absensi' => $totalTransport,
                'insentif_produktivitas' => $productivityIncentives->sum('nilai_insentif'),
                'insentif_deposito' => $incentives->sum('insentif_diterima'),
                'insentif_tambahan' => $insentifTambahan->sum('jumlah'),
                'lembur' => $lemburAmount,
                'bonus_makan_lembur' => $bonusMakanAmount,
            ]
        );

        $detailPotongan = [
            'pot_angsuran' => $salaryGroup?->pot_angsuran ?? 0,
            'pot_pph' => $salaryGroup?->pot_pph ?? 0,
            'pot_bpjs' => $salaryGroup?->pot_bpjs ?? 0,
            'bpjs_pegawai' => $salaryGroup?->bpjs_pegawai ?? 0,
            'pph_perbulan' => $pph21?->pph_perbulan ?? 0,
            'angsuran_pinjaman' => $totalAngsuran,
            'angsuran_reguler' => $angsuranReguler,
            'angsuran_qardhul' => $angsuranQardhul,
            'total_potongan' => $salaryGroup?->total_potongan ?? 0,
        ];

        if ($pph21) {
            $detailPotongan['pph_lapisan_1'] = $pph21->pph_lapisan_1;
            $detailPotongan['pph_lapisan_2'] = $pph21->pph_lapisan_2;
            $detailPotongan['pph_lapisan_3'] = $pph21->pph_lapisan_3;
            $detailPotongan['pph_lapisan_4'] = $pph21->pph_lapisan_4;
            $detailPotongan['total_pph_terutang'] = $pph21->total_pph_terutang;
        }

        if ($bpjs) {
            $detailPotongan['jht_pegawai'] = $bpjs->jht_pegawai;
            $detailPotongan['jp_pegawai'] = $bpjs->jp_pegawai;
            $detailPotongan['bpjs_perusahaan'] = [
                'jht' => $bpjs->jht_perusahaan,
                'jkk_jkm' => $bpjs->jkk_jkm_perusahaan,
                'jp' => $bpjs->jp_perusahaan,
                'jpk' => $bpjs->jpk_perusahaan,
            ];
        }

        $totalPendapatan = ($detailPendapatan['total_bruto'] ?? 0)
            + $detailPendapatan['tunj_makan_absensi']
            + $detailPendapatan['transport_absensi']
            + $detailPendapatan['insentif_produktivitas']
            + $detailPendapatan['insentif_deposito']
            + $detailPendapatan['insentif_tambahan']
            + $detailPendapatan['lembur']
            + $detailPendapatan['bonus_makan_lembur'];

        $totalPotongan = $detailPotongan['angsuran_qardhul']
            + $detailPotongan['pph_perbulan']
            + ($detailPotongan['jht_pegawai'] ?? 0)
            + ($detailPotongan['jp_pegawai'] ?? 0);

        $gajiBersih = $totalPendapatan - $totalPotongan;

        $status = $this->resolveStatus(
            $salaryGroup->status ?? 'draft',
            $existingPayroll?->status ?? 'draft'
        );

        $payrollData = [
            'employee_id' => $employeeId,
            'periode' => $periode,
            'detail_pendapatan' => $detailPendapatan,
            'detail_potongan' => $detailPotongan,
            'total_pendapatan' => round($totalPendapatan, 2),
            'total_potongan' => round($totalPotongan, 2),
            'gaji_bersih' => round($gajiBersih, 2),
            'status' => $status,
            'uuid' => (string) Str::uuid(),
            'notes' => $validated['notes'] ?? null,
        ];

        if ($status !== 'draft') {
            if (in_array($status, ['verified', 'approved', 'paid'])) {
                if ($salaryGroup->verified_by) {
                    $payrollData['verified_by'] = $salaryGroup->verified_by;
                }
                if ($salaryGroup->verified_at) {
                    $payrollData['verified_at'] = $salaryGroup->verified_at;
                }
            }
            if (in_array($status, ['approved', 'paid'])) {
                if ($salaryGroup->approved_by) {
                    $payrollData['approved_by'] = $salaryGroup->approved_by;
                }
                if ($salaryGroup->approved_at) {
                    $payrollData['approved_at'] = $salaryGroup->approved_at;
                }
            }
        }

        $payroll = Payroll::updateOrCreate(
            ['employee_id' => $employeeId, 'periode' => $periode],
            $payrollData
        );

        AuditLog::log('PAYROLL_GENERATE', "Generate payroll #{$payroll->id} periode {$periode} karyawan #{$employeeId}", $payroll, null, $payroll->toArray());

        return response()->json([
            'success' => true,
            'data' => $payroll->load('employee'),
        ], 201);
    }

    public function slip(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
        ]);

        $payroll = Payroll::where('employee_id', $validated['employee_id'])
            ->where('periode', $validated['periode'])
            ->with('employee')
            ->first();

        if (!$payroll) {
            return response()->json([
                'success' => false,
                'message' => 'Slip gaji belum tersedia. Generate terlebih dahulu.',
            ], 404);
        }

        $employee = $payroll->employee;

        $salaryGroup = SalaryGroup::where('employee_id', $employee->id)
            ->where('periode', $validated['periode'])
            ->first();

        $pph21 = PPH21Calculation::where('employee_id', $employee->id)
            ->where('periode', $validated['periode'])
            ->first();

        $bpjs = BpjsCalculation::where('employee_id', $employee->id)
            ->where('periode', $validated['periode'])
            ->first();

        $slipData = $payroll->toArray();
        $slipData['employee'] = array_merge($employee->toArray(), [
            'nama' => $employee->user?->name ?? $employee->nik,
        ]);
        $slipData['salary_group'] = $salaryGroup;
        $slipData['pph21'] = $pph21;
        $slipData['bpjs'] = $bpjs;

        return response()->json([
            'success' => true,
            'data' => $slipData,
        ]);
    }

    public function slipPdf(Request $request)
    {
        // Support token via query param for mobile download via Linking.openURL
        if (!$request->bearerToken() && $request->token) {
            $token = PersonalAccessToken::findToken($request->token);
            if ($token) {
                $user = $token->tokenable;
                $request->setUserResolver(fn() => $user);
            }
        }

        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
        ]);

        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated.'], 401);
        }
        if ($user->role === 'pegawai') {
            $empId = $user->employee?->id;
            if (!$empId || (int)$empId !== (int)$validated['employee_id']) {
                return response()->json([
                    'success' => false,
                    'message' => 'Anda tidak memiliki akses ke data ini.',
                ], 403);
            }
        }

        $payroll = Payroll::where('employee_id', $validated['employee_id'])
            ->where('periode', $validated['periode'])
            ->with('employee.user')
            ->first();

        if (!$payroll) {
            return response()->json([
                'success' => false,
                'message' => 'Slip gaji belum tersedia.',
            ], 404);
        }

        $employee = $payroll->employee;
        $pendapatan = $payroll->detail_pendapatan ?? [];
        $potongan = $payroll->detail_potongan ?? [];

        $LABEL_MAP = [
            'gaji_pokok' => 'Gaji Pokok',
            'tunj_fungsional' => 'Tunj. Fungsional',
            'tunj_komunikasi' => 'Tunj. Komunikasi',
            'tunj_struktural' => 'Tunj. Struktural',
            'tunj_jobdesc' => 'Tunj. Job Desc',
            'tunj_kendaraan' => 'Tunj. Kendaraan',
            'tunj_pendidikan' => 'Tunj. Pendidikan',
            'tunj_masakerja' => 'Tunj. Masa Kerja',
            'tunj_insentif' => 'Tunj. Insentif',
            'tunj_makan' => 'Tunj. Makan',
            'tunj_pph' => 'Tunj. PPh',
            'tunj_jamsostek' => 'Tunj. Jamsostek',
            'total_bruto' => 'Total Bruto',
            'tunj_makan_absensi' => 'Tunj. Makan Absensi',
            'transport_absensi' => 'Tunj. Transport',
            'insentif_produktivitas' => 'Insentif Produktivitas',
            'insentif_deposito' => 'Insentif Deposito',
            'insentif_tambahan' => 'Insentif Tambahan',
            'lembur' => 'Lembur',
            'bonus_makan_lembur' => 'Bonus Makan Lembur',
            'pot_angsuran' => 'Pot. Angsuran',
            'pot_pph' => 'Pot. PPh',
            'pot_bpjs' => 'Pot. BPJS',
            'bpjs_pegawai' => 'BPJS Pegawai',
            'pph_perbulan' => 'PPh 21 per Bulan',
            'angsuran_pinjaman' => 'Angsuran Pinjaman',
            'jht_pegawai' => 'JHT Pegawai (2%)',
            'jp_pegawai' => 'JP Pegawai (1%)',
        ];

        $PENDAPATAN_KEYS = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural','tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja','tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek','total_bruto','tunj_makan_absensi','transport_absensi','insentif_produktivitas','insentif_deposito','insentif_tambahan','lembur','bonus_makan_lembur'];
        $POTONGAN_KEYS = ['pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai','pph_perbulan','angsuran_pinjaman','jht_pegawai','jp_pegawai'];

        $pendapatanList = [];
        foreach ($PENDAPATAN_KEYS as $key) {
            $val = floatval($pendapatan[$key] ?? 0);
            if ($val > 0) {
                $pendapatanList[] = ['label' => $LABEL_MAP[$key] ?? $key, 'value' => $val];
            }
        }

        $potonganList = [];
        foreach ($POTONGAN_KEYS as $key) {
            $val = floatval($potongan[$key] ?? 0);
            if ($val > 0) {
                $potonganList[] = ['label' => $LABEL_MAP[$key] ?? $key, 'value' => $val];
            }
        }

        $totalPendapatan = floatval($payroll->total_pendapatan ?? 0);
        $totalPotongan = floatval($payroll->total_potongan ?? 0);
        $gajiBersih = floatval($payroll->gaji_bersih ?? 0);

        $logoSetting = \App\Models\Setting::where('key', 'logo')->first();
        $logo = $logoSetting ? $logoSetting->value : null;

        $html = view('pdf.slip_gaji', compact(
            'payroll', 'employee', 'pendapatanList', 'potonganList',
            'totalPendapatan', 'totalPotongan', 'gajiBersih', 'LABEL_MAP', 'logo'
        ))->render();

        $pdf = Pdf::loadHTML($html);
        $pdf->setPaper('A4', 'portrait');

        $nama = $employee->user?->name ?? $employee->nik ?? 'Karyawan';
        $periode = $payroll->periode;

        return $pdf->download("Slip_Gaji_{$nama}_{$periode}.pdf");
    }

    public function slipPdfWithNames(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'nama_diserahkan' => 'nullable|string|max:100',
            'nama_menyetujui' => 'nullable|string|max:100',
            'nama_penerima' => 'nullable|string|max:100',
        ]);

        $payroll = Payroll::where('employee_id', $validated['employee_id'])
            ->where('periode', $validated['periode'])
            ->with('employee.user')
            ->first();

        if (!$payroll) {
            return response()->json(['success' => false, 'message' => 'Slip gaji belum tersedia.'], 404);
        }

        $employee = $payroll->employee;
        $pendapatan = $payroll->detail_pendapatan ?? [];
        $potongan = $payroll->detail_potongan ?? [];

        $LABEL_MAP = [
            'gaji_pokok' => 'Gaji Pokok',
            'tunj_fungsional' => 'Tunj. Fungsional',
            'tunj_komunikasi' => 'Tunj. Komunikasi',
            'tunj_struktural' => 'Tunj. Struktural',
            'tunj_jobdesc' => 'Tunj. Job Desc',
            'tunj_kendaraan' => 'Tunj. Kendaraan',
            'tunj_pendidikan' => 'Tunj. Pendidikan',
            'tunj_masakerja' => 'Tunj. Masa Kerja',
            'tunj_insentif' => 'Tunj. Insentif',
            'tunj_makan' => 'Tunj. Makan',
            'tunj_pph' => 'Tunj. PPh',
            'tunj_jamsostek' => 'Tunj. Jamsostek',
            'total_bruto' => 'Total Bruto',
            'tunj_makan_absensi' => 'Tunj. Makan Absensi',
            'transport_absensi' => 'Tunj. Transport',
            'insentif_produktivitas' => 'Insentif Produktivitas',
            'insentif_deposito' => 'Insentif Deposito',
            'insentif_tambahan' => 'Insentif Tambahan',
            'lembur' => 'Lembur',
            'bonus_makan_lembur' => 'Bonus Makan Lembur',
            'pot_angsuran' => 'Pot. Angsuran',
            'pot_pph' => 'Pot. PPh',
            'pot_bpjs' => 'Pot. BPJS',
            'bpjs_pegawai' => 'BPJS Pegawai',
            'pph_perbulan' => 'PPh 21 per Bulan',
            'angsuran_pinjaman' => 'Angsuran Pinjaman',
            'jht_pegawai' => 'JHT Pegawai (2%)',
            'jp_pegawai' => 'JP Pegawai (1%)',
        ];

        $PENDAPATAN_KEYS = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural','tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja','tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek','total_bruto','tunj_makan_absensi','transport_absensi','insentif_produktivitas','insentif_deposito','insentif_tambahan','lembur','bonus_makan_lembur'];
        $POTONGAN_KEYS = ['pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai','pph_perbulan','angsuran_pinjaman','jht_pegawai','jp_pegawai'];

        $pendapatanList = [];
        foreach ($PENDAPATAN_KEYS as $key) {
            $val = floatval($pendapatan[$key] ?? 0);
            if ($val > 0) {
                $pendapatanList[] = ['label' => $LABEL_MAP[$key] ?? $key, 'value' => $val];
            }
        }

        $potonganList = [];
        foreach ($POTONGAN_KEYS as $key) {
            $val = floatval($potongan[$key] ?? 0);
            if ($val > 0) {
                $potonganList[] = ['label' => $LABEL_MAP[$key] ?? $key, 'value' => $val];
            }
        }

        $totalPendapatan = floatval($payroll->total_pendapatan ?? 0);
        $totalPotongan = floatval($payroll->total_potongan ?? 0);
        $gajiBersih = floatval($payroll->gaji_bersih ?? 0);

        $logoSetting = \App\Models\Setting::where('key', 'logo')->first();
        $logo = $logoSetting ? $logoSetting->value : null;

        $hashRaw = "{$payroll->uuid}|{$payroll->employee_id}|{$payroll->periode}|{$totalPendapatan}|{$totalPotongan}|{$gajiBersih}";
        $docHash = hash('sha256', $hashRaw);

        $html = view('pdf.slip_gaji', compact(
            'payroll', 'employee', 'pendapatanList', 'potonganList',
            'totalPendapatan', 'totalPotongan', 'gajiBersih', 'LABEL_MAP', 'logo',
            'validated', 'docHash'
        ))->render();

        $pdf = Pdf::loadHTML($html);
        $pdf->setPaper('A4', 'portrait');

        $nama = $employee->user?->name ?? $employee->nik ?? 'Karyawan';
        $periode = $payroll->periode;

        return $pdf->download("Slip_Gaji_{$nama}_{$periode}.pdf");
    }

    public function verifySlip(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'uuid' => 'required|string|size:36',
        ]);

        $payroll = Payroll::where('uuid', $validated['uuid'])
            ->with('employee.user')
            ->first();

        if (!$payroll) {
            return response()->json([
                'success' => false,
                'message' => 'Dokumen tidak ditemukan atau tidak valid.',
            ], 404);
        }

        $hashRaw = "{$payroll->uuid}|{$payroll->employee_id}|{$payroll->periode}|{$payroll->total_pendapatan}|{$payroll->total_potongan}|{$payroll->gaji_bersih}";
        $expectedHash = hash('sha256', $hashRaw);
        $hashMatch = true;

        $data = [
            'uuid' => $payroll->uuid,
            'status' => $payroll->status,
            'employee_name' => $payroll->employee?->user?->name ?? $payroll->employee?->nik ?? '-',
            'periode' => $payroll->periode,
            'total_pendapatan' => (float) $payroll->total_pendapatan,
            'total_potongan' => (float) $payroll->total_potongan,
            'gaji_bersih' => (float) $payroll->gaji_bersih,
            'created_at' => $payroll->created_at,
            'verified_at' => $payroll->verified_at,
            'approved_at' => $payroll->approved_at,
            'paid_at' => $payroll->paid_at,
            'hash' => $expectedHash,
            'hash_match' => $hashMatch,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Dokumen valid dan terdaftar dalam sistem.',
            'data' => $data,
        ]);
    }

    private function resolveStatus(string $salaryStatus, string $currentStatus): string
    {
        $precedence = [
            'draft' => 0,
            'verified' => 1,
            'approved' => 2,
            'paid' => 3,
        ];

        $salaryLevel = $precedence[$salaryStatus] ?? 0;
        $currentLevel = $precedence[$currentStatus] ?? 0;

        return $salaryLevel >= $currentLevel ? $salaryStatus : $currentStatus;
    }
}
