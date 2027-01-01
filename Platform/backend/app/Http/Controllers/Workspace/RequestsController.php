<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\MonitoringEvent;
use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

class RequestsController extends Controller
{
    public function index(Request $request, string $projectId)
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
            "class" => ["nullable", "string", "in:2xx,3xx,4xx,5xx"],
            "outcome" => ["nullable", "string", "in:completed,aborted,error"],
            "route" => ["nullable", "string"],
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
        $class = $validated["class"] ?? null;
        $outcome = $validated["outcome"] ?? null;
        $route = $validated["route"] ?? null;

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

        // get the requests
        $requests = MonitoringEvent::where("project_id", $project->id)
            ->where("received_at", ">=", $fromSql)
            ->where("received_at", "<", $toSql)
            ->where("environment_id", $environment->id)
            ->when($method, function ($query, $method) {
                $query->where("method", strtoupper($method));
            })
            ->when($class, function ($query, $class) {
                $code = (int) $class[0];

                $query->whereBetween("status_code", [$code * 100, $code * 100 + 99]);
            })
            ->when($outcome, function ($query, $outcome) {
                $query->where("outcome", $outcome);
            })
            ->when(
                $route,
                fn($query) => $query->whereRaw("coalesce(route, path) = ?", [$route]),
            )
            ->orderByDesc("received_at")
            ->orderByDesc("id")
            ->paginate(20)
            ->through(
                fn(MonitoringEvent $event) => [
                    "id" => $event->id,
                    "project_id" => $event->project_id,
                    "event_id" => $event->event_id,
                    "received_at" => $event->received_at,
                    "occurred_at" => $event->occurred_at,
                    "method" => $event->method,
                    "path" => $event->path,
                    "route" => $event->route,
                    "status_code" => $event->status_code,
                    "duration_ms" => $event->duration_ms,
                    "outcome" => $event->outcome,
                    "environment_id" => $event->environment_id,
                    "environment" => $environment->slug,
                ],
            );

        return response()->json([
            "requests" => $requests,
        ]);
    }

    public function show(Request $request, string $projectId, string $eventId)
    {
        $user = $request->user();

        $project = Project::where("id", $projectId)->where("user_id", $user->id)->first();

        if (!$project) {
            return response()->json(
                [
                    "message" => "Project not found!",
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
