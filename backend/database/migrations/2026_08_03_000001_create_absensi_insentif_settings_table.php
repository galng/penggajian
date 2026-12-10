<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('absensi_insentif_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 30)->unique();
            $table->string('label', 100);
            $table->decimal('tunjangan_makan_per_hari', 12, 0)->default(50000)->comment('Tunjangan makan per hari');
            $table->decimal('transport_per_hari', 12, 0)->default(25000)->comment('Transport per hari');
            $table->string('batas_terlambat', 5)->default('08:30')->comment('Batas jam terlambat (HH:MM)');
            $table->decimal('potongan_tidak_absen_sore_persen', 10, 2)->default(50)->comment('Persen potongan tidak absen sore');
            $table->decimal('rate_insentif_nasabah_baru', 10, 2)->default(2)->comment('Rate insentif nasabah baru (%)');
            $table->decimal('rate_insentif_nasabah_lama', 10, 2)->default(1)->comment('Rate insentif nasabah lama (%)');
            $table->boolean('is_active')->default(true);
            $table->string('approval_status', 20)->default('approved')->comment('approved, pending, rejected');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('absensi_insentif_settings');
    }
};
