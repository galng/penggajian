<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('insentif_deposito_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 30)->unique();
            $table->string('label', 100);
            $table->decimal('rate_default', 10, 2)->default(2)->comment('Rate default (%) jika tidak diisi');
            $table->decimal('rate_min', 10, 2)->default(0)->comment('Rate minimum (%)');
            $table->decimal('rate_max', 10, 2)->default(10)->comment('Rate maksimum (%)');
            $table->decimal('pembagi_per_tahun', 10, 2)->default(12)->comment('Pembagi perhitungan per tahun');
            $table->text('catatan_laporan')->nullable()->comment('Catatan / teks pada laporan');
            $table->boolean('is_active')->default(true);
            $table->string('approval_status', 20)->default('approved')->comment('approved, pending, rejected');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('insentif_deposito_settings');
    }
};