<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('loans', function (Blueprint $table) {
            $table->string('jenis_pinjaman', 50)->default('biasa')->after('employee_id');
            $table->decimal('total_terbayar', 15, 2)->default(0)->after('angsuran_perbulan');
            $table->text('keperluan')->nullable()->after('keterangan');
            $table->decimal('saldo_limit', 15, 2)->default(0)->after('keperluan');
        });
    }

    public function down(): void
    {
        Schema::table('loans', function (Blueprint $table) {
            $table->dropColumn(['jenis_pinjaman', 'total_terbayar', 'keperluan', 'saldo_limit']);
        });
    }
};
