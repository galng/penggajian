<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PPH21History extends Model
{
    protected $table = 'pph21_histories';

    protected $fillable = [
        'pph21_calculation_id',
        'version',
        'data_snapshot',
        'changed_by',
        'keterangan',
    ];

    protected function casts(): array
    {
        return [
            'data_snapshot' => 'array',
            'version' => 'integer',
        ];
    }

    public function calculation(): BelongsTo
    {
        return $this->belongsTo(PPH21Calculation::class, 'pph21_calculation_id');
    }

    public function changer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
