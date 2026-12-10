<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InsentifDepositoAuditLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'insentif_deposito_setting_id',
        'action',
        'field_changed',
        'old_value',
        'new_value',
        'changed_by',
    ];

    public function setting(): BelongsTo
    {
        return $this->belongsTo(InsentifDepositoSetting::class, 'insentif_deposito_setting_id');
    }

    public function changer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}