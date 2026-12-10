<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('loans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->decimal('total_pinjaman', 15, 2)->default(0);
            $table->decimal('angsuran_perbulan', 15, 2)->default(0);
            $table->integer('tenor')->default(0);
            $table->integer('sisa_angsuran')->default(0);
            $table->enum('status', ['active', 'lunas', 'default'])->default('active');
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('loans');
    }
};
