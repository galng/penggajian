<?php

namespace App\Services;

use App\Models\Payroll;
use Illuminate\Validation\ValidationException;

class PeriodLockService
{
    /**
     * Periode berjalan dalam format YYYY-MM (berbasis server timezone).
     */
    public static function currentPeriode(): string
    {
        return now()->format('Y-m');
    }

    /**
     * Periode terkunci = periode masa lalu yang sudah memiliki data payroll
     * final (verified/approved/paid). Data periode terkunci tidak boleh
     * dihitung ulang/ditulis ulang agar tetap konsisten dengan settingan
     * yang berlaku pada saat itu. Periode berjalan/mendatang dan periode
     * lampau yang masih draft tetap boleh diproses.
     */
    public static function isLocked(string $periode): bool
    {
        if ($periode >= self::currentPeriode()) {
            return false;
        }

        return Payroll::where('periode', $periode)
            ->whereIn('status', ['verified', 'approved', 'paid'])
            ->exists();
    }

    /**
     * Lemparkan ValidationException (422) jika periode diblokir.
     */
    public static function guard(string $periode, string $modul = 'Data'): void
    {
        if (self::isLocked($periode)) {
            throw ValidationException::withMessages([
                'periode' => "Periode {$periode} terkunci karena data payroll periode tersebut sudah diverifikasi/disetujui/dibayar. {$modul} pada periode terkunci tidak dapat diubah/dihitung ulang agar data tetap menggunakan settingan lama yang berlaku saat itu.",
            ]);
        }
    }
}