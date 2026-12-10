<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bpjs_calculations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->onDelete('cascade');
            $table->string('periode');
            $table->decimal('upah_sebulan', 15, 2)->default(0)->comment('Gaji + Tunj. Jabatan');
            $table->decimal('jht_perusahaan', 15, 2)->default(0)->comment('3.7%');
            $table->decimal('jkk_jkm_perusahaan', 15, 2)->default(0)->comment('0.54%');
            $table->decimal('jp_perusahaan', 15, 2)->default(0)->comment('2%');
            $table->decimal('jpk_perusahaan', 15, 2)->default(0)->comment('5%');
            $table->decimal('jp_pegawai', 15, 2)->default(0)->comment('1%');
            $table->decimal('jht_pegawai', 15, 2)->default(0)->comment('2%');
            $table->decimal('total_tunjangan', 15, 2)->default(0);
            $table->decimal('total_iuran', 15, 2)->default(0);
            $table->timestamps();

            $table->unique(['employee_id', 'periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bpjs_calculations');
    }
};
