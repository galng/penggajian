<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatPenghargaan extends Model
{
    protected $table = 'riwayat_penghargaan';

    protected $fillable = [
        'employee_id',
        'nama_penghargaan',
        'pemberi',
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
