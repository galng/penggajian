<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $tables = [
            'salary_groups',
            'pph21_calculations',
            'bpjs_calculations',
            'monthly_attendances',
            'overtimes',
            'productivity_incentives',
        ];

        foreach ($tables as $table) {
            if (!Schema::hasColumn($table, 'verified_by')) {
                Schema::table($table, function (Blueprint $t) {
                    $t->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
                    $t->timestamp('verified_at')->nullable();
                    $t->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
                    $t->timestamp('approved_at')->nullable();
                });
            }
        }
    }

    public function down(): void
    {
        $tables = [
            'salary_groups',
            'pph21_calculations',
            'bpjs_calculations',
            'monthly_attendances',
            'overtimes',
            'productivity_incentives',
        ];

        foreach ($tables as $table) {
            Schema::table($table, function (Blueprint $t) {
                $t->dropColumn(['verified_by', 'verified_at', 'approved_by', 'approved_at']);
            });
        }
    }
};
