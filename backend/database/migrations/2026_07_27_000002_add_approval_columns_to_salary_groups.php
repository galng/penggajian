<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('salary_groups', function (Blueprint $table) {
            if (!Schema::hasColumn('salary_groups', 'verified_by')) {
                $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('salary_groups', 'verified_at')) {
                $table->timestamp('verified_at')->nullable();
            }
            if (!Schema::hasColumn('salary_groups', 'approved_by')) {
                $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('salary_groups', 'approved_at')) {
                $table->timestamp('approved_at')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('salary_groups', function (Blueprint $table) {
            $columns = ['verified_by', 'verified_at', 'approved_by', 'approved_at'];
            foreach ($columns as $col) {
                if (Schema::hasColumn('salary_groups', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
