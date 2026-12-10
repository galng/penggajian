<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApprovalStage;
use App\Models\AuditLog;
use App\Models\MonthlyAttendance;
use App\Models\Payroll;
use App\Models\PPH21Calculation;
use App\Models\SalaryGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ApprovalController extends Controller
{
    private array $modelMap = [
        'salary_group' => \App\Models\SalaryGroup::class,
        'pph21' => \App\Models\PPH21Calculation::class,
        'bpjs' => \App\Models\BpjsCalculation::class,
        'attendance' => \App\Models\MonthlyAttendance::class,
        'overtime' => \App\Models\Overtime::class,
        'incentive' => \App\Models\ProductivityIncentive::class,
        'payroll' => \App\Models\Payroll::class,
        'incentive_deposito' => \App\Models\Incentive::class,
        'insentif_tambahan' => \App\Models\InsentifTambahan::class,
        'loan' => \App\Models\Loan::class,
    ];

    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'model' => 'required|string',
            'id' => 'required|integer',
            'security_pin' => 'required|string|digits:6',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
        ]);

        $user = $request->user();

        if (!in_array($user->role, ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis', 'kepala_divisi', 'kepala_cabang', 'supervisor'])) {
            return response()->json([
                'success' => false,
                'message' => 'Anda tidak memiliki akses untuk verifikasi.',
            ], 403);
        }

        if (!$user->hasPin()) {
            return response()->json([
                'success' => false,
                'message' => 'Anda harus mengatur PIN keamanan terlebih dahulu.',
            ], 403);
        }

        if (!$user->verifyPin($validated['security_pin'])) {
            AuditLog::log('PIN_VERIFY_FAILED', 'Verifikasi PIN gagal untuk approve', null, null, [
                'model' => $validated['model'],
                'id' => $validated['id'],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'PIN keamanan salah.',
            ], 403);
        }

        $modelClass = $this->resolveModel($validated['model']);
        if (!$modelClass) {
            return response()->json(['success' => false, 'message' => 'Model tidak valid.'], 400);
        }

        $record = $modelClass::findOrFail($validated['id']);

        if ($validated['model'] === 'payroll') {
            if ($record->status !== 'draft') {
                return response()->json([
                    'success' => false,
                    'message' => 'Hanya payroll dengan status draft yang bisa diverifikasi.',
                ], 422);
            }
        }

        $oldValues = $record->toArray();

        $record->update([
            'verified_by' => $user->id,
            'verified_at' => now(),
        ]);

        if ($validated['model'] === 'salary_group') {
            $record->update(['status' => 'verified']);

            $payroll = Payroll::where('employee_id', $record->employee_id)
                ->where('periode', $record->periode)
                ->first();

            if (!$payroll) {
                Payroll::create([
                    'employee_id' => $record->employee_id,
                    'periode' => $record->periode,
                    'status' => 'verified',
                    'verified_by' => $user->id,
                    'verified_at' => now(),
                    'uuid' => (string) Str::uuid(),
                ]);
            } else {
                $payroll->update([
                    'verified_by' => $user->id,
                    'verified_at' => now(),
                    'status' => 'verified',
                ]);
            }
        } elseif ($validated['model'] === 'payroll') {
            $record->update(['status' => 'verified']);
        }

        $record->fresh();

        ApprovalStage::create([
            'approvable_type' => $modelClass,
            'approvable_id' => $record->id,
            'user_id' => $user->id,
            'stage' => 'verify',
            'status' => 'approved',
            'security_pin_verified' => 'yes',
            'ip_address' => $request->ip(),
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
        ]);

        AuditLog::log('VERIFY', "Verifikasi {$validated['model']} #{$record->id}", $record, $oldValues, $record->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Data berhasil diverifikasi dengan PIN.',
            'data' => $record->fresh(),
        ]);
    }

    public function approve(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'model' => 'required|string',
            'id' => 'required|integer',
            'security_pin' => 'required|string|digits:6',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
        ]);

        $user = $request->user();

        if (!in_array($user->role, ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis'])) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya Direktur yang dapat menyetujui.',
            ], 403);
        }

        if (!$user->hasPin()) {
            return response()->json([
                'success' => false,
                'message' => 'Anda harus mengatur PIN keamanan terlebih dahulu.',
            ], 403);
        }

        if (!$user->verifyPin($validated['security_pin'])) {
            AuditLog::log('PIN_APPROVE_FAILED', 'Verifikasi PIN gagal untuk approve', null, null, [
                'model' => $validated['model'],
                'id' => $validated['id'],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'PIN keamanan salah.',
            ], 403);
        }

        $modelClass = $this->resolveModel($validated['model']);
        if (!$modelClass) {
            return response()->json(['success' => false, 'message' => 'Model tidak valid.'], 400);
        }

        $record = $modelClass::findOrFail($validated['id']);

        if ($validated['model'] === 'payroll') {
            if ($record->status !== 'verified') {
                return response()->json([
                    'success' => false,
                    'message' => 'Payroll harus diverifikasi terlebih dahulu sebelum disetujui.',
                ], 422);
            }
        } else {
            if (!$record->verified_by) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data harus diverifikasi terlebih dahulu.',
                ], 422);
            }
        }

        $oldValues = $record->toArray();

        $record->update([
            'approved_by' => $user->id,
            'approved_at' => now(),
        ]);

        if ($validated['model'] === 'salary_group') {
            $record->update(['status' => 'approved']);

            $payroll = Payroll::where('employee_id', $record->employee_id)
                ->where('periode', $record->periode)
                ->first();

            if (!$payroll) {
                $payroll = Payroll::create([
                    'employee_id' => $record->employee_id,
                    'periode' => $record->periode,
                    'status' => 'approved',
                    'approved_by' => $user->id,
                    'approved_at' => now(),
                    'uuid' => (string) Str::uuid(),
                ]);
            } else {
                $payroll->update([
                    'approved_by' => $user->id,
                    'approved_at' => now(),
                    'status' => 'approved',
                ]);
            }
        } elseif ($validated['model'] === 'payroll') {
            $record->update(['status' => 'approved']);
        }

        $record->fresh();

        ApprovalStage::create([
            'approvable_type' => $modelClass,
            'approvable_id' => $record->id,
            'user_id' => $user->id,
            'stage' => 'approve',
            'status' => 'approved',
            'security_pin_verified' => 'yes',
            'ip_address' => $request->ip(),
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
        ]);

        AuditLog::log('APPROVE', "Approve {$validated['model']} #{$record->id}", $record, $oldValues, $record->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Data berhasil disetujui dengan PIN.',
            'data' => $record->fresh(),
        ]);
    }

    public function pay(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => 'required|integer',
            'model' => 'nullable|string',
            'security_pin' => 'required|string|digits:6',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
        ]);

        $user = $request->user();

        if (!in_array($user->role, ['super_administrator', 'direktur_utama', 'direktur_operasional', 'direktur_bisnis'])) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya Direktur yang dapat melepaskan pembayaran.',
            ], 403);
        }

        if (!$user->hasPin()) {
            return response()->json([
                'success' => false,
                'message' => 'Anda harus mengatur PIN keamanan terlebih dahulu.',
            ], 403);
        }

        if (!$user->verifyPin($validated['security_pin'])) {
            AuditLog::log('PIN_PAY_FAILED', 'Verifikasi PIN gagal untuk pay', null, null, [
                'model' => $validated['model'] ?? 'payroll',
                'id' => $validated['id'],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'PIN keamanan salah.',
            ], 403);
        }

        // Resolve payroll: only payroll and salary_group models support payment
        $model = $validated['model'] ?? 'payroll';
        if (!in_array($model, ['payroll', 'salary_group'])) {
            return response()->json([
                'success' => false,
                'message' => 'Model ini tidak mendukung pembayaran.',
            ], 422);
        }

        if ($model === 'salary_group') {
            $salaryGroup = SalaryGroup::findOrFail($validated['id']);
            $payroll = Payroll::where('employee_id', $salaryGroup->employee_id)
                ->where('periode', $salaryGroup->periode)
                ->first();
            if (!$payroll) {
                $payroll = Payroll::create([
                    'employee_id' => $salaryGroup->employee_id,
                    'periode' => $salaryGroup->periode,
                    'status' => 'approved',
                    'approved_by' => $salaryGroup->approved_by ?? $user->id,
                    'approved_at' => $salaryGroup->approved_at ?? now(),
                    'uuid' => (string) Str::uuid(),
                ]);
            } elseif ($payroll->status !== 'approved' && $salaryGroup->status === 'approved') {
                $payroll->update([
                    'approved_by' => $salaryGroup->approved_by ?? $user->id,
                    'approved_at' => $salaryGroup->approved_at ?? now(),
                    'status' => 'approved',
                ]);
            }
        } else {
            $payroll = Payroll::findOrFail($validated['id']);
        }

        if ($payroll->status !== 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Payroll harus disetujui sebelum dibayarkan.',
            ], 422);
        }

        // Check PPH21 is approved before allowing payment
        $pph21 = PPH21Calculation::where('employee_id', $payroll->employee_id)
            ->where('periode', $payroll->periode)
            ->first();
        if (!$pph21 || !$pph21->approved_by) {
            return response()->json([
                'success' => false,
                'message' => 'PPh 21 (Pajak) untuk karyawan ini pada periode ini harus disetujui terlebih dahulu sebelum dibayarkan.',
            ], 422);
        }

        $oldValues = $payroll->toArray();

        $payroll->update([
            'status' => 'paid',
            'paid_by' => $user->id,
            'paid_at' => now(),
        ]);

        // Sync salary_group status if paying through salary_group
        if ($model === 'salary_group' && isset($salaryGroup)) {
            $salaryGroup->update(['status' => 'paid']);
        }

        ApprovalStage::create([
            'approvable_type' => Payroll::class,
            'approvable_id' => $payroll->id,
            'user_id' => $user->id,
            'stage' => 'pay',
            'status' => 'approved',
            'security_pin_verified' => 'yes',
            'ip_address' => $request->ip(),
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
        ]);

        AuditLog::log('PAY', "Pembayaran payroll #{$payroll->id} periode {$payroll->periode}", $payroll, $oldValues, $payroll->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Payroll berhasil dibayarkan.',
            'data' => $payroll->fresh(),
        ]);
    }

    public function setupPin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'security_pin' => 'required|string|digits:6|confirmed',
        ]);

        $user = $request->user();

        if ($user->hasPin()) {
            return response()->json([
                'success' => false,
                'message' => 'PIN sudah diatur. Gunakan fitur Ubah PIN untuk mengganti.',
            ], 422);
        }

        $user->update([
            'security_pin' => $validated['security_pin'],
            'pin_set_at' => now(),
        ]);

        AuditLog::log('PIN_SETUP', 'PIN keamanan berhasil diatur', $user);

        return response()->json([
            'success' => true,
            'message' => 'PIN keamanan berhasil diatur.',
        ]);
    }

    public function changePin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_pin' => 'required|string|digits:6',
            'new_pin' => 'required|string|digits:6|confirmed',
        ]);

        $user = $request->user();

        if (!$user->hasPin() || !$user->verifyPin($validated['current_pin'])) {
            return response()->json([
                'success' => false,
                'message' => 'PIN saat ini salah.',
            ], 403);
        }

        $user->update([
            'security_pin' => $validated['new_pin'],
            'pin_set_at' => now(),
        ]);

        AuditLog::log('PIN_CHANGE', 'PIN keamanan berhasil diubah', $user);

        return response()->json([
            'success' => true,
            'message' => 'PIN keamanan berhasil diubah.',
        ]);
    }

    private function resolveModel(string $model): ?string
    {
        return $this->modelMap[$model] ?? null;
    }
}
