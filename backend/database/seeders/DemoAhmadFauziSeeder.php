<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\RiwayatJabatan;
use App\Models\RiwayatGrade;
use App\Models\RiwayatGaji;
use App\Models\RiwayatPendidikan;
use App\Models\RiwayatPelatihan;
use App\Models\RiwayatSertifikasi;
use App\Models\RiwayatOrganisasi;
use App\Models\RiwayatPenghargaan;
use App\Models\RiwayatPrestasi;
use App\Models\RiwayatPromosi;
use App\Models\RiwayatMutasi;
use App\Models\RiwayatSP;
use App\Models\RiwayatDisiplin;
use App\Models\RiwayatPenilaian;
use App\Models\RiwayatKontrak;
use App\Models\RiwayatMCU;
use Illuminate\Database\Seeder;

class DemoAhmadFauziSeeder extends Seeder
{
    public function run(): void
    {
        $user = \App\Models\User::where('email', 'pegawai@demo.com')->first();
        if (!$user) {
            $this->command->error('User pegawai@demo.com tidak ditemukan! Jalankan DemoPresentationSeeder terlebih dahulu.');
            return;
        }
        $employee = Employee::where('user_id', $user->id)->first();
        if (!$employee) {
            $this->command->error('Employee untuk user pegawai@demo.com tidak ditemukan!');
            return;
        }

        $eid = $employee->id;
        $this->command->info("Memperbarui data pegawai Ahmad Fauzi (ID: {$eid})...");

        $tiPos = \App\Models\Position::where('nama', 'Teknologi Informasi')->first();
        $tiPosId = $tiPos ? $tiPos->id : 1;

        // 1. Update employee dengan data lengkap
        $employee->update([
            'position_id' => $tiPosId,
            'position' => 'Staff Teknologi Informasi',
            'department' => 'Divisi TI',
            'nip' => '2024.01.001',
            'place_of_birth' => 'Bandar Lampung',
            'date_of_birth' => '1995-03-12',
            'gender' => 'L',
            'address' => 'Jl. Raden Intan No. 45',
            'kecamatan' => 'Tanjung Karang Pusat',
            'kabupaten' => 'Bandar Lampung',
            'provinsi' => 'Lampung',
            'kode_pos' => '35121',
            'phone' => '081278901234',
            'religion' => 'Islam',
            'golongan_darah' => 'A+',
            'marital_status' => 'K1',
            'jumlah_anak' => 1,
            'nama_pasangan' => 'Siti Nurhaliza',
            'pendidikan' => 'S1',
            'jurusan' => 'Sistem Informasi',
            'universitas' => 'Universitas Lampung',
            'employment_status' => 'TETAP',
            'status_pegawai' => 'TETAP',
            'status_kerja' => 'TETAP',
            'lokasi_kerja' => 'Kantor Pusat',
            'cabang' => 'Bandar Lampung',
            'unit_kerja' => 'IT Support',
            'shift_kerja' => 'Pagi',
            'hari_kerja' => 'Senin-Jumat',
            'join_date' => '2024-01-15',
            'masa_percobaan' => 3,
            'masa_kontrak' => 12,
            'tanggal_tetap' => '2025-01-15',
            'bank_name' => 'Bank Syariah Indonesia',
            'bank_account' => '7123456789',
            'bpjs_kesehatan' => '0001234567890',
            'bpjs_ketenagakerjaan' => 'BPJS-TK-0012345',
            'npwp' => '12.345.678.9-012.000',
            'ptkp_status' => 'K/1',
            'is_active' => true,
            'saldo_limit_qardhul' => 10000000,
            'gaji_pokok' => 4500000,
            'tunjangan_jabatan' => 500000,
            'tunjangan_tetap' => 300000,
        ]);

        // 2. Riwayat Jabatan
        RiwayatJabatan::where('employee_id', $eid)->delete();
        RiwayatJabatan::create(['employee_id' => $eid, 'position_id' => $tiPosId, 'nama_jabatan' => 'Staff IT Support', 'department' => 'Divisi TI', 'tanggal_mulai' => '2024-01-15', 'sk_number' => 'SK/001/I/2024', 'notes' => 'Posisi awal']);
        RiwayatJabatan::create(['employee_id' => $eid, 'position_id' => $tiPosId, 'nama_jabatan' => 'Staff Teknologi Informasi', 'department' => 'Divisi TI', 'tanggal_mulai' => '2024-06-01', 'tanggal_selesai' => null, 'sk_number' => 'SK/012/VI/2024', 'notes' => 'Promosi jabatan']);

        // 3. Riwayat Grade
        RiwayatGrade::where('employee_id', $eid)->delete();
        RiwayatGrade::create(['employee_id' => $eid, 'grade_code' => 'B2', 'grade_name' => 'Grade B2 (Junior)', 'tanggal_mulai' => '2024-01-15', 'tanggal_selesai' => '2025-01-15', 'notes' => 'Grade awal saat masuk']);
        RiwayatGrade::create(['employee_id' => $eid, 'grade_code' => 'B3', 'grade_name' => 'Grade B3 (Middle)', 'tanggal_mulai' => '2025-01-15', 'notes' => 'Naik grade setelah 1 tahun']);

        // 4. Riwayat Gaji
        RiwayatGaji::where('employee_id', $eid)->delete();
        RiwayatGaji::create(['employee_id' => $eid, 'gaji_pokok' => 4000000, 'tunjangan_jabatan' => 300000, 'tunjangan_tetap' => 200000, 'tunj_fungsional' => 500000, 'tunj_komunikasi' => 200000, 'tunj_makan' => 300000, 'tanggal_mulai' => '2024-01-15', 'tanggal_selesai' => '2025-01-15', 'sk_number' => 'SK/Gaji/001/2024', 'notes' => 'Gaji awal']);
        RiwayatGaji::create(['employee_id' => $eid, 'gaji_pokok' => 4500000, 'tunjangan_jabatan' => 500000, 'tunjangan_tetap' => 300000, 'tunj_fungsional' => 750000, 'tunj_komunikasi' => 250000, 'tunj_struktural' => 500000, 'tunj_jobdesc' => 300000, 'tunj_kendaraan' => 400000, 'tunj_makan' => 350000, 'tanggal_mulai' => '2025-01-15', 'sk_number' => 'SK/Gaji/012/2025', 'notes' => 'Penyesuaian gaji tahunan']);

        // 5. Riwayat Pendidikan
        RiwayatPendidikan::where('employee_id', $eid)->delete();
        RiwayatPendidikan::create(['employee_id' => $eid, 'tingkat' => 'SD', 'institusi' => 'SDN 1 Bandar Lampung', 'tahun_masuk' => 2001, 'tahun_lulus' => 2007, 'ipk' => '-']);
        RiwayatPendidikan::create(['employee_id' => $eid, 'tingkat' => 'SMP', 'institusi' => 'SMPN 2 Bandar Lampung', 'tahun_masuk' => 2007, 'tahun_lulus' => 2010, 'ipk' => '-']);
        RiwayatPendidikan::create(['employee_id' => $eid, 'tingkat' => 'SMA/SMK', 'institusi' => 'SMAN 1 Bandar Lampung', 'jurusan' => 'IPA', 'tahun_masuk' => 2010, 'tahun_lulus' => 2013, 'ipk' => '-']);
        RiwayatPendidikan::create(['employee_id' => $eid, 'tingkat' => 'S1', 'institusi' => 'Universitas Lampung', 'jurusan' => 'Sistem Informasi', 'tahun_masuk' => 2013, 'tahun_lulus' => 2018, 'ipk' => '3.45']);

        // 6. Riwayat Pelatihan
        RiwayatPelatihan::where('employee_id', $eid)->delete();
        RiwayatPelatihan::create(['employee_id' => $eid, 'nama_pelatihan' => 'Pelatihan IT Security Fundamentals', 'penyelenggara' => 'BSI Academy', 'tanggal_mulai' => '2024-02-10', 'tanggal_selesai' => '2024-02-12', 'durasi' => '3 Hari', 'deskripsi' => 'Pelatihan dasar keamanan IT']);
        RiwayatPelatihan::create(['employee_id' => $eid, 'nama_pelatihan' => 'Workshop Database Management', 'penyelenggara' => 'Oracle Indonesia', 'tanggal_mulai' => '2024-06-20', 'tanggal_selesai' => '2024-06-22', 'durasi' => '3 Hari', 'deskripsi' => 'Workshop Oracle Database']);
        RiwayatPelatihan::create(['employee_id' => $eid, 'nama_pelatihan' => 'Sertifikasi Jaringan Komputer', 'penyelenggara' => 'Cisco Networking Academy', 'tanggal_mulai' => '2025-03-01', 'tanggal_selesai' => '2025-03-30', 'durasi' => '1 Bulan', 'deskripsi' => 'Program sertifikasi CCNA']);

        // 7. Riwayat Sertifikasi
        RiwayatSertifikasi::where('employee_id', $eid)->delete();
        RiwayatSertifikasi::create(['employee_id' => $eid, 'nama_sertifikasi' => 'BNSP Junior IT Support', 'penerbit' => 'BNSP', 'nomor_sertifikat' => 'BNSP-IT-2024-00123', 'tanggal_terbit' => '2024-03-15', 'tanggal_kedaluwarsa' => '2027-03-15', 'notes' => 'Sertifikasi kompetensi IT']);
        RiwayatSertifikasi::create(['employee_id' => $eid, 'nama_sertifikasi' => 'Microsoft Azure Fundamentals', 'penerbit' => 'Microsoft', 'nomor_sertifikat' => 'MS-AZ900-2025-00456', 'tanggal_terbit' => '2025-02-01', 'tanggal_kedaluwarsa' => '2027-02-01', 'notes' => 'Sertifikasi cloud computing']);

        // 8. Riwayat Organisasi
        RiwayatOrganisasi::where('employee_id', $eid)->delete();
        RiwayatOrganisasi::create(['employee_id' => $eid, 'nama_organisasi' => 'Himpunan Mahasiswa Sistem Informasi', 'jabatan' => 'Ketua Divisi Teknologi', 'tahun_mulai' => 2015, 'tahun_selesai' => 2017, 'deskripsi' => 'Organisasi mahasiswa di kampus']);
        RiwayatOrganisasi::create(['employee_id' => $eid, 'nama_organisasi' => 'Komunitas IT Lampung', 'jabatan' => 'Anggota', 'tahun_mulai' => 2024, 'tahun_selesai' => null, 'deskripsi' => 'Komunitas IT profesional Lampung']);

        // 9. Riwayat Penghargaan
        RiwayatPenghargaan::where('employee_id', $eid)->delete();
        RiwayatPenghargaan::create(['employee_id' => $eid, 'nama_penghargaan' => 'Karyawan Terbaik Bulanan', 'pemberi' => 'BPRS Mitra Agro Usaha', 'tanggal' => '2024-07-01', 'deskripsi' => 'Penghargaan sebagai karyawan terbaik bulan Juli 2024']);
        RiwayatPenghargaan::create(['employee_id' => $eid, 'nama_penghargaan' => 'Inovasi Digital Terbaik', 'pemberi' => 'BPRS Mitra Agro Usaha', 'tanggal' => '2024-12-15', 'deskripsi' => 'Penghargaan inovasi sistem digitalisasi']);

        // 10. Riwayat Prestasi
        RiwayatPrestasi::where('employee_id', $eid)->delete();
        RiwayatPrestasi::create(['employee_id' => $eid, 'nama_prestasi' => 'Finalis Lomba IT Nasional', 'tingkat' => 'Nasional', 'tanggal' => '2017-08-20', 'deskripsi' => 'Lomba aplikasi sistem informasi']);
        RiwayatPrestasi::create(['employee_id' => $eid, 'nama_prestasi' => 'Best Innovation Award', 'tingkat' => 'Perusahaan', 'tanggal' => '2024-12-20', 'deskripsi' => 'Inovasi dashboard monitoring IT']);

        // 11. Riwayat Promosi
        RiwayatPromosi::where('employee_id', $eid)->delete();
        RiwayatPromosi::create(['employee_id' => $eid, 'jabatan_lama' => 'Staff IT Support', 'jabatan_baru' => 'Staff Teknologi Informasi', 'tanggal' => '2024-06-01', 'sk_number' => 'SK/Promosi/012/2024', 'alasan' => 'Kinerja baik dan telah menyelesaikan masa percobaan']);
        RiwayatPromosi::create(['employee_id' => $eid, 'jabatan_lama' => 'Staff Teknologi Informasi', 'jabatan_baru' => 'Staff Teknologi Informasi Senior', 'tanggal' => '2025-06-01', 'sk_number' => 'SK/Promosi/024/2025', 'alasan' => 'Kenaikan jenjang karir berdasarkan evaluasi tahunan']);

        // 12. Riwayat Mutasi
        RiwayatMutasi::where('employee_id', $eid)->delete();
        RiwayatMutasi::create(['employee_id' => $eid, 'unit_lama' => 'IT Support', 'unit_baru' => 'Divisi TI', 'lokasi_lama' => 'Kantor Cabang', 'lokasi_baru' => 'Kantor Pusat', 'tanggal' => '2024-06-01', 'sk_number' => 'SK/Mutasi/005/2024', 'alasan' => 'Restrukturisasi organisasi']);

        // 13. Riwayat SP
        RiwayatSP::where('employee_id', $eid)->delete();
        RiwayatSP::create(['employee_id' => $eid, 'jenis_sp' => 'SP1', 'tanggal_surat' => '2024-04-10', 'pelanggaran' => 'Terlambat masuk kerja tanpa keterangan sebanyak 3 kali dalam sebulan', 'sanksi' => 'Peringatan lisan dan surat peringatan pertama', 'notes' => 'Setelah SP1, pegawai menunjukkan perbaikan']);
        RiwayatSP::create(['employee_id' => $eid, 'jenis_sp' => 'SP2', 'tanggal_surat' => '2025-02-15', 'pelanggaran' => 'Tidak menyelesaikan laporan bulanan tepat waktu', 'sanksi' => 'Surat peringatan kedua dan pemotongan Tunjangan Kinerja', 'notes' => 'Pegawai sudah memperbaiki performa']);

        // 14. Riwayat Disiplin
        RiwayatDisiplin::where('employee_id', $eid)->delete();
        RiwayatDisiplin::create(['employee_id' => $eid, 'jenis' => 'Teguran Lisan', 'tanggal' => '2024-04-01', 'deskripsi' => 'Terlambat masuk kerja', 'sanksi' => 'Teguran lisan dari atasan langsung']);
        RiwayatDisiplin::create(['employee_id' => $eid, 'jenis' => 'Pembinaan', 'tanggal' => '2025-03-01', 'deskripsi' => 'Ketidaktepatan waktu pengumpulan laporan', 'sanksi' => 'Pembinaan dan pendampingan dari supervisor']);

        // 15. Riwayat Penilaian
        RiwayatPenilaian::where('employee_id', $eid)->delete();
        RiwayatPenilaian::create(['employee_id' => $eid, 'periode' => 'Januari - Juni 2024', 'tahun' => 2024, 'nilai' => 78.5, 'predikat' => 'Baik', 'deskripsi' => 'Penilaian semester 1 tahun 2024. Kinerja baik, perlu peningkatan di bidang dokumentasi']);
        RiwayatPenilaian::create(['employee_id' => $eid, 'periode' => 'Juli - Desember 2024', 'tahun' => 2024, 'nilai' => 85.2, 'predikat' => 'Sangat Baik', 'deskripsi' => 'Penilaian semester 2 tahun 2024. Peningkatan signifikan']);
        RiwayatPenilaian::create(['employee_id' => $eid, 'periode' => 'Januari - Juni 2025', 'tahun' => 2025, 'nilai' => 91.0, 'predikat' => 'Istimewa', 'deskripsi' => 'Penilaian semester 1 tahun 2025. Kinerja istimewa, siap dipromosikan']);

        // 16. Riwayat Kontrak
        RiwayatKontrak::where('employee_id', $eid)->delete();
        RiwayatKontrak::create(['employee_id' => $eid, 'jenis_kontrak' => 'PKWT', 'nomor_kontrak' => 'PKWT/001/I/2024', 'tanggal_mulai' => '2024-01-15', 'tanggal_selesai' => '2024-06-30', 'notes' => 'Kontrak masa percobaan 3 bulan + perpanjangan 3 bulan']);
        RiwayatKontrak::create(['employee_id' => $eid, 'jenis_kontrak' => 'PKWT', 'nomor_kontrak' => 'PKWT/002/VII/2024', 'tanggal_mulai' => '2024-07-01', 'tanggal_selesai' => '2024-12-31', 'notes' => 'Perpanjangan kontrak kedua']);
        RiwayatKontrak::create(['employee_id' => $eid, 'jenis_kontrak' => 'PKWTT', 'nomor_kontrak' => 'PKWTT/001/I/2025', 'tanggal_mulai' => '2025-01-15', 'notes' => 'Pengangkatan menjadi karyawan tetap']);

        // 17. Riwayat MCU
        RiwayatMCU::where('employee_id', $eid)->delete();
        RiwayatMCU::create(['employee_id' => $eid, 'tanggal_mcu' => '2024-01-10', 'penyedia' => 'RS. Bumi Waras Bandar Lampung', 'hasil' => 'Sehat, tekanan darah normal, berat badan ideal', 'catatan' => 'Medical check up awal masuk kerja']);
        RiwayatMCU::create(['employee_id' => $eid, 'tanggal_mcu' => '2025-01-10', 'penyedia' => 'RS. Bumi Waras Bandar Lampung', 'hasil' => 'Sehat wal afiat, semua parameter normal', 'catatan' => 'MCU tahunan. Kolesterol dan gula darah normal']);

        $this->command->info('✓ Data Ahmad Fauzi berhasil dilengkapi dengan semua riwayat!');
        $this->command->warn('Jumlah riwayat per tipe:');
        $this->command->table(
            ['Jenis Riwayat', 'Jumlah'],
            collect([
                ['Riwayat Jabatan', RiwayatJabatan::where('employee_id', $eid)->count()],
                ['Riwayat Grade', RiwayatGrade::where('employee_id', $eid)->count()],
                ['Riwayat Gaji', RiwayatGaji::where('employee_id', $eid)->count()],
                ['Riwayat Pendidikan', RiwayatPendidikan::where('employee_id', $eid)->count()],
                ['Riwayat Pelatihan', RiwayatPelatihan::where('employee_id', $eid)->count()],
                ['Riwayat Sertifikasi', RiwayatSertifikasi::where('employee_id', $eid)->count()],
                ['Riwayat Organisasi', RiwayatOrganisasi::where('employee_id', $eid)->count()],
                ['Riwayat Penghargaan', RiwayatPenghargaan::where('employee_id', $eid)->count()],
                ['Riwayat Prestasi', RiwayatPrestasi::where('employee_id', $eid)->count()],
                ['Riwayat Promosi', RiwayatPromosi::where('employee_id', $eid)->count()],
                ['Riwayat Mutasi', RiwayatMutasi::where('employee_id', $eid)->count()],
                ['Riwayat SP', RiwayatSP::where('employee_id', $eid)->count()],
                ['Riwayat Disiplin', RiwayatDisiplin::where('employee_id', $eid)->count()],
                ['Riwayat Penilaian', RiwayatPenilaian::where('employee_id', $eid)->count()],
                ['Riwayat Kontrak', RiwayatKontrak::where('employee_id', $eid)->count()],
                ['Riwayat MCU', RiwayatMCU::where('employee_id', $eid)->count()],
            ])->toArray()
        );
    }
}
