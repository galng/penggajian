<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->boolean('potong_zakat')->default(false)->after('is_active');
        });

        DB::table('settings')->updateOrInsert(
            ['key' => 'zakat_rate'],
            ['value' => '2.5', 'created_at' => now(), 'updated_at' => now()]
        );
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn('potong_zakat');
        });

        DB::table('settings')->where('key', 'zakat_rate')->delete();
    }
};
