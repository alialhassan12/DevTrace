<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PerformanceController extends Controller
{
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
                    "message" => "project not found",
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
            "1h" => 3600,
            "24h" => 86400,
            "7d" => 604800,
            "30d" => 2592000,
        ];

        $seconds = $ranges[$range];

        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");

        $errorCondition = "(outcome = 'error' or status_code >= 500)";

        $summary = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->selectRaw("percentile_cont(0.5) within group (order by duration_ms) as p50_ms")
            ->selectRaw("percentile_cont(0.95) within group (order by duration_ms) as p95_ms")
            ->selectRaw("percentile_cont(0.99) within group (order by duration_ms) as p99_ms")
            ->selectRaw("round(avg(duration_ms)::numeric, 2) as avg_ms")
            ->selectRaw(
                "round(
                    100.0 * count(*) filter (where {$errorCondition})
                    / nullif(count(*), 0),
                    2
                ) as error_rate",
            )
            ->first();

        return response()->json([
            "performance_summary" => $summary,
        ]);
    }

    // latency over time (P50/P95/P99)
    public function latencyTrend(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();
        if (!$project) {
            return response()->json(
                [
                    "message" => "project not found",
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
            "1h" => [3600, "1 minute"],
            "24h" => [86400, "15 minutes"],
            "7d" => [604800, "1 hour"],
            "30d" => [2592000, "6 hours"],
        ];

        [$seconds, $bucketInterval] = $ranges[$range];

        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");

        // aggregate the monitoring events
        $aggregated = DB::table("monitoring_events")
            ->selectRaw(
                "
                date_bin(
                    ?::interval,
                    received_at,
                    TIMESTAMPTZ '2000-01-01 00:00:00+00'
                ) AS bucket
            ",
                [$bucketInterval],
            )

            ->selectRaw("COUNT(*) AS requests")

            ->selectRaw(
                "
                COUNT(*) FILTER (
                    WHERE outcome = 'error' OR status_code >= 500
                ) AS errors
            ",
            )

            ->selectRaw(
                "
                percentile_cont(0.50)
                WITHIN GROUP (ORDER BY duration_ms) AS p50_ms
            ",
            )

            ->selectRaw(
                "
                percentile_cont(0.95)
                WITHIN GROUP (ORDER BY duration_ms) AS p95_ms
            ",
            )

            ->selectRaw(
                "
                percentile_cont(0.99)
                WITHIN GROUP (ORDER BY duration_ms) AS p99_ms
            ",
            )

            ->where("project_id", $project->id)
            ->where("environment_id", $environment->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)

            ->groupBy("bucket");

        // generate all the expected timestamps buckets,even when no requests exist
        $buckets = DB::query()->fromRaw(
            "
                generate_series(
                    date_bin(
                        ?::interval,
                        ?::timestamptz,
                        TIMESTAMPTZ '2000-01-01 00:00:00+00'
                    ),
                    date_bin(
                        ?::interval,
                        ?::timestamptz - INTERVAL '1 microsecond',
                        TIMESTAMPTZ '2000-01-01 00:00:00+00'
                    ),
                    ?::interval
                ) AS bucket_series(bucket)
            ",
            [$bucketInterval, $fromSql, $bucketInterval, $toSql, $bucketInterval],
        );

        //combine the buckets with the aggregated results, in a left join so we include all the timestamps
        $trend = DB::query()
            ->fromSub($buckets, "b")

            ->leftJoinSub($aggregated, "a", "a.bucket", "=", "b.bucket")

            ->selectRaw(
                "
                b.bucket,
                COALESCE(a.requests, 0) AS requests,
                COALESCE(a.errors, 0) AS errors,
                a.p50_ms,
                a.p95_ms,
                a.p99_ms
            ",
            )

            ->orderBy("b.bucket")
            ->get();

        return response()->json([
            "performance_trend" => $trend,
        ]);
    }

    public function latencyDistribution(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();
        if (!$project) {
            return response()->json(
                [
                    "message" => "project not found",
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
            "1h" => 3600,
            "24h" => 86400,
            "7d" => 604800,
            "30d" => 2592000,
        ];

        $seconds = $ranges[$range];

        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");

        $distribution = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("environment_id", $environment->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->whereNotNull("duration_ms")
            ->selectRaw(
                "
                CASE
                    WHEN duration_ms < 100 THEN '0-100'
                    WHEN duration_ms < 250 THEN '100-250'
                    WHEN duration_ms < 500 THEN '250-500'
                    WHEN duration_ms < 1000 THEN '500-1000'
                    WHEN duration_ms < 3000 THEN '1000-3000'
                    ELSE '3000+'
                END AS duration_range
            ",
            )
            ->selectRaw("COUNT(*) AS requests")
            ->selectRaw(
                "
                ROUND(
                    COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (),
                    2
                ) AS percentage
            ",
            )
            ->groupBy("duration_range")
            ->orderByRaw(
                "
                MIN(duration_ms)
            ",
            )
            ->get();

        return response()->json([
            "performance_distribution" => $distribution,
        ]);
    }

    public function slowestRequests(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();
        if (!$project) {
            return response()->json(
                [
                    "message" => "project not found",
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
            "1h" => 3600,
            "24h" => 86400,
            "7d" => 604800,
            "30d" => 2592000,
        ];

        $seconds = $ranges[$range];

        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");

        $slowestRequests = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->whereNotNull("duration_ms")
            ->orderByDesc("duration_ms")
            ->limit(20)
            ->get([
                "id",
                "event_id",
                "request_id",
                "received_at",
                "route",
                "path",
                "method",
                "status_code",
                "duration_ms",
                "outcome",
            ]);

        return response()->json([
            "slowest_requests" => $slowestRequests,
        ]);
    }
}
