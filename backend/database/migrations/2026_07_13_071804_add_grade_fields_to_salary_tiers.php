<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salary_tiers', function (Blueprint $table) {
            $table->string('grade_code', 5)->nullable()->after('nama');
            $table->decimal('min_gaji', 15, 2)->default(0)->after('gaji_pokok');
            $table->decimal('max_gaji', 15, 2)->default(0)->after('min_gaji');
        });
    }

    public function down(): void
    {
        Schema::table('salary_tiers', function (Blueprint $table) {
            $table->dropColumn(['grade_code', 'min_gaji', 'max_gaji']);
        });
    }
};
