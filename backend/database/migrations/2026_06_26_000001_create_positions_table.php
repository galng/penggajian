<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('positions', function (Blueprint $table) {
            $table->id();
            $table->string('nama', 255);
            $table->decimal('gaji_pokok', 15, 2)->default(0);
            $table->decimal('tunj_fungsional', 15, 2)->default(0);
            $table->decimal('tunj_komunikasi', 15, 2)->default(0);
            $table->decimal('tunj_struktural', 15, 2)->default(0);
            $table->decimal('tunj_jobdesc', 15, 2)->default(0);
            $table->decimal('tunj_kendaraan', 15, 2)->default(0);
            $table->decimal('tunj_pendidikan', 15, 2)->default(0);
            $table->decimal('tunj_masakerja', 15, 2)->default(0);
            $table->decimal('tunj_insentif', 15, 2)->default(0);
            $table->decimal('tunj_makan', 15, 2)->default(0);
            $table->decimal('tunj_pph', 15, 2)->default(0);
            $table->decimal('tunj_jamsostek', 15, 2)->default(0);
            $table->decimal('pot_angsuran', 15, 2)->default(0);
            $table->decimal('pot_pph', 15, 2)->default(0);
            $table->decimal('pot_bpjs', 15, 2)->default(0);
            $table->decimal('bpjs_pegawai', 15, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('positions');
    }
};
