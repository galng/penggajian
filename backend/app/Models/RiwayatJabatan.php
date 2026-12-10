<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatJabatan extends Model
{
    protected $table = 'riwayat_jabatan';

    protected $fillable = [
        'employee_id',
        'position_id',
        'nama_jabatan',
        'department',
        'tanggal_mulai',
        'tanggal_selesai',
        'sk_number',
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
