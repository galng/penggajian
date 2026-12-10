<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->decimal('tunj_pph', 15, 2)->default(0)->after('tunj_jht_perusahaan');
            $table->decimal('premi_asuransi', 15, 2)->default(0)->after('tunj_pph');
            $table->decimal('total_3', 15, 2)->default(0)->after('iuran_pensiun_jht');
            $table->decimal('pph_lapisan_5', 15, 2)->default(0)->after('pph_lapisan_4')->comment('35% x PKP >5M');
            $table->string('ptkp_status', 10)->default('TK/0')->after('pkp');
            $table->integer('jumlah_anak')->default(0)->after('ptkp_status');
        });
    }

    public function down(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->dropColumn(['tunj_pph', 'premi_asuransi', 'total_3', 'pph_lapisan_5', 'ptkp_status', 'jumlah_anak']);
        });
    }
};
