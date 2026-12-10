<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PPH21Calculation extends Model
{
    /** @use HasFactory<\Database\Factories\PPH21CalculationFactory> */
    use HasFactory;

    protected $table = 'pph21_calculations';

    protected $fillable = [
        'employee_id',
        'periode',
        'metode',
        'sumber_data',
        'gaji_bruto',
        'tunj_jabatan',
        'tunj_makan',
        'tunj_jht_perusahaan',
        'tunj_pph',
        'premi_asuransi',
        'total_1',
        'thr',
        'thr_id',
        'total_2',
        'biaya_jabatan',
        'biaya_jabatan_rutin',
        'biaya_jabatan_thr',
        'iuran_pensiun_jht',
        'iuran_jht_pegawai',
        'iuran_jp_pegawai',
        'iuran_jp_perusahaan',
        'iuran_pensiun',
        'total_3',
        'penghasilan_netto_bulan',
        'penghasilan_netto_setahun',
        'ptkp',
        'ptkp_status',
        'jumlah_anak',
        'pkp',
        'pkp_sebelum_pembulatan',
        'pph_lapisan_1',
        'pph_lapisan_2',
        'pph_lapisan_3',
        'pph_lapisan_4',
        'pph_lapisan_5',
        'total_pph_terutang',
        'pph_perbulan',
        'version',
        'calculated_by',
        'calculated_at',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'gaji_bruto' => 'decimal:2',
            'tunj_jabatan' => 'decimal:2',
            'tunj_makan' => 'decimal:2',
            'tunj_jht_perusahaan' => 'decimal:2',
            'tunj_pph' => 'decimal:2',
            'premi_asuransi' => 'decimal:2',
            'total_1' => 'decimal:2',
            'thr' => 'decimal:2',
            'total_2' => 'decimal:2',
            'biaya_jabatan' => 'decimal:2',
            'biaya_jabatan_rutin' => 'decimal:2',
            'biaya_jabatan_thr' => 'decimal:2',
            'iuran_pensiun_jht' => 'decimal:2',
            'iuran_jht_pegawai' => 'decimal:2',
            'iuran_jp_pegawai' => 'decimal:2',
            'iuran_jp_perusahaan' => 'decimal:2',
            'iuran_pensiun' => 'decimal:2',
            'total_3' => 'decimal:2',
            'penghasilan_netto_bulan' => 'decimal:2',
            'penghasilan_netto_setahun' => 'decimal:2',
            'ptkp' => 'decimal:2',
            'pkp' => 'decimal:2',
            'pkp_sebelum_pembulatan' => 'decimal:2',
            'pph_lapisan_1' => 'decimal:2',
            'pph_lapisan_2' => 'decimal:2',
            'pph_lapisan_3' => 'decimal:2',
            'pph_lapisan_4' => 'decimal:2',
            'pph_lapisan_5' => 'decimal:2',
            'total_pph_terutang' => 'decimal:2',
            'pph_perbulan' => 'decimal:2',
            'jumlah_anak' => 'integer',
            'version' => 'integer',
            'sumber_data' => 'array',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
