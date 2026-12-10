<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('income_components', function (Blueprint $table) {
            $table->id();
            $table->enum('type', ['tetap', 'tidak_tetap'])->default('tetap');
            $table->string('code', 50)->unique();
            $table->string('name', 200);
            $table->text('description')->nullable();
            $table->text('formula')->nullable();
            $table->boolean('has_formula')->default(false);
            $table->boolean('is_active')->default(true);
            $table->boolean('applies_to_grade')->default(false);
            $table->boolean('applies_to_branch')->default(false);
            $table->boolean('applies_to_position')->default(false);
            $table->boolean('applies_to_division')->default(false);
            $table->decimal('default_value', 15, 2)->default(0);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('income_components');
    }
};
