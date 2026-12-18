<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class ProcessIngestionBatch implements ShouldQueue
{
    use Queueable, Dispatchable, InteractsWithQueue, SerializesModels;

    public int $tries = 3;
    public int $timeout = 30;
    public array $backoff = [5, 30];

    public function __construct(
        public string $projectId,
        public array $events,
        public string $receivedAt,
    ) {
        // Kept separate so ingestion traffic can't starve other jobs.
        $this->onQueue('ingest');
    }

    public function handle(): void
    {
        $rows = array_map(function (array $event) {
            return [
                'id' => (string) Str::uuid7(),
                'project_id' => $this->projectId,
                'event_id' => $event['event_id'],
                'schema_version' => $event['schema_version'],
                'environment'=>$event['service']['environment']?? null,
                'sdk_name'=>$event['sdk']['name']?? null,
                'sdk_version'=>$event['sdk']['version']?? null,
                'host_name'=>$event['host']['hostname']?? null,
                'user_agent'=>$event['request']['user_agent']?? null,
                'occurred_at' => $event['timestamp'],
                'received_at' => $this->receivedAt,
                'request_id' => $event['request_id'] ?? null,
                'method' => $event['request']['method'] ?? null,
                'path' => $event['request']['path'] ?? null,
                'route' => $event['request']['route'] ?? null,
                'status_code' => $event['response']['status_code'] ?? null,
                'duration_ms' => $event['response']['duration_ms'] ?? null,
                'request_size_bytes' => $event['request']['size_bytes'] ?? null,
                'response_size_bytes' => $event['response']['size_bytes'] ?? null,
                'outcome' => $event['outcome'],
                'error' => isset($event['error'])
                    ? json_encode($event['error'], JSON_THROW_ON_ERROR)
                    : null,
            ];
        }, $this->events);

        // Keep each statement well under Postgres's bind-parameter limit.
        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('monitoring_events')->insertOrIgnore($chunk);
        }
    }

    public function failed(Throwable $exception): void
    {
        Log::error('Ingestion batch failed', [
            'project_id' => $this->projectId,
            'events' => count($this->events),
            'error' => $exception->getMessage(),
        ]);
    }
}
