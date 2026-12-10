<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TunjPendidikanRef extends Model
{
    protected $fillable = [
        'kategori', 's1', 'd3', 'sma', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            's1' => 'decimal:2',
            'd3' => 'decimal:2',
            'sma' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
