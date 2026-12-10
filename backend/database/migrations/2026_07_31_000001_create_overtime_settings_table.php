<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('overtime_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 30)->unique();
            $table->string('label', 100);
            $table->decimal('divisor_upah_per_jam', 10, 2)->default(173)->comment('Pembagi gaji menjadi upah per jam');
            $table->decimal('uu_jam1_multiplier', 10, 2)->default(1)->comment('Pengali UU jam pertama');
            $table->decimal('uu_selanjutnya_multiplier', 10, 2)->default(2)->comment('Pengali UU jam selanjutnya');
            $table->decimal('peraturan_jam1_multiplier', 10, 2)->default(1)->comment('Pengali jam pertama (peraturan perusahaan)');
            $table->decimal('bonus_makan', 15, 2)->default(50000)->comment('Uang makan lembur');
            $table->decimal('bonus_makan_min_jam', 10, 2)->default(3)->comment('Minimal jam lembur mendapat uang makan');
            $table->decimal('hari_kerja_8jam_multiplier', 10, 2)->default(2)->comment('Hari kerja jam 1-8');
            $table->decimal('hari_kerja_9jam_multiplier', 10, 2)->default(3)->comment('Hari kerja jam 9');
            $table->decimal('hari_kerja_10_12jam_multiplier', 10, 2)->default(4)->comment('Hari kerja jam 10-12');
            $table->decimal('luar_hari_kerja_3jam_multiplier', 10, 2)->default(3)->comment('Luar hari kerja jam 1-3');
            $table->decimal('luar_hari_kerja_max_jam', 10, 2)->default(8)->comment('Maksimal jam lembur luar hari kerja');
            $table->boolean('is_active')->default(true);
            $table->string('approval_status', 20)->default('approved')->comment('approved, pending, rejected');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('overtime_settings');
    }
};
