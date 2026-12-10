<?php

namespace Database\Seeders;

use App\Models\SalaryIncreaseSetting;
use Illuminate\Database\Seeder;

class SalaryIncreaseSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            ['name' => 'Kenaikan 5 Tahun', 'description' => 'Kenaikan untuk masa kerja >= 5 tahun', 'based_on' => 'masa_kerja', 'increase_type' => 'persentase', 'mode' => 'otomatis', 'value' => 10, 'period' => 'tahunan', 'condition_label' => '>= 5 Tahun', 'condition_operator' => '>=', 'condition_value' => '5', 'sort_order' => 1],
            ['name' => 'Kenaikan 10 Tahun', 'description' => 'Kenaikan untuk masa kerja >= 10 tahun', 'based_on' => 'masa_kerja', 'increase_type' => 'persentase', 'mode' => 'otomatis', 'value' => 15, 'period' => 'tahunan', 'condition_label' => '>= 10 Tahun', 'condition_operator' => '>=', 'condition_value' => '10', 'sort_order' => 2],
            ['name' => 'Kenaikan Grade A', 'description' => 'Kenaikan untuk grade A', 'based_on' => 'grade', 'increase_type' => 'nominal', 'mode' => 'otomatis', 'value' => 500000, 'max_value' => 1000000, 'period' => 'tahunan', 'condition_label' => 'Grade A', 'condition_value' => 'A', 'sort_order' => 3],
            ['name' => 'Kenaikan Grade B', 'description' => 'Kenaikan untuk grade B', 'based_on' => 'grade', 'increase_type' => 'nominal', 'mode' => 'otomatis', 'value' => 300000, 'max_value' => 750000, 'period' => 'tahunan', 'condition_label' => 'Grade B', 'condition_value' => 'B', 'sort_order' => 4],
            ['name' => 'Kenaikan Jabatan Manager', 'description' => 'Kenaikan untuk jabatan manager', 'based_on' => 'jabatan', 'increase_type' => 'nominal', 'mode' => 'otomatis', 'value' => 1000000, 'max_value' => 2000000, 'period' => 'tahunan', 'condition_label' => 'Manager', 'sort_order' => 5],
            ['name' => 'Kenaikan Penilaian Sangat Baik', 'description' => 'Kenaikan untuk penilaian kinerja sangat baik', 'based_on' => 'penilaian_kinerja', 'increase_type' => 'persentase', 'mode' => 'otomatis', 'value' => 8, 'max_value' => 15, 'period' => 'tahunan', 'condition_label' => 'Skor >= 90', 'condition_operator' => '>=', 'condition_value' => '90', 'sort_order' => 6],
            ['name' => 'Kenaikan KPI Tercapai', 'description' => 'Kenaikan untuk pencapaian KPI', 'based_on' => 'kpi', 'increase_type' => 'persentase', 'mode' => 'otomatis', 'value' => 5, 'max_value' => 10, 'period' => 'kuartal', 'condition_label' => 'KPI >= 100%', 'condition_operator' => '>=', 'condition_value' => '100', 'sort_order' => 7],
            ['name' => 'Kenaikan Performance Baik', 'description' => 'Kenaikan untuk performance评价 baik', 'based_on' => 'performance', 'increase_type' => 'persentase', 'mode' => 'manual', 'value' => 5, 'max_value' => 20, 'period' => 'tahunan', 'condition_label' => 'Rating A', 'condition_value' => 'A', 'sort_order' => 8],
            ['name' => 'Kenaikan Promosi', 'description' => 'Kenaikan saat promosi jabatan', 'based_on' => 'promosi', 'increase_type' => 'persentase', 'mode' => 'manual', 'value' => 15, 'max_value' => 30, 'period' => 'tahunan', 'sort_order' => 9],
            ['name' => 'Kenaikan Mutasi', 'description' => 'Kenaikan saat mutasi ke cabang lain', 'based_on' => 'mutasi', 'increase_type' => 'nominal', 'mode' => 'manual', 'value' => 250000, 'max_value' => 500000, 'period' => 'tahunan', 'sort_order' => 10],
        ];

        foreach ($settings as $s) {
            SalaryIncreaseSetting::firstOrCreate(
                ['name' => $s['name']],
                $s
            );
        }
    }
}
