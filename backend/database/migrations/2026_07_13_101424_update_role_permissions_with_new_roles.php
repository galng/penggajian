<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $allPermissions = [
            'super_administrator' => [
                'canVerify' => true, 'canApprove' => true, 'canPay' => true,
                'canManageUsers' => true, 'canManageSettings' => true,
                'canCrud' => true, 'canDelete' => true, 'canPublish' => true,
                'canGenerate' => true, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai', 'setting', 'grade-gaji',
                    'insentif', 'slip-gaji', 'pinjaman', 'lainnya', 'bpjs',
                    'audit-log', 'lembur', 'produktivitas', 'pph21',
                ],
            ],
            'direktur_utama' => [
                'canVerify' => true, 'canApprove' => true, 'canPay' => true,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => true,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai', 'grade-gaji',
                    'insentif', 'slip-gaji', 'pinjaman', 'bpjs',
                    'audit-log', 'lembur', 'produktivitas', 'pph21',
                ],
            ],
            'direktur_operasional' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai',
                    'slip-gaji', 'pinjaman', 'bpjs',
                    'lembur', 'produktivitas',
                ],
            ],
            'direktur_bisnis' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai',
                    'slip-gaji', 'insentif', 'produktivitas',
                ],
            ],
            'komisaris' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => false, 'canPrint' => false,
                'menus' => [
                    'dashboard',
                ],
            ],
            'hrd' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => true, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'setting', 'grade-gaji',
                    'slip-gaji',
                ],
            ],
            'sdi' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => true, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'setting', 'grade-gaji',
                    'slip-gaji',
                ],
            ],
            'accounting' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => true, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => true, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'bpjs', 'pph21',
                    'slip-gaji', 'pinjaman',
                ],
            ],
            'finance' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => true,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => true, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => true, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'bpjs', 'pph21',
                    'slip-gaji', 'pinjaman', 'insentif',
                ],
            ],
            'kepala_divisi' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'gaji',
                    'slip-gaji', 'lembur', 'produktivitas',
                ],
            ],
            'kepala_cabang' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'gaji',
                    'slip-gaji', 'pinjaman',
                ],
            ],
            'kepala_kantor_kas' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => false, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'slip-gaji',
                ],
            ],
            'supervisor' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'gaji',
                    'slip-gaji', 'lembur',
                ],
            ],
            'auditor_internal' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai', 'audit-log',
                    'slip-gaji', 'bpjs', 'pph21',
                ],
            ],
            'spi' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai', 'audit-log',
                    'slip-gaji', 'bpjs', 'pph21',
                ],
            ],
            'it_administrator' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => true, 'canManageSettings' => true,
                'canCrud' => true, 'canDelete' => true, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'pegawai', 'setting', 'audit-log',
                    'slip-gaji', 'lainnya',
                ],
            ],
            'pegawai' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => ['dashboard', 'slip-gaji'],
            ],
        ];

        // Merge with existing permissions to preserve old roles
        $existing = Setting::where('key', 'role_permissions')->value('value');
        $existingDecoded = $existing ? json_decode($existing, true) : [];

        // Remove old roles that are being replaced
        $oldRoles = ['superadmin', 'admin', 'manager_operational', 'manager_marketing', 'user'];
        foreach ($oldRoles as $old) {
            unset($existingDecoded[$old]);
        }

        $merged = array_merge($existingDecoded, $allPermissions);

        Setting::updateOrCreate(
            ['key' => 'role_permissions'],
            ['value' => json_encode($merged)]
        );
    }

    public function down(): void
    {
        // Restore original role permissions
        $defaults = [
            'superadmin' => [
                'canVerify' => true, 'canApprove' => true, 'canPay' => true,
                'canManageUsers' => true, 'canManageSettings' => true,
                'canCrud' => true, 'canDelete' => true, 'canPublish' => true,
                'canGenerate' => true, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai', 'setting', 'grade-gaji',
                    'insentif', 'slip-gaji', 'pinjaman', 'lainnya', 'bpjs',
                    'audit-log',
                ],
            ],
            'admin' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => true, 'canDelete' => true, 'canPublish' => false,
                'canGenerate' => true, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'pegawai', 'setting', 'grade-gaji',
                    'insentif', 'slip-gaji', 'pinjaman', 'bpjs',
                ],
            ],
            'manager_operational' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'bpjs', 'lembur', 'slip-gaji', 'pinjaman',
                ],
            ],
            'manager_marketing' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'insentif', 'produktivitas', 'slip-gaji', 'bpjs',
                ],
            ],
            'pegawai' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => ['dashboard', 'slip-gaji'],
            ],
            'user' => [
                'canVerify' => false, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => false, 'canPrint' => false,
                'menus' => ['dashboard'],
            ],
        ];

        Setting::updateOrCreate(
            ['key' => 'role_permissions'],
            ['value' => json_encode($defaults)]
        );
    }
};
