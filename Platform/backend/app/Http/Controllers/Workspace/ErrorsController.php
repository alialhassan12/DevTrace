<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\MonitoringEvent;
use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ErrorsController extends Controller
{
    public function getErrors(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();

        if (!$project) {
            return response()->json(
                [
                    "message" => "Project not found",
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

        $seconds = $ranges[$range];
        $to = CarbonImmutable::now("UTC");
        $from = $to->subSeconds($seconds);
        $fromSql = $from->format("Y-m-d H:i:s.uP");
        $toSql = $to->format("Y-m-d H:i:s.uP");
        
        $ms = static fn($value): ?float => $value === null ? null : round((float) $value, 2);
        $iso = static fn($value): ?string => $value === null
            ? null
            : CarbonImmutable::parse($value, "UTC")->utc()->toIso8601String();

        $errors = DB::table("monitoring_events")
            ->where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->where(fn($q) => $q->where("outcome", "error")->orWhere("status_code", ">=", 500))
            ->when(filled($method), fn($query) => $query->where("method", strtoupper($method)))
            ->when(filled($search), function ($query) use ($search) {
                $term = "%" . addcslashes(trim($search), "\\%_") . "%";
                $query->where(function ($query) use ($term) {
                    $query
                        ->whereRaw("coalesce(route, path) ILIKE ?", [$term])
                        ->orWhereRaw("error->>'name' ILIKE ?", [$term])
                        ->orWhereRaw("error->>'message' ILIKE ?", [$term]);
                });
            })
            ->orderByDesc("received_at")
            ->orderByDesc("id")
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
            ->paginate(20)
            ->through(
                fn($row) => [
                    "event_id" => $row->event_id,
                    "received_at" => $iso($row->received_at),
                    "method" => $row->method,
                    "path" => $row->path,
                    "route" => $row->route,
                    "status_code" => $row->status_code !== null ? (int) $row->status_code : null,
                    "duration_ms" => $ms($row->duration_ms),
                    "outcome" => $row->outcome,
                    "error_name" => $row->error_name,
                    "error_message" => $row->error_message,
                ],
            );

        return response()->json([
            "errors" => $errors,
        ]);
    }

    public function getError(Request $request, string $projectId, string $eventId)
    {
        $user = $request->user();

        $project = Project::where("id", $projectId)->where("user_id", $user->id)->first();

        if (!$project) {
            return response()->json(
                [
                    "message" => "Project not found",
                ],
                404,
            );
        }

        $event = MonitoringEvent::with("environment")
            ->where("project_id", $projectId)
            ->where("event_id", $eventId)
            ->first();

        if (!$event) {
            return response()->json(["message" => "Request not found!"], 404);
        }

        return response()->json([
            "request" => array_merge($event->toArray(), [
                "environment" => $event->environment?->slug,
            ]),
        ]);
    }
}
