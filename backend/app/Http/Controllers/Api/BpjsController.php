<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BpjsCalculation;
use App\Models\BpjsSetting;
use App\Models\Employee;
use App\Models\SalaryGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\PeriodLockService;
use App\Services\SalaryCompletenessService;

class BpjsController extends Controller
{
    use ScopesPegawaiData;

    private ?\Illuminate\Support\Collection $_settings = null;

    /** Kolom komponen gaji (SalaryGroup) yang bisa dipakai sebagai dasar perhitungan. */
    private const SALARY_COMPONENTS = [
        'gaji_pokok', 'tunj_struktural', 'tunj_fungsional', 'tunj_komunikasi',
        'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja',
        'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek',
    ];

    private function loadSettings(): \Illuminate\Support\Collection
    {
        if ($this->_settings === null) {
            $this->_settings = BpjsSetting::where('is_active', true)->get()->keyBy('component');
        }
        return $this->_settings;
    }

    /**
     * Menentukan dasar perhitungan satu komponen BPJS.
     *
     * Urutan prioritas:
     * 1. dasar_perhitungan eksplisit (5 nilai kanonik + 2 nilai lama 'gaji'/'gaji_bpjs').
     * 2. 'custom_formula' memakai array komponen_gaji yang dicentang di tab Komponen Gaji
     *    (fallback: gaji + tunj. struktural bila tidak ada yang dicentang).
     * 3. Nilai kosong/tidak dikenal → perilaku lama (JHT/JKK/JKM: gaji+struktural, JP/JPK: gaji pokok).
     */
    private function resolveDasar(?\App\Models\BpjsSetting $setting, string $component, float $dasarGaji, float $dasarBpjs, array $komponenMap): float
    {
        $dasar = $setting?->dasar_perhitungan;

        switch ($dasar) {
            case 'custom_formula':
                $komponen = is_array($setting?->komponen_gaji) ? $setting->komponen_gaji : [];
                if (!empty($komponen)) {
                    return $this->sumKomponen($komponenMap, $komponen);
                }
                return $dasarBpjs;
            case 'gaji_pokok':
            case 'gaji':
                return $dasarGaji;
            case 'gaji_bpjs':
                return $dasarBpjs;
            case 'penghasilan_tetap':
            case 'penghasilan_bruto':
                return $this->sumKomponen($komponenMap, self::SALARY_COMPONENTS);
            default:
                // Perilaku lama untuk data lama / nilai tidak dikenal
                return in_array($component, ['JHT', 'JKK', 'JKM'], true) ? $dasarBpjs : $dasarGaji;
        }
    }

    private function sumKomponen(array $komponenMap, array $keys): float
    {
        $total = 0.0;
        foreach ($keys as $key) {
            $total += (float) ($komponenMap[$key] ?? 0);
        }
        return $total;
    }

    private function applyRounding(float $value, ?string $method): float
    {
        switch ($method) {
            case 'up':
                return ceil($value);
            case 'down':
                return floor($value);
            case 'thousands':
                return round($value / 1000) * 1000;
            case 'hundreds':
                return round($value / 100) * 100;
            default:
                return round($value, 2);
        }
    }

