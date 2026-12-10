<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('productivity_incentives', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->string('periode');
            $table->string('nama_nasabah');
            $table->decimal('plafond', 15, 2)->default(0)->comment('Nilai plafon pembiayaan');
            $table->decimal('fund_adm', 15, 2)->default(0)->comment('Dana administrasi');
            $table->decimal('pend_adm', 15, 2)->default(0)->comment('Pendapatan administrasi');
            $table->decimal('persentase_rate', 5, 2)->default(0)->comment('Persentase insentif');
            $table->decimal('nilai_insentif', 15, 2)->default(0)->comment('Hasil kalkulasi insentif');
            $table->string('keterangan')->nullable()->comment('Nasabah Baru / Nasabah Lama');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('productivity_incentives');
    }
};
