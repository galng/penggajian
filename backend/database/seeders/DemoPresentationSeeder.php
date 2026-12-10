<?php

namespace Database\Seeders;

use App\Models\BpjsCalculation;
use App\Models\Employee;
use App\Models\Incentive;
use App\Models\Loan;
use App\Models\MonthlyAttendance;
use App\Models\Overtime;
use App\Models\Payroll;
use App\Models\PPH21Calculation;
use App\Models\ProductivityIncentive;
use App\Models\SalaryGroup;
use App\Models\User;
use App\Services\PayrollService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoPresentationSeeder extends Seeder
{
    private PayrollService $payrollService;

    public function __construct(PayrollService $payrollService)
    {
        $this->payrollService = $payrollService;
    }

    public function run(): void
    {
        $periode = now()->format('Y-m');

        $this->command->info('=== DEMO PRESENTASI - PT. BPRS Mitra Agro Usaha ===');
        $this->command->line("Periode: {$periode}\n");

        // --- 1. Buat demo accounts ---
        $this->command->line('1. Membuat akun demo...');

        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@demo.com'],
            [
                'name' => '[Super Admin] Mat Amin',
                'password' => Hash::make('demo123'),
                'role' => 'super_administrator',
                'email_verified_at' => now(),
            ]
        );

        $admin = User::firstOrCreate(
            ['email' => 'admin@demo.com'],
            [
                'name' => '[HRD] Staff Penggajian',
                'password' => Hash::make('demo123'),
                'role' => 'hrd',
                'email_verified_at' => now(),
            ]
        );

        $manager = User::firstOrCreate(
            ['email' => 'manager@demo.com'],
            [
                'name' => '[Direktur Operasional] Prima Hadi',
                'password' => Hash::make('demo123'),
                'role' => 'direktur_operasional',
                'email_verified_at' => now(),
            ]
        );

        $managerMarketing = User::firstOrCreate(
            ['email' => 'marketing@demo.com'],
            [
                'name' => '[Direktur Bisnis] Dewi Lestari',
                'password' => Hash::make('demo123'),
                'role' => 'direktur_bisnis',
                'email_verified_at' => now(),
            ]
        );

        $pegawaiUser = User::firstOrCreate(
            ['email' => 'pegawai@demo.com'],
            [
                'name' => '[Pegawai] Ahmad Fauzi',
                'password' => Hash::make('demo123'),
                'role' => 'pegawai',
                'email_verified_at' => now(),
            ]
        );

        // --- 2. Buat employee Ahmad Fauzi ---
        $this->command->line('2. Membuat data pegawai Ahmad Fauzi...');

        $employee = Employee::updateOrCreate(
            ['user_id' => $pegawaiUser->id],
            [
                'nik' => 'EMP-001',
                'nip' => '2024.01.001',
                'place_of_birth' => 'Bandar Lampung',
                'date_of_birth' => '1995-03-15',
                'gender' => 'L',
                'address' => 'Jl. Raden Intan No. 45, Bandar Lampung',
                'phone' => '081278901234',
                'religion' => 'Islam',
                'marital_status' => 'TK',
                'pendidikan' => 'S1',
                'jurusan' => 'Manajemen',
                'grade' => 'II',
                'employment_status' => 'TETAP',
                'status_pegawai' => 'TETAP',
                'status_kerja' => 'TETAP',
                'position' => 'Staff Marketing',
                'department' => 'Marketing',
                'join_date' => '2024-01-01',
                'tanggal_tetap' => '2024-07-01',
                'bank_name' => 'BSI',
                'bank_account' => '7001234567',
                'bpjs_kesehatan' => '1234567890',
                'bpjs_ketenagakerjaan' => '0987654321',
                'npwp' => '99.999.999.9-999.999',
                'ptkp_status' => 'TK/0',
                'is_active' => true,
                'saldo_limit_qardhul' => 10000000,
                'gaji_pokok' => 5000000,
                'tunjangan_jabatan' => 500000,
                'tunjangan_tetap' => 300000,
            ]
        );

        // --- 3. Buat SalaryGroup (sesuai section 9.6) ---
        $this->command->line('3. Membuat komponen gaji (sesuai dokumentasi 9.6)...');

        $salaryGroup = SalaryGroup::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'gaji_pokok' => 5000000,
                'tunj_fungsional' => 500000,
                'tunj_komunikasi' => 300000,
                'tunj_struktural' => 0,
                'tunj_jobdesc' => 200000,
                'tunj_kendaraan' => 500000,
                'tunj_pendidikan' => 0,
                'tunj_masakerja' => 250000,
                'tunj_insentif' => 300000,
                'tunj_makan' => 200000,
                'tunj_pph' => 250000,
                'tunj_jamsostek' => 150000,
                'total_bruto' => 7650000,
                'pot_angsuran' => 500000,
                'pot_pph' => 200000,
                'pot_bpjs' => 150000,
                'bpjs_pegawai' => 150000,
                'total_potongan' => 1000000,
                'take_home_pay' => 6650000,
                'status' => 'draft',
            ]
        );

        // --- 4. Buat Attendance harian (sesuai section 9.2) ---
        $this->command->line('4. Membuat absensi (sesuai dokumentasi 9.2)...');

        MonthlyAttendance::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'hadir' => 20,
                'sakit' => 1,
                'izin' => 0,
                'alpha' => 0,
                'cuti' => 0,
                'jam_lembur' => 12,
                'keterangan' => 'Hadir 20 hari, Dinas 2 hari, Sakit 1 hari, Terlambat 1 hari',
                'jumlah_hadir' => 20,
                'jumlah_sakit' => 1,
                'jumlah_cuti' => 0,
                'jumlah_dinas' => 2,
                'jumlah_terlambat' => 1,
                'jumlah_tidak_absen_sore' => 2,
                'jumlah_lembur' => 12,
                'tunj_per_hari' => 50000,
                'total_diterima' => 1050000,
            ]
        );

        // Daily attendance records for generate() endpoint
        \App\Models\Attendance::where('employee_id', $employee->id)
            ->where('tanggal', 'like', "$periode%")
            ->delete();

        $hadirDates = [1,2,4,5,6,7,8,9,11,12,13,14,15,16,18,19,20,22,23,25];
        $dinasDates = [10, 17];
        $sakitDates = [3];
        $mealPerDay = 56250;
        $transportPerDay = 30000;

        foreach ($hadirDates as $day) {
            $date = \Carbon\Carbon::createFromFormat('Y-m-d', "$periode-" . str_pad($day, 2, '0', STR_PAD_LEFT));
            \App\Models\Attendance::create([
                'employee_id' => $employee->id,
                'tanggal' => $date->format('Y-m-d'),
                'status' => 'hadir',
                'check_in' => '07:30',
                'check_out' => '16:30',
                'is_meal_allowance' => true,
                'meal_allowance_amount' => $mealPerDay,
                'transport_allowance' => $transportPerDay,
            ]);
        }

        foreach ($dinasDates as $day) {
            $date = \Carbon\Carbon::createFromFormat('Y-m-d', "$periode-" . str_pad($day, 2, '0', STR_PAD_LEFT));
            \App\Models\Attendance::create([
                'employee_id' => $employee->id,
                'tanggal' => $date->format('Y-m-d'),
                'status' => 'hadir',
                'check_in' => '07:30',
                'check_out' => '16:30',
                'is_meal_allowance' => false,
                'meal_allowance_amount' => 0,
                'transport_allowance' => 0,
            ]);
        }

        foreach ($sakitDates as $day) {
            $date = \Carbon\Carbon::createFromFormat('Y-m-d', "$periode-" . str_pad($day, 2, '0', STR_PAD_LEFT));
            \App\Models\Attendance::create([
                'employee_id' => $employee->id,
                'tanggal' => $date->format('Y-m-d'),
                'status' => 'sakit',
                'check_in' => null,
                'check_out' => null,
                'is_meal_allowance' => false,
                'meal_allowance_amount' => 0,
                'transport_allowance' => 0,
            ]);
        }

        // --- 5. Buat ProductivityIncentive (sesuai section 9.4) ---
        $this->command->line('5. Membuat insentif produktivitas (sesuai dokumentasi 9.4)...');

        ProductivityIncentive::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode, 'nama_nasabah' => 'Budi Santoso'],
            [
                'plafond' => 50000000,
                'pend_adm' => 750000,
                'persentase_rate' => 2,
                'nilai_insentif' => 15000,
            ]
        );

        ProductivityIncentive::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode, 'nama_nasabah' => 'Siti Rahmawati'],
            [
                'plafond' => 25000000,
                'pend_adm' => 375000,
                'persentase_rate' => 2,
                'nilai_insentif' => 7500,
            ]
        );

        // --- 6. Buat Incentive Deposito (sesuai section 9.4) ---
        $this->command->line('6. Membuat insentif deposito (sesuai dokumentasi 9.4)...');

        Incentive::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'nama_nasabah' => 'H. Abdulah',
                'total_deposito' => 100000000,
                'insentif_diterima' => 250000,
                'nominal_depo' => 100000000,
                'persentase_rate' => 0.25,
                'tenor' => '12 Bulan',
                'kelompok' => 'Staff Marketing',
                'supervisor' => 'Manager Marketing',
                'status' => 'pending',
                'keterangan' => 'Deposito berjangka',
            ]
        );

        // --- 7. Buat Overtime (sesuai section 9.3) ---
        $this->command->line('7. Membuat lembur (sesuai dokumentasi 9.3)...');

        $upahPerjam = 28902; // 5.000.000 / 173 ≈ 28.902
        $totalJam = 12;

        Overtime::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'gaji_diterima' => 5000000,
                'upah_perjam' => $upahPerjam,
                'total_jam_lembur' => $totalJam,
                'lembur_uu_jam1' => round($upahPerjam * 1.5, 2),
                'lembur_uu_selanjutnya' => round($upahPerjam * 2 * ($totalJam - 1), 2),
                'total_lembur_uu' => round(($upahPerjam * 1.5) + ($upahPerjam * 2 * ($totalJam - 1)), 2),
                'lembur_hari_kerja_8jam' => min($totalJam, 8),
                'lembur_hari_kerja_9jam' => $totalJam > 8 ? 1 : 0,
                'lembur_hari_kerja_10_12jam' => max(0, $totalJam - 9),
                'lembur_luar_hari_kerja' => 0,
                'total_lembur_perusahaan' => round(
                    ($upahPerjam * 2 * 8) + ($upahPerjam * 3 * 1) + ($upahPerjam * 4 * 3), 2
                ),
                'bonus_makan' => $totalJam >= 3,
                'bonus_makan_amount' => $totalJam >= 3 ? 50000 : 0,
            ]
        );

        // --- 8. Buat Pinjaman Qardhul Hasan (sesuai section 9.5) ---
        $this->command->line('8. Membuat pinjaman (sesuai dokumentasi 9.5)...');

        Loan::updateOrCreate(
            ['employee_id' => $employee->id, 'jenis_pinjaman' => 'qardhul_hasan', 'status' => 'active'],
            [
                'total_pinjaman' => 5000000,
                'angsuran_perbulan' => 500000,
                'total_terbayar' => 0,
                'tenor' => 10,
                'sisa_angsuran' => 10,
                'keterangan' => 'Pinjaman Qardhul Hasan',
                'keperluan' => 'Biaya pendidikan anak',
                'saldo_limit' => $employee->saldo_limit_qardhul,
            ]
        );

        // --- 9. Buat PPh 21 Progressive (sesuai section 9.7) ---
        $this->command->line('9. Menghitung PPh 21 (sesuai dokumentasi 9.7)...');

        $pph21Result = $this->payrollService->calculatePPH21(
            gajiBruto: 7650000,
            tunjJabatan: 500000,
            tunjMakan: 200000,
            tunjJhtPerusahaan: round(5000000 * 0.037, 2),
            tunjPph: 250000,
            premiAsuransi: 0,
            thr: 0,
            iuranPensiunJht: round(7650000 * 0.02, 2),
            ptkpStatus: 'TK/0',
            jumlahAnak: 0,
        );

        PPH21Calculation::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'metode' => 'progressive',
                'gaji_bruto' => 7650000,
                'tunj_jabatan' => 500000,
                'tunj_makan' => 200000,
                'tunj_jht_perusahaan' => round(5000000 * 0.037, 2),
                'tunj_pph' => 250000,
                'premi_asuransi' => 0,
                'thr' => 0,
                'iuran_pensiun_jht' => round(7650000 * 0.02, 2),
                'ptkp_status' => 'TK/0',
                'jumlah_anak' => 0,
                ...$pph21Result,
            ]
        );

        // --- 10. Buat BPJS (sesuai section 9.8) ---
        $this->command->line('10. Menghitung BPJS (sesuai dokumentasi 9.8)...');

        $upahBpjs = 7650000;

        BpjsCalculation::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'upah_sebulan' => $upahBpjs,
                'jht_perusahaan' => round($upahBpjs * 0.037, 2),
                'jkk_jkm_perusahaan' => round($upahBpjs * 0.0054, 2),
                'jp_perusahaan' => round($upahBpjs * 0.02, 2),
                'jpk_perusahaan' => round($upahBpjs * 0.05, 2),
                'jp_pegawai' => round($upahBpjs * 0.01, 2),
                'jht_pegawai' => round($upahBpjs * 0.02, 2),
                'total_tunjangan' => round($upahBpjs * 0.1324, 2),
                'total_iuran' => round($upahBpjs * 0.03, 2),
            ]
        );

        // --- 11. Generate Payroll (sesuai section 9.10) ---
        $this->command->line('11. Generate slip gaji (sesuai dokumentasi 9.10)...');

        $overtime = Overtime::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        $incentive = Incentive::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        $pph21 = PPH21Calculation::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        $bpjs = BpjsCalculation::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        $loan = Loan::where('employee_id', $employee->id)
            ->where('jenis_pinjaman', 'qardhul_hasan')
            ->where('status', 'active')
            ->first();

        $totalProduktivitas = ProductivityIncentive::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->sum('nilai_insentif');

        $detailPendapatan = [
            'gaji_pokok' => $salaryGroup->gaji_pokok,
            'tunj_fungsional' => $salaryGroup->tunj_fungsional,
            'tunj_komunikasi' => $salaryGroup->tunj_komunikasi,
            'tunj_struktural' => $salaryGroup->tunj_struktural,
            'tunj_jobdesc' => $salaryGroup->tunj_jobdesc,
            'tunj_kendaraan' => $salaryGroup->tunj_kendaraan,
            'tunj_pendidikan' => $salaryGroup->tunj_pendidikan,
            'tunj_masakerja' => $salaryGroup->tunj_masakerja,
            'tunj_insentif' => $salaryGroup->tunj_insentif,
            'tunj_makan' => $salaryGroup->tunj_makan,
            'tunj_pph' => $salaryGroup->tunj_pph,
            'tunj_jamsostek' => $salaryGroup->tunj_jamsostek,
            'total_bruto' => $salaryGroup->total_bruto,
            'tunj_makan_absensi' => 1125000,
            'transport_absensi' => 600000,
            'insentif_produktivitas' => $totalProduktivitas,
            'insentif_deposito' => $incentive ? (float) $incentive->insentif_diterima : 0,
            'lembur' => $overtime ? (float) $overtime->total_lembur_perusahaan : 0,
            'bonus_makan_lembur' => $overtime ? (float) $overtime->bonus_makan_amount : 0,
        ];

        $detailPotongan = [
            'pot_angsuran' => (float) $salaryGroup->pot_angsuran,
            'pot_pph' => (float) $salaryGroup->pot_pph,
            'pot_bpjs' => (float) $salaryGroup->pot_bpjs,
            'bpjs_pegawai' => (float) $salaryGroup->bpjs_pegawai,
            'pph_perbulan' => $pph21 ? (float) $pph21->pph_perbulan : 0,
            'pph_lapisan_1' => $pph21 ? (float) $pph21->pph_lapisan_1 : 0,
            'pph_lapisan_2' => $pph21 ? (float) $pph21->pph_lapisan_2 : 0,
            'pph_lapisan_3' => $pph21 ? (float) $pph21->pph_lapisan_3 : 0,
            'pph_lapisan_4' => $pph21 ? (float) $pph21->pph_lapisan_4 : 0,
            'total_pph_terutang' => $pph21 ? (float) $pph21->total_pph_terutang : 0,
            'angsuran_qardhul' => $loan ? (float) $loan->angsuran_perbulan : 0,
            'jht_pegawai' => $bpjs ? (float) $bpjs->jht_pegawai : 0,
            'jp_pegawai' => $bpjs ? (float) $bpjs->jp_pegawai : 0,
            'bpjs_perusahaan' => $bpjs ? [
                'jht' => (float) $bpjs->jht_perusahaan,
                'jkk_jkm' => (float) $bpjs->jkk_jkm_perusahaan,
                'jp' => (float) $bpjs->jp_perusahaan,
                'jpk' => (float) $bpjs->jpk_perusahaan,
            ] : [],
        ];

        $totalPendapatan = $detailPendapatan['total_bruto']
            + $detailPendapatan['tunj_makan_absensi']
            + $detailPendapatan['transport_absensi']
            + $detailPendapatan['insentif_produktivitas']
            + $detailPendapatan['insentif_deposito']
            + $detailPendapatan['lembur']
            + $detailPendapatan['bonus_makan_lembur'];

        $totalPotongan = $detailPotongan['angsuran_qardhul']
            + $detailPotongan['pph_perbulan']
            + $detailPotongan['jht_pegawai']
            + $detailPotongan['jp_pegawai'];

        Payroll::updateOrCreate(
            ['employee_id' => $employee->id, 'periode' => $periode],
            [
                'detail_pendapatan' => $detailPendapatan,
                'detail_potongan' => $detailPotongan,
                'total_pendapatan' => round($totalPendapatan, 2),
                'total_potongan' => round($totalPotongan, 2),
                'gaji_bersih' => round($totalPendapatan - $totalPotongan, 2),
                'status' => 'draft',
                'uuid' => (string) Str::uuid(),
            ]
        );

        // --- Tampilkan Ringkasan ---
        $this->command->info("\n✓ Demo Presentasi berhasil dibuat!\n");

        $this->command->table(
            ['Akun', 'Email', 'Password', 'Role'],
            [
                ['Super Admin', 'superadmin@demo.com', 'demo123', 'super_administrator'],
                ['HRD', 'admin@demo.com', 'demo123', 'hrd'],
                ['Direktur Operasional', 'manager@demo.com', 'demo123', 'direktur_operasional'],
                ['Direktur Bisnis', 'marketing@demo.com', 'demo123', 'direktur_bisnis'],
                ['Pegawai (Ahmad Fauzi)', 'pegawai@demo.com', 'demo123', 'pegawai'],
            ]
        );

        $payroll = Payroll::where('employee_id', $employee->id)
            ->where('periode', $periode)
            ->first();

        $this->command->table(
            ['Komponen', 'Nilai'],
            [
                ['Nama', 'Ahmad Fauzi'],
                ['NIK', 'EMP-001'],
                ['Gaji Pokok', 'Rp ' . number_format($salaryGroup->gaji_pokok, 0, ',', '.')],
                ['Total Bruto', 'Rp ' . number_format($salaryGroup->total_bruto, 0, ',', '.')],
                ['TOTAL PENDAPATAN', 'Rp ' . number_format($payroll->total_pendapatan, 0, ',', '.')],
                ['TOTAL POTONGAN', 'Rp ' . number_format($payroll->total_potongan, 0, ',', '.')],
                ['GAJI BERSIH', 'Rp ' . number_format($payroll->gaji_bersih, 0, ',', '.')],
                ['Status', strtoupper($payroll->status)],
            ]
        );

        $this->command->line('');
    }
}
