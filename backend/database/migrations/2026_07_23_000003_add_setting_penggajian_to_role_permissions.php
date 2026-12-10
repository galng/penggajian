<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $existing = Setting::where('key', 'role_permissions')->value('value');
        $perms = $existing ? json_decode($existing, true) : [];

        $roles = [
            'super_administrator', 'direktur_utama', 'direktur_operasional',
            'direktur_bisnis', 'komisaris', 'hrd', 'sdi', 'accounting',
            'finance', 'kepala_divisi', 'kepala_cabang', 'kepala_kantor_kas',
            'supervisor', 'auditor_internal', 'spi', 'it_administrator', 'pegawai',
            'superadmin', 'admin', 'manager_operational', 'manager_marketing',
        ];

        foreach ($roles as $role) {
            if (isset($perms[$role]) && isset($perms[$role]['menus'])) {
                if (!in_array('setting-penggajian', $perms[$role]['menus'])) {
                    $perms[$role]['menus'][] = 'setting-penggajian';
                }
            }
        }

        Setting::updateOrCreate(
            ['key' => 'role_permissions'],
            ['value' => json_encode($perms)]
        );
    }

    public function down(): void
    {
        $existing = Setting::where('key', 'role_permissions')->value('value');
        if ($existing) {
            $perms = json_decode($existing, true);
            foreach ($perms as $role => &$config) {
                if (isset($config['menus'])) {
                    $config['menus'] = array_values(array_filter(
                        $config['menus'],
                        fn($m) => $m !== 'setting-penggajian'
                    ));
                }
            }
            Setting::updateOrCreate(
                ['key' => 'role_permissions'],
                ['value' => json_encode($perms)]
            );
        }
    }
};
