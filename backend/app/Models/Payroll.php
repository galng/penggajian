<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payroll extends Model
{
    /** @use HasFactory<\Database\Factories\PayrollFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'total_pendapatan',
        'total_potongan',
        'gaji_bersih',
        'detail_pendapatan',
        'detail_potongan',
        'status',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
        'paid_by',
        'paid_at',
        'uuid',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'total_pendapatan' => 'decimal:2',
            'total_potongan' => 'decimal:2',
            'gaji_bersih' => 'decimal:2',
            'detail_pendapatan' => 'array',
            'detail_potongan' => 'array',
            'verified_at' => 'datetime',
            'approved_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function approvalStages()
    {
        return $this->morphMany(ApprovalStage::class, 'approvable');
    }

    public function canVerify(): bool
    {
        return $this->status === 'draft';
    }

    public function canApprove(): bool
    {
        return $this->status === 'verified';
    }

    public function canPay(): bool
    {
        return $this->status === 'approved';
    }
}
