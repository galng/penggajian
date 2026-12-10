<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salary_tiers', function (Blueprint $table) {
            $table->decimal('pot_angsuran', 15, 2)->default(0)->after('tunj_jamsostek');
            $table->decimal('pot_pph', 15, 2)->default(0)->after('pot_angsuran');
            $table->decimal('pot_bpjs', 15, 2)->default(0)->after('pot_pph');
            $table->decimal('bpjs_pegawai', 15, 2)->default(0)->after('pot_bpjs');
        });
    }

    public function down(): void
    {
        Schema::table('salary_tiers', function (Blueprint $table) {
            $table->dropColumn(['pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai']);
        });
    }
};
