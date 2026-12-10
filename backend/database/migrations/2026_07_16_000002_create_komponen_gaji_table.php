<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('komponen_gaji', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 50)->unique();
            $table->string('label', 150);
            $table->enum('jenis', ['penghasilan', 'potongan']);
            $table->enum('kategori', ['tetap', 'tidak-tetap'])->nullable()->comment('untuk jenis penghasilan');
            $table->string('tipe', 50)->nullable()->comment('untuk jenis potongan: Persentase, Nominal Tetap, Progresif');
            $table->string('formula', 200)->nullable();
            $table->string('max_value', 100)->nullable()->comment('untuk jenis potongan');
            $table->boolean('is_auto')->default(false)->comment('untuk jenis potongan');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('komponen_gaji');
    }
};
