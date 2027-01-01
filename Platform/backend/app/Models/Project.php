<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

#[Fillable(["user_id", "name", "slug", "api_key_hash", "api_key_prefix", "is_active"])]
#[Hidden(["api_key_hash"])]
class Project extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return [
            "is_active" => "boolean",
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function events()
    {
        return $this->hasMany(MonitoringEvent::class);
    }

    public function environments()
    {
        return $this->hasMany(Environment::class)
            ->orderByDesc("is_default")
            ->orderBy("created_at");
    }

    public function defaultEnvironment(): ?Environment
    {
        return $this->environments->firstWhere("is_default", true)
            ?? $this->environments->first();
    }

    /**
     * Make sure a project always has at least one environment to land on.
     */
    public function ensureDefaultEnvironment(): ?Environment
    {
        $environment = $this->defaultEnvironment();

        if ($environment) {
            return $environment;
        }

        $environment = Environment::create([
            "project_id" => $this->id,
            "name" => "development",
            "slug" => "development",
            "is_default" => true,
        ]);

        $this->load("environments");

        return $environment;
    }
}
