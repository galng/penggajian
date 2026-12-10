<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            ['email' => 'superadmin@penggajian.com', 'name' => 'Super Admin', 'role' => 'super_administrator'],
            ['email' => 'hrd@penggajian.com', 'name' => 'HRD Penggajian', 'role' => 'hrd'],
            ['email' => 'direktur_operasional@penggajian.com', 'name' => 'Direktur Operasional', 'role' => 'direktur_operasional'],
            ['email' => 'direktur_bisnis@penggajian.com', 'name' => 'Direktur Bisnis', 'role' => 'direktur_bisnis'],
            ['email' => 'pegawai@penggajian.com', 'name' => 'Pegawai', 'role' => 'pegawai'],
            ['email' => 'accounting@penggajian.com', 'name' => 'Accounting', 'role' => 'accounting'],
        ];

        $pegawaiUser = null;
        foreach ($accounts as $acc) {
            $user = User::firstOrCreate(
                ['email' => $acc['email']],
                [
                    'name' => $acc['name'],
                    'password' => Hash::make('Bprs@' . \Illuminate\Support\Str::random(12) . '2026!'),
                    'role' => $acc['role'],
                    'email_verified_at' => now(),
                    'is_active' => true,
                    'password_changed_at' => now(),
                    'must_change_password' => true,
                ]
            );
            if ($acc['role'] === 'pegawai') {
                $pegawaiUser = $user;
            }
        }

        Employee::firstOrCreate(
            ['user_id' => $pegawaiUser->id],
            [
                'nik' => 'EMP-000',
                'nip' => '2024.00.000',
                'place_of_birth' => 'Bandar Lampung',
                'date_of_birth' => '1998-06-15',
                'gender' => 'L',
                'address' => 'Jl. Contoh No. 1, Bandar Lampung',
                'phone' => '081234567890',
                'religion' => 'Islam',
                'marital_status' => 'TK',
                'pendidikan' => 'S1',
                'jurusan' => 'Manajemen',
                'grade' => 'I',
                'employment_status' => 'TETAP',
                'status_pegawai' => 'TETAP',
                'status_kerja' => 'TETAP',
                'position' => 'Staff Administrasi',
                'department' => 'Administrasi',
                'join_date' => '2024-06-01',
                'bank_name' => 'BCA',
                'bank_account' => '1234567890',
                'is_active' => true,
                'saldo_limit_qardhul' => 5000000,
                'gaji_pokok' => 4500000,
                'tunjangan_jabatan' => 300000,
                'tunjangan_tetap' => 200000,
            ]
        );

        $defaultSettings = [
            'company_name' => 'PT. BPRS Mitra Agro Usaha',
            'company_address' => 'Jl. Raden Intan No. 158, Bandar Lampung, Lampung 35121',
            'company_phone' => '(0721) 123456',
            'company_email' => 'info@bprsmitraagro.co.id',
            'company_website' => 'https://bprsmitraagro.co.id',
            'max_sessions_per_user' => '2',
            'geo_fencing_enabled' => 'true',
            'office_latitude' => '-5.4500',
            'office_longitude' => '105.2667',
            'geo_radius_meters' => '100',
        ];

        foreach ($defaultSettings as $key => $value) {
            Setting::firstOrCreate(['key' => $key], ['value' => $value]);
        }

        $this->call([
            EmployeeSeeder::class,
            SalarySeeder::class,
            BpjsSettingSeeder::class,
            BpjsDemoSeeder::class,
            OvertimeSettingSeeder::class,
            AbsensiInsentifSettingSeeder::class,
            InsentifDepositoSettingSeeder::class,
        ]);

        $argv = $_SERVER['argv'] ?? [];
        $force = in_array('--force', $argv) || in_array('--no-interaction', $argv);

        if ($force || $this->command->confirm('Buat 1 demo pegawai lengkap?', true)) {
            $this->command->call('demo:pegawai', ['--reset' => true]);
        }

        if ($force || $this->command->confirm('Buat akun demo untuk presentasi? (superadmin@demo.com, admin@demo.com, manager@demo.com, marketing@demo.com, pegawai@demo.com)', true)) {
            $this->call(DemoPresentationSeeder::class);
        }
    }
}
