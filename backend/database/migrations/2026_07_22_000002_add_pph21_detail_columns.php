<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            if (!Schema::hasColumn('pph21_calculations', 'version')) {
                $table->integer('version')->default(1)->after('pph_perbulan');
            }
            if (!Schema::hasColumn('pph21_calculations', 'calculated_by')) {
                $table->foreignId('calculated_by')->nullable()->constrained('users')->after('version');
            }
            if (!Schema::hasColumn('pph21_calculations', 'calculated_at')) {
                $table->timestamp('calculated_at')->nullable()->after('calculated_by');
            }
            if (!Schema::hasColumn('pph21_calculations', 'pkp_sebelum_pembulatan')) {
                $table->decimal('pkp_sebelum_pembulatan', 15, 2)->default(0)->after('pkp');
            }
            if (!Schema::hasColumn('pph21_calculations', 'iuran_jht_pegawai')) {
                $table->decimal('iuran_jht_pegawai', 15, 2)->default(0)->after('iuran_pensiun_jht');
            }
            if (!Schema::hasColumn('pph21_calculations', 'iuran_jp_pegawai')) {
                $table->decimal('iuran_jp_pegawai', 15, 2)->default(0)->after('iuran_jht_pegawai');
            }
            if (!Schema::hasColumn('pph21_calculations', 'iuran_jp_perusahaan')) {
                $table->decimal('iuran_jp_perusahaan', 15, 2)->default(0)->after('iuran_jp_pegawai');
            }
            if (!Schema::hasColumn('pph21_calculations', 'iuran_pensiun')) {
                $table->decimal('iuran_pensiun', 15, 2)->default(0)->after('iuran_jp_perusahaan');
            }
            if (!Schema::hasColumn('pph21_calculations', 'thr_id')) {
                $table->foreignId('thr_id')->nullable()->constrained('thr')->after('thr');
            }
            if (!Schema::hasColumn('pph21_calculations', 'sumber_data')) {
                $table->json('sumber_data')->nullable()->after('metode');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->dropColumn([
                'version', 'calculated_by', 'calculated_at',
                'pkp_sebelum_pembulatan', 'iuran_jht_pegawai', 'iuran_jp_pegawai',
                'iuran_jp_perusahaan', 'iuran_pensiun', 'thr_id', 'sumber_data',
            ]);
        });
    }
};
