<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->decimal('biaya_jabatan_rutin', 15, 2)->default(0)->after('biaya_jabatan')
                ->comment('Biaya jabatan atas penghasilan rutin (5% x Total 1, max Rp500rb/bln x 12)');
            $table->decimal('biaya_jabatan_thr', 15, 2)->default(0)->after('biaya_jabatan_rutin')
                ->comment('Biaya jabatan atas THR/bonus (5% x THR, sisa limit Rp6jt)');
        });
    }

    public function down(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->dropColumn(['biaya_jabatan_rutin', 'biaya_jabatan_thr']);
        });
    }
};
