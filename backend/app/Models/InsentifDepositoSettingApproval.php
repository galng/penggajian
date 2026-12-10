<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InsentifDepositoSettingApproval extends Model
{
    use HasFactory;

    protected $fillable = [
        'insentif_deposito_setting_id',
        'requested_by',
        'action',
        'field_changed',
        'old_value',
        'new_value',
        'alasan_perubahan',
        'status',
        'approved_by',
        'approved_at',
        'rejection_reason',
    ];

    protected function casts(): array
    {
        return [
            'approved_at' => 'datetime',
        ];
    }

    public function setting(): BelongsTo
    {
        return $this->belongsTo(InsentifDepositoSetting::class, 'insentif_deposito_setting_id');
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}