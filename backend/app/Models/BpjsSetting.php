<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BpjsSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'component',
        'company_rate',
        'employee_rate',
        'dasar_perhitungan',
        'formula',
        'max_wage',
        'rounding_method',
        'fixed_component',
        'komponen_gaji',
        'is_active',
        'created_by',
        'approval_status',
    ];

    protected function casts(): array
    {
        return [
            'company_rate' => 'decimal:2',
            'employee_rate' => 'decimal:2',
            'max_wage' => 'decimal:2',
            'fixed_component' => 'decimal:2',
            'komponen_gaji' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(BpjsAuditLog::class, 'bpjs_setting_id');
    }

    public function pendingApprovals(): HasMany
    {
        return $this->hasMany(BpjsSettingApproval::class, 'bpjs_setting_id')
            ->where('status', 'pending')
            ->latest();
    }

    public function allApprovals(): HasMany
    {
        return $this->hasMany(BpjsSettingApproval::class, 'bpjs_setting_id')
            ->latest();
    }
}
