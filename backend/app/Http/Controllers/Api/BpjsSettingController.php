<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BpjsSetting;
use App\Models\BpjsSettingApproval;
use App\Models\BpjsAuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BpjsSettingController extends Controller
{
    private const DIRECTOR_ROLES = [
        'super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis',
    ];

    private function isDirector(?string $role): bool
    {
        return $role && in_array($role, self::DIRECTOR_ROLES);
    }

    public function index(): JsonResponse
    {
        $settings = BpjsSetting::orderBy('component')->get();
        $pendingCount = BpjsSettingApproval::where('status', 'pending')->count();

        return response()->json([
            'success' => true,
            'data' => $settings,
            'pending_count' => $pendingCount,
        ]);
    }

    public function show(BpjsSetting $bpjsSetting): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $bpjsSetting->load('pendingApprovals.requester'),
        ]);
    }

    public function update(Request $request, BpjsSetting $bpjsSetting): JsonResponse
    {
        $validated = $request->validate([
            'company_rate' => 'nullable|numeric|min:0|max:100',
            'employee_rate' => 'nullable|numeric|min:0|max:100',
            'dasar_perhitungan' => 'nullable|string|max:50',
            'formula' => 'nullable|string',
            'max_wage' => 'nullable|numeric|min:0',
            'rounding_method' => 'nullable|string|max:30',
            'fixed_component' => 'nullable|numeric|min:0',
            'komponen_gaji' => 'nullable|array',
            'is_active' => 'nullable|boolean',
            'alasan_perubahan' => 'required|string|max:500',
        ]);

        $user = $request->user();
        $isDirector = $this->isDirector($user?->role);

        $changes = [];
        foreach ($validated as $field => $newVal) {
            if ($field === 'alasan_perubahan') continue;
            $oldVal = $bpjsSetting->{$field};
            $oldStr = is_array($oldVal) ? json_encode($oldVal) : (string) $oldVal;
            $newStr = is_array($newVal) ? json_encode($newVal) : (string) $newVal;
            if ($oldStr !== $newStr) {
                $changes[] = [
                    'field' => $field,
                    'old_value' => $oldStr,
                    'new_value' => $newStr,
                ];
            }
        }

        if (empty($changes)) {
            return response()->json([
                'success' => true,
                'data' => $bpjsSetting,
                'message' => 'Tidak ada perubahan',
            ]);
        }

        if ($isDirector) {
            return $this->applyChanges($bpjsSetting, $changes, $user, $validated);
        }

        return $this->createPendingApproval($bpjsSetting, $changes, $user, $validated);
    }

    private function applyChanges(BpjsSetting $bpjsSetting, array $changes, $user, array $validated): JsonResponse
    {
        DB::transaction(function () use ($bpjsSetting, $changes, $user, $validated) {
            $updateData = array_diff_key($validated, ['alasan_perubahan' => '']);
            $bpjsSetting->update(array_merge($updateData, ['approval_status' => 'approved']));

            foreach ($changes as $change) {
                BpjsAuditLog::create([
                    'bpjs_setting_id' => $bpjsSetting->id,
                    'action' => 'updated',
                    'field_changed' => $change['field'],
                    'old_value' => $change['old_value'],
                    'new_value' => $change['new_value'],
                    'changed_by' => $user?->id,
                ]);
            }
        });

        return response()->json([
            'success' => true,
            'data' => $bpjsSetting->fresh(),
            'message' => 'Setting BPJS berhasil diperbarui',
        ]);
    }

    private function createPendingApproval(BpjsSetting $bpjsSetting, array $changes, $user, array $validated): JsonResponse
    {
        $changeSummary = collect($changes)->map(fn($c) => $c['field'] . ': ' . $c['old_value'] . ' → ' . $c['new_value'])->implode('; ');

        DB::transaction(function () use ($bpjsSetting, $changes, $user, $changeSummary, $validated) {
            $bpjsSetting->update(['approval_status' => 'pending']);

            foreach ($changes as $change) {
                BpjsSettingApproval::create([
                    'bpjs_setting_id' => $bpjsSetting->id,
                    'requested_by' => $user?->id,
                    'action' => 'updated',
                    'field_changed' => $change['field'],
                    'old_value' => $change['old_value'],
                    'new_value' => $change['new_value'],
                    'alasan_perubahan' => $validated['alasan_perubahan'] ?? null,
                    'status' => 'pending',
                ]);
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Perubahan memerlukan persetujuan direksi. Permintaan telah dikirim.',
            'data' => $bpjsSetting->fresh()->load('pendingApprovals'),
        ]);
    }

    public function updateBulk(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*.component' => 'required|string|in:JHT,JKK,JKM,JP,JPK',
            'settings.*.company_rate' => 'nullable|numeric|min:0|max:100',
            'settings.*.employee_rate' => 'nullable|numeric|min:0|max:100',
            'settings.*.dasar_perhitungan' => 'nullable|string|max:50',
            'settings.*.max_wage' => 'nullable|numeric|min:0',
            'settings.*.rounding_method' => 'nullable|string|max:30',
            'settings.*.fixed_component' => 'nullable|numeric|min:0',
            'settings.*.komponen_gaji' => 'nullable|array',
            'alasan_perubahan' => 'required|string|max:500',
        ]);

        $user = $request->user();
        $isDirector = $this->isDirector($user?->role);
        $allChanges = [];
        $hasAnyChange = false;

        DB::transaction(function () use ($validated, $user, $isDirector, &$allChanges, &$hasAnyChange) {
            foreach ($validated['settings'] as $data) {
                $setting = BpjsSetting::where('component', $data['component'])->first();
                if (!$setting) continue;

                $changes = [];
                foreach ($data as $field => $newVal) {
                    if ($field === 'component') continue;
                    if (!array_key_exists($field, $setting->toArray())) continue;
                    $oldVal = $setting->{$field};
                    $oldStr = is_array($oldVal) ? json_encode($oldVal) : (string) $oldVal;
                    $newStr = is_array($newVal) ? json_encode($newVal) : (string) $newVal;
                    if ($oldStr !== $newStr) {
                        $changes[] = ['field' => $field, 'old_value' => $oldStr, 'new_value' => $newStr];
                    }
                }

                if (empty($changes)) continue;
                $hasAnyChange = true;

                if ($isDirector) {
                    $setting->update(array_merge($data, ['approval_status' => 'approved']));
                    foreach ($changes as $c) {
                        BpjsAuditLog::create([
                            'bpjs_setting_id' => $setting->id,
                            'action' => 'updated',
                            'field_changed' => $c['field'],
                            'old_value' => $c['old_value'],
                            'new_value' => $c['new_value'],
                            'changed_by' => $user?->id,
                        ]);
                    }
                } else {
                    $setting->update(['approval_status' => 'pending']);
                    foreach ($changes as $c) {
                        BpjsSettingApproval::create([
                            'bpjs_setting_id' => $setting->id,
                            'requested_by' => $user?->id,
                            'action' => 'updated',
                            'field_changed' => $c['field'],
                            'old_value' => $c['old_value'],
                            'new_value' => $c['new_value'],
                            'alasan_perubahan' => $validated['alasan_perubahan'] ?? null,
                            'status' => 'pending',
                        ]);
                    }
                }

                $allChanges[] = $setting->fresh();
            }
        });

        if (!$hasAnyChange) {
            return response()->json(['success' => true, 'data' => [], 'message' => 'Tidak ada perubahan']);
        }

        $msg = $isDirector
            ? 'Semua setting BPJS berhasil diperbarui'
            : 'Perubahan memerlukan persetujuan direksi. Permintaan telah dikirim.';

        return response()->json(['success' => true, 'data' => $allChanges, 'message' => $msg]);
    }

    public function pendingChanges(): JsonResponse
    {
        $pending = BpjsSettingApproval::with(['setting', 'requester'])
            ->where('status', 'pending')
            ->orderBy('created_at', 'desc')
            ->get()
            ->groupBy('bpjs_setting_id')
            ->map(function ($items) {
                $first = $items->first();
                $fields = $items->pluck('field_changed')->unique()->values();
                return [
                    'id' => $first->id,
                    'bpjs_setting_id' => $first->bpjs_setting_id,
                    'component' => $first->setting?->component,
                    'fields' => $fields,
                    'changes' => $items->map(fn($i) => [
                        'field' => $i->field_changed,
                        'old_value' => $i->old_value,
                        'new_value' => $i->new_value,
                    ]),
                    'requested_by' => $first->requester?->name,
                    'alasan_perubahan' => $first->alasan_perubahan,
                    'created_at' => $first->created_at,
                ];
            })->values();

        return response()->json([
            'success' => true,
            'data' => $pending,
            'total' => $pending->count(),
        ]);
    }

    public function processApproval(Request $request, $id): JsonResponse
    {
        $validated = $request->validate([
            'action' => 'required|in:approve,reject',
            'rejection_reason' => 'required_if:action,reject|string|max:500',
        ]);

        $user = $request->user();
        if (!$this->isDirector($user?->role)) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya direktur yang dapat menyetujui perubahan',
            ], 403);
        }

        $pendingItems = BpjsSettingApproval::with('setting')
            ->where('bpjs_setting_id', $id)
            ->where('status', 'pending')
            ->get();

        if ($pendingItems->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak ada perubahan yang menunggu persetujuan',
            ], 404);
        }

        $setting = $pendingItems->first()->setting;

        DB::transaction(function () use ($pendingItems, $setting, $validated, $user) {
            $now = now();

            foreach ($pendingItems as $item) {
                $item->update([
                    'status' => $validated['action'],
                    'approved_by' => $user->id,
                    'approved_at' => $now,
                    'rejection_reason' => $validated['rejection_reason'] ?? null,
                ]);

                if ($validated['action'] === 'approve') {
                    BpjsAuditLog::create([
                        'bpjs_setting_id' => $setting->id,
                        'action' => 'updated',
                        'field_changed' => $item->field_changed,
                        'old_value' => $item->old_value,
                        'new_value' => $item->new_value,
                        'changed_by' => $user->id,
                    ]);
                }
            }

            if ($validated['action'] === 'approve') {
                $updateData = [];
                foreach ($pendingItems as $item) {
                    $field = $item->field_changed;
                    if (in_array($field, ['company_rate', 'employee_rate', 'fixed_component', 'max_wage'])) {
                        $updateData[$field] = (float) $item->new_value;
                    } elseif ($field === 'komponen_gaji') {
                        $updateData[$field] = json_decode($item->new_value, true);
                    } elseif ($field === 'is_active') {
                        $updateData[$field] = $item->new_value === '1' || $item->new_value === 'true';
                    } else {
                        $updateData[$field] = $item->new_value;
                    }
                }
                $updateData['approval_status'] = 'approved';
                $setting->update($updateData);
            } else {
                $setting->update(['approval_status' => 'approved']);
            }
        });

        $actionLabel = $validated['action'] === 'approve' ? 'disetujui' : 'ditolak';

        return response()->json([
            'success' => true,
            'message' => "Perubahan setting BPJS berhasil {$actionLabel}",
            'data' => $setting->fresh()->load('pendingApprovals'),
        ]);
    }

    public function auditLog(Request $request): JsonResponse
    {
        $query = BpjsAuditLog::with(['setting', 'changer'])
            ->orderBy('created_at', 'desc');

        if ($component = $request->component) {
            $setting = BpjsSetting::where('component', $component)->first();
            if ($setting) {
                $query->where('bpjs_setting_id', $setting->id);
            }
        }

        $data = $query->paginate($request->per_page ?? 50);
        return response()->json(['success' => true, 'data' => $data]);
    }

    public function approvalHistory(): JsonResponse
    {
        $history = BpjsSettingApproval::with(['setting', 'requester', 'approver'])
            ->whereIn('status', ['approved', 'rejected'])
            ->orderBy('created_at', 'desc')
            ->paginate(50);

        return response()->json(['success' => true, 'data' => $history]);
    }

    public function calculatePreview(Request $request): JsonResponse
    {
        $request->validate([
            'dasar' => 'required|numeric|min:0',
        ]);

        $dasar = (float) $request->dasar;
        $settings = BpjsSetting::where('is_active', true)->get();
        $results = [];

        foreach ($settings as $s) {
            $dasarCalc = $dasar;
            if ($s->max_wage && $dasarCalc > $s->max_wage) {
                $dasarCalc = $s->max_wage;
            }

            $results[] = [
                'component' => $s->component,
                'company_rate' => $s->company_rate,
                'employee_rate' => $s->employee_rate,
                'dasar' => $dasarCalc,
                'company_amount' => round($dasarCalc * ($s->company_rate / 100), 2),
                'employee_amount' => round($dasarCalc * ($s->employee_rate / 100), 2),
                'fixed_component' => $s->fixed_component,
                'dasar_perhitungan' => $s->dasar_perhitungan,
                'max_wage' => $s->max_wage,
                'rounding_method' => $s->rounding_method,
            ];
        }

        return response()->json(['success' => true, 'data' => $results]);
    }
}
