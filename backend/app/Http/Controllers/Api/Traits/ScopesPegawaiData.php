<?php

namespace App\Http\Controllers\Api\Traits;

use Illuminate\Http\Request;

trait ScopesPegawaiData
{
    protected function denyIfNotOwnData(Request $request, $model): void
    {
        if ($request->user()->role !== 'pegawai') return;

        $empId = $request->user()->employee?->id;
        $modelEmpId = $model->employee_id ?? $model->id ?? null;

        if (!$empId || $modelEmpId != $empId) {
            response()->json([
                'success' => false,
                'message' => 'Anda tidak memiliki akses ke data ini.',
            ], 403)->send();
            exit;
        }
    }
}
