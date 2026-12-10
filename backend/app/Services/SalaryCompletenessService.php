<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\BpjsCalculation;
use App\Models\Incentive;
use App\Models\Loan;
use App\Models\MonthlyAttendance;
use App\Models\Overtime;
use App\Models\PPH21Calculation;
use App\Models\SalaryGroup;
use App\Models\Thr;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Menyediakan aturan sistematis proses penggajian:
 *  1. Pegawai WAJIB punya data di menu Semua Gaji (Salary Group) per periode
 *     sebelum boleh diinput ke modul PPh21, BPJS, Absensi, Lembur, THR,
 *     Insentif Deposito, Insentif Tambahan.
 *  2. Modul WAJIB (PPh21, BPJS, Absensi+Insentif, Detail Lembur) harus terisi
 *     sebelum slip gaji boleh di-generate. THR / Insentif Deposito / Pinjaman
 *     hanya wajib bila memang berlaku/ada datanya.
 */
class SalaryCompletenessService
{
    /** Label modul wajib untuk pesan error/UI. */
    public const WAJIB_LABELS = [
        'pph21' => 'PPh 21',
        'bpjs' => 'BPJS',
        'absensi' => 'Absensi + Insentif',
        'lembur' => 'Detail Lembur',
    ];

    public const OPSIONAL_LABELS = [
        'thr' => 'THR',
        'insentif_deposito' => 'Insentif Deposito',
        'pinjaman' => 'Pinjaman',
    ];

    /**
     * Periksa kelengkapan untuk satu pegawai + periode (melakukan query).
     */
    public static function check(int $employeeId, string $periode): array
    {
        [$year, $month] = array_map('intval', explode('-', $periode));

        return self::build([
            'salary_group' => SalaryGroup::where('employee_id', $employeeId)->where('periode', $periode)->exists(),
            'pph21' => PPH21Calculation::where('employee_id', $employeeId)->where('periode', $periode)->first(),
            'bpjs' => BpjsCalculation::where('employee_id', $employeeId)->where('periode', $periode)->first(),
            'absensi_monthly' => MonthlyAttendance::where('employee_id', $employeeId)->where('periode', $periode)->first(),
            'absensi_harian' => Attendance::where('employee_id', $employeeId)
                ->whereYear('tanggal', $year)
                ->whereMonth('tanggal', $month)
                ->exists(),
            'lembur' => Overtime::where('employee_id', $employeeId)->where('periode', $periode)->get(),
            'thr' => Thr::where('employee_id', $employeeId)
                ->where('periode', $periode)
                ->where('status', '!=', 'dibatalkan')
                ->where('jumlah', '>', 0)
                ->first(),
            'insentif_deposito' => Incentive::where('employee_id', $employeeId)->where('periode', $periode)->get(),
            'pinjaman' => Loan::where('employee_id', $employeeId)->where('status', 'active')->exists(),
        ]);
    }

    /**
     * Susun status kelengkapan dari model-model yang sudah dimuat.
     *
     * @param array $m salary_group:bool, pph21:?Model, bpjs:?Model,
     *                 absensi_monthly:?Model, absensi_harian:bool,
     *                 lembur:Collection, thr:?Model, insentif_deposito:Collection,
     *                 pinjaman:bool
     */
    public static function build(array $m): array
    {
        $wajib = [
            'pph21' => self::status($m['pph21'] ?? null),
            'bpjs' => self::status($m['bpjs'] ?? null),
            'absensi' => self::absensiStatus($m['absensi_monthly'] ?? null, (bool) ($m['absensi_harian'] ?? false)),
            'lembur' => self::collectionStatus($m['lembur'] ?? collect()),
        ];

        $opsional = [
            'thr' => self::opsionalStatus($m['thr'] ?? null, 'verified_by'),
            'insentif_deposito' => self::opsionalStatus($m['insentif_deposito'] ?? collect(), 'approved_by'),
            'pinjaman' => self::opsionalStatus($m['pinjaman'] ?? false),
        ];

        $kurang = [];
        if (!(bool) ($m['salary_group'] ?? false)) {
            $kurang[] = 'Data Gaji (Semua Gaji)';
        }

        foreach (self::WAJIB_LABELS as $key => $label) {
            if (!($wajib[$key]['ada'] ?? false)) {
                $kurang[] = $label;
            }
        }

        foreach (self::OPSIONAL_LABELS as $key => $label) {
            $o = $opsional[$key] ?? [];
            if (($o['berlaku'] ?? false) && !($o['ada'] ?? false)) {
                $kurang[] = $label;
            }
        }

        $wajibTerisi = array_reduce($wajib, fn ($carry, $s) => $carry && ($s['ada'] ?? false), true);
        $opsionalTerisi = array_reduce($opsional, function ($carry, $s) {
            if (($s['berlaku'] ?? false) && !($s['ada'] ?? false)) {
                return false;
            }
            return $carry;
        }, true);

        $terisi = (bool) ($m['salary_group'] ?? false) && $wajibTerisi && $opsionalTerisi;

        $disetujui = array_reduce($wajib, function ($carry, $s) {
            if (($s['ada'] ?? false) && !($s['disetujui'] ?? false)) {
                return false;
            }
            return $carry;
        }, true);

        $disetujui = array_reduce($opsional, function ($carry, $s) {
            if (($s['ada'] ?? false) && !($s['disetujui'] ?? false)) {
                return false;
            }
            return $carry;
        }, $disetujui);

        return [
            'terisi' => $terisi,
            'disetujui' => $disetujui,
            'lengkap' => $terisi && $disetujui,
            'wajib' => $wajib,
            'opsional' => $opsional,
            'kurang' => array_values(array_unique($kurang)),
        ];
    }

