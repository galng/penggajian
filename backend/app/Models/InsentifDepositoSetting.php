<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InsentifDepositoSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'label',
        'rate_default',
        'rate_min',
        'rate_max',
        'pembagi_per_tahun',
        'catatan_laporan',
        'is_active',
        'approval_status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'rate_default' => 'decimal:2',
            'rate_min' => 'decimal:2',
            'rate_max' => 'decimal:2',
            'pembagi_per_tahun' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(InsentifDepositoAuditLog::class, 'insentif_deposito_setting_id');
    }

    public function pendingApprovals(): HasMany
    {
        return $this->hasMany(InsentifDepositoSettingApproval::class, 'insentif_deposito_setting_id')
            ->where('status', 'pending')
            ->latest();
    }

    public function allApprovals(): HasMany
    {
        return $this->hasMany(InsentifDepositoSettingApproval::class, 'insentif_deposito_setting_id')
            ->latest();
    }

    public static function values(): array
    {
        $setting = self::where('is_active', true)
            ->where('approval_status', 'approved')
            ->orderBy('id')
            ->first();

        return [
            'rate_default' => $setting ? (float) $setting->rate_default : 2,
            'rate_min' => $setting ? (float) $setting->rate_min : 0,
            'rate_max' => $setting ? (float) $setting->rate_max : 10,
            'pembagi_per_tahun' => $setting ? (float) $setting->pembagi_per_tahun : 12,
            'catatan_laporan' => $setting ? (string) $setting->catatan_laporan : '',
        ];
    }
}