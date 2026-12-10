<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Payroll;
use App\Models\SalaryGroup;
use App\Models\SalaryTier;
use App\Models\SalaryIncreaseSetting;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SalaryPlanningController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $year = $request->year ?? Carbon::now()->format('Y');

        $totalEmployees = Employee::whereNull('tanggal_keluar')->count();

        $payrollsYearly = Payroll::where('periode', 'like', "{$year}%")
            ->selectRaw('COUNT(DISTINCT employee_id) as emp_count, COUNT(*) as total_slips, SUM(gaji_bersih) as total_thp, SUM(total_pendapatan) as total_pendapatan, SUM(total_potongan) as total_potongan')
            ->first();

        $monthlyPayroll = Payroll::where('periode', 'like', "{$year}%")
            ->selectRaw("periode, COUNT(*) as count, ROUND(SUM(gaji_bersih)) as total")
            ->groupBy('periode')
            ->orderBy('periode')
            ->get()
            ->map(fn($m) => [
                'periode' => $m->periode,
                'count' => $m->count,
                'total' => (float) $m->total,
            ]);

        $lastYear = (int)$year - 1;
        $payrollsLastYear = Payroll::where('periode', 'like', "{$lastYear}%")
            ->selectRaw('SUM(gaji_bersih) as total_thp, SUM(total_pendapatan) as total_pendapatan')
            ->first();
        $prevYearTotal = (float)($payrollsLastYear->total_pendapatan ?? 0);
        $currentYearTotal = (float)($payrollsYearly->total_pendapatan ?? 0);

        $salaryGrowth = $prevYearTotal > 0 ? round((($currentYearTotal - $prevYearTotal) / $prevYearTotal) * 100, 2) : 0;

        $avgMonthlySalary = $currentYearTotal > 0 && count($monthlyPayroll) > 0
            ? round($currentYearTotal / count($monthlyPayroll), 2) : 0;

        $insentifQuery = DB::table('insentif_tambahan')
            ->where('periode', 'like', "{$year}%");

        $totalThr = (float) (clone $insentifQuery)->where('jenis', 'thr')->sum('jumlah');
        $totalBonus = (float) (clone $insentifQuery)->where('jenis', 'bonus')->sum('jumlah');

        $salaryTiers = SalaryTier::where('is_active', true)->count();
        $salaryIncreaseSettings = SalaryIncreaseSetting::where('is_active', true)->get();
        $avgIncrease = $salaryIncreaseSettings->avg('value') ?? 0;

        $avgGajiPokok = Employee::whereNull('tanggal_keluar')->where('gaji_pokok', '>', 0)->avg('gaji_pokok') ?? 0;

        $monthlyBudget = $currentYearTotal > 0
            ? round($currentYearTotal / max(count($monthlyPayroll), 1) * 12, 2)
            : 0;

        $monthlyForecast = [];
        for ($m = 1; $m <= 12; $m++) {
            $periode = sprintf('%s-%02d', $year, $m);
            $existing = collect($monthlyPayroll)->firstWhere('periode', $periode);
            $monthlyForecast[] = [
                'bulan' => $periode,
                'actual' => $existing ? $existing['total'] : null,
                'forecast' => $existing ? null : round($avgMonthlySalary, 2),
            ];
        }

        $salaryGroupTotals = SalaryGroup::where('periode', 'like', "{$year}%")
            ->selectRaw('SUM(gaji_pokok) as total_gaji_pokok, SUM(total_bruto) as total_bruto, SUM(take_home_pay) as total_thp, AVG(take_home_pay) as avg_thp, COUNT(DISTINCT employee_id) as emp_count')
            ->first();

        return response()->json([
            'success' => true,
            'data' => [
                'year' => (int) $year,
                'total_employees' => $totalEmployees,
                'total_salary_tiers' => $salaryTiers,

                'annual_payroll' => [
                    'total_pendapatan' => round($currentYearTotal, 2),
                    'total_potongan' => round((float)($payrollsYearly->total_potongan ?? 0), 2),
                    'total_thp' => round((float)($payrollsYearly->total_thp ?? 0), 2),
                    'total_slips' => $payrollsYearly->total_slips ?? 0,
                ],

                'total_thr' => $totalThr,
                'total_bonus' => $totalBonus,

                'avg_monthly_salary' => $avgMonthlySalary,
                'avg_gaji_pokok' => round($avgGajiPokok, 2),
                'salary_growth' => $salaryGrowth,
                'avg_increase_rate' => round($avgIncrease, 2),

                'budget_payroll' => round($monthlyBudget, 2),

                'salary_group' => [
                    'total_gaji_pokok' => round((float)($salaryGroupTotals->total_gaji_pokok ?? 0), 2),
                    'total_bruto' => round((float)($salaryGroupTotals->total_bruto ?? 0), 2),
                    'total_thp' => round((float)($salaryGroupTotals->total_thp ?? 0), 2),
                    'avg_thp' => round((float)($salaryGroupTotals->avg_thp ?? 0), 2),
                    'emp_count' => $salaryGroupTotals->emp_count ?? 0,
                ],

                'monthly_forecast' => $monthlyForecast,

                'increase_settings' => $salaryIncreaseSettings->map(fn($s) => [
                    'name' => $s->name,
                    'based_on' => $s->based_on,
                    'increase_type' => $s->increase_type,
                    'value' => $s->value,
                    'period' => $s->period,
                ]),
            ],
        ]);
    }
}
