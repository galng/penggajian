<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('benefit_pegawai', function (Blueprint $table) {
            $table->id();
            $table->string('grade_range', 50)->comment('contoh: A1-A2, Staff');
            $table->string('benefit_name', 100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('benefit_pegawai');
    }
};
