<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InsentifDepositoSetting;
use App\Models\InsentifDepositoSettingApproval;
use App\Models\InsentifDepositoAuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InsentifDepositoSettingController extends Controller
{
    private const DIRECTOR_ROLES = [
        'super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis',
    ];

    private const EDITABLE_FIELDS = [
        'rate_default',
        'rate_min',
        'rate_max',
        'pembagi_per_tahun',
        'catatan_laporan',
    ];

    private const NUMERIC_FIELDS = [
        'rate_default',
        'rate_min',
        'rate_max',
        'pembagi_per_tahun',
    ];

    private const STRING_FIELDS = [
        'catatan_laporan',
    ];

    private function isDirector(?string $role): bool
    {
        return $role && in_array($role, self::DIRECTOR_ROLES);
    }

    public function index(): JsonResponse
    {
        $settings = InsentifDepositoSetting::orderBy('id')->get();
        $pendingCount = InsentifDepositoSettingApproval::where('status', 'pending')->count();

        return response()->json([
            'success' => true,
            'data' => $settings,
            'pending_count' => $pendingCount,
        ]);
    }

    public function show(InsentifDepositoSetting $insentifDepositoSetting): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $insentifDepositoSetting->load('pendingApprovals.requester'),
        ]);
    }

    public function update(Request $request, InsentifDepositoSetting $insentifDepositoSetting): JsonResponse
    {
        $rules = [];
        foreach (self::NUMERIC_FIELDS as $field) {
            $rules[$field] = 'nullable|numeric|min:0';
        }
        $rules['rate_default'] = 'nullable|numeric|min:0|max:100';
        $rules['rate_min'] = 'nullable|numeric|min:0|max:100';
        $rules['rate_max'] = 'nullable|numeric|min:0|max:100';
        $rules['pembagi_per_tahun'] = 'nullable|numeric|min:1';
        $rules['catatan_laporan'] = 'nullable|string|max:1000';
        $rules['label'] = 'nullable|string|max:100';
        $rules['is_active'] = 'nullable|boolean';
        $rules['alasan_perubahan'] = 'required|string|max:500';

        $validated = $request->validate($rules);

        $user = $request->user();
        $isDirector = $this->isDirector($user?->role);

        if (isset($validated['rate_min']) && isset($validated['rate_max'])) {
            if ((float) $validated['rate_min'] > (float) $validated['rate_max']) {
                return response()->json([
                    'success' => false,
                    'message' => 'Rate minimum tidak boleh lebih besar dari rate maksimum',
                ], 422);
            }
        }

        $changes = [];
        foreach ($validated as $field => $newVal) {
            if (in_array($field, ['alasan_perubahan', 'label', 'is_active'])) continue;
            if (!in_array($field, self::EDITABLE_FIELDS)) continue;
            $oldVal = $insentifDepositoSetting->{$field};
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
                'data' => $insentifDepositoSetting,
                'message' => 'Tidak ada perubahan',
            ]);
        }

        if ($isDirector) {
            return $this->applyChanges($insentifDepositoSetting, $changes, $user, $validated);
        }

        return $this->createPendingApproval($insentifDepositoSetting, $changes, $user, $validated);
    }

    private function applyChanges(InsentifDepositoSetting $setting, array $changes, $user, array $validated): JsonResponse
    {
        DB::transaction(function () use ($setting, $changes, $user, $validated) {
            $updateData = array_diff_key($validated, ['alasan_perubahan' => '']);
            $setting->update(array_merge($updateData, ['approval_status' => 'approved']));

            foreach ($changes as $change) {
                InsentifDepositoAuditLog::create([
                    'insentif_deposito_setting_id' => $setting->id,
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
            'data' => $setting->fresh(),
            'message' => 'Setting insentif deposito berhasil diperbarui',
        ]);
    }

    private function createPendingApproval(InsentifDepositoSetting $setting, array $changes, $user, array $validated): JsonResponse
    {
        DB::transaction(function () use ($setting, $changes, $user, $validated) {
            $setting->update(['approval_status' => 'pending']);

            foreach ($changes as $change) {
                InsentifDepositoSettingApproval::create([
                    'insentif_deposito_setting_id' => $setting->id,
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
            'data' => $setting->fresh()->load('pendingApprovals'),
        ]);
    }

    public function pendingChanges(): JsonResponse
    {
        $pending = InsentifDepositoSettingApproval::with(['setting', 'requester'])
            ->where('status', 'pending')
            ->orderBy('created_at', 'desc')
            ->get()
            ->groupBy('insentif_deposito_setting_id')
            ->map(function ($items) {
                $first = $items->first();
                $fields = $items->pluck('field_changed')->unique()->values();
                return [
                    'id' => $first->id,
                    'insentif_deposito_setting_id' => $first->insentif_deposito_setting_id,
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

        $pendingItems = InsentifDepositoSettingApproval::with('setting')
            ->where('insentif_deposito_setting_id', $id)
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
                    InsentifDepositoAuditLog::create([
                        'insentif_deposito_setting_id' => $setting->id,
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
            'message' => "Perubahan setting insentif deposito berhasil {$actionLabel}",
            'data' => $setting->fresh()->load('pendingApprovals'),
        ]);
    }

    public function auditLog(Request $request): JsonResponse
    {
        $query = InsentifDepositoAuditLog::with(['setting', 'changer'])
            ->orderBy('created_at', 'desc');

        $data = $query->paginate($request->per_page ?? 50);
        return response()->json(['success' => true, 'data' => $data]);
    }

    public function approvalHistory(): JsonResponse
    {
        $history = InsentifDepositoSettingApproval::with(['setting', 'requester', 'approver'])
            ->whereIn('status', ['approved', 'rejected'])
            ->orderBy('created_at', 'desc')
            ->paginate(50);

        return response()->json(['success' => true, 'data' => $history]);
    }
}