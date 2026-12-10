<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Payroll;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $user->role;
        $isPegawai = $role === 'pegawai';
        $isExecutive = in_array($role, ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'komisaris', 'hrd', 'sdi', 'accounting', 'finance', 'kepala_divisi', 'kepala_cabang', 'kepala_kantor_kas', 'supervisor', 'auditor_internal', 'spi']);
        $employee = $isPegawai ? $user->employee : null;
        $empId = $employee?->id;
        $periode = $request->periode ?? Carbon::now()->format('Y-m');
        $year = substr($periode, 0, 4);

        // ================================================================
        // EMPLOYEE STATS
        // ================================================================
        if ($isPegawai) {
            $totalEmployees = 1;
            $employeesActive = $employee?->tanggal_keluar ? 0 : 1;
            $employeesInactive = $employee?->tanggal_keluar ? 1 : 0;
            $trainingCount = $employee && $employee->training_mulai ? 1 : 0;
            $kontrakCount = $employee && $employee->status_pegawai === 'PKWT' ? 1 : 0;
            $tetapCount = $employee && $employee->status_pegawai === 'TETAP' ? 1 : 0;
            $pensiunCount = $employee && $employee->tanggal_keluar ? 1 : 0;
            $genderCount = Employee::where('id', $empId)
                ->selectRaw("gender, 1 as count")->pluck('count', 'gender');
            $statusCount = Employee::where('id', $empId)
                ->selectRaw("employment_status, 1 as count")->pluck('count', 'employment_status');
        } else {
            $empQuery = Employee::query();

            $totalEmployees = (clone $empQuery)->count();
            $employeesActive = (clone $empQuery)->whereNull('tanggal_keluar')->count();
            $employeesInactive = (clone $empQuery)->whereNotNull('tanggal_keluar')->count();
            $trainingCount = (clone $empQuery)->whereNotNull('training_mulai')->count();
            $kontrakCount = (clone $empQuery)->where('status_pegawai', 'PKWT')->count();
            $tetapCount = (clone $empQuery)->where('status_pegawai', 'TETAP')->count();
            $pensiunCount = (clone $empQuery)->whereNotNull('tanggal_keluar')
                ->where(function($q) {
                    $q->where('alasan_resign', 'like', '%pensiun%')
                      ->orWhere('alasan_resign', 'like', '%Pensiun%');
                })->count();

            $genderCount = Employee::selectRaw("gender, COUNT(*) as count")
                ->groupBy('gender')->pluck('count', 'gender');
            $statusCount = Employee::selectRaw("employment_status, COUNT(*) as count")
                ->groupBy('employment_status')->pluck('count', 'employment_status');
        }

        // ================================================================
        // PAYROLL CURRENT PERIOD
        // ================================================================
        $payrollQuery = Payroll::where('periode', $periode);
        if ($empId) $payrollQuery->where('employee_id', $empId);
        $payrollsThisMonth = (clone $payrollQuery)->get();
        $totalPendapatan = $payrollsThisMonth->sum('total_pendapatan');
        $totalPotongan = $payrollsThisMonth->sum('total_potongan');
        $totalTakeHomePay = $payrollsThisMonth->sum('gaji_bersih');
        $totalPayrollProcessed = $payrollsThisMonth->count();
        $paidCount = $payrollsThisMonth->where('status', 'paid')->count();

        // ================================================================
        // FINANCIAL TOTALS (current year or period)
        // ================================================================
        if ($isExecutive) {
            // THR & Bonus from insentif_tambahan - current year
            $insentifQuery = DB::table('insentif_tambahan')
                ->where('periode', 'like', "{$year}%");
            if ($empId) $insentifQuery->where('employee_id', $empId);

            $totalThr = (clone $insentifQuery)->where('jenis', 'thr')->sum('jumlah');
            $totalBonus = (clone $insentifQuery)->where('jenis', 'bonus')->sum('jumlah');

            // Overtime
            $lemburQuery = DB::table('overtimes')
                ->where('periode', 'like', "{$year}%");
            if ($empId) $lemburQuery->where('employee_id', $empId);
            $totalLembur = (clone $lemburQuery)->sum('total_lembur_uu');

            // Loans active
            $pinjamanQuery = DB::table('loans');
            if ($empId) $pinjamanQuery->where('employee_id', $empId);
            $totalPinjaman = (clone $pinjamanQuery)
                ->whereIn('status', ['active', 'disetujui'])
                ->sum('total_pinjaman');

            // BPJS
            $bpjsQuery = DB::table('bpjs_calculations')
                ->where('periode', 'like', "{$year}%");
            if ($empId) $bpjsQuery->where('employee_id', $empId);
            $totalBpjs = (clone $bpjsQuery)->sum('total_iuran');

            // PPh21
            $pphQuery = DB::table('pph21_calculations')
                ->where('periode', 'like', "{$year}%");
            if ($empId) $pphQuery->where('employee_id', $empId);
            $totalPph21 = (clone $pphQuery)->sum('total_pph_terutang');
        } else {
            $totalThr = 0;
            $totalBonus = 0;
            $totalLembur = 0;
            $totalPinjaman = 0;
            $totalBpjs = 0;
            $totalPph21 = 0;
        }

        // ================================================================
        // CHART DATA - Monthly Payroll (annual)
        // ================================================================
        $monthlyPayroll = [];
        if ($isExecutive) {
            $monthlyPayrollData = Payroll::selectRaw(
                "periode, COUNT(*) as count, ROUND(SUM(gaji_bersih)) as total"
            )
                ->where('periode', 'like', "{$year}%")
                ->groupBy('periode')
                ->orderBy('periode')
                ->get();

            foreach ($monthlyPayrollData as $m) {
                $monthlyPayroll[] = [
                    'periode' => $m->periode,
                    'count' => $m->count,
                    'total' => (float) $m->total,
                ];
            }
        }

        // ================================================================
        // CHART DATA - Employee Growth (monthly)
        // ================================================================
        $employeeGrowth = [];
        if ($isExecutive) {
            $growthData = Employee::selectRaw(
                "strftime('%Y-%m', created_at) as bulan, COUNT(*) as count"
            )
                ->where('created_at', '>=', Carbon::now()->subMonths(12))
                ->groupBy('bulan')
                ->orderBy('bulan')
                ->get();

            foreach ($growthData as $g) {
                $employeeGrowth[] = [
                    'bulan' => $g->bulan,
                    'count' => $g->count,
                ];
            }
        }

        // ================================================================
        // CHART DATA - Turnover
        // ================================================================
        $turnoverData = [];
        if ($isExecutive) {
            $masuk = Employee::where('created_at', '>=', Carbon::now()->subMonths(12))->count();
            $keluar = Employee::whereNotNull('tanggal_keluar')
                ->where('tanggal_keluar', '>=', Carbon::now()->subMonths(12))
                ->count();
            $totalAwal = Employee::where('created_at', '<', Carbon::now()->subMonths(12))->count();
            $turnoverData = [
                'masuk' => $masuk,
                'keluar' => $keluar,
                'total_awal' => $totalAwal,
            ];
        }

        // ================================================================
        // TOP / BOTTOM PERFORMERS (by gaji_pokok)
        // ================================================================
        $topPerformers = [];
        $bottomPerformers = [];
        if ($isExecutive) {
            $performers = Employee::with('user:id,name')
                ->whereHas('user')
                ->where('gaji_pokok', '>', 0)
                ->orderBy('gaji_pokok', 'desc')
                ->take(5)
                ->get()
                ->map(fn($e) => [
                    'nama' => $e->user?->name ?? $e->nik,
                    'nik' => $e->nik,
                    'gaji_pokok' => (float) $e->gaji_pokok,
                    'position_name' => optional($e->position)->nama ?? $e->position,
                ]);

            $topPerformers = $performers->values();

            $bottomPerformers = Employee::with('user:id,name')
                ->whereHas('user')
                ->where('gaji_pokok', '>', 0)
                ->orderBy('gaji_pokok', 'asc')
                ->take(5)
                ->get()
                ->map(fn($e) => [
                    'nama' => $e->user?->name ?? $e->nik,
                    'nik' => $e->nik,
                    'gaji_pokok' => (float) $e->gaji_pokok,
                    'position_name' => optional($e->position)->nama ?? $e->position,
                ]);

            $bottomPerformers = $bottomPerformers->values();
        }

        // ================================================================
        // RECENT PAYROLLS
        // ================================================================
        $recentQuery = Payroll::with('employee.user')->where('periode', $periode);
        if ($empId) $recentQuery->where('employee_id', $empId);
        $recentPayrolls = $recentQuery->orderBy('gaji_bersih', 'desc')
            ->take(5)->get()
            ->map(fn($p) => [
                'id' => $p->id,
                'nama' => $p->employee?->user?->name ?? $p->employee?->nik ?? '-',
                'nik' => $p->employee?->nik ?? '-',
                'gaji_bersih' => (float) $p->gaji_bersih,
                'status' => $p->status,
            ]);

        // ================================================================
        // RESPONSE
        // ================================================================
        return response()->json([
            'success' => true,
            'data' => [
                'role' => $role,
                'periode' => $periode,

                // Employee
                'total_employees' => $totalEmployees,
                'employees_active' => $employeesActive,
                'employees_inactive' => $employeesInactive,
                'employees_training' => $trainingCount,
                'employees_kontrak' => $kontrakCount,
                'employees_tetap' => $tetapCount,
                'employees_pensiun' => $pensiunCount,
                'gender_count' => $genderCount,
                'status_count' => $statusCount,

                // Payroll
                'total_payroll_processed' => $totalPayrollProcessed,
                'paid_count' => $paidCount,
                'total_pendapatan' => round($totalPendapatan, 2),
                'total_potongan' => round($totalPotongan, 2),
                'total_take_home_pay' => round($totalTakeHomePay, 2),

                // Financial
                'total_thr' => round($totalThr, 2),
                'total_bonus' => round($totalBonus, 2),
                'total_lembur' => round($totalLembur, 2),
                'total_pinjaman' => round($totalPinjaman, 2),
                'total_bpjs' => round($totalBpjs, 2),
                'total_pph21' => round($totalPph21, 2),

                // Charts
                'monthly_payroll' => $monthlyPayroll,
                'employee_growth' => $employeeGrowth,
                'turnover' => $turnoverData,

                // Performers
                'top_performers' => $topPerformers,
                'bottom_performers' => $bottomPerformers,

                // Recent
                'recent_payrolls' => $recentPayrolls,
            ],
        ]);
    }
}
