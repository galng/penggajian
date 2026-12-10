<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LandingContentController extends Controller
{
    public function index(): JsonResponse
    {
        $content = Setting::where('key', 'landing_page')->first();
        $data = $content ? json_decode($content->value, true) : $this->defaultContent();

        // Backward compat: if old banking schema detected (has products/services), fallback to new
        if (isset($data['products']) || isset($data['services'])) {
            $data = $this->defaultContent();
        }

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'hero' => 'required|array',
            'hero.badge' => 'required|string|max:100',
            'hero.title' => 'required|string|max:200',
            'hero.subtitle' => 'required|string|max:200',
            'hero.cta1' => 'required|string|max:100',
            'hero.cta2' => 'required|string|max:100',
            'hero.note' => 'required|string|max:500',

            'stats' => 'required|array|min:1|max:8',
            'stats.*.value' => 'required|string|max:50',
            'stats.*.label' => 'required|string|max:100',

            'features' => 'required|array|min:1|max:12',
            'features.*.title' => 'required|string|max:100',
            'features.*.desc' => 'required|string|max:500',
            'features.*.color' => 'required|string|max:20',

            'modules' => 'required|array|min:1|max:12',
            'modules.*.title' => 'required|string|max:100',
            'modules.*.desc' => 'required|string|max:300',
            'modules.*.roles' => 'required|string|max:100',

            'security' => 'required|array',
            'security.title' => 'required|string|max:200',
            'security.subtitle' => 'required|string|max:300',
            'security.items' => 'required|array|min:1|max:8',
            'security.items.*.title' => 'required|string|max:100',
            'security.items.*.desc' => 'required|string|max:300',

            'workflow' => 'required|array|min:1|max:8',
            'workflow.*.title' => 'required|string|max:100',
            'workflow.*.desc' => 'required|string|max:300',

            'roles' => 'required|array|min:1|max:12',
            'roles.*.name' => 'required|string|max:100',
            'roles.*.desc' => 'required|string|max:300',
            'roles.*.color' => 'required|string|max:20',
        ]);

        Setting::updateOrCreate(
            ['key' => 'landing_page'],
            ['value' => json_encode($validated)]
        );

        return response()->json([
            'success' => true,
            'data' => $validated,
            'message' => 'Konten landing page berhasil disimpan.',
        ]);
    }

    public function defaultContent(): array
    {
        return [
            'hero' => [
                'badge' => 'OFFLINE • HARDENED',
                'title' => 'Sistem Penggajian',
                'subtitle' => 'PT BPRS Mitra Agro Usaha',
                'cta1' => 'Masuk Dashboard',
                'cta2' => 'Lihat Modul',
                'note' => '• Tanpa Internet • 100% Offline • Argon2id • MFA • Audit Hash-Chain',
            ],
            'stats' => [
                ['value' => '17', 'label' => 'Role Akses'],
                ['value' => '12+', 'label' => 'Modul Payroll'],
                ['value' => '2 Jam', 'label' => 'Token Expiry'],
                ['value' => '79', 'label' => 'Akun Demo'],
            ],
            'features' => [
                ['title' => 'Payroll Terotomatisasi', 'desc' => 'Generate gaji massal, slip PDF, publish & approval berjenjang.', 'color' => '#0ea5e9'],
                ['title' => 'PPh 21 TER Terbaru', 'desc' => 'Hitung PPh 21 dengan TER 2024, auto-fill komponen & mapping.', 'color' => '#10b981'],
                ['title' => 'BPJS Lengkap', 'desc' => 'Kesehatan & Ketenagakerjaan, kalkulasi preview & riwayat.', 'color' => '#f59e0b'],
                ['title' => 'THR & Insentif', 'desc' => 'THR, insentif deposito & produktivitas dengan formula fleksibel.', 'color' => '#8b5cf6'],
                ['title' => 'Lembur & Absensi', 'desc' => 'Import fingerprint, monthly attendance, tunjangan otomatis.', 'color' => '#ef4444'],
                ['title' => 'Grade & Komponen', 'desc' => 'Salary tier, grade reference, income/deduction, payroll formula.', 'color' => '#06b6d4'],
            ],
            'modules' => [
                ['title' => 'Payroll', 'desc' => 'Generate, publish, slip verify public', 'roles' => 'finance • accounting • direksi'],
                ['title' => 'PPh 21', 'desc' => 'TER, explain, auto-fill', 'roles' => 'finance • accounting'],
                ['title' => 'BPJS', 'desc' => 'Hitung & approval BPJS', 'roles' => 'finance • accounting'],
                ['title' => 'THR', 'desc' => 'Setting & preview THR', 'roles' => 'finance • accounting'],
                ['title' => 'Lembur', 'desc' => 'Overtime + insentif deposito', 'roles' => 'kepala_divisi • supervisor'],
                ['title' => 'Pegawai', 'desc' => 'Data, riwayat, grade, mutasi', 'roles' => 'hrd • sdi • super_admin'],
                ['title' => 'Grade Gaji', 'desc' => 'Scale, tunjangan, approval', 'roles' => 'hrd • sdi'],
                ['title' => 'Audit Log', 'desc' => 'Hash-chain, verify, SIEM ready', 'roles' => 'super_admin • spi • auditor'],
            ],
            'security' => [
                'title' => 'Keamanan Hardened v4.0',
                'subtitle' => 'Zero Trust Offline — bukan sekadar login',
                'items' => [
                    ['title' => 'Offline', 'desc' => 'Windows Firewall + MikroTik VLAN'],
                    ['title' => 'Argon2id + MFA', 'desc' => 'Password min 12, TOTP 30s offline, recovery 8×'],
                    ['title' => 'Sesi Ketat', 'desc' => 'Maks 2 sesi • Idle 15m • Absolut 8j • Revoke'],
                    ['title' => 'Audit Hash-Chain', 'desc' => 'Tamper-evident, 248+ log, verify PASS'],
                ],
            ],
            'workflow' => [
                ['title' => 'Input Pegawai', 'desc' => 'HRD/SDI kelola data & grade'],
                ['title' => 'Hitung Payroll', 'desc' => 'Finance generate gaji bulanan'],
                ['title' => 'Verifikasi', 'desc' => 'Kepala divisi / supervisor verify'],
                ['title' => 'Approve & Cair', 'desc' => 'Direksi approve & pay'],
            ],
            'roles' => [
                ['name' => 'Super Admin', 'desc' => 'Full akses', 'color' => '#dc2626'],
                ['name' => 'Direktur Utama', 'desc' => 'Approve & Pay', 'color' => '#7c3aed'],
                ['name' => 'Finance', 'desc' => 'Generate payroll', 'color' => '#059669'],
                ['name' => 'HRD / SDI', 'desc' => 'Kelola pegawai', 'color' => '#0ea5e9'],
                ['name' => 'Auditor / SPI', 'desc' => 'Audit log', 'color' => '#f59e0b'],
                ['name' => 'Pegawai', 'desc' => 'Slip gaji saja', 'color' => '#64748b'],
            ],
        ];
    }
}
