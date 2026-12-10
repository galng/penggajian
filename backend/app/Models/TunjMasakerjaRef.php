<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TunjMasakerjaRef extends Model
{
    protected $fillable = [
        'range_label', 'min_tahun', 'max_tahun',
        'eksekutif', 'staff', 'non_staff', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'min_tahun' => 'integer',
            'max_tahun' => 'integer',
            'eksekutif' => 'decimal:2',
            'staff' => 'decimal:2',
            'non_staff' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
