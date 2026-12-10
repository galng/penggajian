<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BenefitPegawai extends Model
{
    protected $table = 'benefit_pegawai';

    protected $fillable = [
        'grade_range', 'benefit_name', 'description', 'nominal_value',
        'benefit_type', 'category', 'sort_order', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'nominal_value' => 'decimal:2',
        ];
    }
}
