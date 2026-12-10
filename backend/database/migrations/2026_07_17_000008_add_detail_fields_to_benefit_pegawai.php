<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('benefit_pegawai', function (Blueprint $table) {
            $table->text('description')->nullable()->after('benefit_name');
            $table->decimal('nominal_value', 15, 2)->nullable()->after('description');
            $table->string('benefit_type', 50)->nullable()->after('nominal_value')->comment('fasilitas, tunjangan, asuransi, layanan, penghargaan');
            $table->string('category', 50)->nullable()->after('benefit_type')->comment('tetap, berkala, insidental');
            $table->integer('sort_order')->default(0)->after('category');
        });
    }

    public function down(): void
    {
        Schema::table('benefit_pegawai', function (Blueprint $table) {
            $table->dropColumn(['description', 'nominal_value', 'benefit_type', 'category', 'sort_order']);
        });
    }
};
