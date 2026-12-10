<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatKontrak extends Model
{
    protected $table = 'riwayat_kontrak';

    protected $fillable = [
        'employee_id',
        'jenis_kontrak',
        'nomor_kontrak',
        'tanggal_mulai',
        'tanggal_selesai',
        'file',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date',
            'tanggal_selesai' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