    /**
     * Tolak permintaan bila pegawai belum terdaftar di menu Semua Gaji periode tsb.
     */
    public static function assertSalaryGroup(int $employeeId, string $periode, string $moduleLabel): void
    {
        $exists = SalaryGroup::where('employee_id', $employeeId)->where('periode', $periode)->exists();

        if (!$exists) {
            throw ValidationException::withMessages([
                'employee_id' => "Pegawai belum terdaftar di menu Semua Gaji periode {$periode}. Silakan input data gaji pokok/tunjangan dahulu di menu Semua Gaji, kemudian baru input {$moduleLabel}.",
            ]);
        }
    }

    /**
     * Tolak pembuatan pinjaman bila pegawai sama sekali belum terdaftar sebagai
     * peserta payroll (tidak punya data di menu Semua Gaji).
     */
    public static function assertPayrollParticipant(int $employeeId): void
    {
        $exists = SalaryGroup::where('employee_id', $employeeId)->exists();

        if (!$exists) {
            throw ValidationException::withMessages([
                'employee_id' => 'Pegawai belum terdaftar di menu Semua Gaji. Silakan input data gaji pokok/tunjangan dahulu sebelum membuat pinjaman.',
            ]);
        }
    }

    private static function status(?object $model, string $approvedAttr = 'approved_by'): array
    {
        $ada = !is_null($model);

        return [
            'ada' => $ada,
            'disetujui' => $ada && !empty($model->{$approvedAttr}),
        ];
    }

    private static function absensiStatus(?MonthlyAttendance $monthly, bool $harian): array
    {
        $ada = !is_null($monthly) || $harian;

        return [
            'ada' => $ada,
            // Absensi harian tidak punya workflow approval => dianggap sudah disetujui.
            'disetujui' => $ada ? ($monthly ? !empty($monthly->approved_by) : true) : false,
        ];
    }

    private static function collectionStatus(Collection $models, string $approvedAttr = 'approved_by'): array
    {
        $ada = $models->isNotEmpty();

        return [
            'ada' => $ada,
            'disetujui' => $ada && $models->every(fn ($m) => !empty($m->{$approvedAttr})),
        ];
    }

    /**
     * Status untuk modul opsional. Bila $value adalah Collection, cek semua baris;
     * bila bool/Model, cek kehadirannya.
     */
    private static function opsionalStatus($value, string $approvedAttr = 'approved_by'): array
    {
        if ($value instanceof Collection) {
            $berlaku = $value->isNotEmpty();
            return [
                'berlaku' => $berlaku,
                'ada' => $berlaku,
                'disetujui' => $berlaku && $value->every(fn ($m) => !empty($m->{$approvedAttr})),
            ];
        }

        if ($value instanceof \Illuminate\Database\Eloquent\Model) {
            $berlaku = true;
            return [
                'berlaku' => $berlaku,
                'ada' => true,
                'disetujui' => !empty($value->{$approvedAttr}),
            ];
        }

        // boolean (mis. pinjaman aktif): status active sudah = disetujui.
        $berlaku = (bool) $value;
        return [
            'berlaku' => $berlaku,
            'ada' => $berlaku,
            'disetujui' => $berlaku,
        ];
    }
}
