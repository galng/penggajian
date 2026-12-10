<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatGrade extends Model
{
    protected $table = 'riwayat_grade';

    protected $fillable = [
        'employee_id',
        'grade_code',
        'grade_name',
        'tanggal_mulai',
        'tanggal_selesai',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date',
            'tanggal_selesai' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
