<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('monthly_attendances');

        Schema::create('monthly_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('periode', 7);
            $table->integer('hadir')->default(0);
            $table->integer('sakit')->default(0);
            $table->integer('izin')->default(0);
            $table->integer('alpha')->default(0);
            $table->integer('cuti')->default(0);
            $table->decimal('jam_lembur', 5, 1)->default(0);
            $table->text('keterangan')->nullable();
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('monthly_attendances');

        Schema::create('monthly_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('periode', 7);
            $table->integer('jumlah_hadir')->default(0);
            $table->integer('jumlah_sakit')->default(0);
            $table->integer('jumlah_cuti')->default(0);
            $table->integer('jumlah_dinas')->default(0);
            $table->integer('jumlah_terlambat')->default(0);
            $table->integer('jumlah_tidak_absen_sore')->default(0);
            $table->integer('jumlah_lembur')->default(0);
            $table->decimal('tunj_per_hari', 12, 0)->default(50000);
            $table->decimal('total_diterima', 15, 0)->default(0);
            $table->text('keterangan')->nullable();
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }
};
