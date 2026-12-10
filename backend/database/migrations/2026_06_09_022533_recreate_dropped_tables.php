<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Recreate attendances table (dropped by 2026_06_08_100004)
        if (!Schema::hasTable('attendances')) {
            Schema::create('attendances', function (Blueprint $table) {
                $table->id();
                $table->foreignId('employee_id')->constrained()->onDelete('cascade');
                $table->date('tanggal');
                $table->time('check_in')->nullable();
                $table->time('check_out')->nullable();
                $table->enum('status', ['hadir', 'sakit', 'cuti', 'ijin', 'dinas', 'alpha', 'terlambat'])->default('hadir');
                $table->text('keterangan')->nullable();
                $table->boolean('is_meal_allowance')->default(true);
                $table->decimal('meal_allowance_amount', 15, 2)->default(0);
                $table->decimal('transport_allowance', 15, 2)->default(0);
                $table->timestamps();
                $table->unique(['employee_id', 'tanggal']);
            });
        }

        // Recreate overtimes table (dropped by 2026_06_08_100004)
        if (!Schema::hasTable('overtimes')) {
            Schema::create('overtimes', function (Blueprint $table) {
                $table->id();
                $table->foreignId('employee_id')->constrained()->onDelete('cascade');
                $table->string('periode');
                $table->decimal('gaji_diterima', 15, 2)->default(0);
                $table->decimal('upah_perjam', 15, 2)->default(0);
                $table->integer('total_jam_lembur')->default(0);
                $table->decimal('lembur_uu_jam1', 15, 2)->default(0);
                $table->decimal('lembur_uu_selanjutnya', 15, 2)->default(0);
                $table->decimal('total_lembur_uu', 15, 2)->default(0);
                $table->integer('lembur_hari_kerja_8jam')->default(0);
                $table->integer('lembur_hari_kerja_9jam')->default(0);
                $table->integer('lembur_hari_kerja_10_12jam')->default(0);
                $table->integer('lembur_luar_hari_kerja')->default(0);
                $table->decimal('total_lembur_perusahaan', 15, 2)->default(0);
                $table->boolean('bonus_makan')->default(false);
                $table->decimal('bonus_makan_amount', 15, 2)->default(0);
                $table->text('notes')->nullable();
                $table->unsignedBigInteger('verified_by')->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->unsignedBigInteger('approved_by')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->timestamps();
                $table->unique(['employee_id', 'periode']);
            });
        }

        // Recreate salary_groups table if missing
        if (!Schema::hasTable('salary_groups')) {
            Schema::create('salary_groups', function (Blueprint $table) {
                $table->id();
                $table->foreignId('employee_id')->constrained()->onDelete('cascade');
                $table->string('periode');
                $table->decimal('gaji_pokok', 15, 2)->default(0);
                $table->decimal('tunj_fungsional', 15, 2)->default(0);
                $table->decimal('tunj_komunikasi', 15, 2)->default(0);
                $table->decimal('tunj_struktural', 15, 2)->default(0);
                $table->decimal('tunj_jobdesc', 15, 2)->default(0);
                $table->decimal('tunj_kendaraan', 15, 2)->default(0);
                $table->decimal('tunj_pendidikan', 15, 2)->default(0);
                $table->decimal('tunj_masakerja', 15, 2)->default(0);
                $table->decimal('tunj_insentif', 15, 2)->default(0);
                $table->decimal('tunj_makan', 15, 2)->default(0);
                $table->decimal('tunj_pph', 15, 2)->default(0);
                $table->decimal('tunj_jamsostek', 15, 2)->default(0);
                $table->decimal('total_bruto', 15, 2)->default(0);
                $table->decimal('pot_angsuran', 15, 2)->default(0);
                $table->decimal('pot_pph', 15, 2)->default(0);
                $table->decimal('pot_bpjs', 15, 2)->default(0);
                $table->decimal('bpjs_pegawai', 15, 2)->default(0);
                $table->decimal('total_potongan', 15, 2)->default(0);
                $table->decimal('take_home_pay', 15, 2)->default(0);
                $table->string('status')->default('draft');
                $table->text('notes')->nullable();
                $table->unsignedBigInteger('verified_by')->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->unsignedBigInteger('approved_by')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->timestamps();
                $table->softDeletes();
                $table->unique(['employee_id', 'periode']);
            });
        }

        // Recreate pph21_ter_calculations table if missing
        if (!Schema::hasTable('pph21_ter_calculations')) {
            Schema::create('pph21_ter_calculations', function (Blueprint $table) {
                $table->id();
                $table->foreignId('employee_id')->constrained()->onDelete('cascade');
                $table->string('periode');
                $table->string('metode')->default('ter');
                $table->string('kategori_ter', 5)->nullable();
                $table->decimal('gaji_bruto', 15, 2)->default(0);
                $table->decimal('tarif_efektif', 5, 4)->default(0);
                $table->decimal('pph_ter', 15, 2)->default(0);
                $table->timestamps();
                $table->unique(['employee_id', 'periode']);
            });
        }

        // Recreate productivity_incentives table if missing
        if (!Schema::hasTable('productivity_incentives')) {
            Schema::create('productivity_incentives', function (Blueprint $table) {
                $table->id();
                $table->foreignId('employee_id')->constrained()->onDelete('cascade');
                $table->string('periode');
                $table->string('jenis_produktivitas')->nullable();
                $table->decimal('nilai_produktivitas', 15, 2)->default(0);
                $table->decimal('insentif_diterima', 15, 2)->default(0);
                $table->timestamps();
                $table->unique(['employee_id', 'periode']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('productivity_incentives');
        Schema::dropIfExists('pph21_ter_calculations');
        Schema::dropIfExists('salary_groups');
        Schema::dropIfExists('overtimes');
        Schema::dropIfExists('attendances');
    }
};
