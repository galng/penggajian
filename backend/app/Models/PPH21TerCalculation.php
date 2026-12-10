<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PPH21TerCalculation extends Model
{
    use HasFactory;

    protected $table = 'pph21_ter_calculations';

    protected $fillable = [
        'employee_id',
        'periode',
        'metode',
        'kategori_ter',
        'gaji_bruto',
        'tarif_efektif',
        'pph_ter',
        'total_ter_jan_to_nov',
        'pph_progresif_setahun',
        'pph_desember',
        'total_pph_setahun',
        'biaya_jabatan',
        'iuran_pensiun',
        'penghasilan_netto_setahun',
        'ptkp',
        'pkp',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'gaji_bruto' => 'decimal:2',
            'tarif_efektif' => 'decimal:4',
            'pph_ter' => 'decimal:2',
            'total_ter_jan_to_nov' => 'decimal:2',
            'pph_progresif_setahun' => 'decimal:2',
            'pph_desember' => 'decimal:2',
            'total_pph_setahun' => 'decimal:2',
            'biaya_jabatan' => 'decimal:2',
            'iuran_pensiun' => 'decimal:2',
            'penghasilan_netto_setahun' => 'decimal:2',
            'ptkp' => 'decimal:2',
            'pkp' => 'decimal:2',
            'verified_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
