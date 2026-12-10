<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('kecamatan')->nullable()->after('address');
            $table->string('kabupaten')->nullable()->after('kecamatan');
            $table->string('provinsi')->nullable()->after('kabupaten');
            $table->string('kode_pos')->nullable()->after('provinsi');
            $table->integer('jumlah_anak')->default(0)->after('marital_status');
            $table->string('universitas')->nullable()->after('jurusan');
            $table->string('golongan_darah')->nullable()->after('religion');
            $table->string('foto')->nullable()->after('phone');
            $table->foreignId('atasan_langsung_id')->nullable()->constrained('employees')->nullOnDelete()->after('department');
            $table->string('direktur_pembina')->nullable()->after('atasan_langsung_id');
            $table->string('lokasi_kerja')->nullable()->after('position');
            $table->string('cabang')->nullable()->after('lokasi_kerja');
            $table->string('unit_kerja')->nullable()->after('cabang');
            $table->string('shift_kerja')->nullable()->after('unit_kerja');
            $table->string('hari_kerja')->nullable()->after('shift_kerja');
            $table->string('kalender_nasional')->nullable()->after('hari_kerja');
            $table->string('kalender_internal')->nullable()->after('kalender_nasional');
            $table->date('tanggal_pensiun')->nullable()->after('tanggal_keluar');
            $table->integer('masa_percobaan')->default(0)->after('join_date');
            $table->integer('masa_kontrak')->default(0)->after('masa_percobaan');
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropForeign(['atasan_langsung_id']);
            $table->dropColumn([
                'kecamatan', 'kabupaten', 'provinsi', 'kode_pos',
                'jumlah_anak', 'universitas', 'golongan_darah', 'foto',
                'atasan_langsung_id', 'direktur_pembina',
                'lokasi_kerja', 'cabang', 'unit_kerja', 'shift_kerja', 'hari_kerja',
                'kalender_nasional', 'kalender_internal',
                'tanggal_pensiun', 'masa_percobaan', 'masa_kontrak',
            ]);
        });
    }
};
