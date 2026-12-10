<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Loan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\SalaryCompletenessService;

class LoanController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = Loan::with('employee.user');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($jenis = $request->jenis_pinjaman) {
            $query->where('jenis_pinjaman', $jenis);
        }

        if ($status = $request->status) {
            $query->where('status', $status);
        }

        $data = $query->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'jenis_pinjaman' => 'nullable|in:biasa,qardhul_hasan',
            'total_pinjaman' => 'required|numeric|min:0',
            'tenor' => 'required|integer|min:1',
            'keperluan' => 'nullable|string',
            'keterangan' => 'nullable|string',
        ]);

        $employee = Employee::findOrFail($validated['employee_id']);
        SalaryCompletenessService::assertPayrollParticipant((int) $employee->id);

        $jenis = $validated['jenis_pinjaman'] ?? 'biasa';

        if ($jenis === 'qardhul_hasan') {
            $totalAktif = Loan::where('employee_id', $employee->id)
                ->where('jenis_pinjaman', 'qardhul_hasan')
                ->where('status', 'active')
                ->sum('total_pinjaman');

            $limit = (float) $employee->saldo_limit_qardhul;
            if ($limit <= 0) {
                $limit = $employee->getLoanLimitByGrade();
            }
            $sisaLimit = $limit - $totalAktif;

            if ($validated['total_pinjaman'] > $sisaLimit) {
                return response()->json([
                    'success' => false,
                    'message' => 'Melebihi sisa limit Qardhul Hasan. Sisa limit: Rp ' . number_format($sisaLimit, 0, ',', '.'),
                ], 422);
            }
        }

        $angsuranPerbulan = round($validated['total_pinjaman'] / $validated['tenor'], 2);

        $gradeLimit = (float) $employee->saldo_limit_qardhul;
        if ($gradeLimit <= 0) $gradeLimit = $employee->getLoanLimitByGrade();

        $loan = Loan::create([
            'employee_id' => $validated['employee_id'],
            'jenis_pinjaman' => $jenis,
            'total_pinjaman' => $validated['total_pinjaman'],
            'angsuran_perbulan' => $angsuranPerbulan,
            'tenor' => $validated['tenor'],
            'sisa_angsuran' => $validated['tenor'],
            'status' => 'active',
            'keperluan' => $validated['keperluan'] ?? null,
            'keterangan' => $validated['keterangan'] ?? null,
            'saldo_limit' => $jenis === 'qardhul_hasan' ? $gradeLimit : 0,
        ]);

        return response()->json([
            'success' => true,
            'data' => $loan->load('employee.user'),
        ], 201);
    }

    public function show(Request $request, Loan $loan): JsonResponse
    {
        $this->denyIfNotOwnData($request, $loan);
        return response()->json([
            'success' => true,
            'data' => $loan->load('employee.user'),
        ]);
    }

    public function update(Request $request, Loan $loan): JsonResponse
    {
        $validated = $request->validate([
            'total_pinjaman' => 'nullable|numeric|min:0',
            'angsuran_perbulan' => 'nullable|numeric|min:0',
            'tenor' => 'nullable|integer|min:1',
            'sisa_angsuran' => 'nullable|integer|min:0',
            'status' => 'nullable|in:active,lunas,default',
            'keperluan' => 'nullable|string',
            'keterangan' => 'nullable|string',
        ]);

        $loan->update($validated);

        return response()->json([
            'success' => true,
            'data' => $loan->fresh()->load('employee.user'),
        ]);
    }

    public function destroy(Loan $loan): JsonResponse
    {
        $loan->delete();

        return response()->json([
            'success' => true,
            'message' => 'Pinjaman berhasil dihapus.',
        ]);
    }

    public function sisaLimit(Employee $employee): JsonResponse
    {
        $totalAktif = Loan::where('employee_id', $employee->id)
            ->where('jenis_pinjaman', 'qardhul_hasan')
            ->where('status', 'active')
            ->sum('total_pinjaman');

        $limit = (float) $employee->saldo_limit_qardhul;
        if ($limit <= 0) {
            $limit = $employee->getLoanLimitByGrade();
        }

        return response()->json([
            'success' => true,
            'data' => [
                'limit' => $limit,
                'terpakai' => (float) $totalAktif,
                'sisa' => max(0, $limit - $totalAktif),
            ],
        ]);
    }
}
