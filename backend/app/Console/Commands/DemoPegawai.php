<?php

namespace App\Console\Commands;

use App\Models\Attendance;
use App\Models\BpjsCalculation;
use App\Models\Employee;
use App\Models\Incentive;
use App\Models\Loan;
use App\Models\MonthlyAttendance;
use App\Models\Overtime;
use App\Models\Payroll;
use App\Models\PPH21Calculation;
use App\Models\SalaryGroup;
use App\Models\User;
use App\Services\PayrollService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoPegawai extends Command
{
    protected $signature = 'demo:pegawai {--periode=} {--reset : Hapus demo pegawai jika sudah ada}';
    protected $description = 'Buat 1 demo pegawai lengkap dengan semua data dari input sampai output payroll';

    private const DEMO_EMAIL = 'demo@pegawai.com';

    public function handle(PayrollService $payrollService): int
    {
        $periode = $this->option('periode') ?? now()->format('Y-m');
        $this->info("=== DEMO PEGAWAI - Periode: {$periode} ===\n");

        if ($this->option('reset')) {
            $this->hapusDemo();
        }

        $existingUser = User::where('email', self::DEMO_EMAIL)->first();
        if ($existingUser) {
            $this->warn('Demo pegawai sudah ada. Gunakan --reset untuk menghapus dan membuat ulang.');
            $this->tampilkanInfo();

            return self::SUCCESS;
        }

        $user = $this->buatUser();
        $employee = $this->buatEmployee($user);
        $salaryGroup = $this->buatSalaryGroup($employee, $periode);
        $pph21 = $this->buatPPH21($employee, $salaryGroup, $periode, $payrollService);
        $bpjs = $this->buatBPJS($employee, $salaryGroup, $periode);
        $this->buatAttendances($employee, $periode);
        $this->buatMonthlyAttendance($employee, $periode);
        $incentive = $this->buatIncentive($employee, $periode);
        $overtime = $this->buatOvertime($employee, $periode);
        $loan = $this->buatLoan($employee);
        $payroll = $this->buatPayroll($employee, $salaryGroup, $pph21, $bpjs, $incentive, $overtime, $loan, $periode);

        $this->info("\n✓ Demo pegawai berhasil dibuat!\n");
        $this->tampilkanRingkasan($user, $employee, $salaryGroup, $pph21, $bpjs, $incentive, $overtime, $loan, $payroll);
        $this->tampilkanLoginInfo();

        return self::SUCCESS;
    }

    private function buatUser(): User
    {
        $this->line('1. Membuat akun user...');

        return User::create([
            'name' => 'Demo Pegawai',
            'email' => self::DEMO_EMAIL,
            'password' => Hash::make('password'),
            'role' => 'pegawai',
            'email_verified_at' => now(),
        ]);
    }

    private function buatEmployee(User $user): Employee
    {
        $this->line('2. Membuat data pegawai...');

        return Employee::create([
            'user_id' => $user->id,
            'nik' => 'DEMO' . now()->format('Ymd') . '001',
            'nip' => '2024.08.001',
            'place_of_birth' => 'Jakarta',
            'date_of_birth' => '1995-06-15',
            'gender' => 'L',
            'address' => 'Jl. Merdeka No. 123, Jakarta Pusat',
            'phone' => '081234567890',
            'religion' => 'Islam',
            'marital_status' => 'K1',
            'nama_pasangan' => 'Siti Demo',
            'pendidikan' => 'S1',
            'jurusan' => 'Akuntansi',
            'grade' => 'III',
            'employment_status' => 'TETAP',
            'status_pegawai' => 'TETAP',
            'status_kerja' => 'TETAP',
            'position' => 'Staff Keuangan',
            'department' => 'Keuangan',
            'join_date' => '2020-01-01',
            'tanggal_tetap' => '2022-01-01',
            'bank_name' => 'BCA',
            'bank_account' => '0123456789',
            'bpjs_kesehatan' => '0001122334455',
            'bpjs_ketenagakerjaan' => '0005544332211',
            'npwp' => '12.345.678.9-012.345',
            'ptkp_status' => 'K/1',
            'is_active' => true,
            'saldo_limit_qardhul' => 5000000,
            'gaji_pokok' => 5000000,
            'tunjangan_jabatan' => 1000000,
            'tunjangan_tetap' => 500000,
        ]);
    }

    private function buatSalaryGroup(Employee $employee, string $periode): SalaryGroup
    {
        $this->line('3. Membuat komponen gaji (salary group)...');

        $gajiPokok = 5000000;
        $tunjFungsional = 1000000;
        $tunjKomunikasi = 300000;
        $tunjStruktural = 500000;
        $tunjJobdesc = 500000;
        $tunjKendaraan = 500000;
        $tunjPendidikan = 300000;
        $tunjMasakerja = 400000;
        $tunjInsentif = 500000;
        $tunjMakan = 22 * 25000;
        $tunjPph = 200000;
        $tunjJamsostek = 300000;

        $totalBruto = $gajiPokok + $tunjFungsional + $tunjKomunikasi + $tunjStruktural
            + $tunjJobdesc + $tunjKendaraan + $tunjPendidikan + $tunjMasakerja
            + $tunjInsentif + $tunjMakan + $tunjPph + $tunjJamsostek;

        $potAngsuran = 200000;
        $potPph = 100000;
        $potBpjs = 200000;
        $bpjsPegawai = 100000;

        $totalPotongan = $potAngsuran + $potPph + $potBpjs + $bpjsPegawai;

        return SalaryGroup::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'gaji_pokok' => $gajiPokok,
            'tunj_fungsional' => $tunjFungsional,
            'tunj_komunikasi' => $tunjKomunikasi,
            'tunj_struktural' => $tunjStruktural,
            'tunj_jobdesc' => $tunjJobdesc,
            'tunj_kendaraan' => $tunjKendaraan,
            'tunj_pendidikan' => $tunjPendidikan,
            'tunj_masakerja' => $tunjMasakerja,
            'tunj_insentif' => $tunjInsentif,
            'tunj_makan' => $tunjMakan,
            'tunj_pph' => $tunjPph,
            'tunj_jamsostek' => $tunjJamsostek,
            'total_bruto' => $totalBruto,
            'pot_angsuran' => $potAngsuran,
            'pot_pph' => $potPph,
            'pot_bpjs' => $potBpjs,
            'bpjs_pegawai' => $bpjsPegawai,
            'total_potongan' => $totalPotongan,
            'take_home_pay' => $totalBruto - $totalPotongan,
            'status' => 'draft',
        ]);
    }

    private function buatPPH21(Employee $employee, SalaryGroup $sg, string $periode, PayrollService $payrollService): PPH21Calculation
    {
        $this->line('4. Menghitung PPh 21 (Pajak Penghasilan)...');

        $result = $payrollService->calculatePPH21(
            gajiBruto: (float) $sg->total_bruto,
            tunjJabatan: (float) $sg->tunj_fungsional,
            tunjMakan: (float) $sg->tunj_makan,
            tunjJhtPerusahaan: (float) ($sg->gaji_pokok * 0.037),
            tunjPph: (float) $sg->tunj_pph,
            premiAsuransi: 0,
            thr: 0,
            iuranPensiunJht: (float) ($sg->gaji_pokok * 0.02),
            ptkpStatus: $employee->ptkp_status ?? 'K/1',
            jumlahAnak: 1,
        );

        return PPH21Calculation::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'metode' => 'progressive',
            'gaji_bruto' => $sg->total_bruto,
            'tunj_jabatan' => $sg->tunj_fungsional,
            'tunj_makan' => $sg->tunj_makan,
            'tunj_jht_perusahaan' => round($sg->gaji_pokok * 0.037, 2),
            'tunj_pph' => $sg->tunj_pph,
            'premi_asuransi' => 0,
            'thr' => 0,
            'iuran_pensiun_jht' => round($sg->gaji_pokok * 0.02, 2),
            'ptkp_status' => $employee->ptkp_status ?? 'K/1',
            'jumlah_anak' => 1,
            ...$result,
        ]);
    }

    private function buatBPJS(Employee $employee, SalaryGroup $sg, string $periode): BpjsCalculation
    {
        $this->line('5. Menghitung BPJS...');

        return BpjsCalculation::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'upah_sebulan' => $sg->gaji_pokok,
            'jht_perusahaan' => round($sg->gaji_pokok * 0.037, 2),
            'jkk_jkm_perusahaan' => round($sg->gaji_pokok * 0.0054, 2),
            'jp_perusahaan' => round($sg->gaji_pokok * 0.02, 2),
            'jpk_perusahaan' => round($sg->gaji_pokok * 0.05, 2),
            'jp_pegawai' => round($sg->gaji_pokok * 0.01, 2),
            'jht_pegawai' => round($sg->gaji_pokok * 0.02, 2),
            'total_tunjangan' => round($sg->gaji_pokok * 0.1324, 2),
            'total_iuran' => round($sg->gaji_pokok * 0.03, 2),
        ]);
    }

    private function buatAttendances(Employee $employee, string $periode): void
    {
        $this->line('6. Membuat data absensi...');

        $yearMonth = Carbon::createFromFormat('Y-m', $periode);
        $daysInMonth = $yearMonth->daysInMonth;

        for ($day = 1; $day <= $daysInMonth; $day++) {
            $date = $yearMonth->copy()->day($day);

            if ($date->isWeekend()) {
                continue;
            }

            $hadir = ($day % 7 !== 0);
            $status = $hadir ? 'hadir' : 'sakit';

            $data = [
                'employee_id' => $employee->id,
                'tanggal' => $date->format('Y-m-d'),
                'status' => $status,
                'is_meal_allowance' => $hadir,
                'meal_allowance_amount' => $hadir ? 25000 : 0,
                'transport_allowance' => $hadir ? 15000 : 0,
            ];

            if ($hadir) {
                $data['check_in'] = '07:30';
                $data['check_out'] = '17:00';
            }

            Attendance::create($data);
        }
    }

    private function buatMonthlyAttendance(Employee $employee, string $periode): void
    {
        $this->line('7. Membuat rekap absensi bulanan...');

        $hadir = 22;
        $sakit = 2;

        MonthlyAttendance::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'hadir' => $hadir,
            'sakit' => $sakit,
            'izin' => 0,
            'alpha' => 0,
            'cuti' => 0,
            'jam_lembur' => 10,
            'keterangan' => 'Hadir ' . $hadir . ' hari, Sakit ' . $sakit . ' hari',
            'jumlah_hadir' => $hadir,
            'jumlah_sakit' => $sakit,
            'jumlah_lembur' => 0,
            'tunj_per_hari' => 50000,
            'total_diterima' => $hadir * 50000,
        ]);
    }

    private function buatIncentive(Employee $employee, string $periode): Incentive
    {
        $this->line('8. Membuat insentif...');

        $nominalDepo = 25000000;
        $rate = 2.5;

        return Incentive::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'total_deposito' => $nominalDepo,
            'insentif_diterima' => round($nominalDepo * $rate / 100, 2),
            'nama_nasabah' => 'Nasabah Demo',
            'nominal_depo' => $nominalDepo,
            'persentase_rate' => $rate,
            'tenor' => '12 Bulan',
            'kelompok' => 'Staff',
            'supervisor' => 'PE Manager Operational',
            'status' => 'pending',
            'keterangan' => 'Deposito demo pegawai',
        ]);
    }

    private function buatOvertime(Employee $employee, string $periode): Overtime
    {
        $this->line('9. Membuat data lembur...');

        $gajiDiterima = 5000000;
        $upahPerjam = round($gajiDiterima / 173, 2);
        $totalJam = 10;

        return Overtime::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'gaji_diterima' => $gajiDiterima,
            'upah_perjam' => $upahPerjam,
            'total_jam_lembur' => $totalJam,
            'lembur_uu_jam1' => round($upahPerjam * 1.5, 2),
            'lembur_uu_selanjutnya' => round($upahPerjam * 2 * ($totalJam - 1), 2),
            'total_lembur_uu' => round(($upahPerjam * 1.5) + ($upahPerjam * 2 * ($totalJam - 1)), 2),
            'lembur_hari_kerja_8jam' => min($totalJam, 8),
            'lembur_hari_kerja_9jam' => $totalJam > 8 ? 1 : 0,
            'lembur_hari_kerja_10_12jam' => max(0, $totalJam - 9),
            'lembur_luar_hari_kerja' => 0,
            'total_lembur_perusahaan' => round($upahPerjam * $totalJam, 2),
            'bonus_makan' => $totalJam >= 3,
            'bonus_makan_amount' => $totalJam >= 3 ? 50000 : 0,
        ]);
    }

    private function buatLoan(Employee $employee): Loan
    {
        $this->line('10. Membuat pinjaman...');

        return Loan::create([
            'employee_id' => $employee->id,
            'jenis_pinjaman' => 'qardhul_hasan',
            'total_pinjaman' => 2000000,
            'angsuran_perbulan' => 200000,
            'tenor' => 10,
            'sisa_angsuran' => 10,
            'status' => 'active',
            'keperluan' => 'Biaya pendidikan',
            'saldo_limit' => $employee->saldo_limit_qardhul,
        ]);
    }

    private function buatPayroll(Employee $employee, SalaryGroup $sg, PPH21Calculation $pph21, BpjsCalculation $bpjs, Incentive $incentive, Overtime $overtime, Loan $loan, string $periode): Payroll
    {
        $this->line('11. Generate payroll / slip gaji...');

        $totalTunjanganMakan = Attendance::where('employee_id', $employee->id)
            ->where('tanggal', 'like', $periode . '%')
            ->sum('meal_allowance_amount');

        $totalTransport = Attendance::where('employee_id', $employee->id)
            ->where('tanggal', 'like', $periode . '%')
            ->sum('transport_allowance');

        $angsuranQardhul = $loan->angsuran_perbulan;

        $detailTunjangan = [
            'fungsional' => $sg->tunj_fungsional,
            'komunikasi' => $sg->tunj_komunikasi,
            'struktural' => $sg->tunj_struktural,
            'jobdesc' => $sg->tunj_jobdesc,
            'kendaraan' => $sg->tunj_kendaraan,
            'pendidikan' => $sg->tunj_pendidikan,
            'masakerja' => $sg->tunj_masakerja,
            'insentif' => $sg->tunj_insentif,
            'makan' => $sg->tunj_makan,
            'pph' => $sg->tunj_pph,
            'jamsostek' => $sg->tunj_jamsostek,
        ];

        $detailPendapatan = [
            'gaji_pokok' => $sg->gaji_pokok,
            ...$detailTunjangan,
            'total_bruto' => $sg->total_bruto,
            'tunj_makan_absensi' => $totalTunjanganMakan,
            'transport_absensi' => $totalTransport,
            'insentif_depo' => $incentive->insentif_diterima,
            'lembur' => $overtime->total_lembur_uu + $overtime->bonus_makan_amount,
        ];

        $detailPotongan = [
            'pot_angsuran' => $sg->pot_angsuran,
            'pot_pph' => $sg->pot_pph,
            'pot_bpjs' => $sg->pot_bpjs,
            'bpjs_pegawai' => $sg->bpjs_pegawai,
            'pph_perbulan' => $pph21->pph_perbulan,
            'pph_lapisan_1' => $pph21->pph_lapisan_1,
            'pph_lapisan_2' => $pph21->pph_lapisan_2,
            'pph_lapisan_3' => $pph21->pph_lapisan_3,
            'pph_lapisan_4' => $pph21->pph_lapisan_4,
            'total_pph_terutang' => $pph21->total_pph_terutang,
            'angsuran_pinjaman' => $angsuranQardhul,
            'angsuran_reguler' => 0,
            'angsuran_qardhul' => $angsuranQardhul,
            'total_potongan' => $sg->total_potongan,
            'jht_pegawai' => $bpjs->jht_pegawai,
            'jp_pegawai' => $bpjs->jp_pegawai,
            'bpjs_perusahaan' => [
                'jht' => $bpjs->jht_perusahaan,
                'jkk_jkm' => $bpjs->jkk_jkm_perusahaan,
                'jp' => $bpjs->jp_perusahaan,
                'jpk' => $bpjs->jpk_perusahaan,
            ],
        ];

        $totalPendapatan = $detailPendapatan['total_bruto']
            + $detailPendapatan['tunj_makan_absensi']
            + $detailPendapatan['transport_absensi']
            + $detailPendapatan['insentif_depo']
            + $detailPendapatan['lembur'];

        $totalPotongan = $detailPotongan['total_potongan']
            + $detailPotongan['pph_perbulan']
            + $detailPotongan['angsuran_pinjaman'];

        return Payroll::create([
            'employee_id' => $employee->id,
            'periode' => $periode,
            'detail_pendapatan' => $detailPendapatan,
            'detail_potongan' => $detailPotongan,
            'total_pendapatan' => round($totalPendapatan, 2),
            'total_potongan' => round($totalPotongan, 2),
            'gaji_bersih' => round($totalPendapatan - $totalPotongan, 2),
            'status' => 'draft',
            'uuid' => (string) Str::uuid(),
        ]);
    }

    private function hapusDemo(): void
    {
        $user = User::where('email', self::DEMO_EMAIL)->first();
        if (!$user) {
            $this->warn('Tidak ada demo pegawai untuk dihapus.');

            return;
        }

        $employee = Employee::where('user_id', $user->id)->first();

        if ($employee) {
            Payroll::where('employee_id', $employee->id)->delete();
            Loan::where('employee_id', $employee->id)->delete();
            Overtime::where('employee_id', $employee->id)->delete();
            Incentive::where('employee_id', $employee->id)->delete();
            MonthlyAttendance::where('employee_id', $employee->id)->delete();
            Attendance::where('employee_id', $employee->id)->delete();
            BpjsCalculation::where('employee_id', $employee->id)->delete();
            PPH21Calculation::where('employee_id', $employee->id)->delete();
            SalaryGroup::where('employee_id', $employee->id)->delete();
            $employee->delete();
        }

        $user->delete();

        $this->info('Demo pegawai dan semua data terkait berhasil dihapus.');
    }

    private function tampilkanRingkasan(User $user, Employee $employee, SalaryGroup $sg, PPH21Calculation $pph21, BpjsCalculation $bpjs, Incentive $incentive, Overtime $overtime, Loan $loan, Payroll $payroll): void
    {
        $this->table(
            ['Komponen', 'Nilai'],
            [
                ['Nama', $user->name],
                ['NIK', $employee->nik],
                ['Jabatan', $employee->position],
                ['Dept', $employee->department],
                ['Status', $employee->employment_status],
                ['PTKP', $employee->ptkp_status],
                ['Gaji Pokok', 'Rp ' . number_format($sg->gaji_pokok, 0, ',', '.')],
                ['Total Bruto', 'Rp ' . number_format($sg->total_bruto, 0, ',', '.')],
                ['Potongan', 'Rp ' . number_format($sg->total_potongan, 0, ',', '.')],
                ['PPh 21/bln', 'Rp ' . number_format($pph21->pph_perbulan, 0, ',', '.')],
                ['BPJS Pegawai', 'Rp ' . number_format($bpjs->jht_pegawai + $bpjs->jp_pegawai, 0, ',', '.')],
                ['Insentif', 'Rp ' . number_format($incentive->insentif_diterima, 0, ',', '.')],
                ['Lembur', 'Rp ' . number_format($overtime->total_lembur_uu + $overtime->bonus_makan_amount, 0, ',', '.')],
                ['Pinjaman/bln', 'Rp ' . number_format($loan->angsuran_perbulan, 0, ',', '.')],
                ['Total Pendapatan', 'Rp ' . number_format($payroll->total_pendapatan, 0, ',', '.')],
                ['Total Potongan', 'Rp ' . number_format($payroll->total_potongan, 0, ',', '.')],
                ['Gaji Bersih', 'Rp ' . number_format($payroll->gaji_bersih, 0, ',', '.')],
                ['Status Payroll', strtoupper($payroll->status)],
            ]
        );
    }

    private function tampilkanInfo(): void
    {
        $user = User::where('email', self::DEMO_EMAIL)->first();
        $employee = Employee::where('user_id', $user->id)->first();

        $this->table(
            ['Info', 'Detail'],
            [
                ['Email', self::DEMO_EMAIL],
                ['Password', 'password'],
                ['Role', 'pegawai'],
                ['NIK', $employee->nik],
                ['Nama', $user->name],
            ]
        );
    }

    private function tampilkanLoginInfo(): void
    {
        $this->info("\n── Login Demo ──");
        $this->table(
            ['Aplikasi', 'Email', 'Password', 'Role'],
            [
                ['Web/Mobile', self::DEMO_EMAIL, 'password', 'pegawai (lihat slip sendiri)'],
            ]
        );
        $this->line('Akses payroll -> menu Pay Slip -> pilih periode untuk lihat slip gaji.');
    }
}
