<?php

namespace Database\Seeders;

use App\Models\Employee;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class EmployeeSeeder extends Seeder
{
    public function run(): void
    {
        $positions = [
            'Staff Keuangan', 'Staff IT', 'Staff HRD', 'Manager Operasional',
            'Kepala Cabang', 'Staff Pemasaran', 'Staff Administrasi',
        ];

        $names = [
            'Ahmad Fauzi', 'Siti Nurhaliza', 'Bambang Supriyadi', 'Dewi Sartika',
            'Rudi Hartono', 'Rina Marlina', 'Hendra Gunawan', 'Fitriani',
            'Agus Salim', 'Mega Wati', 'Doni Prasetyo', 'Lilis Suryani',
            'Eko Prabowo', 'Ratna Dewi', 'Indra Lesmana',
        ];

        $users = [];
        foreach ($names as $i => $name) {
            $user = User::firstOrCreate(
                ['email' => 'employee' . ($i + 1) . '@penggajian.com'],
                [
                    'name' => $name,
                    'password' => Hash::make('password'),
                    'role' => 'pegawai',
                    'email_verified_at' => now(),
                ]
            );
            $users[] = $user;
        }

        foreach ($users as $user) {
            Employee::firstOrCreate(
                ['user_id' => $user->id],
                Employee::factory()->make()->toArray()
            );
        }
    }
}
