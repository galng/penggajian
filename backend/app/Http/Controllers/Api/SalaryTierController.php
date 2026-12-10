<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Position;
use App\Models\SalaryTier;
use App\Models\SalaryTierHistory;
use App\Models\AuditLog;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalaryTierController extends Controller
{
    private function logAudit(string $action, string $description, ?SalaryTier $tier = null, ?array $old = null, ?array $new = null): void
    {
        AuditLog::log($action, $description, $tier, $old, $new);
    }

    private function addHistory(string $action, string $summary, SalaryTier $tier, ?array $old = null, ?array $new = null, string $status = 'approved'): void
    {
        SalaryTierHistory::create([
            'salary_tier_id' => $tier->id,
            'user_id' => request()->user()?->id,
            'action' => $action,
            'change_summary' => $summary,
            'old_values' => $old,
            'new_values' => $new ?? $tier->toArray(),
            'version' => $tier->version ?? 1,
            'status' => $status,
            'approved_by' => $status === 'approved' ? request()->user()?->id : null,
            'approved_at' => $status === 'approved' ? now() : null,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = SalaryTier::with('position');

        if ($positionId = $request->position_id) {
            $query->where('position_id', $positionId);
        }
        if ($gradeCode = $request->grade_code) {
            $query->where('grade_code', $gradeCode);
        }
        if ($request->is_active !== null) {
            $query->where('is_active', $request->is_active === 'true' || $request->is_active === '1');
        }

        $tiers = $query->orderBy('position_id')->orderBy('min_tahun')->get();

        return response()->json(['success' => true, 'data' => $tiers]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'required|exists:positions,id',
            'nama' => 'nullable|string|max:255',
            'grade_code' => 'nullable|string|max:5',
            'min_tahun' => 'required|integer|min:0',
            'max_tahun' => 'nullable|integer|min:0|gt:min_tahun',
            'gaji_pokok' => 'nullable|numeric|min:0',
            'min_gaji' => 'nullable|numeric|min:0',
            'max_gaji' => 'nullable|numeric|min:0',
            'tunj_fungsional' => 'nullable|numeric|min:0',
            'tunj_komunikasi' => 'nullable|numeric|min:0',
            'tunj_struktural' => 'nullable|numeric|min:0',
            'tunj_jobdesc' => 'nullable|numeric|min:0',
            'tunj_kendaraan' => 'nullable|numeric|min:0',
            'tunj_pendidikan' => 'nullable|numeric|min:0',
            'tunj_masakerja' => 'nullable|numeric|min:0',
            'tunj_insentif' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'tunj_jamsostek' => 'nullable|numeric|min:0',
            'pot_angsuran' => 'nullable|numeric|min:0',
            'pot_pph' => 'nullable|numeric|min:0',
            'pot_bpjs' => 'nullable|numeric|min:0',
            'bpjs_pegawai' => 'nullable|numeric|min:0',
            'is_active' => 'nullable|boolean',
            'berlaku_mulai' => 'nullable|date',
            'berlaku_sampai' => 'nullable|date|after_or_equal:berlaku_mulai',
        ]);

        $numericFields = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural',
            'tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja',
            'tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek',
            'pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai',
            'min_gaji','max_gaji'];

        foreach ($numericFields as $f) {
            $validated[$f] = (float) ($validated[$f] ?? 0);
        }

        $validated['version'] = 1;

        $tier = SalaryTier::create($validated);

        $this->logAudit('created', 'Struktur gaji untuk ' . ($tier->position?->nama ?? '-') . ' ditambahkan', $tier, null, $tier->toArray());
        $this->addHistory('created', 'Struktur gaji baru dibuat', $tier);

        return response()->json(['success' => true, 'data' => $tier->load('position')], 201);
    }

    public function show(SalaryTier $salaryTier): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $salaryTier->load(['position', 'histories' => fn($q) => $q->latest()->limit(10)])]);
    }

    public function update(Request $request, SalaryTier $salaryTier): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'sometimes|exists:positions,id',
            'nama' => 'nullable|string|max:255',
            'grade_code' => 'nullable|string|max:5',
            'min_tahun' => 'sometimes|integer|min:0',
            'max_tahun' => 'nullable|integer|min:0|gt:min_tahun',
            'gaji_pokok' => 'nullable|numeric|min:0',
            'min_gaji' => 'nullable|numeric|min:0',
            'max_gaji' => 'nullable|numeric|min:0',
            'tunj_fungsional' => 'nullable|numeric|min:0',
            'tunj_komunikasi' => 'nullable|numeric|min:0',
            'tunj_struktural' => 'nullable|numeric|min:0',
            'tunj_jobdesc' => 'nullable|numeric|min:0',
            'tunj_kendaraan' => 'nullable|numeric|min:0',
            'tunj_pendidikan' => 'nullable|numeric|min:0',
            'tunj_masakerja' => 'nullable|numeric|min:0',
            'tunj_insentif' => 'nullable|numeric|min:0',
            'tunj_makan' => 'nullable|numeric|min:0',
            'tunj_pph' => 'nullable|numeric|min:0',
            'tunj_jamsostek' => 'nullable|numeric|min:0',
            'pot_angsuran' => 'nullable|numeric|min:0',
            'pot_pph' => 'nullable|numeric|min:0',
            'pot_bpjs' => 'nullable|numeric|min:0',
            'bpjs_pegawai' => 'nullable|numeric|min:0',
            'is_active' => 'nullable|boolean',
            'berlaku_mulai' => 'nullable|date',
            'berlaku_sampai' => 'nullable|date|after_or_equal:berlaku_mulai',
        ]);

        $numericFields = ['gaji_pokok','tunj_fungsional','tunj_komunikasi','tunj_struktural',
            'tunj_jobdesc','tunj_kendaraan','tunj_pendidikan','tunj_masakerja',
            'tunj_insentif','tunj_makan','tunj_pph','tunj_jamsostek',
            'pot_angsuran','pot_pph','pot_bpjs','bpjs_pegawai',
            'min_gaji','max_gaji'];

        foreach ($numericFields as $f) {
            if (array_key_exists($f, $validated)) {
                $validated[$f] = (float) ($validated[$f] ?? 0);
            }
        }

        $validated['version'] = ($salaryTier->version ?? 1) + 1;

        $old = $salaryTier->toArray();
        $salaryTier->update($validated);

        $this->logAudit('updated', 'Struktur gaji untuk ' . ($salaryTier->position?->nama ?? '-') . ' diperbarui', $salaryTier, $old, $salaryTier->toArray());
        $this->addHistory('updated', 'Data struktur gaji diperbarui (v' . $validated['version'] . ')', $salaryTier, $old, $salaryTier->toArray());

        return response()->json(['success' => true, 'data' => $salaryTier->load('position')]);
    }

    public function destroy(SalaryTier $salaryTier): JsonResponse
    {
        $old = $salaryTier->toArray();
        $posName = $salaryTier->position?->nama ?? '-';
        $salaryTier->delete();

        $this->logAudit('deleted', 'Struktur gaji untuk ' . $posName . ' dihapus', null, $old, null);

        return response()->json(['success' => true, 'message' => 'Struktur gaji berhasil dihapus.']);
    }

    public function saveVersion(Request $request, SalaryTier $salaryTier): JsonResponse
    {
        $request->validate([
            'change_summary' => 'nullable|string|max:255',
        ]);

        $newVersion = ($salaryTier->version ?? 1) + 1;

        $salaryTier->update(['version' => $newVersion]);

        $this->addHistory(
            'versioned',
            $request->change_summary ?? 'Versi ' . $newVersion . ' disimpan',
            $salaryTier,
            null,
            $salaryTier->toArray()
        );

        $this->logAudit('versioned', 'Versi ' . $newVersion . ' disimpan untuk ' . ($salaryTier->position?->nama ?? '-'), $salaryTier);

        return response()->json(['success' => true, 'data' => $salaryTier->load('position'), 'message' => 'Versi ' . $newVersion . ' berhasil disimpan']);
    }

    public function indexHistory(Request $request, SalaryTier $salaryTier): JsonResponse
    {
        $histories = $salaryTier->histories()
            ->with('user')
            ->orderByDesc('id')
            ->paginate($request->per_page ?? 50);

        return response()->json(['success' => true, 'data' => $histories]);
    }

    public function indexApprovals(): JsonResponse
    {
        $approvals = SalaryTierHistory::with(['salaryTier.position', 'user'])
            ->where('status', 'pending')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn($h) => [
                'id' => $h->id,
                'salary_tier_id' => $h->salary_tier_id,
                'position_name' => $h->salaryTier?->position?->nama ?? '-',
                'grade_code' => $h->salaryTier?->grade_code ?? '-',
                'action' => $h->action,
                'change_summary' => $h->change_summary,
                'version' => $h->version,
                'user_name' => $h->user?->name ?? 'System',
                'created_at' => $h->created_at,
            ]);

        return response()->json(['success' => true, 'data' => $approvals]);
    }

    public function processApproval(Request $request, int $id): JsonResponse
    {
        $request->validate(['action' => 'required|in:approve,reject']);

        $history = SalaryTierHistory::with('salaryTier')->findOrFail($id);
        if ($history->status !== 'pending') {
            return response()->json(['success' => false, 'message' => 'Approval sudah diproses'], 422);
        }

        if ($request->action === 'approve') {
            $history->update([
                'status' => 'approved',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);
            $this->logAudit('approved', 'Perubahan struktur gaji disetujui', $history->salaryTier);
        } else {
            $history->update([
                'status' => 'rejected',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
                'rejection_reason' => $request->reason,
            ]);
            $this->logAudit('rejected', 'Perubahan struktur gaji ditolak: ' . ($request->reason ?? '-'), $history->salaryTier);
        }

        return response()->json(['success' => true, 'data' => $history->fresh()->load('salaryTier')]);
    }

    public function auditTiers(): JsonResponse
    {
        $logs = AuditLog::where('model_type', 'App\Models\SalaryTier')
            ->with('user')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn($l) => [
                'id' => $l->id,
                'user_name' => $l->user?->name ?? 'System',
                'action' => $l->action,
                'detail' => $l->description,
                'created_at' => $l->created_at,
            ]);

        return response()->json(['success' => true, 'data' => $logs]);
    }

    public function previewSlip(SalaryTier $salaryTier): JsonResponse
    {
        $tier = $salaryTier->load('position');

        $totalTunj = collect([
            $tier->tunj_fungsional, $tier->tunj_komunikasi, $tier->tunj_struktural,
            $tier->tunj_jobdesc, $tier->tunj_kendaraan, $tier->tunj_pendidikan,
            $tier->tunj_masakerja, $tier->tunj_insentif, $tier->tunj_makan,
            $tier->tunj_pph, $tier->tunj_jamsostek,
        ])->sum();

        $totalPot = collect([
            $tier->pot_angsuran, $tier->pot_pph, $tier->pot_bpjs, $tier->bpjs_pegawai,
        ])->sum();

        $takeHome = ($tier->gaji_pokok ?? 0) + $totalTunj - $totalPot;

        return response()->json([
            'success' => true,
            'data' => [
                'position' => $tier->position?->nama ?? '-',
                'grade_code' => $tier->grade_code ?? '-',
                'gaji_pokok' => (float) ($tier->gaji_pokok ?? 0),
                'min_gaji' => (float) ($tier->min_gaji ?? 0),
                'max_gaji' => (float) ($tier->max_gaji ?? 0),
                'tunjangan' => [
                    'Fungsional' => (float) ($tier->tunj_fungsional ?? 0),
                    'Komunikasi' => (float) ($tier->tunj_komunikasi ?? 0),
                    'Struktural' => (float) ($tier->tunj_struktural ?? 0),
                    'Jobdesc' => (float) ($tier->tunj_jobdesc ?? 0),
                    'Transport' => (float) ($tier->tunj_kendaraan ?? 0),
                    'Pendidikan' => (float) ($tier->tunj_pendidikan ?? 0),
                    'Masa Kerja' => (float) ($tier->tunj_masakerja ?? 0),
                    'Insentif' => (float) ($tier->tunj_insentif ?? 0),
                    'Makan' => (float) ($tier->tunj_makan ?? 0),
                    'PPH' => (float) ($tier->tunj_pph ?? 0),
                    'Jamsostek' => (float) ($tier->tunj_jamsostek ?? 0),
                ],
                'potongan' => [
                    'Angsuran' => (float) ($tier->pot_angsuran ?? 0),
                    'PPH' => (float) ($tier->pot_pph ?? 0),
                    'BPJS' => (float) ($tier->pot_bpjs ?? 0),
                    'BPJS Pegawai' => (float) ($tier->bpjs_pegawai ?? 0),
                ],
                'total_tunjangan' => $totalTunj,
                'total_potongan' => $totalPot,
                'take_home_pay' => $takeHome,
                'berlaku_mulai' => $tier->berlaku_mulai,
                'berlaku_sampai' => $tier->berlaku_sampai,
                'version' => $tier->version ?? 1,
            ],
        ]);
    }

    public function calculate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'position_id' => 'required|exists:positions,id',
            'tanggal_masuk' => 'required|date',
        ]);

        $tahunKerja = Carbon::parse($validated['tanggal_masuk'])->diffInYears(Carbon::now());

        $tier = SalaryTier::where('position_id', $validated['position_id'])
            ->where('min_tahun', '<=', $tahunKerja)
            ->where(function ($q) use ($tahunKerja) {
                $q->whereNull('max_tahun')->orWhere('max_tahun', '>=', $tahunKerja);
            })
            ->where('is_active', true)
            ->first();

        if (!$tier) {
            $tier = SalaryTier::where('position_id', $validated['position_id'])
                ->where('is_active', true)
                ->orderBy('min_tahun', 'desc')
                ->first();
        }

        return response()->json([
            'success' => true,
            'data' => [
                'tahun_kerja' => $tahunKerja,
                'tier' => $tier ? $tier->load('position') : null,
            ],
        ]);
    }
}
