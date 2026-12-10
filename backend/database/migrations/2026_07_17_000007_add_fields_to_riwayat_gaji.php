<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('riwayat_gaji', function (Blueprint $table) {
            $table->decimal('gaji_lama', 15, 2)->nullable()->after('tunj_makan');
            $table->text('alasan')->nullable()->after('notes');
            $table->string('lampiran')->nullable()->after('alasan');
            $table->boolean('approved')->default(false)->after('lampiran');
            $table->boolean('verified')->default(false)->after('approved');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete()->after('verified');
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete()->after('approved_at');
        });
    }

    public function down(): void
    {
        Schema::table('riwayat_gaji', function (Blueprint $table) {
            $table->dropColumn(['gaji_lama', 'alasan', 'lampiran', 'approved', 'verified', 'approved_by', 'approved_at', 'created_by']);
        });
    }
};
