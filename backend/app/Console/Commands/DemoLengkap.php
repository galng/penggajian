<?php

namespace App\Console\Commands;

use App\Models\BpjsCalculation;
use App\Models\Employee;
use App\Models\Incentive;
use App\Models\InsentifTambahan;
use App\Models\Loan;
use App\Models\MonthlyAttendance;
use App\Models\Overtime;
use App\Models\Payroll;
use App\Models\Position;
use App\Models\PPH21Calculation;
use App\Models\ProductivityIncentive;
use App\Models\SalaryGroup;
use App\Models\SalaryTier;
use App\Models\User;
use App\Services\PayrollService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoLengkap extends Command
{
    protected $signature = 'demo:lengkap {--reset}';
    protected $description = 'Demo 1 pegawai lengkap: Position → Grade → Employee → Salary → PPh → BPJS → Slip Gaji';

    private const DEMO_EMAIL = 'demo@lengkap.com';

    public function handle(PayrollService $payrollService): int
    {
        $periode = now()->format('Y-m');
        $this->info("╔════════════════════════════════════════════════╗");
        $this->info("║   DEMO LENGKAP 1 PEGAWAI — Periode: {$periode}   ║");
        $this->info("╚════════════════════════════════════════════════╝\n");

        if ($this->option('reset')) $this->hapusDemo();

        if (User::where('email', self::DEMO_EMAIL)->exists()) {
            $this->warn('Demo sudah ada. Gunakan --reset untuk buat ulang.');
            $this->tampilkanInfo();
            return self::SUCCESS;
        }

        // ================================================================
        // 1. POSITION (Master Jabatan)
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("📋 [Master Jabatan] Membuat posisi...");
        $this->line("   Menu: Grade Gaji → Tab Master Jabatan");

        $position = Position::create([
            'nama' => 'Staff Marketing',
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
            'pot_angsuran' => 500000,
            'pot_pph' => 200000,
            'pot_bpjs' => 150000,
            'bpjs_pegawai' => 150000,
            'is_active' => true,
        ]);
        $this->line("   ✅ Staff Marketing — semua default komponen gaji siap");

        // ================================================================
        // 2. SALARY TIERS (Grade Gaji)
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("📊 [Grade Gaji] Membuat tier berdasarkan masa kerja...");
        $this->line("   Menu: Grade Gaji");

        SalaryTier::create([
            'position_id' => $position->id,
            'nama' => 'Grade I (Junior)',
            'min_tahun' => 0,
            'max_tahun' => 2,
            'gaji_pokok' => 4500000,
            'tunj_fungsional' => 400000,
            'tunj_komunikasi' => 250000,
            'tunj_struktural' => 0,
            'tunj_jobdesc' => 150000,
            'tunj_kendaraan' => 400000,
            'tunj_pendidikan' => 0,
            'tunj_masakerja' => 150000,
            'tunj_insentif' => 200000,
            'tunj_makan' => 200000,
            'tunj_pph' => 200000,
            'tunj_jamsostek' => 100000,
            'pot_angsuran' => 400000,
            'pot_pph' => 150000,
            'pot_bpjs' => 100000,
            'bpjs_pegawai' => 100000,
            'is_active' => true,
        ]);
        $this->line("   ✅ Grade I (0-2 thn) — untuk masa kerja 0-2 tahun");

        SalaryTier::create([
            'position_id' => $position->id,
            'nama' => 'Grade II (Middle)',
            'min_tahun' => 2,
            'max_tahun' => 5,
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
            'pot_angsuran' => 500000,
            'pot_pph' => 200000,
            'pot_bpjs' => 150000,
            'bpjs_pegawai' => 150000,
            'is_active' => true,
        ]);
        $this->line("   ✅ Grade II (2-5 thn) — untuk masa kerja 2-5 tahun");

        SalaryTier::create([
            'position_id' => $position->id,
            'nama' => 'Grade III (Senior)',
            'min_tahun' => 5,
            'max_tahun' => null,
            'gaji_pokok' => 6000000,
            'tunj_fungsional' => 600000,
            'tunj_komunikasi' => 400000,
            'tunj_struktural' => 500000,
            'tunj_jobdesc' => 300000,
            'tunj_kendaraan' => 700000,
            'tunj_pendidikan' => 200000,
            'tunj_masakerja' => 500000,
            'tunj_insentif' => 400000,
            'tunj_makan' => 200000,
            'tunj_pph' => 350000,
            'tunj_jamsostek' => 200000,
            'pot_angsuran' => 600000,
            'pot_pph' => 300000,
            'pot_bpjs' => 200000,
            'bpjs_pegawai' => 200000,
            'is_active' => true,
        ]);
        $this->line("   ✅ Grade III (≥5 thn) — untuk masa kerja 5+ tahun");

        // ================================================================
        // 3. USER & EMPLOYEE
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("👤 [Data Pegawai] Membuat pegawai demo...");
        $this->line("   Menu: Data Pegawai");

        $user = User::create([
            'name' => 'Ahmad Fauzi',
            'email' => self::DEMO_EMAIL,
            'password' => Hash::make('demo123'),
            'role' => 'pegawai',
            'email_verified_at' => now(),
        ]);

        $employee = Employee::create([
            'user_id' => $user->id,
            'position_id' => $position->id,
            'nik' => 'DEMO-001',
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
            'join_date' => '2024-06-01',
            // join_date = June 2024, now = June 2026 → masa kerja = 2 tahun → Grade II cocok
            'tanggal_tetap' => '2024-12-01',
            'bank_name' => 'BSI',
            'bank_account' => '7001234567',
            'bpjs_kesehatan' => '1234567890',
            'bpjs_ketenagakerjaan' => '0987654321',
            'npwp' => '99.999.999.9-999.999',
            'ptkp_status' => 'TK/0',
            'is_active' => true,
            'saldo_limit_qardhul' => 10000000,
        ]);
        $this->line("   ✅ Ahmad Fauzi (DEMO-001) — Staff Marketing, join 2024-06-01");
        $this->line("   📅 Masa kerja: ~2 tahun → otomatis dapat Grade II");

        // ================================================================
        // 4. AUTO-CALCULATE SALARY (by Grade → Position fallback)
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("🧮 [Setting Pegawai] Kalkulasi otomatis dari Grade...");
        $this->line("   Menu: Grade Gaji → Tab Setting Pegawai");

        $tanggalMasuk = Carbon::parse($employee->join_date);
        $tahunKerja = (int) $tanggalMasuk->diffInYears(Carbon::now());
        $this->line("   📅 Masa kerja: {$tahunKerja} tahun");

        $tier = SalaryTier::where('position_id', $position->id)
            ->where('min_tahun', '<=', $tahunKerja)
            ->where(function ($q) use ($tahunKerja) {
                $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
            })
            ->where('is_active', true)
            ->first();

        $source = $tier ? '📊 Grade Gaji' : '📋 Default Jabatan';
        $this->line("   Sumber: {$source}");

        $fields = [
            'gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural',
            'tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja',
            'tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek',
            'pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai'
        ];

        $salaryValues = [];
        foreach ($fields as $f) {
            $salaryValues[$f] = $tier ? (float) $tier->$f : (float) $position->$f;
        }
        $this->line("   ✅ Semua komponen gaji otomatis terisi dari Grade II");

        // ================================================================
        // 5. SALARY GROUP (Semua Gaji)
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("💰 [Semua Gaji] Membuat data gaji periode ini...");
        $this->line("   Menu: Modul Penggajian → Semua Gaji");

        $totalBruto = $salaryValues['gaji_pokok']
            + $salaryValues['tunj_fungsional'] + $salaryValues['tunj_komunikasi']
            + $salaryValues['tunj_struktural'] + $salaryValues['tunj_jobdesc']
            + $salaryValues['tunj_kendaraan'] + $salaryValues['tunj_pendidikan']
            + $salaryValues['tunj_masakerja'] + $salaryValues['tunj_insentif']
            + $salaryValues['tunj_makan'] + $salaryValues['tunj_pph']
            + $salaryValues['tunj_jamsostek'];

        $totalPot = (float) $salaryValues['pot_angsuran'] + (float) $salaryValues['pot_pph'] + (float) $salaryValues['pot_bpjs'];
        $thp = $totalBruto - $totalPot - (float) $salaryValues['bpjs_pegawai'];

        $salaryGroup = SalaryGroup::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'gaji_pokok' => $salaryValues['gaji_pokok'],
            'tunj_fungsional' => $salaryValues['tunj_fungsional'],
            'tunj_komunikasi' => $salaryValues['tunj_komunikasi'],
            'tunj_struktural' => $salaryValues['tunj_struktural'],
            'tunj_jobdesc' => $salaryValues['tunj_jobdesc'],
            'tunj_kendaraan' => $salaryValues['tunj_kendaraan'],
            'tunj_pendidikan' => $salaryValues['tunj_pendidikan'],
            'tunj_masakerja' => $salaryValues['tunj_masakerja'],
            'tunj_insentif' => $salaryValues['tunj_insentif'],
            'tunj_makan' => $salaryValues['tunj_makan'],
            'tunj_pph' => $salaryValues['tunj_pph'],
            'tunj_jamsostek' => $salaryValues['tunj_jamsostek'],
            'total_bruto' => $totalBruto,
            'pot_angsuran' => $salaryValues['pot_angsuran'],
            'pot_pph' => $salaryValues['pot_pph'],
            'pot_bpjs' => $salaryValues['pot_bpjs'],
            'bpjs_pegawai' => $salaryValues['bpjs_pegawai'],
            'total_potongan' => $totalPot,
            'take_home_pay' => $thp,
            'status' => 'draft',
        ]);

        $this->line("   ✅ Gaji periode {$periode} — Bruto: Rp " . number_format($totalBruto, 0, ',', '.'));
        $this->line("   ✅ Take Home Pay: Rp " . number_format($thp, 0, ',', '.'));

        // ================================================================
        // 6. ABSENSI + INSENTIF
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("📅 [Absensi & Insentif] Membuat data pendukung...");
        $this->line("   Menu: Modul Penggajian → Absensi+Insentif, Insentif Deposito");

        MonthlyAttendance::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'hadir' => 20,
            'sakit' => 1,
            'izin' => 0,
            'alpha' => 0,
            'cuti' => 0,
            'jam_lembur' => 12,
            'keterangan' => 'Hadir 20 hari, Sakit 1 hari',
            'jumlah_hadir' => 20,
            'jumlah_sakit' => 1,
            'jumlah_cuti' => 0,
            'jumlah_dinas' => 2,
            'jumlah_terlambat' => 1,
            'jumlah_tidak_absen_sore' => 2,
            'jumlah_lembur' => 12,
            'tunj_per_hari' => 50000,
            'total_diterima' => 1050000,
        ]);
        $this->line("   ✅ Absensi: 20 hadir, 1 sakit — tunjangan Rp 1.050.000");

        ProductivityIncentive::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'nama_nasabah' => 'Budi Santoso',
            'plafond' => 50000000,
            'pend_adm' => 750000,
            'persentase_rate' => 2,
            'nilai_insentif' => 15000,
        ]);
        ProductivityIncentive::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'nama_nasabah' => 'Siti Rahmawati',
            'plafond' => 25000000,
            'pend_adm' => 375000,
            'persentase_rate' => 2,
            'nilai_insentif' => 7500,
        ]);
        $this->line("   ✅ Insentif produktivitas: 2 nasabah, total Rp 22.500");

        Incentive::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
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
        ]);
        $this->line("   ✅ Insentif deposito: Rp 250.000");

        // ================================================================
        // 7a. INSENTIF TAMBAHAN
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("🎁 [Insentif Tambahan] Membuat insentif tambahan...");
        $this->line("   Menu: Modul Penggajian → Insentif Tambahan");

        InsentifTambahan::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'jenis' => 'bonus',
            'jumlah' => 500000,
            'keterangan' => 'Bonus kinerja bulan ini',
        ]);
        InsentifTambahan::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'jenis' => 'thr',
            'jumlah' => 300000,
            'keterangan' => 'THR Idul Fitri',
        ]);
        $this->line("   ✅ Bonus Rp 500.000 + THR Rp 300.000");

        // ================================================================
        // 7. LEMBUR
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("⏰ [Lembur] Membuat data lembur...");
        $this->line("   Menu: Modul Penggajian → Detail Lembur");

        $upahPerjam = round($salaryValues['gaji_pokok'] / 173, 2);
        $totalJam = 12;

        Overtime::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'gaji_diterima' => $salaryValues['gaji_pokok'],
            'upah_perjam' => $upahPerjam,
            'total_jam_lembur' => $totalJam,
            'lembur_uu_jam1' => round($upahPerjam * 1.5, 2),
            'lembur_uu_selanjutnya' => round($upahPerjam * 2 * ($totalJam - 1), 2),
            'total_lembur_uu' => round(($upahPerjam * 1.5) + ($upahPerjam * 2 * ($totalJam - 1)), 2),
            'lembur_hari_kerja_8jam' => min($totalJam, 8),
            'lembur_hari_kerja_9jam' => $totalJam > 8 ? 1 : 0,
            'lembur_hari_kerja_10_12jam' => max(0, $totalJam - 9),
            'lembur_luar_hari_kerja' => 0,
            'total_lembur_perusahaan' => round(($upahPerjam * 2 * 8) + ($upahPerjam * 3) + ($upahPerjam * 4 * 3), 2),
            'bonus_makan' => $totalJam >= 3,
            'bonus_makan_amount' => $totalJam >= 3 ? 50000 : 0,
        ]);
        $this->line("   ✅ 12 jam lembur, upah Rp " . number_format($upahPerjam, 0, ',', '.') . "/jam");

        // ================================================================
        // 8. PINJAMAN
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("🏦 [Pinjaman] Membuat pinjaman Qardhul Hasan...");
        $this->line("   Menu: Modul Penggajian → Pinjaman");

        Loan::create([
            'employee_id' => $employee->id,
            'jenis_pinjaman' => 'qardhul_hasan',
            'total_pinjaman' => 5000000,
            'angsuran_perbulan' => 500000,
            'total_terbayar' => 0,
            'tenor' => 10,
            'sisa_angsuran' => 10,
            'status' => 'active',
            'keterangan' => 'Pinjaman Qardhul Hasan',
            'keperluan' => 'Biaya pendidikan anak',
            'saldo_limit' => 10000000,
        ]);
        $this->line("   ✅ Pinjaman Rp 5.000.000 — angsuran Rp 500.000/bln");

        // ================================================================
        // 9. PPh 21
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("🧾 [PPh 21] Menghitung PPh 21...");
        $this->line("   Menu: Modul Penggajian → PPh 21");

        $pph21Result = $payrollService->calculatePPH21(
            gajiBruto: $totalBruto,
            tunjJabatan: $salaryValues['tunj_fungsional'],
            tunjMakan: $salaryValues['tunj_makan'],
            tunjJhtPerusahaan: round($salaryValues['gaji_pokok'] * 0.037, 2),
            tunjPph: $salaryValues['tunj_pph'],
            premiAsuransi: 0,
            thr: 0,
            iuranPensiunJht: round($totalBruto * 0.02, 2),
            ptkpStatus: 'TK/0',
            jumlahAnak: 0,
        );

        PPH21Calculation::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'metode' => 'progressive',
            'gaji_bruto' => $totalBruto,
            'tunj_jabatan' => $salaryValues['tunj_fungsional'],
            'tunj_makan' => $salaryValues['tunj_makan'],
            'tunj_jht_perusahaan' => round($salaryValues['gaji_pokok'] * 0.037, 2),
            'tunj_pph' => $salaryValues['tunj_pph'],
            'premi_asuransi' => 0,
            'thr' => 0,
            'iuran_pensiun_jht' => round($totalBruto * 0.02, 2),
            'ptkp_status' => 'TK/0',
            'jumlah_anak' => 0,
            ...$pph21Result,
        ]);
        $this->line("   ✅ PPh 21 progressive — metode TER/Gross");

        // ================================================================
        // 10. BPJS
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("🩺 [BPJS] Menghitung BPJS...");
        $this->line("   Menu: Modul Penggajian → BPJS");

        $upahBpjs = $totalBruto;
        BpjsCalculation::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'upah_sebulan' => $upahBpjs,
            'jht_perusahaan' => round($upahBpjs * 0.037, 2),
            'jkk_jkm_perusahaan' => round($upahBpjs * 0.0054, 2),
            'jp_perusahaan' => round($upahBpjs * 0.02, 2),
            'jpk_perusahaan' => round($upahBpjs * 0.05, 2),
            'jp_pegawai' => round($upahBpjs * 0.01, 2),
            'jht_pegawai' => round($upahBpjs * 0.02, 2),
            'total_tunjangan' => round($upahBpjs * 0.1324, 2),
            'total_iuran' => round($upahBpjs * 0.03, 2),
        ]);
        $this->line("   ✅ BPJS — JHT, JP, JKK, JKM, JPK");

        // ================================================================
        // 11. PAYROLL / SLIP GAJI
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("📄 [Slip Gaji] Membuat payroll & slip gaji...");
        $this->line("   Menu: Slip Gaji");

        $overtime = Overtime::where('employee_id', $employee->id)->where('periode', $periode)->first();
        $incentive = Incentive::where('employee_id', $employee->id)->where('periode', $periode)->first();
        $pph21 = PPH21Calculation::where('employee_id', $employee->id)->where('periode', $periode)->first();
        $bpjs = BpjsCalculation::where('employee_id', $employee->id)->where('periode', $periode)->first();
        $loan = Loan::where('employee_id', $employee->id)->where('jenis_pinjaman', 'qardhul_hasan')->where('status', 'active')->first();
        $totalProduktivitas = ProductivityIncentive::where('employee_id', $employee->id)->where('periode', $periode)->sum('nilai_insentif');

        $payroll = Payroll::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'detail_pendapatan' => [
                'gaji_pokok' => $salaryValues['gaji_pokok'],
                'tunj_fungsional' => $salaryValues['tunj_fungsional'],
                'tunj_komunikasi' => $salaryValues['tunj_komunikasi'],
                'tunj_struktural' => $salaryValues['tunj_struktural'],
                'tunj_jobdesc' => $salaryValues['tunj_jobdesc'],
                'tunj_kendaraan' => $salaryValues['tunj_kendaraan'],
                'tunj_pendidikan' => $salaryValues['tunj_pendidikan'],
                'tunj_masakerja' => $salaryValues['tunj_masakerja'],
                'tunj_insentif' => $salaryValues['tunj_insentif'],
                'tunj_makan' => $salaryValues['tunj_makan'],
                'tunj_pph' => $salaryValues['tunj_pph'],
                'tunj_jamsostek' => $salaryValues['tunj_jamsostek'],
                'total_bruto' => $totalBruto,
                'tunj_makan_absensi' => 1050000,
                'transport_absensi' => 600000,
                'insentif_produktivitas' => $totalProduktivitas,
                'insentif_deposito' => $incentive ? (float) $incentive->insentif_diterima : 0,
                'lembur' => $overtime ? (float) $overtime->total_lembur_perusahaan : 0,
                'bonus_makan_lembur' => $overtime ? (float) $overtime->bonus_makan_amount : 0,
            ],
            'detail_potongan' => [
                'pot_angsuran' => (float) $salaryValues['pot_angsuran'],
                'pot_pph' => (float) $salaryValues['pot_pph'],
                'pot_bpjs' => (float) $salaryValues['pot_bpjs'],
                'bpjs_pegawai' => (float) $salaryValues['bpjs_pegawai'],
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
            ],
            'total_pendapatan' => $totalBruto + 1050000 + 600000 + $totalProduktivitas
                + ($incentive ? (float) $incentive->insentif_diterima : 0)
                + ($overtime ? (float) $overtime->total_lembur_perusahaan : 0)
                + ($overtime ? (float) $overtime->bonus_makan_amount : 0),
            'total_potongan' => $loan ? (float) $loan->angsuran_perbulan : 0
                + ($pph21 ? (float) $pph21->pph_perbulan : 0)
                + ($bpjs ? (float) $bpjs->jht_pegawai : 0)
                + ($bpjs ? (float) $bpjs->jp_pegawai : 0),
            'gaji_bersih' => 0,
            'status' => 'draft',
            'uuid' => (string) Str::uuid(),
        ]);

        $payroll->update([
            'gaji_bersih' => $payroll->total_pendapatan - $payroll->total_potongan,
        ]);

        $this->line("   ✅ Payroll & slip gaji siap!");
        $this->line("   🆔 UUID: {$payroll->uuid}");

        // ================================================================
        // 12. ROLE-BASED USERS + PIN + APPROVAL FLOW
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("👥 [Role Users] Membuat akun untuk tiap role...");
        $this->line("   Login sebagai role berbeda untuk melihat perbedaan akses");

        // Cek & buat Manager Operational (bisa Verifikasi)
        $managerUser = User::where('email', 'manager@penggajian.com')->first();
        if (!$managerUser) {
            $managerUser = User::create([
                'name' => 'Budi Manager',
                'email' => 'manager@penggajian.com',
                'password' => Hash::make('password'),
                'role' => 'manager_operational',
                'security_pin' => '123456',
                'email_verified_at' => now(),
            ]);
        }
        $this->line("   ✅ manager@penggajian.com / password — role: manager_operational (Verifikasi)");

        // Cek & buat Superadmin (bisa Approve + Pay)
        $superadminUser = User::where('email', 'superadmin@penggajian.com')->first();
        if (!$superadminUser) {
            $superadminUser = User::create([
                'name' => 'Amin Superadmin',
                'email' => 'superadmin@penggajian.com',
                'password' => Hash::make('password'),
                'role' => 'superadmin',
                'security_pin' => '123456',
                'email_verified_at' => now(),
            ]);
        }
        $this->line("   ✅ superadmin@penggajian.com / password — role: superadmin (Setujui + Bayar)");

        // Cek & buat Admin (CRUD data)
        $adminUser = User::where('email', 'admin@penggajian.com')->first();
        if (!$adminUser) {
            $adminUser = User::create([
                'name' => 'Admin Utama',
                'email' => 'admin@penggajian.com',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'security_pin' => null,
                'email_verified_at' => now(),
            ]);
        }
        $this->line("   ✅ admin@penggajian.com / password — role: admin (Input & Kelola)");
        $this->line("   🔐 PIN Manager & Superadmin: 123456");

        // ================================================================
        // 13. AUTO APPROVAL — Simulasi Verifikasi → Setujui → Bayar
        // ================================================================
        $this->info("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        $this->info("✅ [Auto Approval] Menjalankan alur verifikasi → setujui...");
        $this->line("   (Di app real: Manager buka menu → klik Verifikasi → masukkan PIN)");

        // Salary Group
        $salaryGroup->update([
            'verified_by' => $managerUser->id,
            'verified_at' => now(),
            'approved_by' => $superadminUser->id,
            'approved_at' => now(),
            'status' => 'approved',
        ]);
        $this->line("   ✅ Gaji: draft → verifikasi (Manager) → setujui (Superadmin)");

        // PPh21
        $pph21Calc = PPH21Calculation::where('employee_id', $employee->id)->where('periode', $periode)->first();
        if ($pph21Calc) {
            $pph21Calc->update([
                'verified_by' => $managerUser->id,
                'verified_at' => now(),
                'approved_by' => $superadminUser->id,
                'approved_at' => now(),
            ]);
            $this->line("   ✅ PPh 21: diverifikasi & disetujui");
        }

        // BPJS
        $bpjsCalc = BpjsCalculation::where('employee_id', $employee->id)->where('periode', $periode)->first();
        if ($bpjsCalc) {
            $bpjsCalc->update([
                'verified_by' => $managerUser->id,
                'verified_at' => now(),
                'approved_by' => $superadminUser->id,
                'approved_at' => now(),
            ]);
            $this->line("   ✅ BPJS: diverifikasi & disetujui");
        }

        // Monthly Attendance
        $attendance = MonthlyAttendance::where('employee_id', $employee->id)->where('periode', $periode)->first();
        if ($attendance) {
            $attendance->update([
                'verified_by' => $managerUser->id,
                'verified_at' => now(),
                'approved_by' => $superadminUser->id,
                'approved_at' => now(),
            ]);
            $this->line("   ✅ Absensi: diverifikasi & disetujui");
        }

        // Overtime
        $overtime->update([
            'verified_by' => $managerUser->id,
            'verified_at' => now(),
            'approved_by' => $superadminUser->id,
            'approved_at' => now(),
        ]);
        $this->line("   ✅ Lembur: diverifikasi & disetujui");

        // Incentive (deposito)
        $incentive->update([
            'verified_by' => $managerUser->id,
            'verified_at' => now(),
            'approved_by' => $superadminUser->id,
            'approved_at' => now(),
        ]);
        $this->line("   ✅ Insentif Deposito: diverifikasi & disetujui");

        // Payroll — pay (set status paid)
        $payroll->update([
            'verified_by' => $managerUser->id,
            'verified_at' => now(),
            'approved_by' => $superadminUser->id,
            'approved_at' => now(),
            'status' => 'paid',
        ]);
        $this->line("   ✅ Payroll: diverifikasi → disetujui → DIBIAYARKAN (Lunas)");

        // ================================================================
        // TAMPILKAN RINGKASAN + TUTORIAL
        // ================================================================
        $this->info("\n╔════════════════════════════════════════════════╗");
        $this->info("║         ✅ DEMO FULL SIAP DIGUNAKAN           ║");
        $this->info("╚════════════════════════════════════════════════╝\n");

        $this->table(
            ['Akun Demo', 'Email', 'Password', 'Role', 'PIN', 'Akses'],
            [
                ['Ahmad Fauzi', self::DEMO_EMAIL, 'demo123', 'pegawai', '-', 'Lihat slip gaji sendiri'],
                ['Budi Manager', 'manager@penggajian.com', 'password', 'manager_operational', '123456', 'Verifikasi data'],
                ['Amin Superadmin', 'superadmin@penggajian.com', 'password', 'superadmin', '123456', 'Setujui & bayar (full akses)'],
                ['Admin Utama', 'admin@penggajian.com', 'password', 'admin', '-', 'Input & kelola semua data (CRUD)'],
            ]
        );

        $this->line('');

        $this->table(
            ['Komponen', 'Nilai'],
            [
                ['Pegawai', 'Ahmad Fauzi (DEMO-001)'],
                ['Jabatan', 'Staff Marketing'],
                ['Grade', $tier ? $tier->nama : 'Default Jabatan'],
                ['Masa Kerja', "{$tahunKerja} tahun"],
                ['Sumber Gaji', $source],
                ['Gaji Pokok', "Rp " . number_format($salaryValues['gaji_pokok'], 0, ',', '.')],
                ['Total Tunjangan', "Rp " . number_format($totalBruto - $salaryValues['gaji_pokok'], 0, ',', '.')],
                ['Total Bruto', "Rp " . number_format($totalBruto, 0, ',', '.')],
                ['Total Potongan', "Rp " . number_format($totalPot + $salaryValues['bpjs_pegawai'], 0, ',', '.')],
                ['Total Pendapatan', "Rp " . number_format($payroll->total_pendapatan, 0, ',', '.')],
                ['GAJI BERSIH (THP)', "Rp " . number_format($payroll->gaji_bersih, 0, ',', '.')],
                ['Status', strtoupper($payroll->status)],
            ]
        );

        $this->line('');
        $this->warn('💡 Buka http://localhost:3000 dan login dengan akun di atas');
        $this->warn('💡 Setiap role melihat menu dan tombol yang berbeda sesuai wewenang');
        $this->line('');

        // ================================================================
        // TUTORIAL
        // ================================================================
        $this->info("╔══════════════════════════════════════════════════════════════╗");
        $this->info("║               📚 TUTORIAL LENGKAP                           ║");
        $this->info("╚══════════════════════════════════════════════════════════════╝\n");

        $this->info("─── TAHAP 1: MASTER DATA (SEKALI SETUP) ───");
        $this->line("1. Grade Gaji → Tab 'Master Jabatan'");
        $this->line("   → Lihat posisi 'Staff Marketing' dengan semua komponen gaji");
        $this->line("   → Fungsi: menentukan default gaji & tunjangan per posisi\n");

        $this->line("2. Grade Gaji");
        $this->line("   → Lihat 3 grade (Junior/Middle/Senior) untuk Staff Marketing");
        $this->line("   → Fungsi: otomatis menyesuaikan gaji berdasarkan masa kerja\n");

        $this->line("3. Grade Gaji → Tab 'Setting Pegawai'");
        $this->line("   → Pilih Ahmad Fauzi, set posisi & grade, klik 'Hitung dari Grade'");
        $this->line("   → Fungsi: mengisi semua komponen gaji otomatis dari grade/posisi\n");

        $this->info("\n─── TAHAP 2: INPUT DATA PER BULAN ───");
        $this->line("4. Semua Gaji");
        $this->line("   → Klik '+ Tambah' pilih pegawai dan periode");
        $this->line("   → Atau gunakan 'Generate from Grade/Position' untuk isi otomatis");
        $this->line("   → Hasil: muncul baris data gaji dengan status 'Draft'\n");

        $this->line("5. PPh 21");
        $this->line("   → Pilih periode → Klik '+ Tambah' → pilih pegawai");
        $this->line("   → Pilih metode: Progresif / TER / Fixed");
        $this->line("   → Isi gaji bruto & status PTKP");
        $this->line("   → Hasil: kalkulasi otomatis PPh per bulan\n");

        $this->line("6. BPJS");
        $this->line("   → Pilih periode → '+ Tambah BPJS'");
        $this->line("   → Pilih pegawai, isi 'Upah Sebulan'");
        $this->line("   → Hasil: auto-calc JHT, JKK, JP, JPK\n");

        $this->line("7. Absensi+Insentif");
        $this->line("   → Tab 'Absensi': isi jumlah hadir, sakit, izin");
        $this->line("   → Tab 'Insentif': tambah nasabah dengan plafond dan rate");
        $this->line("   → Tab 'Rekap': ringkasan total tunjangan & insentif\n");

        $this->line("8. Detail Lembur");
        $this->line("   → Isi kolom 'Jam' pada pegawai yang lembur");
        $this->line("   → Klik 'Simpan' untuk menyimpan perhitungan");
        $this->line("   → Hasil: auto-calc UU + Perusahaan + Bonus Makan\n");

        $this->line("9. Insentif Deposito");
        $this->line("   → '+ Tambah' → pilih marketing, input nasabah & nominal deposito");
        $this->line("   → Masukkan rate (%) → preview insentif otomatis\n");

        $this->line("10. Pinjaman");
        $this->line("    → '+ Tambah Pinjaman' → pilih pegawai, jenis, jumlah, tenor");
        $this->line("    → Cek sisa limit otomatis\n");

        $this->line("11. Slip Gaji (Payroll)");
        $this->line("    → Lihat slip gaji yang sudah tergenerate (dari command demo)");
        $this->line("    → PDF: klik tombol PDF untuk unduh slip dengan QR code\n");

        $this->info("\n─── TAHAP 3: ALUR VERIFIKASI & APPROVAL ───");
        $this->line("A. Login sebagai manager@penggajian.com (role: manager_operational)");
        $this->line("   → Buka menu Semua Gaji/PPh 21/BPJS/dll");
        $this->line("   → Klik tombol 'Verifikasi' pada baris data");
        $this->line("   → Masukkan PIN: 123456");
        $this->line("   → Status berubah: Draft → Terverifikasi\n");

        $this->line("B. Login sebagai superadmin@penggajian.com (role: superadmin)");
        $this->line("   → Buka menu yang sama, klik 'Setujui'");
        $this->line("   → Masukkan PIN: 123456");
        $this->line("   → Status berubah: Terverifikasi → Disetujui\n");

        $this->line("C. Untuk Payroll (Slip Gaji):");
        $this->line("   → Setelah disetujui, superadmin bisa klik 'Bayarkan'");
        $this->line("   → Status berubah: Disetujui → Lunas (Paid)\n");

        $this->info("─── TEST MANUAL ───");
        $this->line("💻 Login: manager@penggajian.com / password");
        $this->line("   → Buka Semua Gaji → lihat status Draft");
        $this->line("   → Klik 'Verifikasi' → PIN 123456 → jadi Terverifikasi");
        $this->line("   → Coba juga di: PPh 21, BPJS, Absensi, Lembur, Insentif Deposito\n");
        $this->line("💻 Login: superadmin@penggajian.com / password");
        $this->line("   → Buka Semua Gaji → lihat status sudah Disetujui (auto-approve)");
        $this->line("   → Buka Slip Gaji → status Lunas (Paid)");
        $this->line("   → Klik PDF untuk unduh slip gaji\n");
        $this->line("💻 Login: admin@penggajian.com / password");
        $this->line("   → Bisa input/edit/hapus data (CRUD) semua menu");
        $this->line("   → Lihat tombol + Tambah, Edit, Hapus muncul\n");
        $this->line("💻 Login: demo@lengkap.com / demo123");
        $this->line("   → Hanya bisa lihat Slip Gaji sendiri (role pegawai)\n");

        $this->warn("📌 Catatan: Untuk mencoba alur Verifikasi → Setujui dari awal:");
        $this->warn("   Gunakan --reset untuk hapus demo, lalu login sebagai Manager dulu");
        $this->warn("   untuk verifikasi, lalu Superadmin untuk setujui.\n");

        return self::SUCCESS;
    }

    private function hapusDemo(): void
    {
        $user = User::where('email', self::DEMO_EMAIL)->first();
        if ($user) {
            $employee = Employee::where('user_id', $user->id)->first();
            if ($employee) {
                Payroll::where('employee_id', $employee->id)->delete();
                SalaryGroup::where('employee_id', $employee->id)->delete();
                PPH21Calculation::where('employee_id', $employee->id)->delete();
                BpjsCalculation::where('employee_id', $employee->id)->delete();
                Overtime::where('employee_id', $employee->id)->delete();
                Incentive::where('employee_id', $employee->id)->delete();
                ProductivityIncentive::where('employee_id', $employee->id)->delete();
                InsentifTambahan::where('employee_id', $employee->id)->delete();
                Loan::where('employee_id', $employee->id)->delete();
                MonthlyAttendance::where('employee_id', $employee->id)->delete();
                $employee->delete();
            }
            $user->delete();
            $this->info('🗑️ Demo sebelumnya dihapus');
        }

        // Hapus role-based users
        foreach (['manager@penggajian.com', 'superadmin@penggajian.com', 'admin@penggajian.com'] as $email) {
            User::where('email', $email)->delete();
        }

        SalaryTier::where('position_id', Position::where('nama', 'Staff Marketing')->first()?->id)->delete();
        Position::where('nama', 'Staff Marketing')->delete();
    }

    private function tampilkanInfo(): void
    {
        $employee = Employee::whereHas('user', fn($q) => $q->where('email', self::DEMO_EMAIL))->first();
        if (!$employee) return;
        $payroll = Payroll::where('employee_id', $employee->id)->latest()->first();
        $this->table(
            ['Status Demo'],
            [
                ['Nama', $employee->user?->name],
                ['NIK', $employee->nik],
                ['Jabatan', $employee->position?->nama ?? $employee->position],
                ['Gaji Bersih', $payroll ? "Rp " . number_format($payroll->gaji_bersih, 0, ',', '.') : '-'],
            ]
        );
    }
}
