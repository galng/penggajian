<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PPH21Calculation;
use App\Models\PPH21TerCalculation;
use App\Models\PPH21History;
use App\Models\PPH21ComponentMapping;
use App\Services\PajakTERService;
use App\Services\PayrollService;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;

class PPH21Controller extends Controller
{
    use ScopesPegawaiData;
    public function __construct(
        protected PayrollService $payrollService,
        protected PajakTERService $pajakTERService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = PPH21Calculation::with('employee.user');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        $data = $query->orderBy('created_at', 'desc')->paginate($request->per_page ?? 100);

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
            'metode' => 'nullable|in:progressive,ter,fixed',
            'gaji_bruto' => 'nullable|numeric|min:0',
            'tunj_jabatan' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_jht_perusahaan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'premi_asuransi' => 'nullable|numeric|min:0',
            'thr' => 'nullable|numeric|min:0',
            'thr_id' => 'nullable|exists:thr,id',
            'iuran_pensiun_jht' => 'nullable|numeric|min:0',
            'iuran_jht_pegawai' => 'nullable|numeric|min:0',
            'iuran_jp_pegawai' => 'nullable|numeric|min:0',
            'iuran_pensiun' => 'nullable|numeric|min:0',
            'ptkp_status' => 'nullable|string|max:10',
            'jumlah_anak' => 'nullable|integer|min:0',
            'pph_perbulan' => 'nullable|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Perhitungan PPh 21');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'PPh 21');

        $metode = $validated['metode'] ?? 'progressive';
        $validated['metode'] = $metode;

        $user = $request->user();
        $validated['version'] = 1;
        $validated['calculated_by'] = $user?->id;
        $validated['calculated_at'] = now();

        if ($request->has('gaji_bruto')) {
            $validated['gaji_bruto'] = (float) $validated['gaji_bruto'];
        }

        $this->autoPopulateFromMappings($validated, $request);

        if ($metode === 'fixed') {
            $validated = array_merge($validated, $this->fixedDefaults($validated));
            $pph = PPH21Calculation::create($validated);
            $this->saveHistory($pph, 1, $user, 'Buat baru (fixed)');
            return response()->json([
                'success' => true,
                'data' => $pph->load('employee'),
            ], 201);
        }

        if ($metode === 'ter') {
            return $this->handleTerStore($validated, $user);
        }

        $result = $this->payrollService->calculatePPH21(
            gajiBruto: (float) ($validated['gaji_bruto'] ?? 0),
            tunjJabatan: (float) ($validated['tunj_jabatan'] ?? 0),
            tunjMakan: (float) ($validated['tunj_makan'] ?? 0),
            tunjJhtPerusahaan: (float) ($validated['tunj_jht_perusahaan'] ?? 0),
            tunjPph: (float) ($validated['tunj_pph'] ?? 0),
            premiAsuransi: (float) ($validated['premi_asuransi'] ?? 0),
            thr: (float) ($validated['thr'] ?? 0),
            iuranPensiunJht: (float) ($validated['iuran_pensiun_jht'] ?? 0),
            ptkpStatus: $validated['ptkp_status'] ?? 'TK/0',
            jumlahAnak: (int) ($validated['jumlah_anak'] ?? 0),
            extraIuran: [
                'iuran_jht_pegawai' => $validated['iuran_jht_pegawai'] ?? 0,
                'iuran_jp_pegawai' => $validated['iuran_jp_pegawai'] ?? 0,
                'iuran_pensiun' => $validated['iuran_pensiun'] ?? 0,
            ],
        );

        $validated = array_merge($validated, $result);
        $validated['ptkp_status'] = $validated['ptkp_status'] ?? 'TK/0';
        $validated['jumlah_anak'] = (int) ($validated['jumlah_anak'] ?? 0);

        $pph = PPH21Calculation::create($validated);
        $this->saveHistory($pph, 1, $user, 'Buat baru (progressive)');

        return response()->json([
            'success' => true,
            'data' => $pph->load('employee'),
        ], 201);
    }

    public function show(Request $request, PPH21Calculation $pph21): JsonResponse
    {
        $this->denyIfNotOwnData($request, $pph21);
        $data = $pph21->load('employee');
        $terDetail = null;

        if ($pph21->metode === 'ter') {
            $terDetail = PPH21TerCalculation::where('employee_id', $pph21->employee_id)
                ->where('periode', $pph21->periode)
                ->first();
        }

        return response()->json([
            'success' => true,
            'data' => $data,
            'ter_detail' => $terDetail,
        ]);
    }

    public function update(Request $request, PPH21Calculation $pph21): JsonResponse
    {
        $validated = $request->validate([
            'metode' => 'nullable|in:progressive,ter,fixed',
            'gaji_bruto' => 'nullable|numeric|min:0',
            'tunj_jabatan' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_jht_perusahaan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'premi_asuransi' => 'nullable|numeric|min:0',
            'thr' => 'nullable|numeric|min:0',
            'thr_id' => 'nullable|exists:thr,id',
            'iuran_pensiun_jht' => 'nullable|numeric|min:0',
            'iuran_jht_pegawai' => 'nullable|numeric|min:0',
            'iuran_jp_pegawai' => 'nullable|numeric|min:0',
            'iuran_pensiun' => 'nullable|numeric|min:0',
            'ptkp_status' => 'nullable|string|max:10',
            'jumlah_anak' => 'nullable|integer|min:0',
            'pph_perbulan' => 'nullable|numeric|min:0',
        ]);

        PeriodLockService::guard($pph21->periode, 'Perhitungan PPh 21');

        SalaryCompletenessService::assertSalaryGroup((int) $pph21->employee_id, $pph21->periode, 'PPh 21');

        $metode = $validated['metode'] ?? $pph21->metode ?? 'progressive';
        $validated['metode'] = $metode;

        $user = $request->user();
        $oldVersion = (int) ($pph21->version ?? 1);
        $validated['version'] = $oldVersion + 1;

        $this->autoPopulateFromMappings($validated, $request, $pph21);

        if ($metode === 'fixed') {
            $validated = array_merge($validated, $this->fixedDefaults($validated));
            $pph21->update($validated);
            $this->saveHistory($pph21, $validated['version'], $user, 'Update (fixed)');
            return response()->json([
                'success' => true,
                'data' => $pph21->fresh()->load('employee'),
            ]);
        }

        if ($metode === 'ter') {
            return $this->handleTerUpdate($validated, $pph21, $user);
        }

        $result = $this->payrollService->calculatePPH21(
            gajiBruto: (float) ($validated['gaji_bruto'] ?? $pph21->gaji_bruto),
            tunjJabatan: (float) ($validated['tunj_jabatan'] ?? $pph21->tunj_jabatan),
            tunjMakan: (float) ($validated['tunj_makan'] ?? $pph21->tunj_makan),
            tunjJhtPerusahaan: (float) ($validated['tunj_jht_perusahaan'] ?? $pph21->tunj_jht_perusahaan),
            tunjPph: (float) ($validated['tunj_pph'] ?? $pph21->tunj_pph),
            premiAsuransi: (float) ($validated['premi_asuransi'] ?? $pph21->premi_asuransi),
            thr: (float) ($validated['thr'] ?? $pph21->thr),
            iuranPensiunJht: (float) ($validated['iuran_pensiun_jht'] ?? $pph21->iuran_pensiun_jht),
            ptkpStatus: $validated['ptkp_status'] ?? $pph21->ptkp_status ?? 'TK/0',
            jumlahAnak: (int) ($validated['jumlah_anak'] ?? $pph21->jumlah_anak ?? 0),
            extraIuran: [
                'iuran_jht_pegawai' => $validated['iuran_jht_pegawai'] ?? $pph21->iuran_jht_pegawai ?? 0,
                'iuran_jp_pegawai' => $validated['iuran_jp_pegawai'] ?? $pph21->iuran_jp_pegawai ?? 0,
                'iuran_pensiun' => $validated['iuran_pensiun'] ?? $pph21->iuran_pensiun ?? 0,
            ],
        );

        $validated = array_merge($validated, $result);
        $pph21->update($validated);
        $this->saveHistory($pph21, $validated['version'], $user, 'Update (progressive)');

        return response()->json([
            'success' => true,
            'data' => $pph21->fresh()->load('employee'),
        ]);
    }

    public function generateNextPeriod(Request $request): JsonResponse
    {
        $request->validate([
            'from_periode' => 'required|string|max:7',
        ]);

        $fromPeriode = $request->input('from_periode');
        $nextPeriode = $this->nextPeriode($fromPeriode);

        $records = PPH21Calculation::where('periode', $fromPeriode)->get();

        if ($records->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Tidak ada data PPh21 di periode {$fromPeriode}.",
            ], 404);
        }

        $created = 0;
        $skipped = 0;

        foreach ($records as $record) {
            $exists = PPH21Calculation::where('employee_id', $record->employee_id)
                ->where('periode', $nextPeriode)
                ->exists();

            if ($exists) {
                $skipped++;
                continue;
            }

            $newRecord = $record->replicate();
            $newRecord->periode = $nextPeriode;
            $newRecord->version = 1;
            $newRecord->save();
            $created++;

            $terDetail = PPH21TerCalculation::where('employee_id', $record->employee_id)
                ->where('periode', $fromPeriode)
                ->first();
            if ($terDetail) {
                PPH21TerCalculation::updateOrCreate(
                    [
                        'employee_id' => $record->employee_id,
                        'periode' => $nextPeriode,
                    ],
                    [
                        'metode' => $terDetail->metode ?? 'ter',
                        'kategori_ter' => $terDetail->kategori_ter,
                        'gaji_bruto' => $terDetail->gaji_bruto,
                        'tarif_efektif' => $terDetail->tarif_efektif,
                        'pph_ter' => $terDetail->pph_ter,
                    ]
                );
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Berhasil menyalin {$created} data PPh21 ke {$nextPeriode}" . ($skipped > 0 ? ", {$skipped} sudah ada (dilewati)." : "."),
            'data' => [
                'next_periode' => $nextPeriode,
                'created' => $created,
                'skipped' => $skipped,
            ],
        ]);
    }

    public function destroy(PPH21Calculation $pph21): JsonResponse
    {
        PPH21TerCalculation::where('employee_id', $pph21->employee_id)
            ->where('periode', $pph21->periode)
            ->delete();

        $pph21->delete();

        return response()->json([
            'success' => true,
            'message' => 'PPH21 calculation deleted successfully.',
        ]);
    }

    public function explain(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
        ]);

        $pph21 = PPH21Calculation::where('employee_id', $validated['employee_id'])
            ->where('periode', $validated['periode'])
            ->with('employee')
            ->first();

        if (!$pph21) {
            return response()->json([
                'success' => false,
                'message' => 'Data PPh 21 tidak ditemukan untuk periode ini.',
            ], 404);
        }

        $employee = $pph21->employee;
        $ptkpStatus = $pph21->ptkp_status ?? $employee->ptkp_status ?? 'TK/0';

        if ($pph21->metode === 'ter') {
            $terDetail = PPH21TerCalculation::where('employee_id', $employee->id)
                ->where('periode', $validated['periode'])
                ->first();

            $explanation = $this->pajakTERService->explainMonthly(
                (float) $pph21->gaji_bruto,
                $ptkpStatus
            );

            if ($terDetail) {
                $explanation['ter_detail_db'] = $terDetail;
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'metode' => 'ter',
                    'employee' => $employee->load('user'),
                    'periode' => $validated['periode'],
                    'pph_perbulan' => $pph21->pph_perbulan,
                    'penjelasan' => $explanation,
                    'langkah' => [
                        ['step' => 1, 'label' => 'Tentukan Kategori TER', 'detail' => "Status PTKP {$ptkpStatus} → Kategori {$explanation['kategori_label']}"],
                        ['step' => 2, 'label' => 'Cari Tarif Efektif Bulanan', 'detail' => "Bruto Rp " . number_format($pph21->gaji_bruto, 0, ',', '.') . " masuk bracket Rp " . number_format($explanation['bracket_min'], 0, ',', '.') . " - Rp " . number_format($explanation['bracket_max'], 0, ',', '.')],
                        ['step' => 3, 'label' => 'Hitung PPh 21', 'detail' => $explanation['rumus']],
                    ],
                ],
            ]);
        }

        $mappings = PPH21ComponentMapping::where('is_active', true)->orderBy('urutan')->get()->keyBy('komponen_pph21');

        $komponen = [
            'gaji_pokok' => ['nilai' => (float) $pph21->gaji_bruto, 'mapping' => $mappings->get('gaji_pokok')],
            'tunj_jabatan' => ['nilai' => (float) $pph21->tunj_jabatan, 'mapping' => $mappings->get('tunj_jabatan')],
            'tunj_makan' => ['nilai' => (float) $pph21->tunj_makan, 'mapping' => $mappings->get('tunj_makan')],
            'jht_perusahaan' => ['nilai' => (float) $pph21->tunj_jht_perusahaan, 'mapping' => $mappings->get('jht_perusahaan')],
            'tunj_pph' => ['nilai' => (float) $pph21->tunj_pph, 'mapping' => $mappings->get('tunj_pph')],
            'premi_asuransi' => ['nilai' => (float) $pph21->premi_asuransi, 'mapping' => $mappings->get('premi_asuransi')],
            'iuran_jht_pegawai' => ['nilai' => (float) $pph21->iuran_jht_pegawai, 'mapping' => $mappings->get('iuran_jht_pegawai')],
            'iuran_jp_pegawai' => ['nilai' => (float) $pph21->iuran_jp_pegawai, 'mapping' => $mappings->get('iuran_jp_pegawai')],
            'iuran_pensiun' => ['nilai' => (float) ($pph21->iuran_pensiun ?? 0), 'mapping' => $mappings->get('iuran_pensiun')],
            'thr' => ['nilai' => (float) $pph21->thr, 'mapping' => $mappings->get('thr')],
        ];

        $total1 = (float) $pph21->total_1;
        $total2 = (float) $pph21->total_2;
        $total3 = (float) $pph21->total_3;
        $biayaJabatan = (float) $pph21->biaya_jabatan;
        $biayaJabatanRutin = (float) ($pph21->biaya_jabatan_rutin ?? $biayaJabatan);
        $biayaJabatanThr = (float) ($pph21->biaya_jabatan_thr ?? 0);

        $layers = $this->payrollService->getLapisanDetail((float) $pph21->pkp);

        return response()->json([
            'success' => true,
            'data' => [
                'metode' => 'progressive',
                'employee' => $employee->load('user'),
                'periode' => $validated['periode'],
                'pph_perbulan' => (float) $pph21->pph_perbulan,
                'version' => $pph21->version,
                'komponen' => $komponen,
                'total_1' => $total1,
                'total_2' => $total2,
                'total_3' => $total3,
                'biaya_jabatan_rutin' => $biayaJabatanRutin,
                'biaya_jabatan_thr' => $biayaJabatanThr,
                'biaya_jabatan' => $biayaJabatan,
                'penghasilan_netto_setahun' => (float) $pph21->penghasilan_netto_setahun,
                'ptkp' => (float) $pph21->ptkp,
                'ptkp_status' => $pph21->ptkp_status,
                'pkp' => (float) $pph21->pkp,
                'pkp_sebelum_pembulatan' => (float) ($pph21->pkp_sebelum_pembulatan ?? 0),
                'lapisan_pph' => $layers,
                'total_pph_terutang' => (float) $pph21->total_pph_terutang,
                'sumber_data' => $pph21->sumber_data,
                'langkah' => [
                    ['step' => 1, 'label' => 'Hitung Total 1 (Pendapatan Bruto Bulanan)', 'detail' => "Gaji + Tunj Jabatan + Tunj Makan + JHT + Tunj PPh + Premi = Rp " . number_format($total1, 0, ',', '.')],
                    ['step' => 2, 'label' => 'Setahunkan + THR', 'detail' => "Rp " . number_format($total1, 0, ',', '.') . " × 12 + THR Rp " . number_format($pph21->thr, 0, ',', '.') . " = Rp " . number_format($total2, 0, ',', '.')],
                    ['step' => 3, 'label' => 'Kurangi Biaya Jabatan & Iuran', 'detail' => "Biaya Jabatan Rp " . number_format($biayaJabatan, 0, ',', '.') . " + Iuran Rp " . number_format($total3 - $biayaJabatan, 0, ',', '.') . " = Rp " . number_format($total3, 0, ',', '.')],
                    ['step' => 4, 'label' => 'Kurangi PTKP', 'detail' => "Netto Rp " . number_format($pph21->penghasilan_netto_setahun, 0, ',', '.') . " - PTKP Rp " . number_format($pph21->ptkp, 0, ',', '.') . " = PKP Rp " . number_format($pph21->pkp, 0, ',', '.')],
                    ['step' => 5, 'label' => 'Hitung PPh Progresif', 'detail' => 'Lapisan: ' . implode(' | ', array_map(fn($l) => $l['status'] === 'used' ? $l['rentang'] . ' ' . $l['tarif'] . ' = Rp' . number_format($l['pph'], 0, ',', '.') : $l['rentang'] . ' (tidak digunakan)', $layers))],
                    ['step' => 6, 'label' => 'PPh Per Bulan', 'detail' => "Total Rp " . number_format($pph21->total_pph_terutang, 0, ',', '.') . " ÷ 12 = Rp " . number_format($pph21->pph_perbulan, 0, ',', '.')],
                ],
            ],
        ]);
    }

    public function explainDetailed(Request $request): JsonResponse
    {
        return $this->explain($request);
    }

    public function histories(PPH21Calculation $pph21): JsonResponse
    {
        $histories = PPH21History::where('pph21_calculation_id', $pph21->id)
            ->with('changer')
            ->orderBy('version', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $histories,
        ]);
    }

    public function autoFill(Request $request): JsonResponse
    {
        $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
        ]);

        $employee = \App\Models\Employee::with('jobPosition')->findOrFail($request->employee_id);
        $mappings = PPH21ComponentMapping::where('is_active', true)->orderBy('urutan')->get();
        $result = [];
        $payload = [];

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

        $fieldMapping = [
            'gaji_pokok' => 'gaji_bruto',
            'tunj_jabatan' => 'tunj_jabatan',
            'tunj_makan' => 'tunj_makan',
            'jht_perusahaan' => 'tunj_jht_perusahaan',
            'tunj_pph' => 'tunj_pph',
            'premi_asuransi' => 'premi_asuransi',
            'iuran_jht_pegawai' => 'iuran_jht_pegawai',
            'iuran_jp_pegawai' => 'iuran_jp_pegawai',
            'iuran_pensiun' => 'iuran_pensiun',
            'thr' => 'thr',
        ];

        foreach ($mappings as $m) {
            $nilai = 0;
            $terisi = false;
            $sumberLabel = '';
            $fieldTarget = $fieldMapping[$m->komponen_pph21] ?? null;

            switch ($m->sumber_data) {
                case 'salary_tier':
                    if ($tier && $m->field_sumber && isset($tier->{$m->field_sumber})) {
                        $nilai = (float) $tier->{$m->field_sumber};
                        $terisi = true;
                        $sumberLabel = 'Grade Gaji: ' . $tier->grade_code . ' (' . $tier->nama . ')';
                    }
                    break;
                case 'employee':
                    $empVal = $employee->{$m->field_sumber} ?? null;
                    if ($empVal !== null) {
                        $nilai = is_numeric($empVal) ? (float) $empVal : $empVal;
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
            }

            $result[] = [
                'komponen' => $m->komponen_pph21,
                'label' => $m->label,
                'nilai' => $nilai,
                'terisi' => $terisi,
                'sumber_label' => $sumberLabel,
                'formula_tooltip' => $m->formula_tooltip,
                'is_auto' => $m->is_auto,
            ];

            if ($fieldTarget && $terisi) {
                $payload[$fieldTarget] = $nilai;
            }
        }

        $payload['ptkp_status'] = $employee->ptkp_status ?? 'TK/0';
        $payload['jumlah_anak'] = (int) ($employee->jumlah_anak ?? 0);
        $payload['employee_name'] = optional($employee->user)->name ?? $employee->nik;
        $payload['thr_id'] = $thr?->id;

        return response()->json([
            'success' => true,
            'data' => [
                'komponen' => $result,
                'payload' => $payload,
            ],
        ]);
    }

    public function terIndex(Request $request): JsonResponse
    {
        $query = PPH21TerCalculation::with('employee.user');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            $query->where('periode', $periode);
        }

        $data = $query->orderBy('created_at', 'desc')->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function terCalculate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'gaji_bruto' => 'required|numeric|min:0',
            'ptkp_status' => 'required|string|max:10',
        ]);

        $result = $this->pajakTERService->calculateMonthly(
            (float) $validated['gaji_bruto'],
            $validated['ptkp_status']
        );

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    private function autoPopulateFromMappings(array &$validated, Request $request, ?PPH21Calculation $existing = null): void
    {
        $employeeId = $validated['employee_id'] ?? $existing?->employee_id;
        $periode = $validated['periode'] ?? $existing?->periode;

        if (!$employeeId || !$periode) return;

        $fillResult = null;
        $autoReq = new Request(['employee_id' => $employeeId, 'periode' => $periode]);
        $fillResponse = $this->autoFill($autoReq);
        $fillData = $fillResponse->getData(true);

        if (($fillData['success'] ?? false) && ($fillData['data']['payload'] ?? false)) {
            $payload = $fillData['data']['payload'];
            $fieldMap = [
                'gaji_bruto', 'tunj_jabatan', 'tunj_makan', 'tunj_jht_perusahaan',
                'tunj_pph', 'premi_asuransi', 'thr', 'iuran_jht_pegawai',
                'iuran_jp_pegawai', 'iuran_pensiun', 'thr_id',
            ];

            foreach ($fieldMap as $field) {
                if (!$request->has($field) && !$existing) {
                    if (isset($payload[$field])) {
                        $validated[$field] = $payload[$field];
                    }
                }
            }

            if (!$request->has('ptkp_status') && !$existing) {
                $validated['ptkp_status'] = $payload['ptkp_status'] ?? 'TK/0';
            }
            if (!$request->has('jumlah_anak') && !$existing) {
                $validated['jumlah_anak'] = $payload['jumlah_anak'] ?? 0;
            }

            $validated['sumber_data'] = $fillData['data']['komponen'] ?? [];
        }
    }

    private function handleTerStore(array $validated, $user): JsonResponse
    {
        $ptkpStatus = $validated['ptkp_status'] ?? 'TK/0';
        $gajiBruto = (float) $validated['gaji_bruto'];

        $terResult = $this->pajakTERService->calculateMonthly($gajiBruto, $ptkpStatus);

        $data = array_merge($validated, [
            'total_1' => $gajiBruto,
            'total_2' => $gajiBruto * 12,
            'biaya_jabatan' => 0,
            'biaya_jabatan_rutin' => 0,
            'biaya_jabatan_thr' => 0,
            'total_3' => 0,
            'penghasilan_netto_bulan' => $gajiBruto,
            'penghasilan_netto_setahun' => $gajiBruto * 12,
            'ptkp' => (new PayrollService())->getPTKP($ptkpStatus, (int) ($validated['jumlah_anak'] ?? 0)),
            'pkp' => 0,
            'pph_lapisan_1' => 0,
            'pph_lapisan_2' => 0,
            'pph_lapisan_3' => 0,
            'pph_lapisan_4' => 0,
            'pph_lapisan_5' => 0,
            'total_pph_terutang' => $terResult['pph_ter'],
            'pph_perbulan' => $terResult['pph_ter'],
        ]);

        $pph = PPH21Calculation::create($data);

        PPH21TerCalculation::create([
            'employee_id' => $validated['employee_id'],
            'periode' => $validated['periode'],
            'metode' => 'ter',
            'kategori_ter' => $terResult['kategori_ter'],
            'gaji_bruto' => $gajiBruto,
            'tarif_efektif' => $terResult['tarif_efektif'],
            'pph_ter' => $terResult['pph_ter'],
        ]);

        $this->saveHistory($pph, 1, $user, 'Buat baru (TER)');

        return response()->json([
            'success' => true,
            'data' => $pph->load('employee'),
            'ter_detail' => $terResult,
        ], 201);
    }

    private function handleTerUpdate(array $validated, PPH21Calculation $pph21, $user): JsonResponse
    {
        $ptkpStatus = $validated['ptkp_status'] ?? $pph21->ptkp_status ?? 'TK/0';
        $gajiBruto = (float) $validated['gaji_bruto'];

        $terResult = $this->pajakTERService->calculateMonthly($gajiBruto, $ptkpStatus);

        $data = array_merge($validated, [
            'total_1' => $gajiBruto,
            'total_2' => $gajiBruto * 12,
            'biaya_jabatan' => 0,
            'biaya_jabatan_rutin' => 0,
            'biaya_jabatan_thr' => 0,
            'total_3' => 0,
            'penghasilan_netto_bulan' => $gajiBruto,
            'penghasilan_netto_setahun' => $gajiBruto * 12,
            'ptkp' => (new PayrollService())->getPTKP($ptkpStatus, (int) ($validated['jumlah_anak'] ?? $pph21->jumlah_anak ?? 0)),
            'pkp' => 0,
            'pph_lapisan_1' => 0,
            'pph_lapisan_2' => 0,
            'pph_lapisan_3' => 0,
            'pph_lapisan_4' => 0,
            'pph_lapisan_5' => 0,
            'total_pph_terutang' => $terResult['pph_ter'],
            'pph_perbulan' => $terResult['pph_ter'],
        ]);

        $pph21->update($data);

        PPH21TerCalculation::updateOrCreate(
            ['employee_id' => $pph21->employee_id, 'periode' => $pph21->periode],
            [
                'metode' => 'ter',
                'kategori_ter' => $terResult['kategori_ter'],
                'gaji_bruto' => $gajiBruto,
                'tarif_efektif' => $terResult['tarif_efektif'],
                'pph_ter' => $terResult['pph_ter'],
            ]
        );

        $this->saveHistory($pph21, $data['version'] ?? 2, $user, 'Update (TER)');

        return response()->json([
            'success' => true,
            'data' => $pph21->fresh()->load('employee'),
            'ter_detail' => $terResult,
        ]);
    }

    private function fixedDefaults(array $validated): array
    {
        return [
            'total_1' => 0,
            'total_2' => 0,
            'biaya_jabatan' => 0,
            'biaya_jabatan_rutin' => 0,
            'biaya_jabatan_thr' => 0,
            'total_3' => 0,
            'penghasilan_netto_bulan' => 0,
            'penghasilan_netto_setahun' => 0,
            'ptkp' => 0,
            'pkp' => 0,
            'pph_lapisan_1' => 0,
            'pph_lapisan_2' => 0,
            'pph_lapisan_3' => 0,
            'pph_lapisan_4' => 0,
            'pph_lapisan_5' => 0,
            'total_pph_terutang' => (float) ($validated['pph_perbulan'] ?? 0),
        ];
    }

    private function saveHistory(PPH21Calculation $pph, int $version, $user, string $keterangan = ''): void
    {
        try {
            PPH21History::create([
                'pph21_calculation_id' => $pph->id,
                'version' => $version,
                'data_snapshot' => $pph->fresh()->toArray(),
                'changed_by' => $user?->id ?? 1,
                'keterangan' => $keterangan,
            ]);
        } catch (\Exception $e) {
            // silently fail - history is non-critical
        }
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
}
