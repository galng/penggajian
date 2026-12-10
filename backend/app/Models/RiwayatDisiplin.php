<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatDisiplin extends Model
{
    protected $table = 'riwayat_disiplin';

    protected $fillable = [
        'employee_id',
        'jenis',
        'tanggal',
        'deskripsi',
        'sanksi',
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
