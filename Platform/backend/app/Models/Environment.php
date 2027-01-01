<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

#[Fillable(["project_id", "name", "slug", "description", "is_default"])]
class Environment extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return [
            "is_default" => "boolean",
        ];
    }

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function monitoringEvents()
    {
        return $this->hasMany(MonitoringEvent::class);
    }
}
