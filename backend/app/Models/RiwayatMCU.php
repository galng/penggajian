<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatMCU extends Model
{
    protected $table = 'riwayat_mcu';

    protected $fillable = [
        'employee_id',
        'tanggal_mcu',
        'penyedia',
        'hasil',
        'file',
        'catatan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mcu' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
