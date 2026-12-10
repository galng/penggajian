<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OvertimeSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'label',
        'divisor_upah_per_jam',
        'uu_jam1_multiplier',
        'uu_selanjutnya_multiplier',
        'peraturan_jam1_multiplier',
        'bonus_makan',
        'bonus_makan_min_jam',
        'hari_kerja_8jam_multiplier',
        'hari_kerja_9jam_multiplier',
        'hari_kerja_10_12jam_multiplier',
        'luar_hari_kerja_3jam_multiplier',
        'luar_hari_kerja_max_jam',
        'is_active',
        'approval_status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'divisor_upah_per_jam' => 'decimal:2',
            'uu_jam1_multiplier' => 'decimal:2',
            'uu_selanjutnya_multiplier' => 'decimal:2',
            'peraturan_jam1_multiplier' => 'decimal:2',
            'bonus_makan' => 'decimal:2',
            'bonus_makan_min_jam' => 'decimal:2',
            'hari_kerja_8jam_multiplier' => 'decimal:2',
            'hari_kerja_9jam_multiplier' => 'decimal:2',
            'hari_kerja_10_12jam_multiplier' => 'decimal:2',
            'luar_hari_kerja_3jam_multiplier' => 'decimal:2',
            'luar_hari_kerja_max_jam' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(OvertimeAuditLog::class, 'overtime_setting_id');
    }

    public function pendingApprovals(): HasMany
    {
        return $this->hasMany(OvertimeSettingApproval::class, 'overtime_setting_id')
            ->where('status', 'pending')
            ->latest();
    }

    public function allApprovals(): HasMany
    {
        return $this->hasMany(OvertimeSettingApproval::class, 'overtime_setting_id')
            ->latest();
    }
}
