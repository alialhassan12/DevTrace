<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OverviewController extends Controller
{
    public function show(Request $request, string $projectId)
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

        $ranges = [
            "1h" => [3600, 60],
            "24h" => [86400, 1800],
            "7d" => [604800, 21600],
            "30d" => [2592000, 86400],
        ];

        [$seconds, $buckets] = $ranges[$range];

            $to = CarbonImmutable::now("UTC");
            $from = $to->subSeconds($seconds);
            $fromSql = $from->format("Y-m-d H:i:s.uP");
            $toSql = $to->format("Y-m-d H:i:s.uP");

        $ms = static fn($value): ?float => $value === null ? null : round((float) $value, 2);
        $iso = static fn($value): ?string => $value === null
            ? null
            : CarbonImmutable::parse($value, "UTC")->utc()->toIso8601String();

        //1 KPIs for the range.
        $kpi = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->selectRaw("count(*) as requests")
            ->selectRaw("count(*) filter (where outcome = 'error' or status_code >= 500) as errors")
            ->selectRaw(
                "count(*) filter (where outcome = 'aborted' and coalesce(status_code, 0) < 500) as aborted",
            )
            ->selectRaw("percentile_cont(0.5) within group (order by duration_ms) as p50_ms")
            ->selectRaw("percentile_cont(0.95) within group (order by duration_ms) as p95_ms")
            ->selectRaw("percentile_cont(0.99) within group (order by duration_ms) as p99_ms")
            ->first();

        $requests = (int) $kpi->requests;
        $errors = (int) $kpi->errors;
        $aborted = (int) $kpi->aborted;

        $kpis = [
            "requests" => $requests,
            "errors" => $errors,
            "aborted" => $aborted,
            "error_rate" => $requests > 0 ? round(($errors / $requests) * 100, 2) : 0.0,
            "throughput_per_min" => round($requests / max($seconds / 60, 1), 2),
            "p50_ms" => $ms($kpi->p50_ms),
            "p95_ms" => $ms($kpi->p95_ms),
            "p99_ms" => $ms($kpi->p99_ms),
        ];

        //2 Slowest routes: p95 desc, only routes with at least 3 requests.
        $slowestRoutes = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->selectRaw("coalesce(route, path) as route")
            ->selectRaw("count(*) as requests")
            ->selectRaw("count(*) filter (where outcome = 'error' or status_code >= 500) as errors")
            ->selectRaw("percentile_cont(0.95) within group (order by duration_ms) as p95_ms")
            ->groupByRaw("coalesce(route, path)")
            ->havingRaw("count(*) >= 3")
            ->orderByRaw("p95_ms desc nulls last")
            ->limit(5)
            ->get()
            ->map(
                fn($row) => [
                    "route" => $row->route,
                    "requests" => (int) $row->requests,
                    "errors" => (int) $row->errors,
                    "error_rate" =>
                        (int) $row->requests > 0
                            ? round(((int) $row->errors / (int) $row->requests) * 100, 2)
                            : 0.0,
                    "p95_ms" => $ms($row->p95_ms),
                ],
            )
            ->values();

        //3 Latest errors across the project (not range-scoped, so the card
        //    still shows something when the selected window is quiet).
        $recentErrors = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where(fn($q) => $q->where("outcome", "error")->orWhere("status_code", ">=", 500))
            ->where("environment_id", $environment->id)
            ->orderByDesc("received_at")
            ->orderByDesc("id")
            ->limit(5)
            ->select([
                "event_id",
                "received_at",
                "method",
                "path",
                "route",
                "status_code",
                "duration_ms",
                "outcome",
            ])
            ->selectRaw("error->>'name' as error_name")
            ->selectRaw("error->>'message' as error_message")
            ->get()
            ->map(
                fn($row) => [
                    "event_id" => $row->event_id,
                    "received_at" => $iso($row->received_at),
                    "method" => $row->method,
                    "path" => $row->path,
                    "route" => $row->route ?? $row->path,
                    "status_code" => $row->status_code !== null ? (int) $row->status_code : null,
                    "duration_ms" => $ms($row->duration_ms),
                    "outcome" => $row->outcome,
                    "error_name" => $row->error_name,
                    "error_message" => $row->error_message,
                ],
            )
            ->values();

        //4 Latest 10 requests for the Overview feed.
        $recentRequests = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("environment_id", $environment->id)
            ->orderByDesc("received_at")
            ->orderByDesc("id")
            ->limit(10)
            ->select([
                "event_id",
                "received_at",
                "occurred_at",
                "method",
                "path",
                "route",
                "status_code",
                "duration_ms",
                "outcome",
            ])
            ->selectRaw("(error is not null) as has_error")
            ->get()
            ->map(
                fn($row) => [
                    "event_id" => $row->event_id,
                    "received_at" => $iso($row->received_at),
                    "occurred_at" => $iso($row->occurred_at),
                    "method" => $row->method,
                    "path" => $row->path,
                    "route" => $row->route,
                    "status_code" => $row->status_code !== null ? (int) $row->status_code : null,
                    "duration_ms" => $ms($row->duration_ms),
                    "outcome" => $row->outcome,
                    "environment_id" => $environment->id,
                    "environment" => $environment->slug,
                    "has_error" => (bool) $row->has_error,
                ],
            )
            ->values();

        //5 Workspace header metadata.
        $lastEvent = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("environment_id", $environment->id)
            ->orderByDesc("received_at")
            ->orderByDesc("id")
            ->first(["received_at", "environment_id"]);

        return response()->json(
            [
                "project" => [
                    "id" => $project->id,
                    "name" => $project->name,
                    "slug" => $project->slug,
                    "api_key_prefix" => $project->api_key_prefix,
                    "is_active" => (bool) $project->is_active,
                    "created_at" => $project->created_at?->toIso8601String(),
                    "last_event_at" => $iso($lastEvent?->received_at),
                ],
                "range" => $range,
                "from" => $from->toIso8601String(),
                "to" => $to->toIso8601String(),
                "kpis" => $kpis,
                "slowest_routes" => $slowestRoutes,
                "recent_errors" => $recentErrors,
                "recent_requests" => $recentRequests,
            ],
            200,
        );
    }
}
