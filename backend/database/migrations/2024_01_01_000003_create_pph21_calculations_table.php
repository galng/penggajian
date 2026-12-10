<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pph21_calculations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->string('periode');
            $table->decimal('gaji_bruto', 15, 2)->default(0);
            $table->decimal('tunj_jabatan', 15, 2)->default(0);
            $table->decimal('tunj_makan', 15, 2)->default(0);
            $table->decimal('tunj_jht_perusahaan', 15, 2)->default(0);
            $table->decimal('total_1', 15, 2)->default(0);
            $table->decimal('thr', 15, 2)->default(0);
            $table->decimal('total_2', 15, 2)->default(0);
            $table->decimal('biaya_jabatan', 15, 2)->default(0);
            $table->decimal('iuran_pensiun_jht', 15, 2)->default(0);
            $table->decimal('penghasilan_netto_bulan', 15, 2)->default(0);
            $table->decimal('penghasilan_netto_setahun', 15, 2)->default(0);
            $table->decimal('ptkp', 15, 2)->default(54000000);
            $table->decimal('pkp', 15, 2)->default(0);
            $table->decimal('pph_lapisan_1', 15, 2)->default(0)->comment('5% x PKP s.d 60jt');
            $table->decimal('pph_lapisan_2', 15, 2)->default(0)->comment('15% x PKP 60-250jt');
            $table->decimal('pph_lapisan_3', 15, 2)->default(0)->comment('25% x PKP 250-500jt');
            $table->decimal('pph_lapisan_4', 15, 2)->default(0)->comment('30% x PKP 500jt-5M');
            $table->decimal('total_pph_terutang', 15, 2)->default(0);
            $table->decimal('pph_perbulan', 15, 2)->default(0);
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pph21_calculations');
    }
};
