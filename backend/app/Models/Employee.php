<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Employee extends Model
{
    /** @use HasFactory<\Database\Factories\EmployeeFactory> */
    use HasFactory;

    protected $attributes = [
        'marital_status' => 'TK',
        'employment_status' => 'PKWT',
        'ptkp_status' => 'TK/0',
        'perpanjangan_training' => 0,
        'perpanjangan_pkwt' => 0,
        'saldo_limit_qardhul' => 0,
        'is_active' => true,
        'gaji_pokok' => 0,
        'tunjangan_jabatan' => 0,
        'tunjangan_tetap' => 0,
        'tunj_fungsional' => 0,
        'tunj_komunikasi' => 0,
        'tunj_struktural' => 0,
        'tunj_jobdesc' => 0,
        'tunj_kendaraan' => 0,
        'tunj_pendidikan' => 0,
        'tunj_masakerja' => 0,
        'tunj_insentif' => 0,
        'tunj_makan' => 0,
        'tunj_pph' => 0,
        'tunj_jamsostek' => 0,
        'pot_angsuran' => 0,
        'pot_pph' => 0,
        'pot_bpjs' => 0,
        'bpjs_pegawai' => 0,
    ];

    protected $fillable = [
        'user_id',
        'position_id',
        'nik',
        'nip',
        'place_of_birth',
        'date_of_birth',
        'gender',
        'address',
        'kecamatan',
        'kabupaten',
        'provinsi',
        'kode_pos',
        'phone',
        'foto',
        'religion',
        'golongan_darah',
        'marital_status',
        'jumlah_anak',
        'nama_pasangan',
        'pendidikan',
        'jurusan',
        'universitas',
        'grade',
        'employment_status',
        'status_pegawai',
        'status_kerja',
        'position',
        'lokasi_kerja',
        'cabang',
        'department',
        'atasan_langsung_id',
        'direktur_pembina',
        'unit_kerja',
        'shift_kerja',
        'hari_kerja',
        'kalender_nasional',
        'kalender_internal',
        'tanggal_pkwt',
        'tanggal_tetap',
        'tanggal_keluar',
        'tanggal_pensiun',
        'alasan_resign',
        'join_date',
        'masa_percobaan',
        'masa_kontrak',
        'training_mulai',
        'training_selesai',
        'perpanjangan_training',
        'pkwt_mulai',
        'pkwt_selesai',
        'perpanjangan_pkwt',
        'evaluasi',
        'bank_name',
        'bank_account',
        'bpjs_kesehatan',
        'bpjs_ketenagakerjaan',
        'npwp',
        'ptkp_status',
        'is_active',
        'potong_zakat',
        'saldo_limit_qardhul',
        'gaji_pokok',
        'tunjangan_jabatan',
        'tunjangan_tetap',
        'tunj_fungsional',
        'tunj_komunikasi',
        'tunj_struktural',
        'tunj_jobdesc',
        'tunj_kendaraan',
        'tunj_pendidikan',
        'tunj_masakerja',
        'tunj_insentif',
        'tunj_makan',
        'tunj_pph',
        'tunj_jamsostek',
        'pot_angsuran',
        'pot_pph',
        'pot_bpjs',
        'bpjs_pegawai',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function jobPosition(): BelongsTo
    {
        return $this->belongsTo(Position::class);
    }

    public function atasanLangsung(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'atasan_langsung_id');
    }

    public function subordinates(): HasMany
    {
        return $this->hasMany(Employee::class, 'atasan_langsung_id');
    }

    // Riwayat relations
    public function riwayatJabatan(): HasMany { return $this->hasMany(RiwayatJabatan::class); }
    public function riwayatGrade(): HasMany { return $this->hasMany(RiwayatGrade::class); }
    public function riwayatGaji(): HasMany { return $this->hasMany(RiwayatGaji::class); }
    public function riwayatPendidikan(): HasMany { return $this->hasMany(RiwayatPendidikan::class); }
    public function riwayatPelatihan(): HasMany { return $this->hasMany(RiwayatPelatihan::class); }
    public function riwayatSertifikasi(): HasMany { return $this->hasMany(RiwayatSertifikasi::class); }
    public function riwayatOrganisasi(): HasMany { return $this->hasMany(RiwayatOrganisasi::class); }
    public function riwayatPenghargaan(): HasMany { return $this->hasMany(RiwayatPenghargaan::class); }
    public function riwayatPrestasi(): HasMany { return $this->hasMany(RiwayatPrestasi::class); }
    public function riwayatPromosi(): HasMany { return $this->hasMany(RiwayatPromosi::class); }
    public function riwayatMutasi(): HasMany { return $this->hasMany(RiwayatMutasi::class); }
    public function riwayatSP(): HasMany { return $this->hasMany(RiwayatSP::class); }
    public function riwayatDisiplin(): HasMany { return $this->hasMany(RiwayatDisiplin::class); }
    public function riwayatPenilaian(): HasMany { return $this->hasMany(RiwayatPenilaian::class); }
    public function riwayatKontrak(): HasMany { return $this->hasMany(RiwayatKontrak::class); }
    public function riwayatMCU(): HasMany { return $this->hasMany(RiwayatMCU::class); }

    protected function casts(): array
    {
        return [
            'jumlah_anak' => 'integer',
            'masa_percobaan' => 'integer',
            'masa_kontrak' => 'integer',
            'gaji_pokok' => 'decimal:2',
            'tunjangan_jabatan' => 'decimal:2',
            'tunjangan_tetap' => 'decimal:2',
            'tunj_fungsional' => 'decimal:2',
            'tunj_komunikasi' => 'decimal:2',
            'tunj_struktural' => 'decimal:2',
            'tunj_jobdesc' => 'decimal:2',
            'tunj_kendaraan' => 'decimal:2',
            'tunj_pendidikan' => 'decimal:2',
            'tunj_masakerja' => 'decimal:2',
            'tunj_insentif' => 'decimal:2',
            'tunj_makan' => 'decimal:2',
            'tunj_pph' => 'decimal:2',
            'tunj_jamsostek' => 'decimal:2',
            'pot_angsuran' => 'decimal:2',
            'pot_pph' => 'decimal:2',
            'pot_bpjs' => 'decimal:2',
            'bpjs_pegawai' => 'decimal:2',
        ];
    }

    public function loadGradeInfo(): static
    {
        $tahunKerja = $this->join_date ? \Carbon\Carbon::parse($this->join_date)->diffInYears(\Carbon\Carbon::now()) : 0;

        $tier = null;
        if ($this->position_id) {
            $tier = SalaryTier::where('position_id', $this->position_id)
                ->where('min_tahun', '<=', $tahunKerja)
                ->where(function ($q) use ($tahunKerja) {
                    $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
                })
                ->where('is_active', true)
                ->first();
        }

        $this->grade_info = $tier ? [
            'grade_code' => $tier->grade_code,
            'tier_name' => $tier->nama,
            'tahun_kerja' => $tahunKerja,
            'min_gaji' => (float) ($tier->min_gaji ?? 0),
            'max_gaji' => (float) ($tier->max_gaji ?? 0),
            'gaji_pokok' => (float) ($tier->gaji_pokok ?? 0),
            'allowances' => [
                'tunj_fungsional' => (float) ($tier->tunj_fungsional ?? 0),
                'tunj_komunikasi' => (float) ($tier->tunj_komunikasi ?? 0),
                'tunj_struktural' => (float) ($tier->tunj_struktural ?? 0),
                'tunj_jobdesc' => (float) ($tier->tunj_jobdesc ?? 0),
                'tunj_kendaraan' => (float) ($tier->tunj_kendaraan ?? 0),
                'tunj_pendidikan' => (float) ($tier->tunj_pendidikan ?? 0),
                'tunj_masakerja' => (float) ($tier->tunj_masakerja ?? 0),
                'tunj_insentif' => (float) ($tier->tunj_insentif ?? 0),
                'tunj_makan' => (float) ($tier->tunj_makan ?? 0),
            ],
        ] : null;

        return $this;
    }

    public function getGradeTunjMakan(): float
    {
        $tahunKerja = $this->join_date ? \Carbon\Carbon::parse($this->join_date)->diffInYears(\Carbon\Carbon::now()) : 0;
        if ($this->position_id) {
            $tier = SalaryTier::where('position_id', $this->position_id)
                ->where('min_tahun', '<=', $tahunKerja)
                ->where(function ($q) use ($tahunKerja) {
                    $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
                })
                ->where('is_active', true)
                ->first();
            if ($tier) return (float) $tier->tunj_makan;
        }
        return (float) $this->tunj_makan ?: 50000;
    }

    public function getGradeGajiPokok(): float
    {
        $tahunKerja = $this->join_date ? \Carbon\Carbon::parse($this->join_date)->diffInYears(\Carbon\Carbon::now()) : 0;
        if ($this->position_id) {
            $tier = SalaryTier::where('position_id', $this->position_id)
                ->where('min_tahun', '<=', $tahunKerja)
                ->where(function ($q) use ($tahunKerja) {
                    $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
                })
                ->where('is_active', true)
                ->first();
            if ($tier) return (float) $tier->gaji_pokok;
        }
        $position = $this->jobPosition;
        if ($position) return (float) $position->gaji_pokok;
        return (float) $this->gaji_pokok;
    }

    public function getLoanLimitByGrade(): float
    {
        $pokok = $this->getGradeGajiPokok();
        if ($pokok <= 0) return (float) $this->saldo_limit_qardhul;

        $kategori = 'staff';
        if ($this->position_id) {
            $tahunKerja = $this->join_date ? \Carbon\Carbon::parse($this->join_date)->diffInYears(\Carbon\Carbon::now()) : 0;
            $tier = SalaryTier::where('position_id', $this->position_id)
                ->where('min_tahun', '<=', $tahunKerja)
                ->where(function ($q) use ($tahunKerja) {
                    $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
                })
                ->where('is_active', true)
                ->first();
            if ($tier && $tier->grade_code) {
                $gradeRef = GradeScaleRef::where('grade_code', $tier->grade_code)->first();
                if ($gradeRef) $kategori = strtolower($gradeRef->kategori);
            }
        }

        $multiplier = match ($kategori) {
            'eksekutif' => 15,
            'staff' => 10,
            'non staff' => 6,
            'training' => 3,
            default => 8,
        };

        return $pokok * $multiplier;
    }

    public function pph21Calculations(): HasMany
    {
        return $this->hasMany(PPH21Calculation::class);
    }

    public function bpjsCalculations(): HasMany
    {
        return $this->hasMany(BpjsCalculation::class);
    }

    public function incentives(): HasMany
    {
        return $this->hasMany(Incentive::class);
    }

    public function monthlyAttendances(): HasMany
    {
        return $this->hasMany(MonthlyAttendance::class);
    }

    public function insentifTambahan(): HasMany
    {
        return $this->hasMany(InsentifTambahan::class);
    }

    public function payrolls(): HasMany
    {
        return $this->hasMany(Payroll::class);
    }

    public function loans(): HasMany
    {
        return $this->hasMany(Loan::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    public function overtimes(): HasMany
    {
        return $this->hasMany(Overtime::class);
    }
}
