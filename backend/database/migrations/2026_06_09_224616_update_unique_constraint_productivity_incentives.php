<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('productivity_incentives', function (Blueprint $table) {
            $table->dropUnique(['employee_id', 'periode']);
            $table->unique(['employee_id', 'periode', 'nama_nasabah']);
        });
    }

    public function down(): void
    {
        Schema::table('productivity_incentives', function (Blueprint $table) {
            $table->dropUnique(['employee_id', 'periode', 'nama_nasabah']);
            $table->unique(['employee_id', 'periode']);
        });
    }
};
