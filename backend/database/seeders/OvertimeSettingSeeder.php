<?php

namespace Database\Seeders;

use App\Models\OvertimeSetting;
use Illuminate\Database\Seeder;

class OvertimeSettingSeeder extends Seeder
{
    public function run(): void
    {
        OvertimeSetting::updateOrCreate(
            ['key' => 'umum'],
            [
                'label' => 'Aturan Umum Lembur',
                'divisor_upah_per_jam' => 173,
                'uu_jam1_multiplier' => 1,
                'uu_selanjutnya_multiplier' => 2,
                'peraturan_jam1_multiplier' => 1,
                'bonus_makan' => 50000,
                'bonus_makan_min_jam' => 3,
                'hari_kerja_8jam_multiplier' => 2,
                'hari_kerja_9jam_multiplier' => 3,
                'hari_kerja_10_12jam_multiplier' => 4,
                'luar_hari_kerja_3jam_multiplier' => 3,
                'luar_hari_kerja_max_jam' => 8,
                'is_active' => true,
                'approval_status' => 'approved',
            ]
        );
    }
}
