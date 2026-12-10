<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatPrestasi extends Model
{
    protected $table = 'riwayat_prestasi';

    protected $fillable = [
        'employee_id',
        'nama_prestasi',
        'tingkat',
        'tanggal',
        'deskripsi',
        'file',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
