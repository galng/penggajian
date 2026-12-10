<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class ApprovalStage extends Model
{
    protected $fillable = [
        'approvable_type',
        'approvable_id',
        'user_id',
        'stage',
        'status',
        'security_pin_verified',
        'ip_address',
        'latitude',
        'longitude',
        'notes',
    ];

    public function approvable(): MorphTo
    {
        return $this->morphTo();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
