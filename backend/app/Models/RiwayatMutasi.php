<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatMutasi extends Model
{
    protected $table = 'riwayat_mutasi';

    protected $fillable = [
        'employee_id',
        'unit_lama',
        'unit_baru',
        'lokasi_lama',
        'lokasi_baru',
        'tanggal',
        'sk_number',
        'alasan',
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
