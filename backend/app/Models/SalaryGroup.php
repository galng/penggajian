<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalaryGroup extends Model
{
    /** @use HasFactory<\Database\Factories\SalaryGroupFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'gaji_pokok',
        'tunj_fungsional',
        'tunj_komunikasi',
        'tunj_struktural',
        'tunj_jobdesc',
        'tunj_kendaraan',
        'tunj_pendidikan',
        'tunj_masakerja',
        'tunj_insentif',
        'tunj_makan',
        'tunj_pph',
        'tunj_jamsostek',
        'total_bruto',
        'pot_angsuran',
        'pot_pph',
        'pot_bpjs',
        'bpjs_pegawai',
        'total_potongan',
        'take_home_pay',
        'status',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'gaji_pokok' => 'decimal:2',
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
            'total_bruto' => 'decimal:2',
            'pot_angsuran' => 'decimal:2',
            'pot_pph' => 'decimal:2',
            'pot_bpjs' => 'decimal:2',
            'bpjs_pegawai' => 'decimal:2',
            'total_potongan' => 'decimal:2',
            'take_home_pay' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
