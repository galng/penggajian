<?php

namespace Database\Seeders;

use App\Models\PayrollFormula;
use Illuminate\Database\Seeder;

class PayrollFormulaSeeder extends Seeder
{
    public function run(): void
    {
        $formulas = [
            [
                'name' => 'Total Gaji',
                'description' => 'Formula utama perhitungan total gaji bersih pegawai',
                'category' => 'main_formula',
                'formula_text' => 'gaji_pokok + total_tunjangan + bonus + insentif + lembur - total_potongan - bpjs - pph21',
                'variables' => ['gaji_pokok', 'total_tunjangan', 'bonus', 'insentif', 'lembur', 'total_potongan', 'bpjs', 'pph21'],
                'is_system' => true,
                'sort_order' => 1,
            ],
            [
                'name' => 'Tunjangan Masa Kerja',
                'description' => 'Menghitung tunjangan berdasarkan masa kerja pegawai',
                'category' => 'component_formula',
                'formula_text' => 'IF(masa_kerja >= 10, gaji_pokok * 0.1, IF(masa_kerja >= 5, gaji_pokok * 0.05, gaji_pokok * 0.02))',
                'variables' => ['masa_kerja', 'gaji_pokok'],
                'is_system' => true,
                'sort_order' => 2,
            ],
            [
                'name' => 'Tunjangan Keluarga',
                'description' => 'Tunjangan untuk pegawai yang sudah menikah dan memiliki anak',
                'category' => 'component_formula',
                'formula_text' => 'IF(status_kawin = 1, gaji_pokok * 0.02, 0) + (jumlah_anak * gaji_pokok * 0.01)',
                'variables' => ['status_kawin', 'gaji_pokok', 'jumlah_anak'],
                'is_system' => true,
                'sort_order' => 3,
            ],
            [
                'name' => 'Potongan Alpha',
                'description' => 'Potongan per hari alpha (tanpa keterangan)',
                'category' => 'component_formula',
                'formula_text' => 'jml_alpha * (gaji_pokok / hari_kerja) * 1.0',
                'variables' => ['jml_alpha', 'gaji_pokok', 'hari_kerja'],
                'is_system' => true,
                'sort_order' => 4,
            ],
            [
                'name' => 'Potongan Terlambat',
                'description' => 'Potongan per menit keterlambatan',
                'category' => 'component_formula',
                'formula_text' => 'MIN(total_menit_terlambat * (gaji_pokok / (hari_kerja * 480)), maks_pot_terlambat)',
                'variables' => ['total_menit_terlambat', 'gaji_pokok', 'hari_kerja', 'maks_pot_terlambat'],
                'is_system' => true,
                'sort_order' => 5,
            ],
            [
                'name' => 'Insentif Target Marketing',
                'description' => 'Bonus pencapaian target untuk divisi marketing',
                'category' => 'component_formula',
                'formula_text' => 'IF(pencapaian >= 100, target_bonus * 1.5, IF(pencapaian >= 80, target_bonus * 1.0, IF(pencapaian >= 60, target_bonus * 0.5, 0)))',
                'variables' => ['pencapaian', 'target_bonus'],
                'is_system' => true,
                'sort_order' => 6,
            ],
            [
                'name' => 'THR Proporsional',
                'description' => 'THR dihitung proporsional berdasarkan masa kerja dalam tahun berjalan',
                'category' => 'component_formula',
                'formula_text' => '(gaji_pokok + tunj_tetap) * (bulan_kerja / 12)',
                'variables' => ['gaji_pokok', 'tunj_tetap', 'bulan_kerja'],
                'is_system' => true,
                'sort_order' => 7,
            ],
            [
                'name' => 'Lembur (Hari Kerja)',
                'description' => 'Perhitungan upah lembur pada hari kerja biasa',
                'category' => 'component_formula',
                'formula_text' => 'jam_lembur_1 * (gaji_pokok / 173) * 1.5 + MAX(jam_lembur_2 - 1, 0) * (gaji_pokok / 173) * 2.0',
                'variables' => ['jam_lembur_1', 'jam_lembur_2', 'gaji_pokok'],
                'is_system' => true,
                'sort_order' => 8,
            ],
        ];

        foreach ($formulas as $f) {
            PayrollFormula::firstOrCreate(
                ['name' => $f['name']],
                $f
            );
        }
    }
}
