<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PPH21ComponentMapping extends Model
{
    protected $table = 'pph21_component_mappings';

    protected $fillable = [
        'komponen_pph21',
        'label',
        'sumber_data',
        'field_sumber',
        'formula_tooltip',
        'is_auto',
        'is_active',
        'urutan',
    ];

    protected function casts(): array
    {
        return [
            'is_auto' => 'boolean',
            'is_active' => 'boolean',
            'urutan' => 'integer',
        ];
    }
}
