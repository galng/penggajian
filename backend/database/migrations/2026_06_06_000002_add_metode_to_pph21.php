<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->string('metode', 20)->default('progressive')->after('periode');
        });
    }

    public function down(): void
    {
        Schema::table('pph21_calculations', function (Blueprint $table) {
            $table->dropColumn('metode');
        });
    }
};
