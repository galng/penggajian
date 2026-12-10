<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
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
                    'dashboard', 'gaji', 'bpjs', 'lembur', 'slip-gaji',
                    'pinjaman',
                ],
            ],
            'manager_marketing' => [
                'canVerify' => true, 'canApprove' => false, 'canPay' => false,
                'canManageUsers' => false, 'canManageSettings' => false,
                'canCrud' => false, 'canDelete' => false, 'canPublish' => false,
                'canGenerate' => false, 'canExport' => true, 'canPrint' => true,
                'menus' => [
                    'dashboard', 'gaji', 'insentif', 'produktivitas', 'slip-gaji',
                    'bpjs',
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

    public function down(): void
    {
        Setting::where('key', 'role_permissions')->delete();
    }
};
