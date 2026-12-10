<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IncomeComponent extends Model
{
    protected $fillable = [
        'type', 'code', 'name', 'description',
        'formula', 'has_formula', 'is_active',
        'applies_to_grade', 'applies_to_branch',
        'applies_to_position', 'applies_to_division',
        'default_value', 'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'has_formula' => 'boolean',
            'is_active' => 'boolean',
            'applies_to_grade' => 'boolean',
            'applies_to_branch' => 'boolean',
            'applies_to_position' => 'boolean',
            'applies_to_division' => 'boolean',
            'default_value' => 'decimal:2',
            'sort_order' => 'integer',
        ];
    }
}
