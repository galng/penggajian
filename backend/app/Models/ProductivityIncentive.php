<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductivityIncentive extends Model
{
    /** @use HasFactory<\Database\Factories\ProductivityIncentiveFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'nama_nasabah',
        'plafond',
        'fund_adm',
        'pend_adm',
        'persentase_rate',
        'nilai_insentif',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
        'keterangan',
    ];

    protected function casts(): array
    {
        return [
            'plafond' => 'decimal:2',
            'fund_adm' => 'decimal:2',
            'pend_adm' => 'decimal:2',
            'persentase_rate' => 'decimal:2',
            'nilai_insentif' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
