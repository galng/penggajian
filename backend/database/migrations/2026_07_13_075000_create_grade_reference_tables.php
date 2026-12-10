<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Grade scale reference (A1-D4)
        Schema::create('grade_scale_refs', function (Blueprint $table) {
            $table->id();
            $table->string('grade_code', 5)->unique();
            $table->string('kategori', 50)->nullable()->comment('eksekutif, staff, non_staff, training');
            $table->decimal('min_salary', 14, 2)->default(0);
            $table->decimal('max_salary', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Position allowance mapping
        Schema::create('position_allowances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('position_id')->constrained()->cascadeOnDelete();
            $table->string('allowance_name', 100);
            $table->decimal('allowance_value', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Tunjangan pendidikan reference
        Schema::create('tunj_pendidikan_refs', function (Blueprint $table) {
            $table->id();
            $table->string('kategori', 50)->unique()->comment('eksekutif, staff, non_staff');
            $table->decimal('s1', 14, 2)->default(0);
            $table->decimal('d3', 14, 2)->default(0);
            $table->decimal('sma', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Tunjangan masa kerja reference
        Schema::create('tunj_masakerja_refs', function (Blueprint $table) {
            $table->id();
            $table->string('range_label', 50);
            $table->integer('min_tahun')->default(0);
            $table->integer('max_tahun')->nullable();
            $table->decimal('eksekutif', 14, 2)->default(0);
            $table->decimal('staff', 14, 2)->default(0);
            $table->decimal('non_staff', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tunj_masakerja_refs');
        Schema::dropIfExists('tunj_pendidikan_refs');
        Schema::dropIfExists('position_allowances');
        Schema::dropIfExists('grade_scale_refs');
    }
};
