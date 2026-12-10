<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('incentives', function (Blueprint $table) {
            $table->string('nama_nasabah')->nullable()->after('employee_id');
            $table->string('tenor')->nullable()->after('persentase_rate')->comment('Tenor deposito: 12 bulan, 24 bulan, dll');
            $table->string('supervisor')->nullable()->after('kelompok')->comment('Nama Supervisor');
            $table->string('status')->default('pending')->after('supervisor')->comment('pending, reviewed, approved');
        });

        Schema::table('incentives', function (Blueprint $table) {
            $table->dropUnique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::table('incentives', function (Blueprint $table) {
            $table->dropColumn(['nama_nasabah', 'tenor', 'supervisor', 'status']);
            $table->unique(['employee_id', 'periode']);
        });
    }
};
