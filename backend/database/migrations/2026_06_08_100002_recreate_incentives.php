<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('incentives');

        Schema::create('incentives', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('periode', 7);
            $table->decimal('total_deposito', 15, 2)->default(0);
            $table->decimal('insentif_diterima', 15, 2)->default(0);
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incentives');

        Schema::create('incentives', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('nama_nasabah')->nullable();
            $table->string('periode', 7);
            $table->decimal('nominal_depo', 15, 2)->default(0);
            $table->decimal('persentase_rate', 5, 2)->default(0);
            $table->string('tenor')->nullable();
            $table->decimal('insentif_diterima', 15, 2)->default(0);
            $table->string('kelompok')->nullable();
            $table->string('supervisor')->nullable();
            $table->string('status')->default('pending');
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });
    }
};
