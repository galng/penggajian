<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\AuditLog;
use App\Models\InsentifTambahan;
use App\Models\SalaryTier;
use App\Services\PayrollService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class EmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Employee::query()->with('user', 'jobPosition', 'atasanLangsung.user');

        if ($search = $request->search) {
            $query->where(function ($q) use ($search) {
                $q->where('nik', 'like', "%{$search}%")
                  ->orWhere('nip', 'like', "%{$search}%")
                  ->orWhere('position', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if ($employeeId = $request->employee_id) {
            $query->where('id', $employeeId);
        }

        $employees = $query->paginate($request->per_page ?? 10);

        $employees->getCollection()->transform(function ($emp) {
            $emp->loadGradeInfo();
            return $emp;
        });

        return response()->json([
            'success' => true,
            'data' => $employees,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->merge(
            collect($request->all())->map(fn($v) => $v === '' ? null : $v)->all()
        );

        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'position_id' => 'nullable|exists:positions,id',
            'nik' => 'required|string|max:255|unique:employees,nik',
            'nip' => 'nullable|string|max:255',
            'gender' => 'nullable|in:L,P',
            'marital_status' => 'nullable|string|max:50',
            'jumlah_anak' => 'nullable|integer|min:0',
            'nama_pasangan' => 'nullable|string|max:255',
            'place_of_birth' => 'nullable|string|max:255',
            'date_of_birth' => 'nullable|date',
            'position' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'join_date' => 'nullable|date',
            'employment_status' => 'nullable|string|max:50',
            'pendidikan' => 'nullable|string|max:255',
            'jurusan' => 'nullable|string|max:255',
            'universitas' => 'nullable|string|max:255',
            'grade' => 'nullable|string|max:255',
            'bank_name' => 'nullable|string|max:255',
            'bank_account' => 'nullable|string|max:255',
            'npwp' => 'nullable|string|max:255',
            'ptkp_status' => 'nullable|string|max:10',
            'address' => 'nullable|string',
            'kecamatan' => 'nullable|string|max:255',
            'kabupaten' => 'nullable|string|max:255',
            'provinsi' => 'nullable|string|max:255',
            'kode_pos' => 'nullable|string|max:20',
            'phone' => 'nullable|string|max:255',
            'foto' => 'nullable|string|max:255',
            'religion' => 'nullable|string|max:50',
            'golongan_darah' => 'nullable|string|max:10',
            'status_pegawai' => 'nullable|string|max:50',
            'status_kerja' => 'nullable|string|max:50',
            'lokasi_kerja' => 'nullable|string|max:255',
            'cabang' => 'nullable|string|max:255',
            'atasan_langsung_id' => 'nullable|exists:employees,id',
            'direktur_pembina' => 'nullable|string|max:255',
            'unit_kerja' => 'nullable|string|max:255',
            'shift_kerja' => 'nullable|string|max:100',
            'hari_kerja' => 'nullable|string|max:100',
            'kalender_nasional' => 'nullable|string|max:255',
            'kalender_internal' => 'nullable|string|max:255',
            'tanggal_pkwt' => 'nullable|date',
            'tanggal_tetap' => 'nullable|date',
            'tanggal_keluar' => 'nullable|date',
            'tanggal_pensiun' => 'nullable|date',
            'alasan_resign' => 'nullable|string',
            'training_mulai' => 'nullable|date',
            'training_selesai' => 'nullable|date',
            'perpanjangan_training' => 'nullable|integer|min:0',
            'pkwt_mulai' => 'nullable|date',
            'pkwt_selesai' => 'nullable|date',
            'perpanjangan_pkwt' => 'nullable|integer|min:0',
            'evaluasi' => 'nullable|string',
            'is_active' => 'nullable|boolean',
            'masa_percobaan' => 'nullable|integer|min:0',
            'masa_kontrak' => 'nullable|integer|min:0',
            'saldo_limit_qardhul' => 'nullable|numeric|min:0',
            'bpjs_kesehatan' => 'nullable|string|max:255',
            'bpjs_ketenagakerjaan' => 'nullable|string|max:255',
            'potong_zakat' => 'nullable|boolean',
        ]);

        $employee = Employee::create(array_filter($validated, fn($v) => $v !== null));
        $employee->loadGradeInfo();

        AuditLog::log('EMPLOYEE_CREATE', "Tambah pegawai #{$employee->id} ({$employee->nik})", $employee, null, $employee->toArray());

        return response()->json([
            'success' => true,
            'data' => $employee->load('user', 'jobPosition', 'atasanLangsung.user'),
        ], 201);
    }

    public function show(Request $request, Employee $employee): JsonResponse
    {
        if ($request->user()->role === 'pegawai' && $request->user()->employee?->id !== $employee->id) {
            return response()->json(['success' => false, 'message' => 'Anda tidak memiliki akses ke data ini.'], 403);
        }

        $employee->load('user', 'jobPosition', 'atasanLangsung.user');
        $employee->loadGradeInfo();

        return response()->json([
            'success' => true,
            'data' => $employee,
        ]);
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        $request->merge(
            collect($request->all())->map(fn($v) => $v === '' ? null : $v)->all()
        );

        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'position_id' => 'nullable|exists:positions,id',
            'nik' => 'required|string|max:255|unique:employees,nik,' . $employee->id,
            'nip' => 'nullable|string|max:255',
            'gender' => 'nullable|in:L,P',
            'marital_status' => 'nullable|string|max:50',
            'jumlah_anak' => 'nullable|integer|min:0',
            'nama_pasangan' => 'nullable|string|max:255',
            'place_of_birth' => 'nullable|string|max:255',
            'date_of_birth' => 'nullable|date',
            'position' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'join_date' => 'nullable|date',
            'employment_status' => 'nullable|string|max:50',
            'pendidikan' => 'nullable|string|max:255',
            'jurusan' => 'nullable|string|max:255',
            'universitas' => 'nullable|string|max:255',
            'grade' => 'nullable|string|max:255',
            'bank_name' => 'nullable|string|max:255',
            'bank_account' => 'nullable|string|max:255',
            'npwp' => 'nullable|string|max:255',
            'ptkp_status' => 'nullable|string|max:10',
            'address' => 'nullable|string',
            'kecamatan' => 'nullable|string|max:255',
            'kabupaten' => 'nullable|string|max:255',
            'provinsi' => 'nullable|string|max:255',
            'kode_pos' => 'nullable|string|max:20',
            'phone' => 'nullable|string|max:255',
            'foto' => 'nullable|string|max:255',
            'religion' => 'nullable|string|max:50',
            'golongan_darah' => 'nullable|string|max:10',
            'status_pegawai' => 'nullable|string|max:50',
            'status_kerja' => 'nullable|string|max:50',
            'lokasi_kerja' => 'nullable|string|max:255',
            'cabang' => 'nullable|string|max:255',
            'atasan_langsung_id' => 'nullable|exists:employees,id',
            'direktur_pembina' => 'nullable|string|max:255',
            'unit_kerja' => 'nullable|string|max:255',
            'shift_kerja' => 'nullable|string|max:100',
            'hari_kerja' => 'nullable|string|max:100',
            'kalender_nasional' => 'nullable|string|max:255',
            'kalender_internal' => 'nullable|string|max:255',
            'tanggal_pkwt' => 'nullable|date',
            'tanggal_tetap' => 'nullable|date',
            'tanggal_keluar' => 'nullable|date',
            'tanggal_pensiun' => 'nullable|date',
            'alasan_resign' => 'nullable|string',
            'training_mulai' => 'nullable|date',
            'training_selesai' => 'nullable|date',
            'perpanjangan_training' => 'nullable|integer|min:0',
            'pkwt_mulai' => 'nullable|date',
            'pkwt_selesai' => 'nullable|date',
            'perpanjangan_pkwt' => 'nullable|integer|min:0',
            'evaluasi' => 'nullable|string',
            'is_active' => 'nullable|boolean',
            'masa_percobaan' => 'nullable|integer|min:0',
            'masa_kontrak' => 'nullable|integer|min:0',
            'saldo_limit_qardhul' => 'nullable|numeric|min:0',
            'gaji_pokok' => 'nullable|numeric|min:0',
            'tunjangan_jabatan' => 'nullable|numeric|min:0',
            'tunjangan_tetap' => 'nullable|numeric|min:0',
            'bpjs_kesehatan' => 'nullable|string|max:255',
            'bpjs_ketenagakerjaan' => 'nullable|string|max:255',
            'potong_zakat' => 'nullable|boolean',
        ]);

        $old = $employee->toArray();
        $employee->update($validated);

        if ($request->has('name')) {
            $employee->user?->update(['name' => $request->input('name')]);
        }

        $employee->loadGradeInfo();

        AuditLog::log('EMPLOYEE_UPDATE', "Update pegawai #{$employee->id} ({$employee->nik})", $employee, $old, $employee->toArray());

        return response()->json([
            'success' => true,
            'data' => $employee->load('user', 'jobPosition', 'atasanLangsung.user'),
        ]);
    }

    public function settings(Request $request, Employee $employee): JsonResponse
    {
        $employee->load('user', 'jobPosition');

        return response()->json([
            'success' => true,
            'data' => [
                'employee' => [
                    'id' => $employee->id,
                    'nik' => $employee->nik,
                    'name' => $employee->user?->name,
                    'position_id' => $employee->position_id,
                    'position_name' => $employee->jobPosition?->nama ?? $employee->position,
                    'employment_status' => $employee->employment_status,
                    'join_date' => $employee->join_date,
                    'gaji_pokok' => (float) $employee->gaji_pokok,
                    'tunjangan_jabatan' => (float) $employee->tunjangan_jabatan,
                    'tunjangan_tetap' => (float) $employee->tunjangan_tetap,
                    'tunj_fungsional' => (float) $employee->tunj_fungsional,
                    'tunj_komunikasi' => (float) $employee->tunj_komunikasi,
                    'tunj_struktural' => (float) $employee->tunj_struktural,
                    'tunj_jobdesc' => (float) $employee->tunj_jobdesc,
                    'tunj_kendaraan' => (float) $employee->tunj_kendaraan,
                    'tunj_pendidikan' => (float) $employee->tunj_pendidikan,
                    'tunj_masakerja' => (float) $employee->tunj_masakerja,
                    'tunj_insentif' => (float) $employee->tunj_insentif,
                    'tunj_makan' => (float) $employee->tunj_makan,
                    'tunj_pph' => (float) $employee->tunj_pph,
                    'tunj_jamsostek' => (float) $employee->tunj_jamsostek,
                    'pot_angsuran' => (float) $employee->pot_angsuran,
                    'pot_pph' => (float) $employee->pot_pph,
                    'pot_bpjs' => (float) $employee->pot_bpjs,
                    'bpjs_pegawai' => (float) $employee->bpjs_pegawai,
                ],
                'position_defaults' => $employee->jobPosition ? [
                    'gaji_pokok' => (float) $employee->jobPosition->gaji_pokok,
                    'tunj_fungsional' => (float) $employee->jobPosition->tunj_fungsional,
                    'tunj_komunikasi' => (float) $employee->jobPosition->tunj_komunikasi,
                    'tunj_struktural' => (float) $employee->jobPosition->tunj_struktural,
                    'tunj_jobdesc' => (float) $employee->jobPosition->tunj_jobdesc,
                    'tunj_kendaraan' => (float) $employee->jobPosition->tunj_kendaraan,
                    'tunj_pendidikan' => (float) $employee->jobPosition->tunj_pendidikan,
                    'tunj_masakerja' => (float) $employee->jobPosition->tunj_masakerja,
                    'tunj_insentif' => (float) $employee->jobPosition->tunj_insentif,
                    'tunj_makan' => (float) $employee->jobPosition->tunj_makan,
                    'tunj_pph' => (float) $employee->jobPosition->tunj_pph,
                    'tunj_jamsostek' => (float) $employee->jobPosition->tunj_jamsostek,
                    'pot_angsuran' => (float) $employee->jobPosition->pot_angsuran,
                    'pot_pph' => (float) $employee->jobPosition->pot_pph,
                    'pot_bpjs' => (float) $employee->jobPosition->pot_bpjs,
                    'bpjs_pegawai' => (float) $employee->jobPosition->bpjs_pegawai,
                ] : null,
            ],
        ]);
    }

    public function updateSettings(Request $request, Employee $employee): JsonResponse
    {
        $numericFields = [
            'gaji_pokok', 'tunjangan_jabatan', 'tunjangan_tetap',
            'tunj_fungsional', 'tunj_komunikasi', 'tunj_struktural', 'tunj_jobdesc',
            'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif',
            'tunj_makan', 'tunj_pph', 'tunj_jamsostek',
            'pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai',
        ];

        $rules = [];
        foreach ($numericFields as $f) {
            $rules[$f] = 'nullable|numeric|min:0';
        }

        $validated = $request->validate($rules);

        $old = $employee->only($numericFields);

        $updateData = [];
        foreach ($numericFields as $f) {
            $updateData[$f] = (float) ($validated[$f] ?? $employee->$f);
        }

        $employee->update($updateData);

        AuditLog::log('EMPLOYEE_SETTINGS_UPDATE', "Update setting gaji pegawai #{$employee->id} ({$employee->nik})", $employee, $old, $employee->only($numericFields));

        $responseData = [];
        foreach ($numericFields as $f) {
            $responseData[$f] = (float) $employee->$f;
        }

        return response()->json([
            'success' => true,
            'data' => $responseData,
            'message' => 'Setting gaji pegawai berhasil disimpan',
        ]);
    }

    public function calculateSalary(Request $request, Employee $employee): JsonResponse
    {
        $employee->load('user', 'jobPosition');
        $tanggalMasuk = $employee->join_date ? Carbon::parse($employee->join_date) : null;
        $tahunKerja = $tanggalMasuk ? $tanggalMasuk->diffInYears(Carbon::now()) : 0;

        $tier = null;
        if ($employee->position_id) {
            $tier = SalaryTier::where('position_id', $employee->position_id)
                ->where('min_tahun', '<=', $tahunKerja)
                ->where(function ($q) use ($tahunKerja) {
                    $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
                })
                ->where('is_active', true)
                ->first();
        }

        $source = $tier ? 'grade' : ($employee->jobPosition ? 'position' : 'none');

        $fields = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural',
            'tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja',
            'tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek',
            'pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai'];

        $result = ['tahun_kerja' => $tahunKerja, 'source' => $source, 'grade_code' => $tier?->grade_code ?? ($employee->grade ?? '-')];
        foreach ($fields as $f) {
            if ($source === 'grade') {
                $result[$f] = (float) ($tier->$f ?? 0);
            } elseif ($source === 'position') {
                $result[$f] = (float) ($employee->jobPosition->$f ?? 0);
            } else {
                $result[$f] = 0;
            }
        }

        $tunjFields = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural',
            'tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja',
            'tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek'];

        $totalTunjangan = array_sum(array_map(fn($f) => $result[$f] ?? 0, $tunjFields));

        $potFields = ['pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai'];
        $totalPotongan = array_sum(array_map(fn($f) => $result[$f] ?? 0, $potFields));

        // Grade code for employee info
        $result['grade_code'] = $tier?->grade_code ?? ($employee->grade ?? '-');

        // === PPh21 Calculation ===
        $pphResult = ['pph_perbulan' => 0, 'total_pph_terutang' => 0, 'pkp' => 0, 'ptkp' => 0, 'penghasilan_netto_setahun' => 0];
        try {
            $payrollService = app(PayrollService::class);
            $gajiBruto = $result['gaji_pokok'] ?? 0;
            $tunjJabatan = ($result['tunj_fungsional'] ?? 0) + ($result['tunj_struktural'] ?? 0);
            $tunjMakan = $result['tunj_makan'] ?? 0;
            $tunjPph = $result['tunj_pph'] ?? 0;
            $iuranPensiun = $result['bpjs_pegawai'] ?? 0;
            $ptkpStatus = $employee->ptkp_status ?? 'TK/0';
            $jumlahAnak = 0;

            $pphResult = $payrollService->calculatePPH21(
                $gajiBruto, $tunjJabatan, $tunjMakan, 0, $tunjPph, 0, 0, $iuranPensiun, $ptkpStatus, $jumlahAnak
            );
        } catch (\Exception $e) {
            // keep defaults
        }

        // === BPJS Detail ===
        $upahBpjs = ($result['gaji_pokok'] ?? 0) + ($result['tunj_struktural'] ?? 0);
        $bpjsDetail = [
            'upah_sebulan' => round($upahBpjs, 2),
            'jht_pegawai' => round($upahBpjs * 0.02, 2),
            'jp_pegawai' => round($upahBpjs * 0.01, 2),
            'jht_perusahaan' => round($upahBpjs * 0.037, 2),
            'jkk_jkm_perusahaan' => round($upahBpjs * 0.0054, 2),
            'jp_perusahaan' => round($upahBpjs * 0.02, 2),
            'jpk_perusahaan' => round($upahBpjs * 0.05, 2),
        ];
        $result['bpjs'] = $bpjsDetail;

        // === THR & Bonus from InsentifTambahan ===
        $periode = Carbon::now()->format('Y-m');
        $thrData = InsentifTambahan::where('employee_id', $employee->id)
            ->where('jenis', 'thr')
            ->where('periode', 'LIKE', Carbon::now()->format('Y') . '%')
            ->get();
        $thrAnnual = $thrData->sum('jumlah');
        $thrMonthly = $periode ? $thrData->where('periode', $periode)->sum('jumlah') : 0;

        $bonusData = InsentifTambahan::where('employee_id', $employee->id)
            ->where('jenis', 'bonus')
            ->where('periode', $periode)
            ->get();
        $bonusTotal = $bonusData->sum('jumlah');

        $result['thr'] = [
            'annual' => round($thrAnnual, 2),
            'monthly' => round($thrMonthly, 2),
        ];
        $result['bonus'] = ['total' => round($bonusTotal, 2)];

        // === Aggregate totals ===
        $result['total'] = $totalTunjangan;
        $result['total_potongan'] = $totalPotongan;
        $result['bpjs_pegawai'] = $bpjsDetail['jht_pegawai'] + $bpjsDetail['jp_pegawai'];
        $result['take_home_pay'] = $totalTunjangan + $thrMonthly + $bonusTotal
            - $totalPotongan
            - ($pphResult['pph_perbulan'] ?? 0)
            - $result['bpjs_pegawai'];

        // Merge pphResult at root level
        foreach ($pphResult as $k => $v) {
            $result[$k] = $v;
        }

        $result['total_pendapatan'] = $totalTunjangan + $thrMonthly + $bonusTotal;

        return response()->json(['success' => true, 'data' => $result]);
    }

    public function uploadFoto(Request $request): JsonResponse
    {
        $validator = validator($request->all(), [
            'file' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $file = $request->file('file');
        $filename = 'photo_' . Str::random(20) . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('photos', $filename, 'public');

        $url = Storage::url($path);

        return response()->json([
            'success' => true,
            'data' => ['url' => $url],
            'message' => 'Foto berhasil diupload.',
        ]);
    }

    public function destroy(Employee $employee): JsonResponse
    {
        $old = $employee->toArray();
        $employee->delete();

        AuditLog::log('EMPLOYEE_DELETE', "Hapus pegawai #{$employee->id} ({$employee->nik})", $employee, $old, null);

        return response()->json([
            'success' => true,
            'message' => 'Employee deleted successfully.',
        ]);
    }
}
