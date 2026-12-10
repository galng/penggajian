<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incentives', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->string('periode');
            $table->decimal('nominal_depo', 15, 2)->default(0)->comment('Dana yang dikelola');
            $table->decimal('persentase_rate', 5, 2)->default(0)->comment('Rate insentif %');
            $table->decimal('insentif_diterima', 15, 2)->default(0);
            $table->string('kelompok')->nullable()->comment('Penanggung Jawab/Koordinator');
            $table->text('keterangan')->nullable();
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incentives');
    }
};
