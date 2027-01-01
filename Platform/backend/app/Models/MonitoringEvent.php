<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    "id",
    "project_id",
    "event_id",
    "schema_version",
    "environment_id",
    "sdk_name",
    "sdk_version",
    "host_name",
    "user_agent",
    "occurred_at",
    "received_at",
    "request_id",
    "method",
    "path",
    "route",
    "status_code",
    "duration_ms",
    "request_size_bytes",
    "response_size_bytes",
    "outcome",
    "error",
])]
class MonitoringEvent extends Model
{
    public $timestamps = false;
    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function environment()
    {
        return $this->belongsTo(Environment::class);
    }

    protected function casts(): array
    {
        return [
            "schema_version" => "integer",
            "status_code" => "integer",
            "duration_ms" => "float",
            "request_size_bytes" => "integer",
            "response_size_bytes" => "integer",
            "occurred_at" => "datetime",
            "received_at" => "datetime",
            "error" => "array",
        ];
    }
}
