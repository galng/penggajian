<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OvertimeSetting;
use App\Models\OvertimeSettingApproval;
use App\Models\OvertimeAuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OvertimeSettingController extends Controller
{
    private const DIRECTOR_ROLES = [
        'super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis',
    ];

    private const EDITABLE_FIELDS = [
        'divisor_upah_per_jam',
        'uu_jam1_multiplier',
        'uu_selanjutnya_multiplier',
        'peraturan_jam1_multiplier',
        'bonus_makan',
        'bonus_makan_min_jam',
        'hari_kerja_8jam_multiplier',
        'hari_kerja_9jam_multiplier',
        'hari_kerja_10_12jam_multiplier',
        'luar_hari_kerja_3jam_multiplier',
        'luar_hari_kerja_max_jam',
    ];

    private const NUMERIC_FIELDS = [
        'divisor_upah_per_jam',
        'uu_jam1_multiplier',
        'uu_selanjutnya_multiplier',
        'peraturan_jam1_multiplier',
        'bonus_makan',
        'bonus_makan_min_jam',
        'hari_kerja_8jam_multiplier',
        'hari_kerja_9jam_multiplier',
        'hari_kerja_10_12jam_multiplier',
        'luar_hari_kerja_3jam_multiplier',
        'luar_hari_kerja_max_jam',
    ];

    private function isDirector(?string $role): bool
    {
        return $role && in_array($role, self::DIRECTOR_ROLES);
    }

    public function index(): JsonResponse
    {
        $settings = OvertimeSetting::orderBy('id')->get();
        $pendingCount = OvertimeSettingApproval::where('status', 'pending')->count();

        return response()->json([
            'success' => true,
            'data' => $settings,
            'pending_count' => $pendingCount,
        ]);
    }

    public function show(OvertimeSetting $overtimeSetting): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $overtimeSetting->load('pendingApprovals.requester'),
        ]);
    }

    public function update(Request $request, OvertimeSetting $overtimeSetting): JsonResponse
    {
        $rules = [];
        foreach (self::EDITABLE_FIELDS as $field) {
            $rules[$field] = 'nullable|numeric|min:0';
        }
        $rules['label'] = 'nullable|string|max:100';
        $rules['is_active'] = 'nullable|boolean';

        $validated = $request->validate($rules);

        $user = $request->user();

        $changes = [];
        foreach ($validated as $field => $newVal) {
            if (in_array($field, ['label', 'is_active'])) continue;
            if (!in_array($field, self::EDITABLE_FIELDS)) continue;
            $oldVal = $overtimeSetting->{$field};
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
                'data' => $overtimeSetting,
                'message' => 'Tidak ada perubahan',
            ]);
        }

        return $this->applyChanges($overtimeSetting, $changes, $user, $validated);
    }

    private function applyChanges(OvertimeSetting $overtimeSetting, array $changes, $user, array $validated): JsonResponse
    {
        DB::transaction(function () use ($overtimeSetting, $changes, $user, $validated) {
            $overtimeSetting->update(array_merge($validated, ['approval_status' => 'approved']));

            foreach ($changes as $change) {
                OvertimeAuditLog::create([
                    'overtime_setting_id' => $overtimeSetting->id,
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
            'data' => $overtimeSetting->fresh(),
            'message' => 'Setting lembur berhasil diperbarui',
        ]);
    }

    public function pendingChanges(): JsonResponse
    {
        $pending = OvertimeSettingApproval::with(['setting', 'requester'])
            ->where('status', 'pending')
            ->orderBy('created_at', 'desc')
            ->get()
            ->groupBy('overtime_setting_id')
            ->map(function ($items) {
                $first = $items->first();
                $fields = $items->pluck('field_changed')->unique()->values();
                return [
                    'id' => $first->id,
                    'overtime_setting_id' => $first->overtime_setting_id,
                    'label' => $first->setting?->label,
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

        $pendingItems = OvertimeSettingApproval::with('setting')
            ->where('overtime_setting_id', $id)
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
                    OvertimeAuditLog::create([
                        'overtime_setting_id' => $setting->id,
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
                    if (in_array($field, self::NUMERIC_FIELDS)) {
                        $updateData[$field] = (float) $item->new_value;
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
            'message' => "Perubahan setting lembur berhasil {$actionLabel}",
            'data' => $setting->fresh()->load('pendingApprovals'),
        ]);
    }

    public function auditLog(Request $request): JsonResponse
    {
        $query = OvertimeAuditLog::with(['setting', 'changer'])
            ->orderBy('created_at', 'desc');

        $data = $query->paginate($request->per_page ?? 50);
        return response()->json(['success' => true, 'data' => $data]);
    }

    public function approvalHistory(): JsonResponse
    {
        $history = OvertimeSettingApproval::with(['setting', 'requester', 'approver'])
            ->whereIn('status', ['approved', 'rejected'])
            ->orderBy('created_at', 'desc')
            ->paginate(50);

        return response()->json(['success' => true, 'data' => $history]);
    }
}
