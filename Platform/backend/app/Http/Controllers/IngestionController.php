<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessIngestionBatch;
use Illuminate\Http\Request;

class IngestionController extends Controller
{
    public function ingest(Request $request)
    {
        $project = $request->attributes->get('project');

        $validated = $request->validate([
            'events' => ['required', 'array', 'min:1', 'max:1000'],
            'events.*.event_id' => ['required', 'uuid'],
            'events.*.schema_version' => ['required', 'integer', 'min:1'],
            'events.*.service.environment' => ['nullable', 'string', 'max:64'],
            'events.*.sdk.name' => ['nullable', 'string', 'max:64'],
            'events.*.sdk.version' => ['nullable', 'string', 'max:64'],
            'events.*.host.hostname' => ['nullable', 'string', 'max:255'],
            'events.*.request.user_agent' => ['nullable', 'string', 'max:1024'],
            'events.*.timestamp' => ['required', 'date'],
            'events.*.outcome' => ['required', 'in:completed,aborted,error'],
            'events.*.request_id' => ['nullable', 'string', 'max:255'],
            'events.*.request' => ['required', 'array'],
            'events.*.request.method' => ['required', 'string', 'max:16'],
            'events.*.request.path' => ['required', 'string', 'max:2048'],
            'events.*.request.route' => ['nullable', 'string', 'max:2048'],
            'events.*.request.size_bytes' => ['nullable', 'integer', 'min:0'],
            'events.*.response' => ['required', 'array'],
            'events.*.response.status_code' => ['nullable', 'integer', 'between:100,599'],
            'events.*.response.duration_ms' => ['required', 'numeric', 'min:0'],
            'events.*.response.size_bytes' => ['nullable', 'integer', 'min:0'],
            'events.*.error' => ['nullable', 'array'],
            'events.*.error.name' => ['nullable', 'string', 'max:255'],
            'events.*.error.message' => ['nullable', 'string', 'max:4000'],
            'events.*.error.stack' => ['nullable', 'string', 'max:4000'],
        ]);

        ProcessIngestionBatch::dispatch(
            projectId: $project->id,
            events: $validated['events'],
            receivedAt: now()->toIso8601String(),
        );

        return response()->json([
            'message' => 'Event received',
        ], 202);
    }
}
