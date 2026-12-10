<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\Position;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class EmployeeListSeeder extends Seeder
{
    public function run(): void
    {
        $names = [
            'KH. Mawardi AS', 'Alamsyah', 'Ardhi Hiang Sawak', 'Yusmaridh Etra',
            'Mat Amin, SE. Akt', 'Sri Sumarti', 'Agus Handoko', 'Agritia Gita Pratiwi',
            'Ali Saputra', 'Evi Ansori', 'Miftahudin', 'Prima Hadi Saputra',
            'Tatang Anggara', 'Levi Aprianti', 'Dian Permata Sari', 'Yeyen Multiya F',
            'Nisbah Permana', 'Nanda Livia', 'Tarisa Salsabila', 'M. Syafriandi',
            'Hendra Wahyu A', 'A Rizki Aditia', 'Syahril Sadan Akbar', 'Ricki Yantajaya',
            'Balqis Okta Maisabila', 'Agung Dilli Ananda', 'Hernando', 'Finny Triana',
            'Tiara Mukti Latifa', 'Anugrah Sugar P', 'Ranti Puspita Sari', 'Galang Pangestu',
            'M. Yazid Faudzil A', 'Ahmad Fathoni', 'M Mirza F',
        ];

        $positions = Position::pluck('nama', 'id')->toArray();
        // Remove training positions
        $positions = array_filter($positions, fn($nama) => !str_contains($nama, 'Training'));

        $posIds = array_keys($positions);

        $genders = ['L', 'L', 'L', 'L', 'L', 'P', 'L', 'P', 'L', 'L',
            'L', 'L', 'L', 'P', 'P', 'P', 'L', 'P', 'P', 'L',
            'L', 'L', 'L', 'L', 'P', 'L', 'L', 'P', 'P', 'L',
            'P', 'L', 'L', 'L', 'L',
        ];

        $maritalStatuses = ['K1', 'K2', 'K1', 'K2', 'K2', 'K2', 'K1', 'K1', 'K1', 'K2',
            'K1', 'K1', 'K1', 'K1', 'K1', 'K1', 'K1', 'TK', 'TK', 'K1',
            'K1', 'TK', 'K1', 'K1', 'TK', 'TK', 'TK', 'K1', 'TK', 'TK',
            'K1', 'TK', 'TK', 'TK', 'TK',
        ];

        $kabupatenList = ['Bandar Lampung', 'Lampung Selatan', 'Lampung Tengah', 'Metro', 'Pringsewu', 'Pesawaran'];
        $kecamatanList = ['Tanjung Karang Pusat', 'Kedaton', 'Sukabumi', 'Panjang', 'Kemiling', 'Way Halim', 'Enggal', 'Teluk Betung'];
        $religions = ['Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Kristen', 'Islam', 'Islam',
            'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam',
            'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam', 'Islam',
            'Islam', 'Islam', 'Islam', 'Islam', 'Islam',
        ];

        $faker = \Faker\Factory::create('id_ID');
        $count = 0;

        foreach ($names as $i => $name) {
            $email = 'employee' . ($i + 28) . '@penggajian.com';
            $user = User::firstOrCreate(
                ['email' => $email],
                [
                    'name' => $name,
                    'password' => Hash::make('password'),
                    'role' => 'pegawai',
                    'email_verified_at' => now(),
                ]
            );

            $existing = Employee::where('user_id', $user->id)->first();
            if ($existing) continue;

            $gender = $genders[$i];
            $marital = $maritalStatuses[$i];
            $kab = $faker->randomElement($kabupatenList);
            $kec = $faker->randomElement($kecamatanList);

            $ptkpMap = [
                'TK' => 'TK/0',
                'K0' => 'K/0', 'K1' => 'K/1', 'K2' => 'K/2', 'K3' => 'K/3',
            ];

            $pendidikanLevels = ['SMA/SMK', 'D3', 'S1', 'S2'];
            $jurusanList = ['Akuntansi', 'Manajemen', 'Teknik Informatika', 'Hukum', 'Ekonomi', 'Sistem Informasi'];
            $bankList = ['BCA', 'BNI', 'Mandiri', 'BRI', 'BTN', 'Bank Syariah Indonesia'];
            $unitList = ['IT Support', 'HRD', 'Keuangan', 'Marketing', 'Operasional', 'Sekretariat', 'Audit Internal'];

            $posId = $faker->randomElement($posIds);
            $posNama = $positions[$posId] ?? 'Staff Administrasi';

            $pendidikan = $faker->randomElement($pendidikanLevels);

            Employee::create([
                'user_id' => $user->id,
                'position_id' => $posId,
                'nik' => 'EMP-' . str_pad((string) (100 + $i + 1), 3, '0', STR_PAD_LEFT),
                'nip' => '2024.' . str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) . '.' . str_pad((string) ($i + 1), 3, '0', STR_PAD_LEFT),
                'place_of_birth' => $faker->city(),
                'date_of_birth' => $faker->dateTimeBetween('-50 years', '-22 years')->format('Y-m-d'),
                'gender' => $gender,
                'address' => $faker->address(),
                'kecamatan' => $kec,
                'kabupaten' => $kab,
                'provinsi' => 'Lampung',
                'kode_pos' => $faker->numerify('#####'),
                'phone' => '08' . $faker->numerify('##########'),
                'religion' => $religions[$i],
                'golongan_darah' => $faker->randomElement(['A', 'B', 'AB', 'O']),
                'marital_status' => $marital,
                'jumlah_anak' => $marital === 'TK' ? 0 : (int) substr($marital, 1, 1),
                'nama_pasangan' => $marital !== 'TK' && $gender === 'L' ? 'Ny. ' . explode(' ', $name)[0] : ($marital !== 'TK' ? 'Tn. ' . explode(' ', $name)[0] : null),
                'pendidikan' => $pendidikan,
                'jurusan' => $faker->randomElement($jurusanList),
                'universitas' => $faker->randomElement(['Universitas Lampung', 'Institut Teknologi Bandung', 'Universitas Gadjah Mada', 'Universitas Indonesia', 'Politeknik Negeri Lampung']),
                'employment_status' => 'TETAP',
                'status_pegawai' => 'TETAP',
                'status_kerja' => 'TETAP',
                'position' => $posNama,
                'department' => $faker->randomElement(['Keuangan', 'IT', 'HRD', 'Operasional', 'Marketing', 'Audit Internal', 'Sekretariat']),
                'lokasi_kerja' => $faker->randomElement(['Kantor Pusat', 'Kantor Cabang', 'Kantor Kas']),
                'cabang' => $kab,
                'unit_kerja' => $faker->randomElement($unitList),
                'shift_kerja' => 'Pagi',
                'hari_kerja' => 'Senin-Jumat',
                'join_date' => $faker->dateTimeBetween('-10 years', '-1 month')->format('Y-m-d'),
                'masa_percobaan' => 3,
                'masa_kontrak' => $faker->randomElement([6, 12, 24]),
                'tanggal_tetap' => $faker->dateTimeBetween('-5 years', 'now')->format('Y-m-d'),
                'bank_name' => $faker->randomElement($bankList),
                'bank_account' => $faker->numerify('##########'),
                'bpjs_kesehatan' => $faker->numerify('###########'),
                'bpjs_ketenagakerjaan' => $faker->numerify('###########'),
                'npwp' => $faker->numerify('##.###.###.#-###.###'),
                'ptkp_status' => $ptkpMap[$marital] ?? 'TK/0',
                'gaji_pokok' => $faker->randomElement([3500000, 4000000, 4500000, 5000000, 6000000, 7500000]),
                'tunjangan_jabatan' => $faker->randomElement([300000, 500000, 750000]),
                'tunjangan_tetap' => $faker->randomElement([200000, 300000, 500000]),
                'is_active' => true,
                'saldo_limit_qardhul' => 5000000,
            ]);

            $count++;
        }

        $this->command->info("✓ {$count} data pegawai baru berhasil ditambahkan!");
    }
}
