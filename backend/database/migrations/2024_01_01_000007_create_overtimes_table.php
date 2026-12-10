<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('overtimes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->string('periode');
            $table->decimal('gaji_diterima', 15, 2)->default(0)->comment('Dasar upah');
            $table->decimal('upah_perjam', 15, 2)->default(0)->comment('Gaji / 173');
            $table->integer('total_jam_lembur')->default(0);
            $table->decimal('lembur_uu_jam1', 15, 2)->default(0)->comment('1.5x upah');
            $table->decimal('lembur_uu_selanjutnya', 15, 2)->default(0)->comment('2x upah');
            $table->decimal('total_lembur_uu', 15, 2)->default(0);
            $table->integer('lembur_hari_kerja_8jam')->default(0)->comment('Jam 1-8 x2');
            $table->integer('lembur_hari_kerja_9jam')->default(0)->comment('Jam 9 x3');
            $table->integer('lembur_hari_kerja_10_12jam')->default(0)->comment('Jam 10-12 x4');
            $table->integer('lembur_luar_hari_kerja')->default(0)->comment('Luar hari kerja');
            $table->decimal('total_lembur_perusahaan', 15, 2)->default(0);
            $table->boolean('bonus_makan')->default(false);
            $table->decimal('bonus_makan_amount', 15, 2)->default(0)->comment('Rp50.000 jika >= 3 jam');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('overtimes');
    }
};
