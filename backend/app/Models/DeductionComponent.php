<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DeductionComponent extends Model
{
    protected $fillable = [
        'code', 'name', 'description',
        'formula_type', 'percentage_value', 'fixed_amount',
        'max_amount', 'formula', 'is_auto_payroll', 'is_active',
        'applies_to_grade', 'applies_to_branch',
        'applies_to_position', 'applies_to_division',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'percentage_value' => 'decimal:2',
            'fixed_amount' => 'decimal:2',
            'max_amount' => 'decimal:2',
            'is_auto_payroll' => 'boolean',
            'is_active' => 'boolean',
            'applies_to_grade' => 'boolean',
            'applies_to_branch' => 'boolean',
            'applies_to_position' => 'boolean',
            'applies_to_division' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
