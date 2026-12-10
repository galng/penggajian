<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salary_tiers', function (Blueprint $table) {
            $table->date('berlaku_mulai')->nullable()->after('max_gaji');
            $table->date('berlaku_sampai')->nullable()->after('berlaku_mulai');
            $table->integer('version')->default(1)->after('berlaku_sampai');
        });
    }

    public function down(): void
    {
        Schema::table('salary_tiers', function (Blueprint $table) {
            $table->dropColumn(['berlaku_mulai', 'berlaku_sampai', 'version']);
        });
    }
};
