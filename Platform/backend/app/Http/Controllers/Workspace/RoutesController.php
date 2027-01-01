<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoutesController extends Controller
{
    public function getRoutes(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();

        if (!$project) {
            return response()->json(
                [
                    "message" => "Project not found!",
                ],
                404,
            );
        }

        $validated = $request->validate([
            "environment_id" => ["required", "uuid"],
            "range" => ["nullable", "string", "in:1h,24h,7d,30d"],
            "method" => ["nullable", "string", "max:16"],
            "search" => ["nullable", "string"],
            "sort" => ["nullable", "string", "in:requests,errors,error_rate,p95_ms,last_seen"],
        ]);

        $environment = $project->environments->firstWhere(
            "id",
            strtolower($validated["environment_id"]),
        );
        if (!$environment) {
            return response()->json(
                [
                    "message" => "Environment not found!",
                ],
                404,
            );
        }

        $range = $validated["range"] ?? "24h";
        $method = $validated["method"] ?? null;
        $search = $validated["search"] ?? null;
        $sort = $validated["sort"] ?? "requests";
        

        $ranges = [
            "1h" => 3600,
            "24h" => 86400,
            "7d" => 604800,
            "30d" => 2592000,
        ];
        $sortColumns = [
            "requests" => "requests",
            "errors" => "errors",
            "error_rate" => "error_rate",
            "p95_ms" => "p95_ms",
            "last_seen" => "last_seen_at",
        ];
        $sortColumn = $sortColumns[$sort] ?? "requests";

        $seconds = $ranges[$range];
        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");

        $ms = static fn($value): ?float => $value === null ? null : round((float) $value, 2);
        $iso = static fn($value): ?string => $value === null
            ? null
            : CarbonImmutable::parse($value, "UTC")->utc()->toIso8601String();

        $baseQuery = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->when(filled($method), fn($query) => $query->where("method", strtoupper($method)))
            ->when(filled($search), function ($query) use ($search) {
                $term = addcslashes(trim($search), "\\%_");
                $query->whereRaw("coalesce(route, path) ILIKE ?", ["%{$term}%"]);
            });

        $errorCondition = "(outcome = 'error' or status_code >= 500)";

        

        $routes = (clone $baseQuery)
            ->selectRaw("coalesce(route, path) as route")
            ->selectRaw("method")
            ->selectRaw("count(*) as requests")
            ->selectRaw("count(*) filter (where {$errorCondition}) as errors")
            ->selectRaw(
                "round(
                    100.0 * count(*) filter (where {$errorCondition})
                    / nullif(count(*), 0),
                    2
                ) as error_rate",
            )
            ->selectRaw(
                "count(*) filter (where outcome = 'aborted' and coalesce(status_code, 0) < 500) as aborted",
            )
            ->selectRaw("percentile_cont(0.5) within group (order by duration_ms) as p50_ms")
            ->selectRaw("percentile_cont(0.95) within group (order by duration_ms) as p95_ms")
            ->selectRaw("percentile_cont(0.99) within group (order by duration_ms) as p99_ms")
            ->selectRaw("max(received_at) as last_seen_at")
            ->groupByRaw("coalesce(route, path), method")
            ->orderByRaw("{$sortColumn} desc nulls last")
            ->orderByRaw("coalesce(route, path) asc nulls last")
            ->orderByRaw("method asc nulls last")
            ->paginate(20)
            ->through(
                fn($row) => [
                    "route" => $row->route,
                    "method" => $row->method,
                    "requests" => (int) $row->requests,
                    "errors" => (int) $row->errors,
                    "error_rate" =>
                        $row->error_rate === null ? 0.0 : round((float) $row->error_rate, 2),
                    "aborted" => (int) $row->aborted,
                    "p50_ms" => $ms($row->p50_ms),
                    "p95_ms" => $ms($row->p95_ms),
                    "p99_ms" => $ms($row->p99_ms),
                    "last_seen_at" => $iso($row->last_seen_at),
                ],
            );

        return response()->json([
            "routes" => $routes,
        ]);
    }

    public function summary(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();

        if (!$project) {
            return response()->json(
                [
                    "message" => "Project not found!",
                ],
                404,
            );
        }

        $validated = $request->validate([
            "environment_id" => ["required", "uuid"],
            "range" => ["nullable", "string", "in:1h,24h,7d,30d"],
            "method" => ["nullable", "string", "max:16"],
            "search" => ["nullable", "string"],
        ]);

        $environment = $project->environments->firstWhere(
            "id",
            strtolower($validated["environment_id"]),
        );
        if (!$environment) {
            return response()->json(
                [
                    "message" => "Environment not found!",
                ],
                404,
            );
        }

        $range = $validated["range"] ?? "24h";
        $method = $validated["method"] ?? null;
        $search = $validated["search"] ?? null;

        $ranges = [
            "1h" => 3600,
            "24h" => 86400,
            "7d" => 604800,
            "30d" => 2592000,
        ];

        $ms = static fn($value): ?float => $value === null ? null : round((float) $value, 2);

        $decodeJson = static function ($value): ?array {
            if ($value === null) {
                return null;
            }

            if (is_array($value)) {
                return $value;
            }

            $decoded = json_decode((string) $value, true);

            return is_array($decoded) ? $decoded : null;
        };

        $seconds = $ranges[$range];
        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");

        $baseQuery = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->when(filled($method), fn($query) => $query->where("method", strtoupper($method)))
            ->when(filled($search), function ($query) use ($search) {
                $term = addcslashes(trim($search), "\\%_");
                $query->whereRaw("coalesce(route, path) ILIKE ?", ["%{$term}%"]);
            });

        $errorCondition = "(outcome = 'error' or status_code >= 500)";

        $routeStats = (clone $baseQuery)
            ->selectRaw("coalesce(route, path) as route")
            ->selectRaw("method")
            ->selectRaw("count(*) as requests")
            ->selectRaw("count(*) filter (where {$errorCondition}) as errors")
            ->selectRaw(
                "round(
                    100.0 * count(*) filter (where {$errorCondition})
                    / nullif(count(*), 0),
                    2
                ) as error_rate",
            )
            ->selectRaw("percentile_cont(0.95) within group (order by duration_ms) as p95_ms")
            ->groupByRaw("coalesce(route, path), method");

        // Summary: one grouped scan produces counts, slowest route, and worst error rate.
        $summaryRow = DB::query()
            ->fromSub(clone $routeStats, "route_stats")
            ->selectRaw("count(*) as routes")
            ->selectRaw("coalesce(sum(requests), 0) as requests")
            ->selectRaw(
                "(json_agg(
                    json_build_object('route', route, 'method', method, 'p95_ms', p95_ms)
                    order by p95_ms desc nulls last, route asc nulls last, method asc nulls last
                ) -> 0) as slowest_route",
            )
            ->selectRaw(
                "(json_agg(
                    json_build_object('route', route, 'method', method, 'error_rate', error_rate)
                    order by error_rate desc nulls last, errors desc, route asc nulls last, method asc nulls last
                ) -> 0) as highest_error_rate",
            )
            ->first();

        $totalRoutes = (int) ($summaryRow->routes ?? 0);
        $slowestRoute = $decodeJson($summaryRow->slowest_route ?? null);
        $highestErrorRate = $decodeJson($summaryRow->highest_error_rate ?? null);

        $summary = [
            "routes" => $totalRoutes,
            "requests" => (int) ($summaryRow->requests ?? 0),
            "slowest_route" => $slowestRoute
                ? [
                    "route" => $slowestRoute["route"] ?? null,
                    "method" => $slowestRoute["method"] ?? null,
                    "p95_ms" => $ms($slowestRoute["p95_ms"] ?? null),
                ]
                : null,
            "highest_error_rate" => $highestErrorRate
                ? [
                    "route" => $highestErrorRate["route"] ?? null,
                    "method" => $highestErrorRate["method"] ?? null,
                    "error_rate" =>
                        ($highestErrorRate["error_rate"] ?? null) === null
                            ? null
                            : round((float) $highestErrorRate["error_rate"], 2),
                ]
                : null,
        ];

        return response()->json([
            "summary" => $summary,
        ]);
    }
}
