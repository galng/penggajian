<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalaryTierHistory extends Model
{
    protected $fillable = [
        'salary_tier_id', 'user_id', 'action', 'change_summary',
        'old_values', 'new_values', 'version', 'status',
        'approved_by', 'approved_at', 'rejection_reason',
    ];

    protected function casts(): array
    {
        return [
            'old_values' => 'array',
            'new_values' => 'array',
            'approved_at' => 'datetime',
        ];
    }

    public function salaryTier(): BelongsTo
    {
        return $this->belongsTo(SalaryTier::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
