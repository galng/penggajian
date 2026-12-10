<?php

namespace App\Http\Middleware;

use App\Models\AuditLog as AuditLogModel;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuditLog
{
    public function handle(Request $request, Closure $next, string ...$actions): Response
    {
        $response = $next($request);

        if (in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'])) {
            $action = $actions[0] ?? $request->method();
            $route = $request->route();

            if ($route) {
                $routeName = $route->getName() ?? $request->path();
                $description = "{$request->method()} {$request->path()}";

                AuditLogModel::log(
                    action: $action,
                    description: $description,
                    newValues: $request->method() !== 'DELETE' ? $request->all() : null,
                );
            }
        }

        return $response;
    }
}
