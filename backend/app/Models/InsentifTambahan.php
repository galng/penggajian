<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InsentifTambahan extends Model
{
    /** @use HasFactory<\Database\Factories\InsentifTambahanFactory> */
    use HasFactory;

    protected $table = 'insentif_tambahan';

    protected $fillable = [
        'employee_id',
        'periode',
        'jenis',
        'keterangan',
        'jumlah',
        'verified_by',
        'verified_at',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'jumlah' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
