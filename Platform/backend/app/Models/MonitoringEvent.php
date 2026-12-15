<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    "id",
    "project_id",
    "event_id",
    "schema_version",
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
    public function project()
    {
        return $this->belongsTo(Project::class);
    }
}
