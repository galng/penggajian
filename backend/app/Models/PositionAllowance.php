<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PositionAllowance extends Model
{
    protected $fillable = [
        'position_id', 'allowance_name', 'allowance_value', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'allowance_value' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function position(): BelongsTo
    {
        return $this->belongsTo(Position::class);
    }
}
