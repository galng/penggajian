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
        Schema::table('productivity_incentives', function (Blueprint $table) {
            $table->string('nama_nasabah')->nullable()->after('periode');
            $table->decimal('plafond', 15, 2)->default(0)->after('nama_nasabah');
            $table->decimal('fund_adm', 15, 2)->default(0)->after('plafond');
            $table->decimal('pend_adm', 15, 2)->default(0)->after('fund_adm');
            $table->decimal('persentase_rate', 5, 2)->default(0)->after('pend_adm');
            $table->decimal('nilai_insentif', 15, 2)->default(0)->after('persentase_rate');
            $table->string('keterangan')->nullable()->after('insentif_diterima');
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete()->after('keterangan');
            $table->timestamp('verified_at')->nullable()->after('verified_by');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete()->after('verified_at');
            $table->timestamp('approved_at')->nullable()->after('approved_by');
        });
    }

    public function down(): void
    {
        Schema::table('productivity_incentives', function (Blueprint $table) {
            $table->dropColumn([
                'nama_nasabah', 'plafond', 'fund_adm', 'pend_adm',
                'persentase_rate', 'keterangan',
                'verified_by', 'verified_at', 'approved_by', 'approved_at',
            ]);
        });
    }
};
