<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deduction_components', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name', 200);
            $table->text('description')->nullable();
            $table->enum('formula_type', ['percentage', 'fixed', 'formula'])->default('fixed');
            $table->decimal('percentage_value', 5, 2)->default(0);
            $table->decimal('fixed_amount', 15, 2)->default(0);
            $table->decimal('max_amount', 15, 2)->nullable();
            $table->text('formula')->nullable();
            $table->boolean('is_auto_payroll')->default(false);
            $table->boolean('is_active')->default(true);
            $table->boolean('applies_to_grade')->default(false);
            $table->boolean('applies_to_branch')->default(false);
            $table->boolean('applies_to_position')->default(false);
            $table->boolean('applies_to_division')->default(false);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deduction_components');
    }
};
