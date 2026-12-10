<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatPendidikan extends Model
{
    protected $table = 'riwayat_pendidikan';

    protected $fillable = [
        'employee_id',
        'tingkat',
        'institusi',
        'jurusan',
        'tahun_masuk',
        'tahun_lulus',
        'ipk',
        'ijazah_file',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'tahun_masuk' => 'integer',
            'tahun_lulus' => 'integer',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
