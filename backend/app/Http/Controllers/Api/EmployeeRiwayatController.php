<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class EmployeeRiwayatController extends Controller
{
    private const TYPES = [
        'jabatan', 'grade', 'gaji', 'pendidikan', 'pelatihan', 'sertifikasi',
        'organisasi', 'penghargaan', 'prestasi', 'promosi', 'mutasi',
        'sp', 'disiplin', 'penilaian', 'kontrak', 'mcu',
    ];

    private function modelClass(string $type): string
    {
        return "App\\Models\\Riwayat" . Str::studly($type);
    }

    private function validateType(string $type): void
    {
        if (!in_array($type, self::TYPES)) {
            abort(404, "Tipe riwayat '{$type}' tidak ditemukan");
        }
    }

    public function index(Request $request, Employee $employee, string $type): JsonResponse
    {
        $this->validateType($type);
        $model = $this->modelClass($type);
        $query = $model::where('employee_id', $employee->id);

        if ($type === 'gaji' && method_exists($model, 'creator')) {
            $query->with(['creator', 'approver']);
        }

        $records = $query->orderBy('created_at', 'desc')->get();

        return response()->json(['success' => true, 'data' => $records]);
    }

    public function store(Request $request, Employee $employee, string $type): JsonResponse
    {
        $this->validateType($type);
        $model = $this->modelClass($type);

        $rules = $this->rules($type);
        $validated = $request->validate($rules);

        $validated['employee_id'] = $employee->id;
        $validated['created_by'] ??= $request->user()?->id;
        $record = $model::create($validated);

        AuditLog::log('RIWAYAT_CREATE', "Tambah riwayat {$type} pegawai #{$employee->id}", $record, null, $record->toArray());

        return response()->json(['success' => true, 'data' => $record], 201);
    }

    public function show(Request $request, Employee $employee, string $type, int $id): JsonResponse
    {
        $this->validateType($type);
        $model = $this->modelClass($type);
        $record = $model::where('employee_id', $employee->id)->findOrFail($id);

        return response()->json(['success' => true, 'data' => $record]);
    }

    public function update(Request $request, Employee $employee, string $type, int $id): JsonResponse
    {
        $this->validateType($type);
        $model = $this->modelClass($type);
        $record = $model::where('employee_id', $employee->id)->findOrFail($id);

        $rules = $this->rules($type, $record->id);
        $validated = $request->validate($rules);

        $old = $record->toArray();
        $record->update($validated);

        AuditLog::log('RIWAYAT_UPDATE', "Update riwayat {$type} pegawai #{$employee->id}", $record, $old, $record->toArray());

        return response()->json(['success' => true, 'data' => $record]);
    }

    public function destroy(Request $request, Employee $employee, string $type, int $id): JsonResponse
    {
        $this->validateType($type);
        $model = $this->modelClass($type);
        $record = $model::where('employee_id', $employee->id)->findOrFail($id);

        $old = $record->toArray();
        $record->delete();

        AuditLog::log('RIWAYAT_DELETE', "Hapus riwayat {$type} pegawai #{$employee->id}", $record, $old, null);

        return response()->json(['success' => true, 'message' => 'Riwayat dihapus']);
    }

    private function rules(string $type, ?int $id = null): array
    {
        return match ($type) {
            'jabatan' => [
                'position_id' => 'nullable|exists:positions,id',
                'nama_jabatan' => 'nullable|string|max:255',
                'department' => 'nullable|string|max:255',
                'tanggal_mulai' => 'nullable|date',
                'tanggal_selesai' => 'nullable|date',
                'sk_number' => 'nullable|string|max:255',
                'notes' => 'nullable|string',
            ],
            'grade' => [
                'grade_code' => 'required|string|max:50',
                'grade_name' => 'nullable|string|max:255',
                'tanggal_mulai' => 'nullable|date',
                'tanggal_selesai' => 'nullable|date',
                'notes' => 'nullable|string',
            ],
            'gaji' => [
                'gaji_pokok' => 'nullable|numeric|min:0',
                'gaji_lama' => 'nullable|numeric|min:0',
                'tunjangan_jabatan' => 'nullable|numeric|min:0',
                'tunjangan_tetap' => 'nullable|numeric|min:0',
                'tunj_fungsional' => 'nullable|numeric|min:0',
                'tunj_struktural' => 'nullable|numeric|min:0',
                'tunj_komunikasi' => 'nullable|numeric|min:0',
                'tunj_jobdesc' => 'nullable|numeric|min:0',
                'tunj_kendaraan' => 'nullable|numeric|min:0',
                'tunj_pendidikan' => 'nullable|numeric|min:0',
                'tunj_masakerja' => 'nullable|numeric|min:0',
                'tunj_insentif' => 'nullable|numeric|min:0',
                'tunj_makan' => 'nullable|numeric|min:0',
                'tanggal_mulai' => 'nullable|date',
                'tanggal_selesai' => 'nullable|date',
                'sk_number' => 'nullable|string|max:255',
                'notes' => 'nullable|string',
                'alasan' => 'nullable|string',
                'lampiran' => 'nullable|string|max:255',
                'approved' => 'nullable|boolean',
                'verified' => 'nullable|boolean',
            ],
            'pendidikan' => [
                'tingkat' => 'nullable|string|max:50',
                'institusi' => 'nullable|string|max:255',
                'jurusan' => 'nullable|string|max:255',
                'tahun_masuk' => 'nullable|integer|min:1900|max:2099',
                'tahun_lulus' => 'nullable|integer|min:1900|max:2099',
                'ipk' => 'nullable|string|max:20',
                'ijazah_file' => 'nullable|string|max:255',
                'notes' => 'nullable|string',
            ],
            'pelatihan' => [
                'nama_pelatihan' => 'required|string|max:255',
                'penyelenggara' => 'nullable|string|max:255',
                'tanggal_mulai' => 'nullable|date',
                'tanggal_selesai' => 'nullable|date',
                'durasi' => 'nullable|string|max:100',
                'sertifikat_file' => 'nullable|string|max:255',
                'deskripsi' => 'nullable|string',
            ],
            'sertifikasi' => [
                'nama_sertifikasi' => 'required|string|max:255',
                'penerbit' => 'nullable|string|max:255',
                'nomor_sertifikat' => 'nullable|string|max:255',
                'tanggal_terbit' => 'nullable|date',
                'tanggal_kedaluwarsa' => 'nullable|date',
                'file' => 'nullable|string|max:255',
                'notes' => 'nullable|string',
            ],
            'organisasi' => [
                'nama_organisasi' => 'required|string|max:255',
                'jabatan' => 'nullable|string|max:255',
                'tahun_mulai' => 'nullable|integer|min:1900|max:2099',
                'tahun_selesai' => 'nullable|integer|min:1900|max:2099',
                'deskripsi' => 'nullable|string',
            ],
            'penghargaan' => [
                'nama_penghargaan' => 'required|string|max:255',
                'pemberi' => 'nullable|string|max:255',
                'tanggal' => 'nullable|date',
                'deskripsi' => 'nullable|string',
                'file' => 'nullable|string|max:255',
            ],
            'prestasi' => [
                'nama_prestasi' => 'required|string|max:255',
                'tingkat' => 'nullable|string|max:100',
                'tanggal' => 'nullable|date',
                'deskripsi' => 'nullable|string',
                'file' => 'nullable|string|max:255',
            ],
            'promosi' => [
                'jabatan_lama' => 'nullable|string|max:255',
                'jabatan_baru' => 'required|string|max:255',
                'tanggal' => 'nullable|date',
                'sk_number' => 'nullable|string|max:255',
                'alasan' => 'nullable|string',
                'notes' => 'nullable|string',
            ],
            'mutasi' => [
                'unit_lama' => 'nullable|string|max:255',
                'unit_baru' => 'nullable|string|max:255',
                'lokasi_lama' => 'nullable|string|max:255',
                'lokasi_baru' => 'nullable|string|max:255',
                'tanggal' => 'nullable|date',
                'sk_number' => 'nullable|string|max:255',
                'alasan' => 'nullable|string',
            ],
            'sp' => [
                'jenis_sp' => 'required|in:SP1,SP2,SP3',
                'tanggal_surat' => 'nullable|date',
                'pelanggaran' => 'nullable|string',
                'sanksi' => 'nullable|string',
                'notes' => 'nullable|string',
                'file' => 'nullable|string|max:255',
            ],
            'disiplin' => [
                'jenis' => 'required|string|max:255',
                'tanggal' => 'nullable|date',
                'deskripsi' => 'nullable|string',
                'sanksi' => 'nullable|string',
                'notes' => 'nullable|string',
            ],
            'penilaian' => [
                'periode' => 'nullable|string|max:100',
                'tahun' => 'nullable|integer|min:1900|max:2099',
                'nilai' => 'nullable|numeric|min:0|max:100',
                'predikat' => 'nullable|string|max:50',
                'deskripsi' => 'nullable|string',
                'file' => 'nullable|string|max:255',
            ],
            'kontrak' => [
                'jenis_kontrak' => 'nullable|string|max:100',
                'nomor_kontrak' => 'nullable|string|max:255',
                'tanggal_mulai' => 'nullable|date',
                'tanggal_selesai' => 'nullable|date',
                'file' => 'nullable|string|max:255',
                'notes' => 'nullable|string',
            ],
            'mcu' => [
                'tanggal_mcu' => 'nullable|date',
                'penyedia' => 'nullable|string|max:255',
                'hasil' => 'nullable|string',
                'file' => 'nullable|string|max:255',
                'catatan' => 'nullable|string',
            ],
            default => [],
        };
    }
}