    private function calculateAmounts(float $dasarGaji, float $dasarBpjs, array $komponenMap = []): array
    {
        $settings = $this->loadSettings();

        $jht = $settings->get('JHT');
        $jkk = $settings->get('JKK');
        $jkm = $settings->get('JKM');
        $jp  = $settings->get('JP');
        $jpk = $settings->get('JPK');

        $jhtDasar = $this->resolveDasar($jht, 'JHT', $dasarGaji, $dasarBpjs, $komponenMap);
        $jkkDasar = $this->resolveDasar($jkk, 'JKK', $dasarGaji, $dasarBpjs, $komponenMap);
        $jkmDasar = $this->resolveDasar($jkm, 'JKM', $dasarGaji, $dasarBpjs, $komponenMap);
        $jpDasar  = $this->resolveDasar($jp, 'JP', $dasarGaji, $dasarBpjs, $komponenMap);
        $jpkDasar = $this->resolveDasar($jpk, 'JPK', $dasarGaji, $dasarBpjs, $komponenMap);

        if ($jht && $jht->max_wage && $jhtDasar > $jht->max_wage) $jhtDasar = $jht->max_wage;
        if ($jkk && $jkk->max_wage && $jkkDasar > $jkk->max_wage) $jkkDasar = $jkk->max_wage;
        if ($jkm && $jkm->max_wage && $jkmDasar > $jkm->max_wage) $jkmDasar = $jkm->max_wage;
        if ($jp  && $jp->max_wage  && $jpDasar  > $jp->max_wage)  $jpDasar  = $jp->max_wage;
        if ($jpk && $jpk->max_wage && $jpkDasar > $jpk->max_wage) $jpkDasar = $jpk->max_wage;

        $jhtPerusahaan  = $jht ? $this->applyRounding($jhtDasar * ($jht->company_rate / 100), $jht->rounding_method) : 0;
        $jkkPerusahaan  = $jkk ? $this->applyRounding($jkkDasar * ($jkk->company_rate / 100), $jkk->rounding_method) : 0;
        $jkmPerusahaan  = $jkm ? $this->applyRounding($jkmDasar * ($jkm->company_rate / 100), $jkm->rounding_method) : 0;
        $jpPerusahaan   = $jp  ? $this->applyRounding($jpDasar  * ($jp->company_rate / 100), $jp->rounding_method)  : 0;
        $jpkPerusahaan  = $jpk ? $this->applyRounding($jpkDasar * ($jpk->company_rate / 100), $jpk->rounding_method) : 0;

        $jpPegawai  = $jp  ? $this->applyRounding($jpDasar * ($jp->employee_rate / 100), $jp->rounding_method)  : 0;
        $jhtPegawai = $jht ? $this->applyRounding(($jhtDasar * ($jht->employee_rate / 100)) + ($jht->fixed_component ?? 0), $jht->rounding_method) : 0;

        return [
            'upah_sebulan' => $dasarBpjs,
            'jht_perusahaan' => $jhtPerusahaan,
            'jkk_jkm_perusahaan' => round($jkkPerusahaan + $jkmPerusahaan, 2),
            'jp_perusahaan' => $jpPerusahaan,
            'jpk_perusahaan' => $jpkPerusahaan,
            'jp_pegawai' => $jpPegawai,
            'jht_pegawai' => $jhtPegawai,
            'total_tunjangan' => round($jhtPerusahaan + $jkkPerusahaan + $jkmPerusahaan + $jpPerusahaan + $jpkPerusahaan, 2),
            'total_iuran' => round($jpPegawai + $jhtPegawai, 2),
        ];
    }

    /**
     * @return array{0: float, 1: float, 2: array<string, float>} [$dasarGaji, $dasarBpjs, $komponenMap]
     */
    private function getUpah(Employee $employee, string $periode): array
    {
        $salaryGroup = SalaryGroup::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        if ($salaryGroup) {
            $komponenMap = [];
            foreach (self::SALARY_COMPONENTS as $col) {
                $komponenMap[$col] = (float) ($salaryGroup->{$col} ?? 0);
            }
            $dasarGaji = $komponenMap['gaji_pokok'];
            $dasarBpjs = $dasarGaji + $komponenMap['tunj_struktural'];
            return [$dasarGaji, $dasarBpjs, $komponenMap];
        }

        $dasarGaji = (float) $employee->getGradeGajiPokok();
        $komponenMap = [];
        foreach (self::SALARY_COMPONENTS as $col) {
            $komponenMap[$col] = $col === 'gaji_pokok' ? $dasarGaji : 0.0;
        }

        return [$dasarGaji, $dasarGaji, $komponenMap];
    }

