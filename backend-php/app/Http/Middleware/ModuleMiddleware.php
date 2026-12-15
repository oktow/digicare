<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ModuleMiddleware
{
    public function handle(Request $request, Closure $next, string $module): Response
    {
        $user = $request->get('_user');
        $modules = $user?->modules ?? ($user ? User::defaultModulesForRole($user->role) : []);

        if (!$user || !in_array($module, $modules, true)) {
            return response()->json([
                'detail' => 'Anda tidak memiliki akses ke modul ini'
            ], 403);
        }

        return $next($request);
    }
}
