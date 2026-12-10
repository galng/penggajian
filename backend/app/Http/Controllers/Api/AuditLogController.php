<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = AuditLog::with('user')
            ->orderBy('created_at', 'desc');

        if ($request->action) {
            $query->where('action', $request->action);
        }

        if ($request->user_id) {
            $query->where('user_id', $request->user_id);
        }

        if ($request->search) {
            $q = $request->search;
            $query->where(function ($qb) use ($q) {
                $qb->where('description', 'like', "%{$q}%")
                    ->orWhereHas('user', fn($u) => $u->where('name', 'like', "%{$q}%"));
            });
        }

        $data = $query->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function show(AuditLog $auditLog): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $auditLog->load('user'),
        ]);
    }

    public function verifyChain(): JsonResponse
    {
        $results = AuditLog::verifyChain();

        $total = count($results);
        $valid = count(array_filter($results, fn($r) => $r['hash_valid'] && $r['chain_valid']));

        return response()->json([
            'success' => true,
            'data' => [
                'total_logs' => $total,
                'valid_logs' => $valid,
                'tampered' => $total - $valid,
                'details' => $results,
            ],
        ]);
    }
}
