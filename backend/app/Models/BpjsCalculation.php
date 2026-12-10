<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BpjsCalculation extends Model
{
    /** @use HasFactory<\Database\Factories\BpjsCalculationFactory> */
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'periode',
        'upah_sebulan',
        'jht_perusahaan',
        'jkk_jkm_perusahaan',
        'jp_perusahaan',
        'jpk_perusahaan',
        'jp_pegawai',
        'jht_pegawai',
        'total_tunjangan',
        'total_iuran',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'upah_sebulan' => 'decimal:2',
            'jht_perusahaan' => 'decimal:2',
            'jkk_jkm_perusahaan' => 'decimal:2',
            'jp_perusahaan' => 'decimal:2',
            'jpk_perusahaan' => 'decimal:2',
            'jp_pegawai' => 'decimal:2',
            'jht_pegawai' => 'decimal:2',
            'total_tunjangan' => 'decimal:2',
            'total_iuran' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
