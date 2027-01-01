<?php

namespace App\Http\Middleware;

use App\Models\Project;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IngestionGuard
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $apiKey = $request->bearerToken();

        // Keys look like `dt_live_<prefix>.<secret>`; only the prefix is stored
        // in plain text, so split on the dot instead of assuming a fixed length.
        $prefix = $apiKey ? strstr($apiKey, '.', true) : false;

        if (! $prefix) {
            return $this->reject();
        }

        $project = Project::with("environments")->where("api_key_prefix", $prefix)->first();

        if (
            ! $project
            || ! $project->is_active
            || ! hash_equals($project->api_key_hash, hash("sha256", $apiKey))
        ) {
            return $this->reject();
        }

        $request->attributes->set("project", $project);

        return $next($request);
    }

    private function reject(): Response
    {
        return response()->json([
            "message" => "Invalid API key.",
        ], 401);
    }
}
