<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('pph21_component_mappings')
            ->whereIn('komponen_pph21', ['jht_perusahaan', 'iuran_jht_pegawai'])
            ->update([
                'sumber_data' => 'manual',
                'field_sumber' => null,
                'is_auto' => false,
                'formula_tooltip' => 'Input manual JHT (tidak perlu setting BPJS)',
            ]);
    }

    public function down(): void
    {
        DB::table('pph21_component_mappings')
            ->where('komponen_pph21', 'jht_perusahaan')
            ->update([
                'sumber_data' => 'bpjs',
                'field_sumber' => 'jht_perusahaan',
                'is_auto' => true,
                'formula_tooltip' => 'JHT 3.7% dari BPJS Ketenagakerjaan',
            ]);

        DB::table('pph21_component_mappings')
            ->where('komponen_pph21', 'iuran_jht_pegawai')
            ->update([
                'sumber_data' => 'bpjs',
                'field_sumber' => 'jht_pegawai',
                'is_auto' => true,
                'formula_tooltip' => 'JHT 2% dari gaji (potongan pegawai)',
            ]);
    }
};
