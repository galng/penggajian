<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_stages', function (Blueprint $table) {
            $table->id();
            $table->morphs('approvable');
            $table->foreignId('user_id')->constrained('users')->nullOnDelete();
            $table->string('stage'); // verify, approve, paid
            $table->string('status', 20)->default('pending'); // pending, approved, rejected
            $table->string('security_pin_verified', 10)->default('no'); // yes/no
            $table->string('ip_address', 45)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['approvable_type', 'approvable_id', 'stage']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_stages');
    }
};
