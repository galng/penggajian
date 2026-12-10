<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pph21_component_mappings', function (Blueprint $table) {
            $table->id();
            $table->string('komponen_pph21', 100)->unique();
            $table->string('label', 100);
            $table->enum('sumber_data', ['salary_tier', 'employee', 'bpjs', 'thr', 'manual']);
            $table->string('field_sumber', 100)->nullable();
            $table->string('formula_tooltip', 255)->nullable();
            $table->boolean('is_auto')->default(true);
            $table->boolean('is_active')->default(true);
            $table->integer('urutan')->default(0);
            $table->timestamps();
        });

        DB::table('pph21_component_mappings')->insert([
            ['komponen_pph21' => 'gaji_pokok', 'label' => 'Gaji Pokok', 'sumber_data' => 'salary_tier', 'field_sumber' => 'gaji_pokok', 'formula_tooltip' => 'Dari Master Grade Gaji (SalaryTier)', 'is_auto' => true, 'urutan' => 1],
            ['komponen_pph21' => 'tunj_jabatan', 'label' => 'Tunjangan Jabatan', 'sumber_data' => 'salary_tier', 'field_sumber' => 'tunj_struktural', 'formula_tooltip' => 'Tunjangan Struktural dari Grade Gaji', 'is_auto' => true, 'urutan' => 2],
            ['komponen_pph21' => 'tunj_makan', 'label' => 'Tunjangan Makan', 'sumber_data' => 'salary_tier', 'field_sumber' => 'tunj_makan', 'formula_tooltip' => 'Tunjangan Makan dari Grade Gaji', 'is_auto' => true, 'urutan' => 3],
            ['komponen_pph21' => 'jht_perusahaan', 'label' => 'JHT Perusahaan', 'sumber_data' => 'manual', 'field_sumber' => null, 'formula_tooltip' => 'Input manual JHT (tidak perlu setting BPJS)', 'is_auto' => false, 'urutan' => 4],
            ['komponen_pph21' => 'tunj_pph', 'label' => 'Tunjangan PPh', 'sumber_data' => 'salary_tier', 'field_sumber' => 'tunj_pph', 'formula_tooltip' => 'Tunjangan PPh dari Grade Gaji (untuk Gross Up)', 'is_auto' => true, 'urutan' => 5],
            ['komponen_pph21' => 'premi_asuransi', 'label' => 'Premi Asuransi', 'sumber_data' => 'bpjs', 'field_sumber' => 'jpk_perusahaan', 'formula_tooltip' => 'Premi JPK (BPJS Kesehatan) dari perusahaan', 'is_auto' => true, 'urutan' => 6],
            ['komponen_pph21' => 'iuran_jht_pegawai', 'label' => 'Iuran JHT Pegawai', 'sumber_data' => 'manual', 'field_sumber' => null, 'formula_tooltip' => 'Input manual JHT (tidak perlu setting BPJS)', 'is_auto' => false, 'urutan' => 7],
            ['komponen_pph21' => 'iuran_jp_pegawai', 'label' => 'Iuran JP Pegawai', 'sumber_data' => 'bpjs', 'field_sumber' => 'jp_pegawai', 'formula_tooltip' => 'JP 1% dari gaji (potongan pegawai)', 'is_auto' => true, 'urutan' => 8],
            ['komponen_pph21' => 'iuran_pensiun', 'label' => 'Iuran Pensiun', 'sumber_data' => 'manual', 'field_sumber' => null, 'formula_tooltip' => 'Iuran pensiun (input manual jika ada)', 'is_auto' => false, 'urutan' => 9],
            ['komponen_pph21' => 'thr', 'label' => 'THR', 'sumber_data' => 'thr', 'field_sumber' => 'jumlah', 'formula_tooltip' => 'THR dari Modul THR', 'is_auto' => true, 'urutan' => 10],
            ['komponen_pph21' => 'ptkp_status', 'label' => 'Status PTKP', 'sumber_data' => 'employee', 'field_sumber' => 'ptkp_status', 'formula_tooltip' => 'Status PTKP dari Data Pegawai', 'is_auto' => true, 'urutan' => 11],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('pph21_component_mappings');
    }
};
