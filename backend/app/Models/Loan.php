<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Loan extends Model
{
    /** @use HasFactory<\Database\Factories\LoanFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'jenis_pinjaman',
        'total_pinjaman',
        'angsuran_perbulan',
        'total_terbayar',
        'tenor',
        'sisa_angsuran',
        'status',
        'keterangan',
        'keperluan',
        'saldo_limit',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'total_pinjaman' => 'decimal:2',
            'angsuran_perbulan' => 'decimal:2',
            'total_terbayar' => 'decimal:2',
            'tenor' => 'integer',
            'sisa_angsuran' => 'integer',
            'saldo_limit' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
