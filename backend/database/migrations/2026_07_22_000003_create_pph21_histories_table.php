<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pph21_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pph21_calculation_id')->constrained('pph21_calculations')->onDelete('cascade');
            $table->integer('version');
            $table->json('data_snapshot');
            $table->foreignId('changed_by')->constrained('users');
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pph21_histories');
    }
};
