<?php

namespace App\Services;

class PayrollService
{
    public function calculatePPH21(
        float $gajiBruto,
        float $tunjJabatan,
        float $tunjMakan,
        float $tunjJhtPerusahaan,
        float $tunjPph,
        float $premiAsuransi,
        float $thr,
        float $iuranPensiunJht,
        string $ptkpStatus,
        int $jumlahAnak,
        array $extraIuran = []
    ): array {
        $total1 = $gajiBruto + $tunjJabatan + $tunjMakan + $tunjJhtPerusahaan + $tunjPph + $premiAsuransi;
        $total2 = $total1 * 12 + $thr;

        $maxBiayaJabatanTahun = 6000000;
        $biayaJabatanBulan = min(500000, 0.05 * $total1);
        $biayaJabatanRutin = min($maxBiayaJabatanTahun, $biayaJabatanBulan * 12);
        $sisaLimit = max(0, $maxBiayaJabatanTahun - $biayaJabatanRutin);
        $biayaJabatanThr = min($sisaLimit, 0.05 * $thr);
        $biayaJabatanSetahun = $biayaJabatanRutin + $biayaJabatanThr;

        $iuranJhtPegawai = (float) ($extraIuran['iuran_jht_pegawai'] ?? 0);
        $iuranJpPegawai = (float) ($extraIuran['iuran_jp_pegawai'] ?? 0);
        $iuranPensiun = (float) ($extraIuran['iuran_pensiun'] ?? 0);
        $totalIuranBulan = $iuranPensiunJht + $iuranJhtPegawai + $iuranJpPegawai + $iuranPensiun;
        $iuranSetahun = $totalIuranBulan * 12;
        $total3 = $biayaJabatanSetahun + $iuranSetahun;

        $penghasilanNettoSetahun = $total2 - $total3;
        $ptkp = $this->getPTKP($ptkpStatus, $jumlahAnak);
        $pkpSebelum = max(0, $penghasilanNettoSetahun - $ptkp);
        $pkp = floor($pkpSebelum / 1000) * 1000;

        $layers = $this->calculateProgressivePPH($pkp);
        $lapisanDetail = $this->getLapisanDetail($pkp);

        return [
            'total_1' => round($total1, 2),
            'total_2' => round($total2, 2),
            'biaya_jabatan' => round($biayaJabatanSetahun, 2),
            'biaya_jabatan_rutin' => round($biayaJabatanRutin, 2),
            'biaya_jabatan_thr' => round($biayaJabatanThr, 2),
            'iuran_pensiun_jht' => round($iuranPensiunJht, 2),
            'iuran_jht_pegawai' => round($iuranJhtPegawai, 2),
            'iuran_jp_pegawai' => round($iuranJpPegawai, 2),
            'iuran_pensiun' => round($iuranPensiun, 2),
            'total_3' => round($total3, 2),
            'penghasilan_netto_bulan' => $total1 > 0 ? round($penghasilanNettoSetahun / 12, 2) : 0,
            'penghasilan_netto_setahun' => round($penghasilanNettoSetahun, 2),
            'ptkp' => $ptkp,
            'pkp' => round($pkp, 2),
            'pkp_sebelum_pembulatan' => round($pkpSebelum, 2),
            'lapisan_pph' => $lapisanDetail,
            'pph_lapisan_1' => $layers['lapisan_1'],
            'pph_lapisan_2' => $layers['lapisan_2'],
            'pph_lapisan_3' => $layers['lapisan_3'],
            'pph_lapisan_4' => $layers['lapisan_4'],
            'pph_lapisan_5' => $layers['lapisan_5'],
            'total_pph_terutang' => round($layers['total'], 2),
            'pph_perbulan' => round($layers['total'] / 12, 2),
        ];
    }

    public function getLapisanDetail(float $pkp): array
    {
        $brackets = [
            ['min' => 0, 'max' => 60000000, 'rate' => 0.05, 'label' => '0 - 60 jt'],
            ['min' => 60000000, 'max' => 250000000, 'rate' => 0.15, 'label' => '60 jt - 250 jt'],
            ['min' => 250000000, 'max' => 500000000, 'rate' => 0.25, 'label' => '250 jt - 500 jt'],
            ['min' => 500000000, 'max' => 5000000000, 'rate' => 0.30, 'label' => '500 jt - 5 M'],
            ['min' => 5000000000, 'max' => PHP_FLOAT_MAX, 'rate' => 0.35, 'label' => '> 5 M'],
        ];

        $result = [];
        $remaining = $pkp;

        foreach ($brackets as $i => $b) {
            if ($remaining <= 0) {
                $result[] = [
                    'lapisan' => $i + 1,
                    'rentang' => $b['label'],
                    'tarif' => ($b['rate'] * 100) . '%',
                    'dpp' => 0,
                    'pph' => 0,
                    'status' => 'unused',
                ];
                continue;
            }
            $bracketSize = $b['max'] - $b['min'];
            $dpp = min($remaining, $bracketSize);
            $pph = $dpp * $b['rate'];
            $remaining -= $dpp;
            $result[] = [
                'lapisan' => $i + 1,
                'rentang' => $b['label'],
                'tarif' => ($b['rate'] * 100) . '%',
                'dpp' => round($dpp, 2),
                'pph' => round($pph, 2),
                'status' => $dpp > 0 ? 'used' : 'unused',
            ];
        }

        return $result;
    }

    public function getPTKP(string $status, int $jumlahAnak): int
    {
        $rates = [
            'TK/0' => 54000000,
            'TK/1' => 58500000,
            'TK/2' => 63000000,
            'TK/3' => 67500000,
            'K/0' => 58500000,
            'K/1' => 63000000,
            'K/2' => 67500000,
            'K/3' => 72000000,
        ];

        $key = $status;
        if ($jumlahAnak > 0) {
            $key = str_contains($status, '/')
                ? explode('/', $status)[0] . '/' . min($jumlahAnak, 3)
                : $status . '/' . min($jumlahAnak, 3);
        }

        return $rates[$key] ?? 54000000;
    }

    public function calculateProgressivePPH(float $pkp): array
    {
        $layers = [
            ['limit' => 60000000, 'rate' => 0.05],
            ['limit' => 250000000, 'rate' => 0.15],
            ['limit' => 500000000, 'rate' => 0.25],
            ['limit' => 5000000000, 'rate' => 0.30],
        ];

        $lapisan = [0, 0, 0, 0, 0];
        $remaining = $pkp;
        $previousLimit = 0;

        foreach ($layers as $i => $layer) {
            if ($remaining <= 0) break;
            $bracket = min($remaining, $layer['limit'] - $previousLimit);
            $lapisan[$i] = $bracket * $layer['rate'];
            $remaining -= $bracket;
            $previousLimit = $layer['limit'];
        }

        if ($remaining > 0) {
            $lapisan[4] = $remaining * 0.35;
        }

        return [
            'lapisan_1' => round($lapisan[0], 2),
            'lapisan_2' => round($lapisan[1], 2),
            'lapisan_3' => round($lapisan[2], 2),
            'lapisan_4' => round($lapisan[3], 2),
            'lapisan_5' => round($lapisan[4], 2),
            'total' => round(array_sum($lapisan), 2),
        ];
    }
}
