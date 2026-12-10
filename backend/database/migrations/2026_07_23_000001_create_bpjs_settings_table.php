<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bpjs_settings', function (Blueprint $table) {
            $table->id();
            $table->string('component', 20)->unique()->comment('JHT, JKK, JKM, JP, JPK');
            $table->decimal('company_rate', 5, 2)->default(0);
            $table->decimal('employee_rate', 5, 2)->default(0);
            $table->string('dasar_perhitungan', 50)->default('gaji_bpjs')->comment('gaji_pokok, gaji_bpjs, penghasilan_tetap, penghasilan_bruto, custom_formula');
            $table->text('formula')->nullable();
            $table->decimal('max_wage', 15, 2)->nullable()->comment('Batas maksimum upah');
            $table->string('rounding_method', 30)->default('none')->comment('none, up, down, thousands, hundreds');
            $table->decimal('fixed_component', 15, 2)->default(0)->comment('Nilai tambahan tetap misal 262250 untuk JHT');
            $table->json('komponen_gaji')->nullable()->comment('Array komponen gaji yang dijadikan dasar');
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bpjs_settings');
    }
};
