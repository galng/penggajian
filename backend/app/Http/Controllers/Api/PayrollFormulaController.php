<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PayrollFormula;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PayrollFormulaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = PayrollFormula::query()->with('creator:id,name');

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('description', 'like', "%{$s}%")
                  ->orWhere('formula_text', 'like', "%{$s}%");
            });
        }

        $formulas = $query->orderBy('sort_order')->orderBy('name')->get();

        return response()->json(['success' => true, 'data' => $formulas]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:200',
            'description' => 'nullable|string',
            'category' => 'required|in:main_formula,component_formula,conditional,custom',
            'formula_text' => 'required|string',
            'variables' => 'nullable|array',
            'variables.*' => 'string',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $validated['created_by'] = $request->user()->id;
        $validated['is_system'] = false;

        $formula = PayrollFormula::create($validated);

        return response()->json(['success' => true, 'data' => $formula->load('creator:id,name')], 201);
    }

    public function show(PayrollFormula $payrollFormula): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $payrollFormula->load('creator:id,name')]);
    }

    public function update(Request $request, PayrollFormula $payrollFormula): JsonResponse
    {
        if ($payrollFormula->is_system) {
            return response()->json(['success' => false, 'message' => 'Formula sistem tidak bisa diubah'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:200',
            'description' => 'nullable|string',
            'category' => 'sometimes|in:main_formula,component_formula,conditional,custom',
            'formula_text' => 'sometimes|string',
            'variables' => 'nullable|array',
            'variables.*' => 'string',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
        ]);

        $payrollFormula->update($validated);

        return response()->json(['success' => true, 'data' => $payrollFormula->load('creator:id,name')]);
    }

    public function toggleActive(PayrollFormula $payrollFormula): JsonResponse
    {
        $payrollFormula->update(['is_active' => !$payrollFormula->is_active]);

        return response()->json([
            'success' => true,
            'data' => $payrollFormula,
            'message' => $payrollFormula->is_active ? 'Formula diaktifkan' : 'Formula dinonaktifkan',
        ]);
    }

    public function destroy(PayrollFormula $payrollFormula): JsonResponse
    {
        if ($payrollFormula->is_system) {
            return response()->json(['success' => false, 'message' => 'Formula sistem tidak bisa dihapus'], 403);
        }

        $payrollFormula->delete();

        return response()->json(['success' => true, 'message' => 'Formula dihapus']);
    }

    public function simulate(Request $request): JsonResponse
    {
        $request->validate([
            'formula_text' => 'required|string',
            'sample_values' => 'required|array',
        ]);

        $formulaText = $request->formula_text;
        $sampleValues = $request->sample_values;

        $result = $this->evaluateFormula($formulaText, $sampleValues);

        return response()->json([
            'success' => true,
            'data' => [
                'formula' => $formulaText,
                'sample_values' => $sampleValues,
                'result' => $result,
                'error' => is_string($result) ? $result : null,
            ],
        ]);
    }

    private function evaluateFormula(string $formula, array $values): float|string
    {
        try {
            $expression = $formula;

            foreach ($values as $key => $val) {
                if (is_numeric($val)) {
                    $expression = str_replace('{' . $key . '}', (string)$val, $expression);
                } else {
                    $expression = str_replace('{' . $key . '}', "'" . addslashes((string)$val) . "'", $expression);
                }
            }

            $expression = str_replace('=', '', $expression);
            $expression = str_replace('x', '*', $expression);
            $expression = preg_replace('/\bAND\b/i', '&&', $expression);
            $expression = preg_replace('/\bOR\b/i', '||', $expression);

            $safe = preg_replace('/[^0-9+\-*\/%.()<>!&=| \t\n\r]/', '', $expression);

            $result = @eval("return $safe;");
            if ($result === false) return 'Error evaluating expression';
            return round((float)$result, 2);
        } catch (\Throwable $e) {
            return 'Error: ' . $e->getMessage();
        }
    }
}
