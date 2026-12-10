<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatGaji extends Model
{
    protected $table = 'riwayat_gaji';

    protected $fillable = [
        'employee_id',
        'gaji_pokok',
        'gaji_lama',
        'tunjangan_jabatan',
        'tunjangan_tetap',
        'tunj_fungsional',
        'tunj_struktural',
        'tunj_komunikasi',
        'tunj_jobdesc',
        'tunj_kendaraan',
        'tunj_pendidikan',
        'tunj_masakerja',
        'tunj_insentif',
        'tunj_makan',
        'tanggal_mulai',
        'tanggal_selesai',
        'sk_number',
        'notes',
        'alasan',
        'lampiran',
        'approved',
        'verified',
        'approved_by',
        'approved_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'gaji_pokok' => 'decimal:2',
            'gaji_lama' => 'decimal:2',
            'tunjangan_jabatan' => 'decimal:2',
            'tunjangan_tetap' => 'decimal:2',
            'tunj_fungsional' => 'decimal:2',
            'tunj_struktural' => 'decimal:2',
            'tunj_komunikasi' => 'decimal:2',
            'tunj_jobdesc' => 'decimal:2',
            'tunj_kendaraan' => 'decimal:2',
            'tunj_pendidikan' => 'decimal:2',
            'tunj_masakerja' => 'decimal:2',
            'tunj_insentif' => 'decimal:2',
            'tunj_makan' => 'decimal:2',
            'tanggal_mulai' => 'date',
            'tanggal_selesai' => 'date',
            'approved' => 'boolean',
            'verified' => 'boolean',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
