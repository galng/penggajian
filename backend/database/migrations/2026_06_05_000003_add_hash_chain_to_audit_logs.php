<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->string('hash', 64)->nullable()->after('user_agent');
            $table->string('previous_hash', 64)->nullable()->after('hash');
            $table->index('hash');
            $table->index('previous_hash');
        });
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropIndex(['hash']);
            $table->dropIndex(['previous_hash']);
            $table->dropColumn(['hash', 'previous_hash']);
        });
    }
};
