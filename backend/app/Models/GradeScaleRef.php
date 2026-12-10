<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GradeScaleRef extends Model
{
    protected $fillable = [
        'grade_code', 'grade_name', 'level', 'urutan', 'kategori',
        'min_salary', 'max_salary', 'min_kerja', 'max_kerja',
        'minimal_pendidikan', 'keterangan', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'min_salary' => 'decimal:2',
            'max_salary' => 'decimal:2',
            'is_active' => 'boolean',
            'level' => 'integer',
            'urutan' => 'integer',
            'min_kerja' => 'integer',
            'max_kerja' => 'integer',
        ];
    }
}
