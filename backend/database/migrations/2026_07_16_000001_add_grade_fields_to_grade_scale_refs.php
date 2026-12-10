<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('grade_scale_refs', function (Blueprint $table) {
            $table->string('grade_code', 50)->change();
            $table->string('grade_name', 100)->nullable()->after('grade_code');
            $table->integer('level')->nullable()->default(1)->after('grade_name');
            $table->integer('urutan')->nullable()->default(1)->after('level');
            $table->integer('min_kerja')->nullable()->default(0)->after('max_salary');
            $table->integer('max_kerja')->nullable()->after('min_kerja');
            $table->string('minimal_pendidikan', 50)->nullable()->after('max_kerja');
            $table->text('keterangan')->nullable()->after('minimal_pendidikan');
        });
    }

    public function down(): void
    {
        Schema::table('grade_scale_refs', function (Blueprint $table) {
            $table->string('grade_code', 5)->change();
            $table->dropColumn(['grade_name', 'level', 'urutan', 'min_kerja', 'max_kerja', 'minimal_pendidikan', 'keterangan']);
        });
    }
};
