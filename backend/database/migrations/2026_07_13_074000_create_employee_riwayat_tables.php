<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Riwayat Jabatan
        Schema::create('riwayat_jabatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->foreignId('position_id')->nullable()->constrained('positions')->nullOnDelete();
            $table->string('nama_jabatan')->nullable();
            $table->string('department')->nullable();
            $table->date('tanggal_mulai')->nullable();
            $table->date('tanggal_selesai')->nullable();
            $table->string('sk_number')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 2. Riwayat Grade
        Schema::create('riwayat_grade', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('grade_code');
            $table->string('grade_name')->nullable();
            $table->date('tanggal_mulai')->nullable();
            $table->date('tanggal_selesai')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 3. Riwayat Gaji
        Schema::create('riwayat_gaji', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->decimal('gaji_pokok', 15, 2)->default(0);
            $table->decimal('tunjangan_jabatan', 15, 2)->default(0);
            $table->decimal('tunjangan_tetap', 15, 2)->default(0);
            $table->decimal('tunj_fungsional', 15, 2)->default(0);
            $table->decimal('tunj_struktural', 15, 2)->default(0);
            $table->decimal('tunj_komunikasi', 15, 2)->default(0);
            $table->decimal('tunj_jobdesc', 15, 2)->default(0);
            $table->decimal('tunj_kendaraan', 15, 2)->default(0);
            $table->decimal('tunj_pendidikan', 15, 2)->default(0);
            $table->decimal('tunj_masakerja', 15, 2)->default(0);
            $table->decimal('tunj_insentif', 15, 2)->default(0);
            $table->decimal('tunj_makan', 15, 2)->default(0);
            $table->date('tanggal_mulai')->nullable();
            $table->date('tanggal_selesai')->nullable();
            $table->string('sk_number')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 4. Riwayat Pendidikan
        Schema::create('riwayat_pendidikan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('tingkat')->nullable();
            $table->string('institusi')->nullable();
            $table->string('jurusan')->nullable();
            $table->year('tahun_masuk')->nullable();
            $table->year('tahun_lulus')->nullable();
            $table->string('ipk')->nullable();
            $table->string('ijazah_file')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 5. Riwayat Pelatihan
        Schema::create('riwayat_pelatihan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('nama_pelatihan');
            $table->string('penyelenggara')->nullable();
            $table->date('tanggal_mulai')->nullable();
            $table->date('tanggal_selesai')->nullable();
            $table->string('durasi')->nullable();
            $table->string('sertifikat_file')->nullable();
            $table->text('deskripsi')->nullable();
            $table->timestamps();
        });

        // 6. Riwayat Sertifikasi
        Schema::create('riwayat_sertifikasi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('nama_sertifikasi');
            $table->string('penerbit')->nullable();
            $table->string('nomor_sertifikat')->nullable();
            $table->date('tanggal_terbit')->nullable();
            $table->date('tanggal_kedaluwarsa')->nullable();
            $table->string('file')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 7. Riwayat Organisasi
        Schema::create('riwayat_organisasi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('nama_organisasi');
            $table->string('jabatan')->nullable();
            $table->year('tahun_mulai')->nullable();
            $table->year('tahun_selesai')->nullable();
            $table->text('deskripsi')->nullable();
            $table->timestamps();
        });

        // 8. Riwayat Penghargaan
        Schema::create('riwayat_penghargaan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('nama_penghargaan');
            $table->string('pemberi')->nullable();
            $table->date('tanggal')->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('file')->nullable();
            $table->timestamps();
        });

        // 9. Riwayat Prestasi
        Schema::create('riwayat_prestasi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('nama_prestasi');
            $table->string('tingkat')->nullable();
            $table->date('tanggal')->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('file')->nullable();
            $table->timestamps();
        });

        // 10. Riwayat Promosi
        Schema::create('riwayat_promosi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('jabatan_lama')->nullable();
            $table->string('jabatan_baru');
            $table->date('tanggal')->nullable();
            $table->string('sk_number')->nullable();
            $table->text('alasan')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 11. Riwayat Mutasi
        Schema::create('riwayat_mutasi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('unit_lama')->nullable();
            $table->string('unit_baru')->nullable();
            $table->string('lokasi_lama')->nullable();
            $table->string('lokasi_baru')->nullable();
            $table->date('tanggal')->nullable();
            $table->string('sk_number')->nullable();
            $table->text('alasan')->nullable();
            $table->timestamps();
        });

        // 12. Riwayat SP (Surat Peringatan)
        Schema::create('riwayat_sp', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->enum('jenis_sp', ['SP1', 'SP2', 'SP3']);
            $table->date('tanggal_surat')->nullable();
            $table->text('pelanggaran')->nullable();
            $table->text('sanksi')->nullable();
            $table->text('notes')->nullable();
            $table->string('file')->nullable();
            $table->timestamps();
        });

        // 13. Riwayat Disiplin
        Schema::create('riwayat_disiplin', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('jenis');
            $table->date('tanggal')->nullable();
            $table->text('deskripsi')->nullable();
            $table->text('sanksi')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 14. Riwayat Penilaian (Performance Evaluation)
        Schema::create('riwayat_penilaian', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('periode')->nullable();
            $table->year('tahun')->nullable();
            $table->decimal('nilai', 5, 2)->nullable();
            $table->string('predikat')->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('file')->nullable();
            $table->timestamps();
        });

        // 15. Riwayat Kontrak
        Schema::create('riwayat_kontrak', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('jenis_kontrak')->nullable();
            $table->string('nomor_kontrak')->nullable();
            $table->date('tanggal_mulai')->nullable();
            $table->date('tanggal_selesai')->nullable();
            $table->string('file')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // 16. Riwayat Medical Check Up
        Schema::create('riwayat_mcu', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->date('tanggal_mcu')->nullable();
            $table->string('penyedia')->nullable();
            $table->text('hasil')->nullable();
            $table->string('file')->nullable();
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_mcu');
        Schema::dropIfExists('riwayat_kontrak');
        Schema::dropIfExists('riwayat_penilaian');
        Schema::dropIfExists('riwayat_disiplin');
        Schema::dropIfExists('riwayat_sp');
        Schema::dropIfExists('riwayat_mutasi');
        Schema::dropIfExists('riwayat_promosi');
        Schema::dropIfExists('riwayat_prestasi');
        Schema::dropIfExists('riwayat_penghargaan');
        Schema::dropIfExists('riwayat_organisasi');
        Schema::dropIfExists('riwayat_sertifikasi');
        Schema::dropIfExists('riwayat_pelatihan');
        Schema::dropIfExists('riwayat_pendidikan');
        Schema::dropIfExists('riwayat_gaji');
        Schema::dropIfExists('riwayat_grade');
        Schema::dropIfExists('riwayat_jabatan');
    }
};
