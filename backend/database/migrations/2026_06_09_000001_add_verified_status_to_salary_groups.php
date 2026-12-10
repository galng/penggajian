<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'mysql') {
            DB::statement("ALTER TABLE salary_groups MODIFY COLUMN status ENUM('draft', 'verified', 'approved', 'paid') DEFAULT 'draft'");
        }
    }

    public function down(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'mysql') {
            DB::statement("ALTER TABLE salary_groups MODIFY COLUMN status ENUM('draft', 'approved', 'paid') DEFAULT 'draft'");
        }
    }
};
