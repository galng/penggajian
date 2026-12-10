<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KomponenGaji extends Model
{
    protected $table = 'komponen_gaji';

    protected $fillable = [
        'kode', 'label', 'jenis', 'kategori', 'tipe',
        'formula', 'max_value', 'is_auto', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_auto' => 'boolean',
            'is_active' => 'boolean',
        ];
    }
}
