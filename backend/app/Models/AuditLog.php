<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;

class AuditLog extends Model
{
    protected $fillable = [
        'user_id',
        'action',
        'model_type',
        'model_id',
        'description',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
        'hash',
        'previous_hash',
    ];

    protected function casts(): array
    {
        return [
            'old_values' => 'array',
            'new_values' => 'array',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function log(string $action, ?string $description = null, ?Model $model = null, ?array $oldValues = null, ?array $newValues = null): self
    {
        $request = request();
        $data = [
            'user_id' => $request?->user()?->id,
            'action' => $action,
            'model_type' => $model ? get_class($model) : null,
            'model_id' => $model?->getKey(),
            'description' => $description,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
        ];

        $lastHash = static::latest('id')->value('hash');
        $data['previous_hash'] = $lastHash;

        $payload = json_encode($data);
        $data['hash'] = Hash::driver('bcrypt')->make($payload);

        return static::create($data);
    }

    public static function verifyChain(): array
    {
        $logs = static::orderBy('id')->get();
        $results = [];

        foreach ($logs as $i => $log) {
            $expectedPrev = $i === 0 ? null : $logs[$i - 1]->hash;
            $prevOk = $log->previous_hash === $expectedPrev;

            $payload = json_encode([
                'user_id' => $log->user_id,
                'action' => $log->action,
                'model_type' => $log->model_type,
                'model_id' => $log->model_id,
                'description' => $log->description,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'ip_address' => $log->ip_address,
                'user_agent' => $log->user_agent,
                'previous_hash' => $log->previous_hash,
            ]);

            $hashOk = Hash::driver('bcrypt')->check($payload, $log->hash);

            $results[] = [
                'id' => $log->id,
                'hash_valid' => $hashOk,
                'chain_valid' => $prevOk,
            ];
        }

        return $results;
    }

    protected static function booted(): void
    {
        static::deleting(function () {
            abort(403, 'Audit log tidak dapat dihapus.');
        });
    }
}
