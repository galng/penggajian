<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $existing = Setting::where('key', 'role_permissions')->value('value');
        $perms = $existing ? json_decode($existing, true) : [];

        // Ensure grade-gaji menu is accessible to roles that need it
        $gradeGajiRoles = [
            'super_administrator', 'direktur_utama', 'direktur_operasional',
            'direktur_bisnis', 'komisaris', 'hrd', 'sdi', 'accounting',
            'finance', 'kepala_divisi', 'kepala_cabang', 'kepala_kantor_kas',
            'supervisor', 'auditor_internal', 'spi', 'it_administrator', 'pegawai',
        ];

        foreach ($gradeGajiRoles as $role) {
            if (isset($perms[$role]) && isset($perms[$role]['menus'])) {
                if (!in_array('grade-gaji', $perms[$role]['menus'])) {
                    $perms[$role]['menus'][] = 'grade-gaji';
                }
            }
        }

        // Update permission descriptions
        $roleDescriptions = [
            'super_administrator' => 'Akses penuh terhadap seluruh konfigurasi, approval, dan penghapusan data.',
            'hrd' => 'Mengelola grade, struktur gaji, komponen penghasilan/potongan, simulasi payroll, dan histori.',
            'sdi' => 'Mengelola grade, struktur gaji, komponen penghasilan/potongan, simulasi payroll, dan histori.',
            'kepala_divisi' => 'Meninjau, memverifikasi, serta menyetujui perubahan grade dan struktur gaji.',
            'direktur_utama' => 'Persetujuan akhir perubahan gaji strategis, melihat dashboard dan laporan anggaran payroll.',
            'finance' => 'Menggunakan konfigurasi yang telah disetujui untuk proses payroll, tanpa mengubah master data.',
            'accounting' => 'Menggunakan konfigurasi yang telah disetujui untuk proses payroll, tanpa mengubah master data.',
            'auditor_internal' => 'Akses baca terhadap seluruh data, histori perubahan, audit log, dan laporan kepatuhan.',
            'spi' => 'Akses baca terhadap seluruh data, histori perubahan, audit log, dan laporan kepatuhan.',
            'pegawai' => 'Melihat informasi grade, struktur penghasilan, histori perubahan gaji, dan simulasi estimasi take-home pay sesuai hak akses yang diberikan.',
        ];

        foreach ($roleDescriptions as $role => $desc) {
            if (isset($perms[$role])) {
                $perms[$role]['description'] = $desc;
            }
        }

        Setting::updateOrCreate(
            ['key' => 'role_permissions'],
            ['value' => json_encode($perms)]
        );
    }

    public function down(): void
    {
        // Re-run the previous migration to restore
        $existing = Setting::where('key', 'role_permissions')->value('value');
        if ($existing) {
            $perms = json_decode($existing, true);
            foreach ($perms as $role => &$config) {
                if (isset($config['menus'])) {
                    $config['menus'] = array_values(array_filter($config['menus'], fn($m) => $m !== 'grade-gaji'));
                }
                unset($config['description']);
            }
            Setting::updateOrCreate(
                ['key' => 'role_permissions'],
                ['value' => json_encode($perms)]
            );
        }
    }
};
