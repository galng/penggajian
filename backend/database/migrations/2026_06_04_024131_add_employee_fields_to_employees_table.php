<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('nama_pasangan')->nullable()->after('marital_status');
            $table->string('pendidikan')->nullable()->after('date_of_birth');
            $table->string('jurusan')->nullable()->after('pendidikan');
            $table->string('status_pegawai')->nullable()->after('employment_status');
            $table->string('status_kerja')->nullable()->after('status_pegawai');
            $table->date('tanggal_pkwt')->nullable()->after('position');
            $table->date('tanggal_tetap')->nullable()->after('tanggal_pkwt');
            $table->date('tanggal_keluar')->nullable()->after('tanggal_tetap');
            $table->text('alasan_resign')->nullable()->after('tanggal_keluar');
            $table->date('training_mulai')->nullable()->after('alasan_resign');
            $table->date('training_selesai')->nullable()->after('training_mulai');
            $table->integer('perpanjangan_training')->default(0)->after('training_selesai');
            $table->date('pkwt_mulai')->nullable()->after('perpanjangan_training');
            $table->date('pkwt_selesai')->nullable()->after('pkwt_mulai');
            $table->integer('perpanjangan_pkwt')->default(0)->after('pkwt_selesai');
            $table->text('evaluasi')->nullable()->after('perpanjangan_pkwt');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn([
                'nama_pasangan',
                'pendidikan',
                'jurusan',
                'status_pegawai',
                'status_kerja',
                'tanggal_pkwt',
                'tanggal_tetap',
                'tanggal_keluar',
                'alasan_resign',
                'training_mulai',
                'training_selesai',
                'perpanjangan_training',
                'pkwt_mulai',
                'pkwt_selesai',
                'perpanjangan_pkwt',
                'evaluasi',
            ]);
        });
    }
};
