<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $settings = [
            ['key' => 'office_latitude', 'value' => '-6.2088'],
            ['key' => 'office_longitude', 'value' => '106.8456'],
            ['key' => 'geo_radius_meters', 'value' => '100'],
            ['key' => 'geo_fencing_enabled', 'value' => 'false'],
        ];

        foreach ($settings as $setting) {
            DB::table('settings')->updateOrInsert(
                ['key' => $setting['key']],
                ['value' => $setting['value'], 'created_at' => now(), 'updated_at' => now()]
            );
        }
    }

    public function down(): void
    {
        DB::table('settings')->whereIn('key', [
            'office_latitude', 'office_longitude', 'geo_radius_meters', 'geo_fencing_enabled'
        ])->delete();
    }
};
