<?php

namespace Database\Factories;

use App\Models\SalaryGroup;
use Illuminate\Database\Eloquent\Factories\Factory;

class SalaryGroupFactory extends Factory
{
    protected $model = SalaryGroup::class;

    public function definition(): array
    {
        $gajiPokok = fake()->numberBetween(3000000, 15000000);
        $tunjFungsional = fake()->numberBetween(500000, 3000000);
        $tunjKomunikasi = fake()->numberBetween(200000, 500000);
        $tunjStruktural = fake()->numberBetween(0, 2000000);
        $tunjJobdesc = fake()->numberBetween(0, 1000000);
        $tunjKendaraan = fake()->numberBetween(0, 1000000);
        $tunjPendidikan = fake()->numberBetween(0, 500000);
        $tunjMasakerja = fake()->numberBetween(0, 500000);
        $tunjInsentif = fake()->numberBetween(0, 2000000);
        $tunjMakan = 22 * 25000;

        $totalBruto = $gajiPokok + $tunjFungsional + $tunjKomunikasi + $tunjStruktural
            + $tunjJobdesc + $tunjKendaraan + $tunjPendidikan + $tunjMasakerja
            + $tunjInsentif + $tunjMakan;

        $potAngsuran = fake()->optional(0.3)->numberBetween(100000, 500000) ?? 0;
        $potPph = fake()->numberBetween(10000, 200000);
        $potBpjs = fake()->numberBetween(100000, 300000);
        $bpjsPegawai = fake()->numberBetween(50000, 150000);

        $totalPotongan = $potAngsuran + $potPph + $potBpjs + $bpjsPegawai;
        $takeHomePay = $totalBruto - $totalPotongan;

        return [
            'periode' => now()->format('Y-m'),
            'gaji_pokok' => $gajiPokok,
            'tunj_fungsional' => $tunjFungsional,
            'tunj_komunikasi' => $tunjKomunikasi,
            'tunj_struktural' => $tunjStruktural,
            'tunj_jobdesc' => $tunjJobdesc,
            'tunj_kendaraan' => $tunjKendaraan,
            'tunj_pendidikan' => $tunjPendidikan,
            'tunj_masakerja' => $tunjMasakerja,
            'tunj_insentif' => $tunjInsentif,
            'tunj_makan' => $tunjMakan,
            'total_bruto' => $totalBruto,
            'pot_angsuran' => $potAngsuran,
            'pot_pph' => $potPph,
            'pot_bpjs' => $potBpjs,
            'bpjs_pegawai' => $bpjsPegawai,
            'total_potongan' => $totalPotongan,
            'take_home_pay' => $takeHomePay,
            'status' => 'draft',
        ];
    }
}
