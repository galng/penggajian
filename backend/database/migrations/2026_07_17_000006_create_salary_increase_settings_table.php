<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salary_increase_settings', function (Blueprint $table) {
            $table->id();
            $table->string('name', 200);
            $table->text('description')->nullable();
            $table->enum('based_on', ['masa_kerja', 'grade', 'jabatan', 'penilaian_kinerja', 'kpi', 'performance', 'promosi', 'mutasi']);
            $table->enum('increase_type', ['nominal', 'persentase']);
            $table->enum('mode', ['otomatis', 'manual'])->default('otomatis');
            $table->decimal('value', 15, 2);
            $table->decimal('min_value', 15, 2)->nullable();
            $table->decimal('max_value', 15, 2)->nullable();
            $table->enum('period', ['tahunan', 'semester', 'kuartal', 'bulanan'])->default('tahunan');
            $table->string('condition_label', 100)->nullable();
            $table->string('condition_operator', 10)->nullable();
            $table->string('condition_value', 100)->nullable();
            $table->string('reference_type', 50)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->index(['based_on', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_increase_settings');
    }
};
