<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalaryTier extends Model
{
    protected $fillable = [
        'position_id', 'nama', 'grade_code', 'min_tahun', 'max_tahun',
        'gaji_pokok', 'min_gaji', 'max_gaji',
        'tunj_fungsional', 'tunj_komunikasi', 'tunj_struktural',
        'tunj_jobdesc', 'tunj_kendaraan', 'tunj_pendidikan', 'tunj_masakerja',
        'tunj_insentif', 'tunj_makan', 'tunj_pph', 'tunj_jamsostek',
        'pot_angsuran', 'pot_pph', 'pot_bpjs', 'bpjs_pegawai',
        'is_active', 'berlaku_mulai', 'berlaku_sampai', 'version',
    ];

    protected function casts(): array
    {
        return [
            'min_tahun' => 'integer',
            'max_tahun' => 'integer',
            'gaji_pokok' => 'decimal:2',
            'min_gaji' => 'decimal:2',
            'max_gaji' => 'decimal:2',
            'tunj_fungsional' => 'decimal:2',
            'tunj_komunikasi' => 'decimal:2',
            'tunj_struktural' => 'decimal:2',
            'tunj_jobdesc' => 'decimal:2',
            'tunj_kendaraan' => 'decimal:2',
            'tunj_pendidikan' => 'decimal:2',
            'tunj_masakerja' => 'decimal:2',
            'tunj_insentif' => 'decimal:2',
            'tunj_makan' => 'decimal:2',
            'tunj_pph' => 'decimal:2',
            'tunj_jamsostek' => 'decimal:2',
            'pot_angsuran' => 'decimal:2',
            'pot_pph' => 'decimal:2',
            'pot_bpjs' => 'decimal:2',
            'bpjs_pegawai' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function position(): BelongsTo
    {
        return $this->belongsTo(Position::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(SalaryTierHistory::class);
    }
}
