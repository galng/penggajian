<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pph21_ter_calculations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('periode', 7);
            $table->string('metode', 20)->default('ter');
            $table->string('kategori_ter', 1)->nullable();
            $table->decimal('gaji_bruto', 15, 2)->default(0);
            $table->decimal('tarif_efektif', 5, 4)->default(0);
            $table->decimal('pph_ter', 15, 2)->default(0);
            $table->decimal('total_ter_jan_to_nov', 15, 2)->default(0);
            $table->decimal('pph_progresif_setahun', 15, 2)->default(0);
            $table->decimal('pph_desember', 15, 2)->default(0);
            $table->decimal('total_pph_setahun', 15, 2)->default(0);
            $table->decimal('biaya_jabatan', 15, 2)->default(0);
            $table->decimal('iuran_pensiun', 15, 2)->default(0);
            $table->decimal('penghasilan_netto_setahun', 15, 2)->default(0);
            $table->decimal('ptkp', 15, 2)->default(0);
            $table->decimal('pkp', 15, 2)->default(0);
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pph21_ter_calculations');
    }
};
