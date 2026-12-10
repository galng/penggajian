<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Overtime extends Model
{
    /** @use HasFactory<\Database\Factories\OvertimeFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'gaji_diterima',
        'upah_perjam',
        'total_jam_lembur',
        'lembur_uu_jam1',
        'lembur_uu_selanjutnya',
        'total_lembur_uu',
        'lembur_hari_kerja_8jam',
        'lembur_hari_kerja_9jam',
        'lembur_hari_kerja_10_12jam',
        'lembur_luar_hari_kerja',
        'total_lembur_perusahaan',
        'bonus_makan',
        'bonus_makan_amount',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'gaji_diterima' => 'decimal:2',
            'upah_perjam' => 'decimal:2',
            'lembur_uu_jam1' => 'decimal:2',
            'lembur_uu_selanjutnya' => 'decimal:2',
            'total_lembur_uu' => 'decimal:2',
            'lembur_hari_kerja_8jam' => 'decimal:2',
            'lembur_hari_kerja_9jam' => 'decimal:2',
            'lembur_hari_kerja_10_12jam' => 'decimal:2',
            'lembur_luar_hari_kerja' => 'decimal:2',
            'total_lembur_perusahaan' => 'decimal:2',
            'bonus_makan' => 'boolean',
            'bonus_makan_amount' => 'decimal:2',
            'total_jam_lembur' => 'decimal:1',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
