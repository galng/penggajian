<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrustedDevice extends Model
{
    protected $fillable = [
        'user_id', 'device_name', 'fingerprint_hash', 'ip_address', 'user_agent', 'trusted_at', 'last_seen_at', 'revoked_at'
    ];

    protected $casts = [
        'trusted_at' => 'datetime',
        'last_seen_at' => 'datetime',
        'revoked_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
