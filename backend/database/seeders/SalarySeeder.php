<?php

namespace Database\Seeders;

use App\Models\BpjsCalculation;
use App\Models\Employee;
use App\Models\Incentive;
use App\Models\Overtime;
use App\Models\PPH21Calculation;
use App\Models\SalaryGroup;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class SalarySeeder extends Seeder
{
    public function run(): void
    {
        $periode = now()->format('Y-m');
        $employees = Employee::all();

        // Hapus data periode ini agar bisa di-seed ulang tanpa duplikat
        foreach ($employees as $employee) {
            $employee->attendances()->where('tanggal', 'like', "$periode%")->delete();
            $employee->incentives()->where('periode', $periode)->delete();
            $employee->overtimes()->where('periode', $periode)->delete();
        }
        \App\Models\SalaryGroup::where('periode', $periode)->delete();
        \App\Models\PPH21Calculation::where('periode', $periode)->delete();
        \App\Models\BpjsCalculation::where('periode', $periode)->delete();

        foreach ($employees as $employee) {
            $salaryGroup = SalaryGroup::updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                SalaryGroup::factory()->make()->toArray()
            );

            PPH21Calculation::updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                [
                    'gaji_bruto' => $salaryGroup->total_bruto,
                    'tunj_jabatan' => round($salaryGroup->gaji_pokok * 0.05, 2),
                    'tunj_makan' => $salaryGroup->tunj_makan,
                    'tunj_jht_perusahaan' => round($salaryGroup->gaji_pokok * 0.037, 2),
                    'total_1' => $salaryGroup->total_bruto,
                    'thr' => 0,
                    'total_2' => $salaryGroup->total_bruto,
                    'biaya_jabatan' => round(min($salaryGroup->gaji_pokok * 0.05, 500000), 2),
                    'iuran_pensiun_jht' => round($salaryGroup->gaji_pokok * 0.02, 2),
                    'penghasilan_netto_bulan' => $salaryGroup->total_bruto,
                    'penghasilan_netto_setahun' => $salaryGroup->total_bruto * 12,
                    'ptkp' => 54000000,
                    'pkp' => max(0, ($salaryGroup->total_bruto * 12) - 54000000),
                    'total_pph_terutang' => 0,
                    'pph_perbulan' => 0,
                ]
            );

            BpjsCalculation::updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                [
                    'upah_sebulan' => $salaryGroup->gaji_pokok,
                    'jht_perusahaan' => round($salaryGroup->gaji_pokok * 0.037, 2),
                    'jkk_jkm_perusahaan' => round($salaryGroup->gaji_pokok * 0.0054, 2),
                    'jp_perusahaan' => round($salaryGroup->gaji_pokok * 0.02, 2),
                    'jpk_perusahaan' => round($salaryGroup->gaji_pokok * 0.05, 2),
                    'jp_pegawai' => round($salaryGroup->gaji_pokok * 0.01, 2),
                    'jht_pegawai' => round($salaryGroup->gaji_pokok * 0.02, 2),
                    'total_tunjangan' => round($salaryGroup->gaji_pokok * 0.1324, 2),
                    'total_iuran' => round($salaryGroup->gaji_pokok * 0.03, 2),
                ]
            );

            $this->createAttendances($employee, $periode);
            $this->createIncentive($employee, $periode);
            $this->createOvertime($employee, $periode);
        }
    }

    private function createAttendances(Employee $employee, string $periode): void
    {
        $yearMonth = Carbon::createFromFormat('Y-m', $periode);
        $daysInMonth = $yearMonth->daysInMonth;

        for ($day = 1; $day <= $daysInMonth; $day++) {
            $date = $yearMonth->copy()->day($day);

            if ($date->isWeekend()) {
                continue;
            }

            $status = fake()->randomElement([
                'hadir', 'hadir', 'hadir', 'hadir', 'hadir',
                'hadir', 'hadir', 'hadir', 'hadir', 'hadir',
                'sakit', 'hadir', 'hadir', 'ijin', 'hadir',
                'hadir', 'hadir', 'hadir', 'hadir', 'hadir',
                'hadir', 'hadir',
            ]);

            $data = [
                'employee_id' => $employee->id,
                'tanggal' => $date->format('Y-m-d'),
                'status' => $status,
                'is_meal_allowance' => $status === 'hadir',
                'meal_allowance_amount' => $status === 'hadir' ? 25000 : 0,
                'transport_allowance' => $status === 'hadir' ? 15000 : 0,
            ];

            if ($status === 'hadir') {
                $data['check_in'] = fake()->randomElement(['07:30', '07:45', '08:00', '08:15']);
                $data['check_out'] = fake()->randomElement(['16:30', '17:00', '17:30']);
            } elseif ($status === 'terlambat') {
                $data['check_in'] = fake()->randomElement(['08:30', '09:00', '09:30']);
                $data['check_out'] = '17:00';
            }

            $employee->attendances()->updateOrCreate(
                ['employee_id' => $employee->id, 'tanggal' => $date->format('Y-m-d')],
                $data
            );
        }
    }

    private function createIncentive(Employee $employee, string $periode): void
    {
        if (fake()->boolean(60)) {
            $nominalDepo = fake()->numberBetween(5000000, 50000000);
            $rate = fake()->randomFloat(2, 0.5, 5);

            $employee->incentives()->updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                [
                    'nominal_depo' => $nominalDepo,
                    'persentase_rate' => $rate,
                    'insentif_diterima' => round($nominalDepo * $rate / 100, 2),
                    'kelompok' => fake()->randomElement(['Penanggung Jawab', 'Koordinator', 'Staff']),
                ]
            );
        }
    }

    private function createOvertime(Employee $employee, string $periode): void
    {
        if (fake()->boolean(50)) {
            $gajiDiterima = fake()->numberBetween(3000000, 15000000);
            $upahPerjam = round($gajiDiterima / 173, 2);
            $totalJam = fake()->numberBetween(2, 20);

            $employee->overtimes()->updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                [
                    'gaji_diterima' => $gajiDiterima,
                    'upah_perjam' => $upahPerjam,
                    'total_jam_lembur' => $totalJam,
                    'lembur_uu_jam1' => round($upahPerjam * 1.5, 2),
                    'lembur_uu_selanjutnya' => round($upahPerjam * 2 * ($totalJam - 1), 2),
                    'total_lembur_uu' => round(($upahPerjam * 1.5) + ($upahPerjam * 2 * ($totalJam - 1)), 2),
                    'lembur_hari_kerja_8jam' => min($totalJam, 8),
                    'lembur_hari_kerja_9jam' => $totalJam > 8 ? 1 : 0,
                    'lembur_hari_kerja_10_12jam' => max(0, $totalJam - 9),
                    'lembur_luar_hari_kerja' => 0,
                    'total_lembur_perusahaan' => round($upahPerjam * $totalJam, 2),
                    'bonus_makan' => $totalJam >= 3,
                    'bonus_makan_amount' => $totalJam >= 3 ? 50000 : 0,
                ]
            );
        }
    }
}
