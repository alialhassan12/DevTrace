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
}
