<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatSP extends Model
{
    protected $table = 'riwayat_sp';

    protected $fillable = [
        'employee_id',
        'jenis_sp',
        'tanggal_surat',
        'pelanggaran',
        'sanksi',
        'notes',
        'file',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_surat' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
