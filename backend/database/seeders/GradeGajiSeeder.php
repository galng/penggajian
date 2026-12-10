<?php

namespace Database\Seeders;

use App\Models\Position;
use App\Models\SalaryTier;
use Illuminate\Database\Seeder;

class GradeGajiSeeder extends Seeder
{
    public function run(): void
    {
        $positions = [
            ['nama' => 'PE Kepatuhan', 'kategori' => 'eksekutif'],
            ['nama' => 'PE Manajemen Risiko', 'kategori' => 'eksekutif'],
            ['nama' => 'PE Manajer Marketing', 'kategori' => 'eksekutif'],
            ['nama' => 'PE Manajer Operasional', 'kategori' => 'eksekutif'],
            ['nama' => 'PE Audit Internal', 'kategori' => 'eksekutif'],
            ['nama' => 'PE SDI, Umum & Sekretariat', 'kategori' => 'eksekutif'],
            ['nama' => 'SDI, Umum & Sekretariat', 'kategori' => 'staff'],
            ['nama' => 'Kepala Cabang', 'kategori' => 'staff'],
            ['nama' => 'Kepala Kantor Kas', 'kategori' => 'staff'],
            ['nama' => 'Financing Analyst', 'kategori' => 'staff'],
            ['nama' => 'Financing Support', 'kategori' => 'staff'],
            ['nama' => 'Remedial Officer', 'kategori' => 'staff'],
            ['nama' => 'Funding Officer', 'kategori' => 'staff'],
            ['nama' => 'Sales Officer', 'kategori' => 'staff'],
            ['nama' => 'Accounting/Pelaporan', 'kategori' => 'staff'],
            ['nama' => 'Teknologi Informasi', 'kategori' => 'staff'],
            ['nama' => 'Teller', 'kategori' => 'staff'],
            ['nama' => 'Customer Service', 'kategori' => 'staff'],
            ['nama' => 'Pickup Service', 'kategori' => 'staff'],
            ['nama' => 'Petugas Gadai', 'kategori' => 'staff'],
            ['nama' => 'Security', 'kategori' => 'non_staff'],
            ['nama' => 'Driver', 'kategori' => 'non_staff'],
            ['nama' => 'Office Boy', 'kategori' => 'non_staff'],
            ['nama' => 'Pegawai Training Operasional', 'kategori' => 'training'],
            ['nama' => 'Pegawai Training Marketing', 'kategori' => 'training'],
        ];

        $createdPositions = [];
        foreach ($positions as $p) {
            $pos = Position::firstOrCreate(
                ['nama' => $p['nama']],
                ['gaji_pokok' => 0, 'is_active' => true]
            );
            $createdPositions[$p['nama']] = ['id' => $pos->id, 'kategori' => $p['kategori']];
        }

        $this->command->info('Created/verified ' . count($positions) . ' positions.');

        $gradeScale = [
            ['code' => 'A1', 'min_gaji' => 1200000, 'max_gaji' => 1500000],
            ['code' => 'A2', 'min_gaji' => 1501000, 'max_gaji' => 1800000],
            ['code' => 'A3', 'min_gaji' => 1801000, 'max_gaji' => 2100000],
            ['code' => 'A4', 'min_gaji' => 2101000, 'max_gaji' => 2400000],
            ['code' => 'B1', 'min_gaji' => 2401000, 'max_gaji' => 2800000],
            ['code' => 'B2', 'min_gaji' => 2801000, 'max_gaji' => 3200000],
            ['code' => 'B3', 'min_gaji' => 3201000, 'max_gaji' => 3600000],
            ['code' => 'B4', 'min_gaji' => 3601000, 'max_gaji' => 4000000],
            ['code' => 'C1', 'min_gaji' => 4001000, 'max_gaji' => 4500000],
            ['code' => 'C2', 'min_gaji' => 4501000, 'max_gaji' => 5000000],
            ['code' => 'C3', 'min_gaji' => 5001000, 'max_gaji' => 5500000],
            ['code' => 'C4', 'min_gaji' => 5501000, 'max_gaji' => 6000000],
            ['code' => 'D1', 'min_gaji' => 6001000, 'max_gaji' => 6500000],
            ['code' => 'D2', 'min_gaji' => 6501000, 'max_gaji' => 7000000],
            ['code' => 'D3', 'min_gaji' => 7001000, 'max_gaji' => 7500000],
            ['code' => 'D4', 'min_gaji' => 7501000, 'max_gaji' => 8000000],
        ];

        $posAllowances = [
            'PE Kepatuhan' => ['tunj_fungsional' => 900000, 'tunj_struktural' => 750000],
            'PE Manajemen Risiko' => ['tunj_fungsional' => 900000, 'tunj_struktural' => 750000],
            'PE Manajer Marketing' => ['tunj_fungsional' => 900000, 'tunj_struktural' => 750000],
            'PE Manajer Operasional' => ['tunj_fungsional' => 700000, 'tunj_struktural' => 750000],
            'PE Audit Internal' => ['tunj_fungsional' => 700000, 'tunj_struktural' => 750000],
            'PE SDI, Umum & Sekretariat' => ['tunj_fungsional' => 700000, 'tunj_struktural' => 750000],
            'Kepala Cabang' => ['tunj_fungsional' => 900000],
            'Kepala Kantor Kas' => ['tunj_struktural' => 600000],
            'Financing Analyst' => ['tunj_fungsional' => 300000, 'tunj_jobdesc' => 500000, 'tunj_kendaraan' => 250000],
            'Financing Support' => ['tunj_fungsional' => 300000, 'tunj_jobdesc' => 350000],
            'Remedial Officer' => ['tunj_jobdesc' => 500000, 'tunj_kendaraan' => 250000],
            'Funding Officer' => ['tunj_fungsional' => 300000],
            'Sales Officer' => ['tunj_fungsional' => 300000, 'tunj_kendaraan' => 250000],
            'Accounting/Pelaporan' => ['tunj_fungsional' => 300000, 'tunj_jobdesc' => 250000],
            'Teknologi Informasi' => ['tunj_fungsional' => 300000, 'tunj_jobdesc' => 250000],
            'Teller' => ['tunj_fungsional' => 300000, 'tunj_jobdesc' => 500000],
            'Customer Service' => ['tunj_fungsional' => 300000, 'tunj_jobdesc' => 250000],
            'Pickup Service' => ['tunj_jobdesc' => 250000],
            'Petugas Gadai' => ['tunj_jobdesc' => 250000],
            'Security' => [],
            'Driver' => [],
            'Office Boy' => [],
            'Pegawai Training Operasional' => [],
            'Pegawai Training Marketing' => [],
        ];

        $gradeAssignment = [
            'PE Kepatuhan' => ['D1', 'D2', 'D3', 'D4'],
            'PE Manajemen Risiko' => ['D1', 'D2', 'D3', 'D4'],
            'PE Manajer Marketing' => ['D1', 'D2', 'D3', 'D4'],
            'PE Manajer Operasional' => ['D1', 'D2', 'D3', 'D4'],
            'PE Audit Internal' => ['D1', 'D2', 'D3', 'D4'],
            'PE SDI, Umum & Sekretariat' => ['D1', 'D2', 'D3', 'D4'],
            'Kepala Cabang' => ['C1', 'C2', 'C3', 'C4'],
            'Kepala Kantor Kas' => ['B4', 'C1', 'C2', 'C3'],
            'Financing Analyst' => ['B2', 'B3', 'B4', 'C1'],
            'Financing Support' => ['B1', 'B2', 'B3', 'B4'],
            'Remedial Officer' => ['B2', 'B3', 'B4', 'C1'],
            'Funding Officer' => ['B1', 'B2', 'B3', 'B4'],
            'Sales Officer' => ['B1', 'B2', 'B3', 'B4'],
            'Accounting/Pelaporan' => ['B2', 'B3', 'B4', 'C1'],
            'Teknologi Informasi' => ['B2', 'B3', 'B4', 'C1'],
            'Teller' => ['B1', 'B2', 'B3', 'B4'],
            'Customer Service' => ['B1', 'B2', 'B3', 'B4'],
            'Pickup Service' => ['A4', 'B1', 'B2', 'B3'],
            'Petugas Gadai' => ['A4', 'B1', 'B2', 'B3'],
            'SDI, Umum & Sekretariat' => ['B1', 'B2', 'B3', 'B4'],
            'Security' => ['A1', 'A2', 'A3', 'A4'],
            'Driver' => ['A1', 'A2', 'A3', 'A4'],
            'Office Boy' => ['A1', 'A2', 'A3', 'A4'],
        ];

        $gradeMap = [];
        foreach ($gradeScale as $g) {
            $gradeMap[$g['code']] = $g;
        }

        $tenureRanges = [
            'A1' => [0, 2], 'A2' => [2, 4], 'A3' => [4, 6], 'A4' => [6, null],
            'B1' => [0, 2], 'B2' => [2, 4], 'B3' => [4, 6], 'B4' => [6, null],
            'C1' => [0, 2], 'C2' => [2, 4], 'C3' => [4, 6], 'C4' => [6, null],
            'D1' => [0, 2], 'D2' => [2, 4], 'D3' => [4, 6], 'D4' => [6, null],
        ];

        $tunjPendidikanMap = [
            'eksekutif' => 500000,
            'staff' => 300000,
            'non_staff' => 0,
            'training' => 0,
        ];

        $count = 0;
        foreach ($gradeAssignment as $posName => $gradeCodes) {
            $posInfo = $createdPositions[$posName] ?? null;
            if (!$posInfo) continue;
            $posId = $posInfo['id'];
            $kategori = $posInfo['kategori'];
            $allowances = $posAllowances[$posName] ?? [];

            foreach ($gradeCodes as $i => $gc) {
                $gData = $gradeMap[$gc] ?? null;
                if (!$gData) continue;
                $range = $tenureRanges[$gc];

                $existing = SalaryTier::where('position_id', $posId)
                    ->where('grade_code', $gc)
                    ->first();

                if (!$existing) {
                    $data = [
                        'position_id' => $posId,
                        'nama' => 'Grade ' . $gc,
                        'grade_code' => $gc,
                        'min_tahun' => $range[0],
                        'max_tahun' => $range[1],
                        'gaji_pokok' => $gData['min_gaji'],
                        'min_gaji' => $gData['min_gaji'],
                        'max_gaji' => $gData['max_gaji'],
                        'tunj_struktural' => $allowances['tunj_struktural'] ?? 0,
                        'tunj_fungsional' => $allowances['tunj_fungsional'] ?? 0,
                        'tunj_jobdesc' => $allowances['tunj_jobdesc'] ?? 0,
                        'tunj_kendaraan' => $allowances['tunj_kendaraan'] ?? 0,
                        'tunj_pendidikan' => $tunjPendidikanMap[$kategori] ?? 0,
                        'tunj_masakerja' => 0,
                        'tunj_komunikasi' => 0,
                        'tunj_insentif' => 0,
                        'tunj_makan' => 0,
                        'tunj_pph' => 0,
                        'tunj_jamsostek' => 0,
                        'is_active' => true,
                    ];

                    SalaryTier::create($data);
                    $count++;
                }
            }
        }

        $this->command->info("Created {$count} new salary tiers.");

        foreach ($posAllowances as $posName => $allow) {
            $posInfo = $createdPositions[$posName] ?? null;
            if (!$posInfo) continue;
            $pos = Position::find($posInfo['id']);
            if ($pos) {
                $pos->update($allow);
            }
        }

        $this->command->info('=== Grade Gaji Seeder Complete ===');
    }
}
