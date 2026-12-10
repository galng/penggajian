<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\GradeScaleRef;
use App\Models\SalaryTier;
use App\Models\SalaryGroup;
use App\Models\MappingGradeJabatan;
use App\Models\Payroll;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GradeDashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $user->role;
        $isPegawai = $role === 'pegawai';
        $isExecutive = in_array($role, ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'komisaris', 'hrd', 'sdi', 'accounting', 'finance', 'kepala_divisi', 'kepala_cabang', 'kepala_kantor_kas', 'supervisor', 'auditor_internal', 'spi', 'it_administrator']);
        $employee = $isPegawai ? $user->employee : null;
        $empId = $employee?->id;
        $periode = $request->periode ?? Carbon::now()->format('Y-m');
        $year = substr($periode, 0, 4);

        // 1. Total Grade Aktif
        $totalGradeAktif = GradeScaleRef::where('is_active', true)->count();

        // 2. Jumlah Pegawai per Grade (via mapping)
        $pegawaiPerGrade = [];
        if ($isExecutive) {
            $pegawaiPerGrade = MappingGradeJabatan::selectRaw('grade_code, COUNT(DISTINCT e.id) as total')
                ->leftJoin('employees as e', 'mapping_grade_jabatan.position_id', '=', 'e.position_id')
                ->whereNull('e.tanggal_keluar')
                ->where('mapping_grade_jabatan.is_active', true)
                ->groupBy('grade_code')
                ->orderByDesc('total')
                ->get()
                ->map(fn($g) => ['grade_code' => $g->grade_code, 'total' => (int) $g->total]);
        }

        // 3. Distribusi Pegawai per Jabatan
        $distribusiJabatan = Employee::selectRaw("COALESCE(p.kategori, 'staff') as kategori, COUNT(*) as total")
            ->leftJoin('positions as p', 'employees.position_id', '=', 'p.id')
            ->whereNull('employees.tanggal_keluar')
            ->groupBy(DB::raw("COALESCE(p.kategori, 'staff')"))
            ->orderByDesc('total')
            ->get()
            ->map(fn($d) => ['kategori' => $d->kategori, 'total' => (int) $d->total]);

        $maxDist = $distribusiJabatan->max('total') ?: 1;

        // 4-9. Financial data from SalaryGroup / Payroll
        $salaryGroupQuery = SalaryGroup::where('periode', $periode);
        if ($empId) $salaryGroupQuery->where('employee_id', $empId);

        $salaryGroups = (clone $salaryGroupQuery)->get();
        $sgCount = $salaryGroups->count();

        $totalBebanGaji = $salaryGroups->sum('gaji_pokok');
        $totalTunjangan = $salaryGroups->sum(function($sg) {
            return (float)$sg->tunj_fungsional + (float)$sg->tunj_komunikasi + (float)$sg->tunj_struktural
                + (float)$sg->tunj_jobdesc + (float)$sg->tunj_kendaraan + (float)$sg->tunj_pendidikan
                + (float)$sg->tunj_masakerja + (float)$sg->tunj_insentif + (float)$sg->tunj_makan
                + (float)$sg->tunj_pph + (float)$sg->tunj_jamsostek;
        });
        $totalPotongan = $salaryGroups->sum('total_potongan');
        $estimasiPayroll = $salaryGroups->sum('take_home_pay');

        $payrollPeriod = Payroll::where('periode', $periode);
        if ($empId) $payrollPeriod->where('employee_id', $empId);
        $payrollCount = (clone $payrollPeriod)->count();

        // 5. Rata-rata Gaji per Grade (via SalaryTier)
        $rataGajiPerGrade = SalaryTier::where('is_active', true)
            ->selectRaw('grade_code, AVG(gaji_pokok) as avg_gaji, COUNT(*) as total_tier')
            ->groupBy('grade_code')
            ->get()
            ->map(fn($g) => [
                'grade_code' => $g->grade_code,
                'avg_gaji' => round((float) $g->avg_gaji, 2),
                'total_tier' => (int) $g->total_tier,
            ]);

        // 6. Rata-rata Gaji per Divisi (via Employee -> Position)
        $rataGajiPerDivisi = Employee::selectRaw("COALESCE(p.kategori, 'staff') as divisi, AVG(e.gaji_pokok) as avg_gaji, COUNT(*) as total")
            ->from('employees as e')
            ->leftJoin('positions as p', 'e.position_id', '=', 'p.id')
            ->whereNull('e.tanggal_keluar')
            ->where('e.gaji_pokok', '>', 0)
            ->groupBy(DB::raw("COALESCE(p.kategori, 'staff')"))
            ->orderByDesc('avg_gaji')
            ->get()
            ->map(fn($d) => [
                'divisi' => $d->divisi,
                'avg_gaji' => round((float) $d->avg_gaji, 2),
                'total' => (int) $d->total,
            ]);

        // 10. Komposisi Gaji (Pokok vs Tunjangan) - percentage
        $komposisiGaji = [];
        if ($sgCount > 0) {
            $totalBruto = $salaryGroups->sum('total_bruto') ?: 1;
            $totalPokok = $salaryGroups->sum('gaji_pokok');
            $komposisiGaji = [
                'gaji_pokok' => round(($totalPokok / $totalBruto) * 100, 1),
                'tunjangan' => round(($totalTunjangan / $totalBruto) * 100, 1),
                'total_bruto' => round($totalBruto, 2),
            ];
        }

        // 11. Grafik Kenaikan Gaji Tahunan (year-over-year from payrolls or salary groups)
        $kenaikanGajiTahunan = [];
        if ($isExecutive) {
            $yearlyData = SalaryGroup::selectRaw("SUBSTR(periode, 1, 4) as tahun, AVG(gaji_pokok) as avg_gaji, AVG(take_home_pay) as avg_thp, COUNT(DISTINCT employee_id) as emp_count")
                ->where('periode', '>=', Carbon::now()->subYears(3)->format('Y-m'))
                ->groupBy('tahun')
                ->orderBy('tahun')
                ->get()
                ->map(fn($y) => [
                    'tahun' => $y->tahun,
                    'avg_gaji' => round((float) $y->avg_gaji, 2),
                    'avg_thp' => round((float) $y->avg_thp, 2),
                    'emp_count' => (int) $y->emp_count,
                ]);
            $kenaikanGajiTahunan = $yearlyData;
        }

        // 12. Grafik Sebaran Grade
        $sebaranGrade = [];
        if ($isExecutive) {
            $sebaranGrade = GradeScaleRef::where('is_active', true)
                ->orderBy('urutan')
                ->get()
                ->map(fn($g) => [
                    'grade_code' => $g->grade_code,
                    'grade_name' => $g->grade_name ?? $g->grade_code,
                    'kategori' => $g->kategori ?? '-',
                    'level' => $g->level,
                    'min_salary' => (float) ($g->min_salary ?? 0),
                    'max_salary' => (float) ($g->max_salary ?? 0),
                ]);
        }

        // 13. Top 10 Grade dengan Pegawai Terbanyak
        $top10Grade = [];
        if ($isExecutive) {
            $top10Grade = MappingGradeJabatan::selectRaw('mapping_grade_jabatan.grade_code, COUNT(DISTINCT e.id) as total')
                ->leftJoin('employees as e', 'mapping_grade_jabatan.position_id', '=', 'e.position_id')
                ->whereNull('e.tanggal_keluar')
                ->where('mapping_grade_jabatan.is_active', true)
                ->groupBy('mapping_grade_jabatan.grade_code')
                ->orderByDesc('total')
                ->limit(10)
                ->get()
                ->map(fn($g) => ['grade_code' => $g->grade_code, 'total' => (int) $g->total]);
        }

        // 14. Perbandingan Budget vs Realisasi
        $budgetVsRealisasi = [];
        if ($isExecutive) {
            $monthlyActual = SalaryGroup::where('periode', 'like', "{$year}%")
                ->selectRaw("periode, ROUND(SUM(take_home_pay)) as realisasi, ROUND(SUM(gaji_pokok)) as budget")
                ->groupBy('periode')
                ->orderBy('periode')
                ->get()
                ->map(fn($m) => [
                    'periode' => $m->periode,
                    'budget' => (float) ($m->budget ?? 0),
                    'realisasi' => (float) ($m->realisasi ?? 0),
                ]);
            $budgetVsRealisasi = $monthlyActual;
        }

        // 15. Persentase Pegawai Berdasarkan Rentang Gaji
        $rentangGaji = [];
        if ($isExecutive) {
            $buckets = [
                ['min' => 0, 'max' => 2000000, 'label' => '< Rp2jt'],
                ['min' => 2000000, 'max' => 5000000, 'label' => 'Rp2-5jt'],
                ['min' => 5000000, 'max' => 10000000, 'label' => 'Rp5-10jt'],
                ['min' => 10000000, 'max' => 20000000, 'label' => 'Rp10-20jt'],
                ['min' => 20000000, 'max' => 50000000, 'label' => 'Rp20-50jt'],
                ['min' => 50000000, 'max' => PHP_INT_MAX, 'label' => '> Rp50jt'],
            ];
            $totalWithSalary = Employee::whereNull('tanggal_keluar')->where('gaji_pokok', '>', 0)->count() ?: 1;
            foreach ($buckets as $bucket) {
                $count = Employee::whereNull('tanggal_keluar')
                    ->where('gaji_pokok', '>=', $bucket['min'])
                    ->where('gaji_pokok', '<', $bucket['max'])
                    ->count();
                $rentangGaji[] = [
                    'label' => $bucket['label'],
                    'count' => $count,
                    'persentase' => round(($count / $totalWithSalary) * 100, 1),
                ];
            }
        }

        // 16. Notifikasi - Grade belum punya struktur gaji
        $gradeTanpaStruktur = GradeScaleRef::where('is_active', true)
            ->whereNotIn('grade_code', function($q) {
                $q->select('grade_code')->from('salary_tiers')->where('is_active', true);
            })
            ->get(['grade_code', 'grade_name']);

        // 17. Notifikasi - Struktur gaji akan berakhir (dalam 30 hari)
        $tierAkanBerakhir = SalaryTier::where('is_active', true)
            ->whereNotNull('berlaku_sampai')
            ->where('berlaku_sampai', '>=', Carbon::now())
            ->where('berlaku_sampai', '<=', Carbon::now()->addDays(30))
            ->with('position')
            ->get()
            ->map(fn($t) => [
                'id' => $t->id,
                'nama' => $t->nama,
                'grade_code' => $t->grade_code,
                'position_name' => $t->position?->nama ?? '-',
                'berlaku_sampai' => $t->berlaku_sampai,
            ]);

        // Total employees active
        $totalEmployees = Employee::whereNull('tanggal_keluar')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_grade_aktif' => $totalGradeAktif,
                'total_employees' => $totalEmployees,
                'pegawai_per_grade' => $pegawaiPerGrade,
                'distribusi_jabatan' => $distribusiJabatan,
                'max_distribusi' => $maxDist,
                'total_beban_gaji_bulanan' => round($totalBebanGaji, 2),
                'total_tunjangan_bulanan' => round($totalTunjangan, 2),
                'total_potongan_bulanan' => round($totalPotongan, 2),
                'estimasi_payroll_bulan_berjalan' => round($estimasiPayroll, 2),
                'payroll_count' => $payrollCount,
                'rata_gaji_per_grade' => $rataGajiPerGrade,
                'rata_gaji_per_divisi' => $rataGajiPerDivisi,
                'komposisi_gaji' => $komposisiGaji,
                'kenaikan_gaji_tahunan' => $kenaikanGajiTahunan,
                'sebaran_grade' => $sebaranGrade,
                'top_10_grade' => $top10Grade,
                'budget_vs_realisasi' => $budgetVsRealisasi,
                'rentang_gaji' => $rentangGaji,
                'grade_tanpa_struktur' => $gradeTanpaStruktur,
                'tier_akan_berakhir' => $tierAkanBerakhir,
                'role' => $role,
                'periode' => $periode,
                'sg_count' => $sgCount,
            ],
        ]);
    }
}
