<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatOrganisasi extends Model
{
    protected $table = 'riwayat_organisasi';

    protected $fillable = [
        'employee_id',
        'nama_organisasi',
        'jabatan',
        'tahun_mulai',
        'tahun_selesai',
        'deskripsi',
    ];

    protected function casts(): array
    {
        return [
            'tahun_mulai' => 'integer',
            'tahun_selesai' => 'integer',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
