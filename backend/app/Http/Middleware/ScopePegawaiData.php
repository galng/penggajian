<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ScopePegawaiData
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->role === 'pegawai') {
            $employee = $user->employee;

            if ($employee) {
                $request->merge(['employee_id' => $employee->id]);
            }
        }

        return $next($request);
    }
}
