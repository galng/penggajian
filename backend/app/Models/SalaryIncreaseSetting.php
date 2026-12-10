<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryIncreaseSetting extends Model
{
    protected $fillable = [
        'name', 'description', 'based_on', 'increase_type', 'mode',
        'value', 'min_value', 'max_value', 'period',
        'condition_label', 'condition_operator', 'condition_value',
        'reference_type', 'reference_id',
        'is_active', 'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'decimal:2',
            'min_value' => 'decimal:2',
            'max_value' => 'decimal:2',
            'reference_id' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
