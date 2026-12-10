<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('salary_groups');
        Schema::dropIfExists('overtimes');
        Schema::dropIfExists('productivity_incentives');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('pph21_ter_calculations');
    }

    public function down(): void
    {
        // Tables are recreated by their original migrations
        // Run php artisan migrate --path=database/migrations/2024_01_01_000002_create_salary_groups_table.php etc.
    }
};
