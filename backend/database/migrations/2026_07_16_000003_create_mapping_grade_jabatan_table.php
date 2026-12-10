<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mapping_grade_jabatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('position_id')->constrained('positions')->cascadeOnDelete();
            $table->string('grade_code', 20);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['position_id', 'grade_code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mapping_grade_jabatan');
    }
};
