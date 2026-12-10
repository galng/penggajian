<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->decimal('tunj_fungsional', 15, 2)->default(0)->after('tunjangan_tetap');
            $table->decimal('tunj_komunikasi', 15, 2)->default(0)->after('tunj_fungsional');
            $table->decimal('tunj_struktural', 15, 2)->default(0)->after('tunj_komunikasi');
            $table->decimal('tunj_jobdesc', 15, 2)->default(0)->after('tunj_struktural');
            $table->decimal('tunj_kendaraan', 15, 2)->default(0)->after('tunj_jobdesc');
            $table->decimal('tunj_pendidikan', 15, 2)->default(0)->after('tunj_kendaraan');
            $table->decimal('tunj_masakerja', 15, 2)->default(0)->after('tunj_pendidikan');
            $table->decimal('tunj_insentif', 15, 2)->default(0)->after('tunj_masakerja');
            $table->decimal('tunj_makan', 15, 2)->default(0)->after('tunj_insentif');
            $table->decimal('tunj_pph', 15, 2)->default(0)->after('tunj_makan');
            $table->decimal('tunj_jamsostek', 15, 2)->default(0)->after('tunj_pph');
            $table->decimal('pot_angsuran', 15, 2)->default(0)->after('tunj_jamsostek');
            $table->decimal('pot_pph', 15, 2)->default(0)->after('pot_angsuran');
            $table->decimal('pot_bpjs', 15, 2)->default(0)->after('pot_pph');
            $table->decimal('bpjs_pegawai', 15, 2)->default(0)->after('pot_bpjs');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn([
                'tunj_fungsional', 'tunj_komunikasi', 'tunj_struktural', 'tunj_jobdesc',
                'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja', 'tunj_insentif',
                'tunj_makan', 'tunj_pph', 'tunj_jamsostek',
                'pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai',
            ]);
        });
    }
};
