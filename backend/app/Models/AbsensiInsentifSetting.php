<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AbsensiInsentifSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'label',
        'tunjangan_makan_per_hari',
        'transport_per_hari',
        'batas_terlambat',
        'potongan_tidak_absen_sore_persen',
        'rate_insentif_nasabah_baru',
        'rate_insentif_nasabah_lama',
        'is_active',
        'approval_status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'tunjangan_makan_per_hari' => 'decimal:2',
            'transport_per_hari' => 'decimal:2',
            'potongan_tidak_absen_sore_persen' => 'decimal:2',
            'rate_insentif_nasabah_baru' => 'decimal:2',
            'rate_insentif_nasabah_lama' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(AbsensiInsentifAuditLog::class, 'absensi_insentif_setting_id');
    }

    public function pendingApprovals(): HasMany
    {
        return $this->hasMany(AbsensiInsentifSettingApproval::class, 'absensi_insentif_setting_id')
            ->where('status', 'pending')
            ->latest();
    }

    public function allApprovals(): HasMany
    {
        return $this->hasMany(AbsensiInsentifSettingApproval::class, 'absensi_insentif_setting_id')
            ->latest();
    }

    public static function values(): array
    {
        $setting = self::where('is_active', true)
            ->where('approval_status', 'approved')
            ->orderBy('id')
            ->first();

        return [
            'tunjangan_makan_per_hari' => $setting ? (float) $setting->tunjangan_makan_per_hari : 50000,
            'transport_per_hari' => $setting ? (float) $setting->transport_per_hari : 25000,
            'batas_terlambat' => $setting ? (string) $setting->batas_terlambat : '08:30',
            'potongan_tidak_absen_sore_persen' => $setting ? (float) $setting->potongan_tidak_absen_sore_persen : 50,
            'rate_insentif_nasabah_baru' => $setting ? (float) $setting->rate_insentif_nasabah_baru : 2,
            'rate_insentif_nasabah_lama' => $setting ? (float) $setting->rate_insentif_nasabah_lama : 1,
        ];
    }
}