    public function index(Request $request): JsonResponse
    {
        $query = BpjsCalculation::with('employee');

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
            'upah_sebulan' => 'nullable|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Perhitungan BPJS');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'BPJS');

        $employee = Employee::findOrFail($validated['employee_id']);
        [$dasarGaji, $dasarBpjs, $komponenMap] = $this->getUpah($employee, $validated['periode']);

        $upahRequest = (float) ($validated['upah_sebulan'] ?? 0);
        if ($upahRequest > 0) {
            $dasarBpjs = $upahRequest;
        }

        $amounts = $this->calculateAmounts($dasarGaji, $dasarBpjs, $komponenMap);
        $validated = array_merge($validated, $amounts);

        $bpjs = BpjsCalculation::create($validated);

        return response()->json([
            'success' => true,
            'data' => $bpjs->load('employee'),
        ], 201);
    }

    public function show(Request $request, BpjsCalculation $bpjs): JsonResponse
    {
        $this->denyIfNotOwnData($request, $bpjs);
        return response()->json([
            'success' => true,
            'data' => $bpjs->load('employee'),
        ]);
    }

    public function update(Request $request, BpjsCalculation $bpjs): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'upah_sebulan' => 'nullable|numeric|min:0',
        ]);

        PeriodLockService::guard($validated['periode'], 'Perhitungan BPJS');

        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $validated['periode'], 'BPJS');

        $employee = Employee::findOrFail($validated['employee_id']);
        [$dasarGaji, $dasarBpjs, $komponenMap] = $this->getUpah($employee, $validated['periode']);

        $upahRequest = (float) ($validated['upah_sebulan'] ?? 0);
        if ($upahRequest > 0) {
            $dasarBpjs = $upahRequest;
        }

        $amounts = $this->calculateAmounts($dasarGaji, $dasarBpjs, $komponenMap);
        $validated = array_merge($validated, $amounts);

        $bpjs->update($validated);

        return response()->json([
            'success' => true,
            'data' => $bpjs->load('employee'),
        ]);
    }

    public function calculate(Request $request): JsonResponse
    {
        $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'periode' => 'required|string|max:7',
            'upah_sebulan' => 'nullable|numeric|min:0',
        ]);

        $employee = Employee::findOrFail($request->employee_id);
        [$dasarGaji, $dasarBpjs, $komponenMap] = $this->getUpah($employee, $request->periode);

        $upahRequest = (float) ($request->upah_sebulan ?? 0);
        if ($upahRequest > 0) {
            $dasarBpjs = $upahRequest;
        }

        $amounts = $this->calculateAmounts($dasarGaji, $dasarBpjs, $komponenMap);
        $settings = $this->loadSettings();

        return response()->json([
            'success' => true,
            'data' => [
                'dasar_gaji' => $dasarGaji,
                'dasar_bpjs' => $dasarBpjs,
                'amounts' => $amounts,
                'settings' => $settings->values(),
            ],
        ]);
    }

    public function calculateAll(Request $request): JsonResponse
    {
        $request->validate([
            'periode' => 'required|string|max:7',
        ]);

        $periode = $request->periode;
        PeriodLockService::guard($periode, 'Perhitungan BPJS semua pegawai');

        $employees = Employee::where('is_active', true)->get();
        $settings = $this->loadSettings();
        $results = [];

        foreach ($employees as $employee) {
            [$dasarGaji, $dasarBpjs, $komponenMap] = $this->getUpah($employee, $periode);
            $amounts = $this->calculateAmounts($dasarGaji, $dasarBpjs, $komponenMap);

            $existing = BpjsCalculation::where('employee_id', $employee->id)
                ->where('periode', $periode)
                ->first();

            if ($existing) {
                $existing->update($amounts);
            } else {
                BpjsCalculation::create(array_merge(
                    ['employee_id' => $employee->id, 'periode' => $periode],
                    $amounts
                ));
            }

            $results[] = [
                'employee_id' => $employee->id,
                'employee_name' => $employee->user?->name ?? $employee->nik,
                'amounts' => $amounts,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $results,
            'message' => 'Berhasil menghitung BPJS untuk ' . count($results) . ' pegawai',
        ]);
    }

    public function generateNextPeriod(Request $request): JsonResponse
    {
        $request->validate([
            'from_periode' => 'required|string|max:7',
        ]);

        $fromPeriode = $request->input('from_periode');
        $nextPeriode = $this->nextPeriode($fromPeriode);

        $records = BpjsCalculation::where('periode', $fromPeriode)->get();

        if ($records->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => "Tidak ada data BPJS di periode {$fromPeriode}.",
            ], 200);
        }

        $created = 0;
        $skipped = 0;

        foreach ($records as $record) {
            $exists = BpjsCalculation::where('employee_id', $record->employee_id)
                ->where('periode', $nextPeriode)
                ->exists();

            if ($exists) {
                $skipped++;
                continue;
            }

            $newRecord = $record->replicate();
            $newRecord->periode = $nextPeriode;
            $newRecord->verified_by = null;
            $newRecord->verified_at = null;
            $newRecord->approved_by = null;
            $newRecord->approved_at = null;
            $newRecord->save();
            $created++;
        }

        return response()->json([
            'success' => true,
            'message' => "Berhasil menyalin {$created} data BPJS ke {$nextPeriode}" . ($skipped > 0 ? ", {$skipped} sudah ada (dilewati)." : "."),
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

    public function destroy(BpjsCalculation $bpjs): JsonResponse
    {
        $bpjs->delete();

        return response()->json([
            'success' => true,
            'message' => 'BPJS calculation deleted successfully.',
        ]);
    }
}
