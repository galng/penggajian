<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatSertifikasi extends Model
{
    protected $table = 'riwayat_sertifikasi';

    protected $fillable = [
        'employee_id',
        'nama_sertifikasi',
        'penerbit',
        'nomor_sertifikat',
        'tanggal_terbit',
        'tanggal_kedaluwarsa',
        'file',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_terbit' => 'date',
            'tanggal_kedaluwarsa' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
