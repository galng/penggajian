<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GradeScaleRef;
use App\Models\GradeApproval;
use App\Models\PositionAllowance;
use App\Models\TunjPendidikanRef;
use App\Models\TunjMasakerjaRef;
use App\Models\Position;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class GradeReferenceController extends Controller
{
    // ── GRADE SCALE REFS ──
    public function indexScale(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => GradeScaleRef::orderBy('grade_code')->get(),
        ]);
    }

    public function storeScale(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'grade_code' => 'required|string|max:20|unique:grade_scale_refs,grade_code',
            'grade_name' => 'nullable|string|max:100',
            'level' => 'nullable|integer|min:0',
            'urutan' => 'nullable|integer|min:0',
            'kategori' => 'nullable|string|max:50',
            'min_salary' => 'sometimes|numeric|min:0',
            'max_salary' => 'sometimes|numeric|min:0',
            'min_kerja' => 'nullable|integer|min:0',
            'max_kerja' => 'nullable|integer|min:0',
            'minimal_pendidikan' => 'nullable|string|max:50',
            'keterangan' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $ref = GradeScaleRef::create($validated);

        AuditLog::log('created', 'Grade ' . $ref->grade_code . ' ditambahkan', $ref, null, $ref->toArray());

        GradeApproval::create([
            'grade_scale_ref_id' => $ref->id,
            'user_id' => $request->user()->id,
            'action' => 'created',
            'change_summary' => 'Grade baru: ' . $ref->grade_code . ' - ' . ($ref->grade_name ?? ''),
            'old_values' => null,
            'new_values' => $ref->toArray(),
            'status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return response()->json(['success' => true, 'data' => $ref], 201);
    }

    public function updateScale(Request $request, GradeScaleRef $gradeScaleRef): JsonResponse
    {
        $validated = $request->validate([
            'grade_code' => 'sometimes|string|max:20|unique:grade_scale_refs,grade_code,' . $gradeScaleRef->id,
            'grade_name' => 'nullable|string|max:100',
            'level' => 'nullable|integer|min:0',
            'urutan' => 'nullable|integer|min:0',
            'kategori' => 'nullable|string|max:50',
            'min_salary' => 'sometimes|numeric|min:0',
            'max_salary' => 'sometimes|numeric|min:0',
            'min_kerja' => 'nullable|integer|min:0',
            'max_kerja' => 'nullable|integer|min:0',
            'minimal_pendidikan' => 'nullable|string|max:50',
            'keterangan' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $old = $gradeScaleRef->toArray();
        $gradeScaleRef->update($validated);

        AuditLog::log('updated', 'Grade ' . $gradeScaleRef->grade_code . ' diperbarui', $gradeScaleRef, $old, $gradeScaleRef->toArray());

        GradeApproval::create([
            'grade_scale_ref_id' => $gradeScaleRef->id,
            'user_id' => $request->user()->id,
            'action' => 'updated',
            'change_summary' => 'Perubahan data grade: ' . $gradeScaleRef->grade_code,
            'old_values' => $old,
            'new_values' => $gradeScaleRef->toArray(),
            'status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return response()->json(['success' => true, 'data' => $gradeScaleRef]);
    }

    public function destroyScale(GradeScaleRef $gradeScaleRef): JsonResponse
    {
        $old = $gradeScaleRef->toArray();
        $gradeScaleRef->delete();

        AuditLog::log('deleted', 'Grade ' . $gradeScaleRef->grade_code . ' dihapus', $gradeScaleRef, $old, null);

        return response()->json(['success' => true, 'message' => 'Skala grade berhasil dihapus.']);
    }

    public function copyScale(Request $request): JsonResponse
    {
        $request->validate(['id' => 'required|exists:grade_scale_refs,id']);
        $original = GradeScaleRef::findOrFail($request->id);
        $copy = $original->replicate();
        $copy->grade_code = $original->grade_code . '-copy';
        $copy->grade_name = ($original->grade_name ?? $original->grade_code) . ' (Copy)';
        $copy->is_active = true;
        $copy->save();

        AuditLog::log('created', 'Grade dicopy dari ' . $original->grade_code, $copy, null, $copy->toArray());

        return response()->json(['success' => true, 'data' => $copy], 201);
    }

    public function exportScale(): Response
    {
        $grades = GradeScaleRef::orderBy('grade_code')->get();
        $headers = ['Kode Grade', 'Nama Grade', 'Level', 'Urutan', 'Kategori', 'Min Kerja', 'Max Kerja', 'Min Pendidikan', 'Status', 'Keterangan'];

        $lines = [];
        $lines[] = implode(',', array_map(fn($h) => '"' . str_replace('"', '""', $h) . '"', $headers));

        foreach ($grades as $g) {
            $row = [
                $g->grade_code,
                $g->grade_name ?? '',
                $g->level ?? '',
                $g->urutan ?? '',
                $g->kategori ?? '',
                $g->min_kerja ?? 0,
                $g->max_kerja ?? '',
                $g->minimal_pendidikan ?? '',
                $g->is_active ? 'aktif' : 'nonaktif',
                $g->keterangan ?? '',
            ];
            $lines[] = implode(',', array_map(fn($v) => '"' . str_replace('"', '""', (string)$v) . '"', $row));
        }

        $csv = implode("\n", $lines);

        return response($csv, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="grade-export.csv"',
        ]);
    }

    public function importScale(Request $request): JsonResponse
    {
        $request->validate(['file' => 'required|file|mimes:csv,txt|max:2048']);

        $path = $request->file('file')->getRealPath();
        $handle = fopen($path, 'r');
        $header = fgetcsv($handle);

        if (!$header) {
            fclose($handle);
            return response()->json(['success' => false, 'message' => 'File CSV tidak valid'], 422);
        }

        $header = array_map(fn($h) => trim(strtolower(str_replace([' ', '-'], '_', $h))), $header);
        $imported = 0;
        $errors = [];

        DB::beginTransaction();
        try {
            while (($row = fgetcsv($handle)) !== false) {
                $data = array_combine($header, $row);
                if (empty($data['kode_grade'])) continue;

                $exists = GradeScaleRef::where('grade_code', $data['kode_grade'])->exists();
                if ($exists) {
                    $errors[] = 'Kode ' . $data['kode_grade'] . ' sudah ada, dilewati.';
                    continue;
                }

                GradeScaleRef::create([
                    'grade_code' => $data['kode_grade'],
                    'grade_name' => $data['nama_grade'] ?? null,
                    'level' => (int)($data['level'] ?? 0),
                    'urutan' => (int)($data['urutan'] ?? 1),
                    'kategori' => $data['kategori'] ?? null,
                    'min_kerja' => (int)($data['min_kerja'] ?? 0),
                    'max_kerja' => $data['max_kerja'] !== '' ? (int)$data['max_kerja'] : null,
                    'minimal_pendidikan' => $data['min_pendidikan'] ?? null,
                    'keterangan' => $data['keterangan'] ?? null,
                    'is_active' => ($data['status'] ?? 'aktif') === 'aktif',
                ]);
                $imported++;
            }
            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();
            fclose($handle);
            return response()->json(['success' => false, 'message' => 'Gagal import: ' . $e->getMessage()], 500);
        }

        fclose($handle);

        AuditLog::log('import', $imported . ' grade diimport', null, null, ['imported' => $imported]);

        return response()->json([
            'success' => true,
            'message' => $imported . ' grade berhasil diimport' . (count($errors) ? '. ' . implode('; ', $errors) : ''),
            'data' => ['imported' => $imported, 'errors' => $errors],
        ]);
    }

    public function indexApprovals(): JsonResponse
    {
        $approvals = GradeApproval::with(['grade', 'user', 'approver'])
            ->where('status', 'pending')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn($a) => [
                'id' => $a->id,
                'grade_code' => $a->grade->grade_code ?? '-',
                'grade_name' => $a->grade->grade_name ?? '-',
                'action' => $a->action,
                'change_summary' => $a->change_summary,
                'user_name' => $a->user->name ?? '-',
                'created_at' => $a->created_at,
            ]);

        return response()->json(['success' => true, 'data' => $approvals]);
    }

    public function processApproval(Request $request, int $id): JsonResponse
    {
        $request->validate(['action' => 'required|in:approve,reject']);

        $approval = GradeApproval::with('grade')->findOrFail($id);
        if ($approval->status !== 'pending') {
            return response()->json(['success' => false, 'message' => 'Approval sudah diproses'], 422);
        }

        if ($request->action === 'approve') {
            $approval->update([
                'status' => 'approved',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);
            AuditLog::log('approved', 'Grade ' . $approval->grade->grade_code . ' disetujui', $approval->grade);
        } else {
            $approval->update([
                'status' => 'rejected',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
                'rejection_reason' => $request->reason,
            ]);
            AuditLog::log('rejected', 'Grade ' . $approval->grade->grade_code . ' ditolak: ' . ($request->reason ?? '-'), $approval->grade);
        }

        return response()->json(['success' => true, 'data' => $approval]);
    }

    public function auditScale(): JsonResponse
    {
        $logs = AuditLog::where('model_type', 'App\Models\GradeScaleRef')
            ->with('user')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn($l) => [
                'id' => $l->id,
                'user_name' => $l->user->name ?? 'System',
                'action' => $l->action,
                'grade_code' => $l->description ? preg_replace('/^Grade (.+?) .*$/', '$1', $l->description) : '-',
                'detail' => $l->description,
                'created_at' => $l->created_at,
            ]);

        return response()->json(['success' => true, 'data' => $logs]);
    }

    public function getScaleHistory(GradeScaleRef $gradeScaleRef): JsonResponse
    {
        $logs = AuditLog::where('model_type', 'App\Models\GradeScaleRef')
            ->where('model_id', $gradeScaleRef->id)
            ->with('user')
            ->orderByDesc('id')
            ->get()
            ->map(fn($l) => [
                'id' => $l->id,
                'user_name' => $l->user->name ?? 'System',
                'action' => $l->action,
                'old_values' => $l->old_values,
                'new_values' => $l->new_values,
                'detail' => $l->description,
                'created_at' => $l->created_at,
            ]);

        return response()->json(['success' => true, 'data' => $logs]);
    }

    // ── POSITION ALLOWANCES ──
    public function indexPositionAllowances(): JsonResponse
    {
        $data = PositionAllowance::with('position')->orderBy('position_id')->get();
        return response()->json(['success' => true, 'data' => $data]);
    }

    public function storePositionAllowance(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'required|exists:positions,id',
            'allowance_name' => 'required|string|max:100',
            'allowance_value' => 'required|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $allowance = PositionAllowance::create($validated);
        return response()->json(['success' => true, 'data' => $allowance->load('position')], 201);
    }

    public function updatePositionAllowance(Request $request, PositionAllowance $positionAllowance): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'sometimes|exists:positions,id',
            'allowance_name' => 'sometimes|string|max:100',
            'allowance_value' => 'sometimes|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $positionAllowance->update($validated);
        return response()->json(['success' => true, 'data' => $positionAllowance->load('position')]);
    }

    public function destroyPositionAllowance(PositionAllowance $positionAllowance): JsonResponse
    {
        $positionAllowance->delete();
        return response()->json(['success' => true, 'message' => 'Tunjangan jabatan berhasil dihapus.']);
    }

    // ── TUNJANGAN PENDIDIKAN REFS ──
    public function indexTunjPendidikan(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => TunjPendidikanRef::orderBy('kategori')->get(),
        ]);
    }

    public function storeTunjPendidikan(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'kategori' => 'required|string|max:50|unique:tunj_pendidikan_refs,kategori',
            's1' => 'required|numeric|min:0',
            'd3' => 'required|numeric|min:0',
            'sma' => 'required|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $ref = TunjPendidikanRef::create($validated);
        return response()->json(['success' => true, 'data' => $ref], 201);
    }

    public function updateTunjPendidikan(Request $request, TunjPendidikanRef $tunjPendidikanRef): JsonResponse
    {
        $validated = $request->validate([
            'kategori' => 'sometimes|string|max:50|unique:tunj_pendidikan_refs,kategori,' . $tunjPendidikanRef->id,
            's1' => 'sometimes|numeric|min:0',
            'd3' => 'sometimes|numeric|min:0',
            'sma' => 'sometimes|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $tunjPendidikanRef->update($validated);
        return response()->json(['success' => true, 'data' => $tunjPendidikanRef]);
    }

    public function destroyTunjPendidikan(TunjPendidikanRef $tunjPendidikanRef): JsonResponse
    {
        $tunjPendidikanRef->delete();
        return response()->json(['success' => true, 'message' => 'Referensi pendidikan berhasil dihapus.']);
    }

    // ── TUNJANGAN MASA KERJA REFS ──
    public function indexTunjMasakerja(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => TunjMasakerjaRef::orderBy('min_tahun')->get(),
        ]);
    }

    public function storeTunjMasakerja(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'range_label' => 'required|string|max:50',
            'min_tahun' => 'required|integer|min:0',
            'max_tahun' => 'nullable|integer|min:0|gt:min_tahun',
            'eksekutif' => 'required|numeric|min:0',
            'staff' => 'required|numeric|min:0',
            'non_staff' => 'required|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $ref = TunjMasakerjaRef::create($validated);
        return response()->json(['success' => true, 'data' => $ref], 201);
    }

    public function updateTunjMasakerja(Request $request, TunjMasakerjaRef $tunjMasakerjaRef): JsonResponse
    {
        $validated = $request->validate([
            'range_label' => 'sometimes|string|max:50',
            'min_tahun' => 'sometimes|integer|min:0',
            'max_tahun' => 'nullable|integer|min:0|gt:min_tahun',
            'eksekutif' => 'sometimes|numeric|min:0',
            'staff' => 'sometimes|numeric|min:0',
            'non_staff' => 'sometimes|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $tunjMasakerjaRef->update($validated);
        return response()->json(['success' => true, 'data' => $tunjMasakerjaRef]);
    }

    public function destroyTunjMasakerja(TunjMasakerjaRef $tunjMasakerjaRef): JsonResponse
    {
        $tunjMasakerjaRef->delete();
        return response()->json(['success' => true, 'message' => 'Referensi masa kerja berhasil dihapus.']);
    }
}
