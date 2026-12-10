<?php

namespace Database\Seeders;

use App\Models\BpjsSetting;
use Illuminate\Database\Seeder;

class BpjsSettingSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            [
                'component' => 'JHT',
                'company_rate' => 3.70,
                'employee_rate' => 2.00,
                'dasar_perhitungan' => 'gaji_bpjs',
                'formula' => 'dasar * (company_rate / 100)',
                'max_wage' => null,
                'rounding_method' => 'none',
                'fixed_component' => 0,
                'komponen_gaji' => ['gaji_pokok', 'tunj_struktural'],
                'is_active' => true,
            ],
            [
                'component' => 'JKK',
                'company_rate' => 0.24,
                'employee_rate' => 0,
                'dasar_perhitungan' => 'gaji_bpjs',
                'formula' => 'dasar * (company_rate / 100)',
                'max_wage' => null,
                'rounding_method' => 'none',
                'fixed_component' => 0,
                'komponen_gaji' => ['gaji_pokok', 'tunj_struktural'],
                'is_active' => true,
            ],
            [
                'component' => 'JKM',
                'company_rate' => 0.30,
                'employee_rate' => 0,
                'dasar_perhitungan' => 'gaji_bpjs',
                'formula' => 'dasar * (company_rate / 100)',
                'max_wage' => null,
                'rounding_method' => 'none',
                'fixed_component' => 0,
                'komponen_gaji' => ['gaji_pokok', 'tunj_struktural'],
                'is_active' => true,
            ],
            [
                'component' => 'JP',
                'company_rate' => 2.00,
                'employee_rate' => 1.00,
                'dasar_perhitungan' => 'gaji',
                'formula' => 'dasar * (company_rate / 100)',
                'max_wage' => 10547400,
                'rounding_method' => 'none',
                'fixed_component' => 0,
                'komponen_gaji' => ['gaji_pokok', 'tunj_struktural', 'tunj_fungsional', 'tunj_komunikasi', 'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek'],
                'is_active' => true,
            ],
            [
                'component' => 'JPK',
                'company_rate' => 5.00,
                'employee_rate' => 0,
                'dasar_perhitungan' => 'gaji',
                'formula' => 'dasar * (company_rate / 100)',
                'max_wage' => 12000000,
                'rounding_method' => 'none',
                'fixed_component' => 0,
                'komponen_gaji' => ['gaji_pokok', 'tunj_struktural', 'tunj_fungsional', 'tunj_komunikasi', 'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek'],
                'is_active' => true,
            ],
        ];

        foreach ($defaults as $data) {
            BpjsSetting::updateOrCreate(
                ['component' => $data['component']],
                $data
            );
        }
    }
}
