<?php

namespace Database\Factories;

use App\Models\Employee;
use Illuminate\Database\Eloquent\Factories\Factory;

class EmployeeFactory extends Factory
{
    protected $model = Employee::class;

    public function definition(): array
    {
        $maritalStatus = fake()->randomElement(['TK', 'K0', 'K1', 'K2', 'K3']);

        $ptkpMap = [
            'TK' => fake()->randomElement(['TK/0', 'TK/1', 'TK/2', 'TK/3']),
            'K0' => 'K/0',
            'K1' => 'K/1',
            'K2' => 'K/2',
            'K3' => 'K/3',
        ];

        $positions = [
            'Staff Keuangan', 'Staff IT', 'Staff HRD', 'Manager Operasional',
            'Kepala Cabang', 'Staff Pemasaran', 'Staff Administrasi',
        ];

        $departments = ['Keuangan', 'IT', 'HRD', 'Operasional', 'Pemasaran', 'Administrasi'];
        $religions = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Budha'];
        $banks = ['BCA', 'BNI', 'Mandiri', 'BRI', 'BTN', 'CIMB Niaga'];

        $pendidikanLevels = ['SD', 'SMP', 'SMA/SMK', 'D1', 'D2', 'D3', 'S1', 'S2', 'S3'];
        $statuses = ['PKWT', 'TETAP', 'HONORER'];

        $kabupaten = fake()->randomElement(['Bandar Lampung', 'Lampung Selatan', 'Lampung Tengah', 'Lampung Utara', 'Metro', 'Pringsewu']);
        $kecamatan = fake()->randomElement(['Tanjung Karang Pusat', 'Kedaton', 'Sukabumi', 'Panjang', 'Kemiling', 'Way Halim']);
        $provinsi = 'Lampung';

        return [
            'nik' => fake()->numerify('################'),
            'nip' => fake()->optional()->numerify('########'),
            'place_of_birth' => fake()->city(),
            'date_of_birth' => fake()->dateTimeBetween('-50 years', '-22 years')->format('Y-m-d'),
            'gender' => fake()->randomElement(['L', 'P']),
            'address' => fake()->address(),
            'kecamatan' => $kecamatan,
            'kabupaten' => $kabupaten,
            'provinsi' => $provinsi,
            'kode_pos' => fake()->numerify('#####'),
            'phone' => fake()->phoneNumber(),
            'religion' => fake()->randomElement($religions),
            'golongan_darah' => fake()->randomElement(['A', 'B', 'AB', 'O']),
            'marital_status' => $maritalStatus,
            'jumlah_anak' => $maritalStatus === 'TK' ? 0 : fake()->numberBetween(0, 4),
            'nama_pasangan' => fake()->optional(0.5)->name(),
            'pendidikan' => fake()->randomElement($pendidikanLevels),
            'jurusan' => fake()->optional()->randomElement(['Akuntansi', 'Manajemen', 'Teknik Informatika', 'Hukum', 'Ekonomi']),
            'universitas' => fake()->optional(0.7)->randomElement(['Universitas Lampung', 'Institut Teknologi Bandung', 'Universitas Gadjah Mada', 'Universitas Indonesia', 'Politeknik Negeri Lampung']),
            'grade' => fake()->optional()->randomElement(['I', 'II', 'III', 'IV', 'V']),
            'employment_status' => fake()->randomElement($statuses),
            'status_pegawai' => fake()->randomElement($statuses),
            'status_kerja' => fake()->randomElement(['PKWT', 'TETAP', 'KONTRAK']),
            'position' => fake()->randomElement($positions),
            'department' => fake()->randomElement($departments),
            'lokasi_kerja' => fake()->randomElement(['Kantor Pusat', 'Kantor Cabang', 'Kantor Kas']),
            'cabang' => $kabupaten,
            'unit_kerja' => fake()->randomElement(['IT Support', 'HRD', 'Keuangan', 'Marketing', 'Operasional']),
            'shift_kerja' => 'Pagi',
            'hari_kerja' => 'Senin-Jumat',
            'tanggal_pkwt' => fake()->optional(0.7)->dateTimeBetween('-5 years', 'now')?->format('Y-m-d'),
            'tanggal_tetap' => fake()->optional(0.3)->dateTimeBetween('-3 years', 'now')?->format('Y-m-d'),
            'tanggal_keluar' => null,
            'alasan_resign' => null,
            'join_date' => fake()->dateTimeBetween('-10 years', '-1 month')->format('Y-m-d'),
            'masa_percobaan' => 3,
            'masa_kontrak' => fake()->randomElement([6, 12, 24]),
            'tanggal_pensiun' => fake()->optional(0.3)->dateTimeBetween('+10 years', '+25 years')?->format('Y-m-d'),
            'training_mulai' => fake()->optional(0.7)->dateTimeBetween('-5 years', 'now')?->format('Y-m-d'),
            'training_selesai' => fake()->optional(0.5)->dateTimeBetween('-5 years', 'now')?->format('Y-m-d'),
            'perpanjangan_training' => fake()->numberBetween(0, 6),
            'pkwt_mulai' => fake()->optional(0.7)->dateTimeBetween('-5 years', 'now')?->format('Y-m-d'),
            'pkwt_selesai' => fake()->optional(0.7)->dateTimeBetween('now', '+3 years')?->format('Y-m-d'),
            'perpanjangan_pkwt' => fake()->numberBetween(0, 12),
            'evaluasi' => fake()->optional(0.3)->sentence(),
            'bank_name' => fake()->randomElement($banks),
            'bank_account' => fake()->numerify('##########'),
            'bpjs_kesehatan' => fake()->numerify('###########'),
            'bpjs_ketenagakerjaan' => fake()->numerify('###########'),
            'npwp' => fake()->numerify('##.###.###.#-###.###'),
            'ptkp_status' => $ptkpMap[$maritalStatus],
            'is_active' => true,
            'kalender_nasional' => null,
            'kalender_internal' => null,
        ];
    }
}
