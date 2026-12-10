<?php

namespace Database\Seeders;

use App\Models\GradeScaleRef;
use App\Models\TunjPendidikanRef;
use App\Models\TunjMasakerjaRef;
use Illuminate\Database\Seeder;

class GradeReferenceSeeder extends Seeder
{
    public function run(): void
    {
        // Grade scale A1-D4
        $scales = [
            ['grade_code' => 'A1', 'kategori' => 'non_staff', 'min_salary' => 1200000, 'max_salary' => 1500000],
            ['grade_code' => 'A2', 'kategori' => 'non_staff', 'min_salary' => 1501000, 'max_salary' => 1800000],
            ['grade_code' => 'A3', 'kategori' => 'non_staff', 'min_salary' => 1801000, 'max_salary' => 2100000],
            ['grade_code' => 'A4', 'kategori' => 'non_staff', 'min_salary' => 2101000, 'max_salary' => 2400000],
            ['grade_code' => 'B1', 'kategori' => 'staff', 'min_salary' => 2401000, 'max_salary' => 2800000],
            ['grade_code' => 'B2', 'kategori' => 'staff', 'min_salary' => 2801000, 'max_salary' => 3200000],
            ['grade_code' => 'B3', 'kategori' => 'staff', 'min_salary' => 3201000, 'max_salary' => 3600000],
            ['grade_code' => 'B4', 'kategori' => 'staff', 'min_salary' => 3601000, 'max_salary' => 4000000],
            ['grade_code' => 'C1', 'kategori' => 'staff', 'min_salary' => 4001000, 'max_salary' => 4500000],
            ['grade_code' => 'C2', 'kategori' => 'staff', 'min_salary' => 4501000, 'max_salary' => 5000000],
            ['grade_code' => 'C3', 'kategori' => 'staff', 'min_salary' => 5001000, 'max_salary' => 5500000],
            ['grade_code' => 'C4', 'kategori' => 'staff', 'min_salary' => 5501000, 'max_salary' => 6000000],
            ['grade_code' => 'D1', 'kategori' => 'eksekutif', 'min_salary' => 6001000, 'max_salary' => 6500000],
            ['grade_code' => 'D2', 'kategori' => 'eksekutif', 'min_salary' => 6501000, 'max_salary' => 7000000],
            ['grade_code' => 'D3', 'kategori' => 'eksekutif', 'min_salary' => 7001000, 'max_salary' => 7500000],
            ['grade_code' => 'D4', 'kategori' => 'eksekutif', 'min_salary' => 7501000, 'max_salary' => 8000000],
        ];
        foreach ($scales as $s) {
            GradeScaleRef::create($s);
        }

        // Tunjangan pendidikan
        $pendidikan = [
            ['kategori' => 'eksekutif', 's1' => 500000, 'd3' => 400000, 'sma' => 300000],
            ['kategori' => 'staff', 's1' => 300000, 'd3' => 200000, 'sma' => 100000],
            ['kategori' => 'non_staff', 's1' => 0, 'd3' => 0, 'sma' => 0],
        ];
        foreach ($pendidikan as $p) {
            TunjPendidikanRef::create($p);
        }

        // Tunjangan masa kerja
        $masakerja = [
            ['range_label' => '2-4 thn', 'min_tahun' => 2, 'max_tahun' => 4, 'eksekutif' => 250000, 'staff' => 150000, 'non_staff' => 0],
            ['range_label' => '4-6 thn', 'min_tahun' => 4, 'max_tahun' => 6, 'eksekutif' => 350000, 'staff' => 250000, 'non_staff' => 0],
            ['range_label' => '6-8 thn', 'min_tahun' => 6, 'max_tahun' => 8, 'eksekutif' => 450000, 'staff' => 350000, 'non_staff' => 0],
            ['range_label' => '8-10 thn', 'min_tahun' => 8, 'max_tahun' => 10, 'eksekutif' => 550000, 'staff' => 450000, 'non_staff' => 0],
            ['range_label' => '10-12 thn', 'min_tahun' => 10, 'max_tahun' => 12, 'eksekutif' => 650000, 'staff' => 550000, 'non_staff' => 0],
            ['range_label' => '12-14 thn', 'min_tahun' => 12, 'max_tahun' => 14, 'eksekutif' => 750000, 'staff' => 650000, 'non_staff' => 0],
            ['range_label' => '14-16 thn', 'min_tahun' => 14, 'max_tahun' => 16, 'eksekutif' => 850000, 'staff' => 750000, 'non_staff' => 0],
        ];
        foreach ($masakerja as $m) {
            TunjMasakerjaRef::create($m);
        }
    }
}
