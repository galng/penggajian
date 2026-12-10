<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MonthlyAttendance extends Model
{
    /** @use HasFactory<\Database\Factories\MonthlyAttendanceFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'hadir',
        'sakit',
        'izin',
        'alpha',
        'cuti',
        'jam_lembur',
        'keterangan',
        'jumlah_hadir',
        'jumlah_sakit',
        'jumlah_cuti',
        'jumlah_dinas',
        'jumlah_terlambat',
        'jumlah_tidak_absen_sore',
        'jumlah_lembur',
        'tunj_per_hari',
        'total_diterima',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'jam_lembur' => 'decimal:1',
            'verified_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function getTotalHadirAttribute(): int
    {
        return $this->hadir + $this->sakit + $this->izin + $this->cuti;
    }

    public function getTotalMealAllowanceAttribute(): float
    {
        return (float) ($this->total_diterima ?? 0);
    }

    public function getTotalTransportAttribute(): float
    {
        $hadir = (int) ($this->jumlah_hadir ?? 0);
        $dinas = (int) ($this->jumlah_dinas ?? 0);
        $transport = (float) AbsensiInsentifSetting::values()['transport_per_hari'];
        return ($hadir + $dinas) * $transport;
    }
}
