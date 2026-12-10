<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('overtime_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('overtime_setting_id')->nullable()->constrained('overtime_settings')->nullOnDelete();
            $table->string('action', 20)->comment('created, updated, deleted');
            $table->string('field_changed', 50)->nullable();
            $table->text('old_value')->nullable();
            $table->text('new_value')->nullable();
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('overtime_audit_logs');
    }
};
