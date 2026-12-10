<?php

namespace Database\Seeders;

use App\Models\InsentifDepositoSetting;
use Illuminate\Database\Seeder;

class InsentifDepositoSettingSeeder extends Seeder
{
    public function run(): void
    {
        InsentifDepositoSetting::updateOrCreate(
            ['key' => 'umum'],
            [
                'label' => 'Aturan Insentif Deposito',
                'rate_default' => 2,
                'rate_min' => 0,
                'rate_max' => 10,
                'pembagi_per_tahun' => 12,
                'catatan_laporan' => 'Insentif = Nominal Deposito x Rate% / 100 / 12 bulan',
                'is_active' => true,
                'approval_status' => 'approved',
            ]
        );
    }
}