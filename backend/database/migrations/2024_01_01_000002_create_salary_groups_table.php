<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salary_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->string('periode')->comment('Bulan periode: 2024-01');
            $table->decimal('gaji_pokok', 15, 2)->default(0);
            $table->decimal('tunj_fungsional', 15, 2)->default(0);
            $table->decimal('tunj_komunikasi', 15, 2)->default(0);
            $table->decimal('tunj_struktural', 15, 2)->default(0);
            $table->decimal('tunj_jobdesc', 15, 2)->default(0);
            $table->decimal('tunj_kendaraan', 15, 2)->default(0);
            $table->decimal('tunj_pendidikan', 15, 2)->default(0);
            $table->decimal('tunj_masakerja', 15, 2)->default(0);
            $table->decimal('tunj_insentif', 15, 2)->default(0);
            $table->decimal('tunj_makan', 15, 2)->default(0);
            $table->decimal('tunj_pph', 15, 2)->default(0);
            $table->decimal('tunj_jamsostek', 15, 2)->default(0);
            $table->decimal('total_bruto', 15, 2)->default(0);
            $table->decimal('pot_angsuran', 15, 2)->default(0);
            $table->decimal('pot_pph', 15, 2)->default(0);
            $table->decimal('pot_bpjs', 15, 2)->default(0);
            $table->decimal('bpjs_pegawai', 15, 2)->default(0);
            $table->decimal('total_potongan', 15, 2)->default(0);
            $table->decimal('take_home_pay', 15, 2)->default(0);
            $table->enum('status', ['draft', 'approved', 'paid'])->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_groups');
    }
};
