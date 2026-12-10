<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatPromosi extends Model
{
    protected $table = 'riwayat_promosi';

    protected $fillable = [
        'employee_id',
        'jabatan_lama',
        'jabatan_baru',
        'tanggal',
        'sk_number',
        'alasan',
        'notes',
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
