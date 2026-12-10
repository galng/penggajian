<?php

namespace Database\Seeders;

use App\Models\DeductionComponent;
use Illuminate\Database\Seeder;

class DeductionComponentSeeder extends Seeder
{
    public function run(): void
    {
        $components = [
            ['code' => 'BPJS_KESEHATAN', 'name' => 'BPJS Kesehatan', 'formula_type' => 'percentage', 'percentage_value' => 1, 'is_auto_payroll' => true, 'applies_to_position' => true, 'sort_order' => 1],
            ['code' => 'BPJS_KETENAGAKERJAAN', 'name' => 'BPJS Ketenagakerjaan', 'formula_type' => 'percentage', 'percentage_value' => 2, 'is_auto_payroll' => true, 'applies_to_position' => true, 'sort_order' => 2],
            ['code' => 'PPH21', 'name' => 'PPh21', 'formula_type' => 'formula', 'formula' => 'TER - PTKP', 'is_auto_payroll' => true, 'applies_to_grade' => true, 'applies_to_position' => true, 'sort_order' => 3],
            ['code' => 'PINJAMAN', 'name' => 'Pinjaman', 'formula_type' => 'fixed', 'fixed_amount' => 0, 'is_auto_payroll' => false, 'applies_to_grade' => true, 'applies_to_branch' => true, 'sort_order' => 4],
            ['code' => 'KASBON', 'name' => 'Kasbon', 'formula_type' => 'fixed', 'fixed_amount' => 0, 'is_auto_payroll' => false, 'applies_to_grade' => true, 'sort_order' => 5],
            ['code' => 'DENDA', 'name' => 'Denda', 'formula_type' => 'fixed', 'fixed_amount' => 0, 'is_auto_payroll' => false, 'applies_to_position' => true, 'sort_order' => 6],
            ['code' => 'KOPERASI', 'name' => 'Koperasi', 'formula_type' => 'fixed', 'fixed_amount' => 0, 'is_auto_payroll' => false, 'applies_to_grade' => true, 'sort_order' => 7],
            ['code' => 'ZAKAT', 'name' => 'Zakat', 'formula_type' => 'percentage', 'percentage_value' => 2.5, 'is_auto_payroll' => false, 'applies_to_grade' => true, 'sort_order' => 8],
            ['code' => 'INFAQ', 'name' => 'Infaq', 'formula_type' => 'fixed', 'fixed_amount' => 0, 'is_auto_payroll' => false, 'applies_to_grade' => true, 'sort_order' => 9],
            ['code' => 'CICILAN', 'name' => 'Cicilan', 'formula_type' => 'fixed', 'fixed_amount' => 0, 'is_auto_payroll' => false, 'applies_to_grade' => true, 'sort_order' => 10],
            ['code' => 'POT_ALPHA', 'name' => 'Potongan Alpha', 'formula_type' => 'percentage', 'percentage_value' => 1, 'is_auto_payroll' => true, 'max_amount' => 500000, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 11],
            ['code' => 'POT_TERLAMBAT', 'name' => 'Potongan Terlambat', 'formula_type' => 'percentage', 'percentage_value' => 0.5, 'is_auto_payroll' => true, 'max_amount' => 300000, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 12],
            ['code' => 'POT_PULANG_CEPAT', 'name' => 'Potongan Pulang Cepat', 'formula_type' => 'percentage', 'percentage_value' => 0.25, 'is_auto_payroll' => true, 'max_amount' => 200000, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 13],
        ];

        foreach ($components as $comp) {
            DeductionComponent::firstOrCreate(
                ['code' => $comp['code']],
                $comp
            );
        }
    }
}
