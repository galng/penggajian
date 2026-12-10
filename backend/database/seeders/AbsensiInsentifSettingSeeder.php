<?php

namespace Database\Seeders;

use App\Models\AbsensiInsentifSetting;
use Illuminate\Database\Seeder;

class AbsensiInsentifSettingSeeder extends Seeder
{
    public function run(): void
    {
        AbsensiInsentifSetting::updateOrCreate(
            ['key' => 'umum'],
            [
                'label' => 'Aturan Absensi & Insentif',
                'tunjangan_makan_per_hari' => 50000,
                'transport_per_hari' => 25000,
                'batas_terlambat' => '08:30',
                'potongan_tidak_absen_sore_persen' => 50,
                'rate_insentif_nasabah_baru' => 2,
                'rate_insentif_nasabah_lama' => 1,
                'is_active' => true,
                'approval_status' => 'approved',
            ]
        );
    }
}
