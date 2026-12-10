<?php

namespace Database\Seeders;

use App\Models\BpjsCalculation;
use App\Models\BpjsSetting;
use App\Models\BpjsSettingApproval;
use App\Models\Employee;
use App\Models\SalaryGroup;
use App\Models\User;
use Illuminate\Database\Seeder;

class BpjsDemoSeeder extends Seeder
{
    public function run(): void
    {
        $periode = '2026-07';
        $settings = BpjsSetting::where('is_active', true)->get()->keyBy('component');
        $employees = Employee::where('is_active', true)->get();
        $hrdUser = User::where('role', 'hrd')->first() ?? User::first();

        // 1. Seed BPJS calculations for all employees
        $this->seedCalculations($employees, $settings, $periode);

        // 2. Create demo PENDING approval changes for testing
        $this->seedPendingApprovals($settings, $hrdUser);
    }

    private function seedCalculations($employees, $settings, string $periode): void
    {
        $count = 0;
        foreach ($employees as $employee) {
            $salaryGroup = SalaryGroup::where('employee_id', $employee->id)
                ->where('periode', $periode)
                ->first();

            if ($salaryGroup) {
                $dasarGaji = (float) $salaryGroup->gaji_pokok;
                $dasarBpjs = $dasarGaji + (float) $salaryGroup->tunj_struktural;
            } else {
                $dasarGaji = $employee->getGradeGajiPokok() ?: 5000000;
                $dasarBpjs = $dasarGaji;
            }

            $jht = $this->calcComp($settings['JHT'] ?? null, $dasarGaji, $dasarBpjs);
            $jkk = $this->calcComp($settings['JKK'] ?? null, $dasarGaji, $dasarBpjs);
            $jkm = $this->calcComp($settings['JKM'] ?? null, $dasarGaji, $dasarBpjs);
            $jp = $this->calcComp($settings['JP'] ?? null, $dasarGaji, $dasarBpjs);
            $jpk = $this->calcComp($settings['JPK'] ?? null, $dasarGaji, $dasarBpjs);

            $jhtAmt = round($jht['company'], 2);
            $jkkAmt = round($jkk['company'], 2);
            $jkmAmt = round($jkm['company'], 2);
            $jpAmt = round($jp['company'], 2);
            $jpkAmt = round($jpk['company'], 2);
            $jpPeg = round($jp['employee'], 2);
            $jhtPeg = round($jht['employee'], 2);

            BpjsCalculation::updateOrCreate(
                ['employee_id' => $employee->id, 'periode' => $periode],
                [
                    'upah_sebulan' => $dasarBpjs,
                    'jht_perusahaan' => $jhtAmt,
                    'jkk_jkm_perusahaan' => round($jkkAmt + $jkmAmt, 2),
                    'jp_perusahaan' => $jpAmt,
                    'jpk_perusahaan' => $jpkAmt,
                    'jp_pegawai' => $jpPeg,
                    'jht_pegawai' => $jhtPeg,
                    'total_tunjangan' => round($jhtAmt + $jkkAmt + $jkmAmt + $jpAmt + $jpkAmt, 2),
                    'total_iuran' => round($jpPeg + $jhtPeg, 2),
                ]
            );
            $count++;
        }

        $this->command?->info("Seeded {$count} BPJS calculations for periode {$periode}");
    }

    private function calcComp($setting, float $dasarGaji, float $dasarBpjs): array
    {
        if (!$setting) return ['company' => 0, 'employee' => 0];

        $dasar = $setting->dasar_perhitungan === 'gaji' ? $dasarGaji : $dasarBpjs;
        if ($setting->max_wage && $dasar > $setting->max_wage) {
            $dasar = $setting->max_wage;
        }

        return [
            'company' => $dasar * ($setting->company_rate / 100),
            'employee' => $dasar * ($setting->employee_rate / 100) + ($setting->fixed_component ?? 0),
        ];
    }

    private function seedPendingApprovals($settings, $hrdUser): void
    {
        $jhtSetting = $settings['JHT'] ?? null;
        $jpSetting = $settings['JP'] ?? null;

        if ($jhtSetting) {
            $existing = BpjsSettingApproval::where('bpjs_setting_id', $jhtSetting->id)
                ->where('status', 'pending')->count();
            if ($existing === 0) {
                BpjsSettingApproval::create([
                    'bpjs_setting_id' => $jhtSetting->id,
                    'requested_by' => $hrdUser?->id,
                    'action' => 'updated',
                    'field_changed' => 'company_rate',
                    'old_value' => '3.70',
                    'new_value' => '4.00',
                    'alasan_perubahan' => 'Penyesuaian tarif JHT perusahaan sesuai kebijakan terbaru',
                    'status' => 'pending',
                ]);
                $jhtSetting->update(['approval_status' => 'pending']);
                $this->command?->info('Demo pending approval: JHT 3.70% → 4.00%');
            }
        }

        if ($jpSetting) {
            $existing = BpjsSettingApproval::where('bpjs_setting_id', $jpSetting->id)
                ->where('status', 'pending')->count();
            if ($existing === 0) {
                BpjsSettingApproval::create([
                    'bpjs_setting_id' => $jpSetting->id,
                    'requested_by' => $hrdUser?->id,
                    'action' => 'updated',
                    'field_changed' => 'max_wage',
                    'old_value' => '10547400',
                    'new_value' => '12000000',
                    'alasan_perubahan' => 'Perubahan batas maksimum upah JP mengikuti PP terbaru',
                    'status' => 'pending',
                ]);
                $jpSetting->update(['approval_status' => 'pending']);
                $this->command?->info('Demo pending approval: JP max 10.547.400 → 12.000.000');
            }
        }
    }
}
