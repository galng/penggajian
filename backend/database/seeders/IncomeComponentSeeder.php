<?php

namespace Database\Seeders;

use App\Models\IncomeComponent;
use Illuminate\Database\Seeder;

class IncomeComponentSeeder extends Seeder
{
    public function run(): void
    {
        $components = [
            ['type' => 'tetap', 'code' => 'GAJI_POKOK', 'name' => 'Gaji Pokok', 'has_formula' => true, 'applies_to_grade' => true, 'applies_to_position' => true, 'sort_order' => 1],
            ['type' => 'tetap', 'code' => 'TUNJ_JABATAN', 'name' => 'Tunjangan Jabatan', 'has_formula' => true, 'applies_to_position' => true, 'sort_order' => 2],
            ['type' => 'tetap', 'code' => 'TUNJ_TRANSPORT', 'name' => 'Tunjangan Transport', 'has_formula' => false, 'applies_to_grade' => true, 'sort_order' => 3],
            ['type' => 'tetap', 'code' => 'TUNJ_MAKAN', 'name' => 'Tunjangan Makan', 'has_formula' => false, 'applies_to_grade' => true, 'sort_order' => 4],
            ['type' => 'tetap', 'code' => 'TUNJ_KELUARGA', 'name' => 'Tunjangan Keluarga', 'has_formula' => true, 'applies_to_grade' => true, 'applies_to_position' => true, 'sort_order' => 5],
            ['type' => 'tetap', 'code' => 'TUNJ_ANAK', 'name' => 'Tunjangan Anak', 'has_formula' => true, 'applies_to_grade' => true, 'sort_order' => 6],
            ['type' => 'tetap', 'code' => 'TUNJ_ISTRI', 'name' => 'Tunjangan Istri', 'has_formula' => true, 'applies_to_grade' => true, 'sort_order' => 7],
            ['type' => 'tetap', 'code' => 'TUNJ_PULSA', 'name' => 'Tunjangan Pulsa', 'has_formula' => false, 'applies_to_grade' => true, 'applies_to_position' => true, 'sort_order' => 8],
            ['type' => 'tetap', 'code' => 'TUNJ_PERUMAHAN', 'name' => 'Tunjangan Perumahan', 'has_formula' => false, 'applies_to_grade' => true, 'applies_to_position' => true, 'sort_order' => 9],
            ['type' => 'tetap', 'code' => 'TUNJ_KENDARAAN', 'name' => 'Tunjangan Kendaraan', 'has_formula' => false, 'applies_to_position' => true, 'applies_to_branch' => true, 'sort_order' => 10],
            ['type' => 'tidak_tetap', 'code' => 'LEMBUR', 'name' => 'Lembur', 'has_formula' => true, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 11],
            ['type' => 'tidak_tetap', 'code' => 'BONUS', 'name' => 'Bonus', 'has_formula' => false, 'applies_to_grade' => true, 'applies_to_branch' => true, 'sort_order' => 12],
            ['type' => 'tidak_tetap', 'code' => 'THR', 'name' => 'THR', 'has_formula' => true, 'applies_to_grade' => true, 'applies_to_position' => true, 'sort_order' => 13],
            ['type' => 'tidak_tetap', 'code' => 'INSENTIF_MARKETING', 'name' => 'Insentif Marketing', 'has_formula' => true, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 14],
            ['type' => 'tidak_tetap', 'code' => 'INSENTIF_TARGET', 'name' => 'Insentif Target', 'has_formula' => true, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 15],
            ['type' => 'tidak_tetap', 'code' => 'KOMISI', 'name' => 'Komisi', 'has_formula' => true, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 16],
            ['type' => 'tidak_tetap', 'code' => 'REWARD', 'name' => 'Reward', 'has_formula' => false, 'applies_to_division' => true, 'sort_order' => 17],
            ['type' => 'tidak_tetap', 'code' => 'CASHBACK', 'name' => 'Cashback', 'has_formula' => false, 'applies_to_division' => true, 'sort_order' => 18],
            ['type' => 'tidak_tetap', 'code' => 'UANG_DINAS', 'name' => 'Uang Dinas', 'has_formula' => false, 'applies_to_position' => true, 'sort_order' => 19],
            ['type' => 'tidak_tetap', 'code' => 'HONORARIUM', 'name' => 'Honorarium', 'has_formula' => false, 'applies_to_position' => true, 'applies_to_division' => true, 'sort_order' => 20],
        ];

        foreach ($components as $comp) {
            IncomeComponent::firstOrCreate(
                ['code' => $comp['code']],
                $comp
            );
        }
    }
}
