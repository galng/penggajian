<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('incentives', function (Blueprint $table) {
            $table->string('nama_nasabah')->nullable()->after('employee_id');
            $table->decimal('nominal_depo', 15, 2)->default(0)->after('periode');
            $table->decimal('persentase_rate', 5, 2)->default(0)->after('nominal_depo');
            $table->string('tenor')->nullable()->after('persentase_rate');
            $table->string('kelompok')->nullable()->after('tenor');
            $table->string('supervisor')->nullable()->after('kelompok');
            $table->string('status')->default('pending')->after('supervisor');
            $table->text('keterangan')->nullable()->after('status');
        });

        Schema::table('monthly_attendances', function (Blueprint $table) {
            $table->integer('jumlah_hadir')->default(0)->after('periode');
            $table->integer('jumlah_sakit')->default(0)->after('jumlah_hadir');
            $table->integer('jumlah_cuti')->default(0)->after('jumlah_sakit');
            $table->integer('jumlah_dinas')->default(0)->after('jumlah_cuti');
            $table->integer('jumlah_terlambat')->default(0)->after('jumlah_dinas');
            $table->integer('jumlah_tidak_absen_sore')->default(0)->after('jumlah_terlambat');
            $table->integer('jumlah_lembur')->default(0)->after('jumlah_tidak_absen_sore');
            $table->decimal('tunj_per_hari', 12, 0)->default(50000)->after('jumlah_lembur');
            $table->decimal('total_diterima', 15, 0)->default(0)->after('tunj_per_hari');
        });
    }

    public function down(): void
    {
        Schema::table('incentives', function (Blueprint $table) {
            $table->dropColumn(['nama_nasabah', 'nominal_depo', 'persentase_rate', 'tenor', 'kelompok', 'supervisor', 'status', 'keterangan']);
        });

        Schema::table('monthly_attendances', function (Blueprint $table) {
            $table->dropColumn(['jumlah_hadir', 'jumlah_sakit', 'jumlah_cuti', 'jumlah_dinas', 'jumlah_terlambat', 'jumlah_tidak_absen_sore', 'jumlah_lembur', 'tunj_per_hari', 'total_diterima']);
        });
    }
};
