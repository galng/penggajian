<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatPenilaian extends Model
{
    protected $table = 'riwayat_penilaian';

    protected $fillable = [
        'employee_id',
        'periode',
        'tahun',
        'nilai',
        'predikat',
        'deskripsi',
        'file',
    ];

    protected function casts(): array
    {
        return [
            'tahun' => 'integer',
            'nilai' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
