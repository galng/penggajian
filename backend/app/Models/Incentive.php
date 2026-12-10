<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Incentive extends Model
{
    /** @use HasFactory<\Database\Factories\IncentiveFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'total_deposito',
        'insentif_diterima',
        'nama_nasabah',
        'nominal_depo',
        'persentase_rate',
        'tenor',
        'kelompok',
        'supervisor',
        'status',
        'keterangan',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'total_deposito' => 'decimal:2',
            'insentif_diterima' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
