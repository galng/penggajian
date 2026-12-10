<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->date('tanggal');
            $table->time('check_in')->nullable();
            $table->time('check_out')->nullable();
            $table->enum('status', ['hadir', 'sakit', 'cuti', 'ijin', 'dinas', 'alpha', 'terlambat'])->default('hadir');
            $table->text('keterangan')->nullable();
            $table->boolean('is_meal_allowance')->default(true);
            $table->decimal('meal_allowance_amount', 15, 2)->default(0);
            $table->decimal('transport_allowance', 15, 2)->default(0);
            $table->timestamps();

            $table->unique(['employee_id', 'tanggal']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendances');
    }
};
