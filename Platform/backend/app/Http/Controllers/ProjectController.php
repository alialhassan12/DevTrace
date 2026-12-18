<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    public function createProject(Request $request)
    {
        $validated = $request->validate([
            "name" => ["required", "string", "min:3", "max:255"],
        ]);

        $user = $request->user();

        if (!$user) {
            return response()->json(
                [
                    "message" => "Unauthenticated.",
                ],
                401,
            );
        }

        $slug = Str::slug($validated["name"]);
        if ($slug === "") {
            $slug = "project";
        }

        $base = $slug;
        $suffix = 2;
        while (Project::where("user_id", $user->id)->where("slug", $slug)->exists()) {
            $slug = $base . "-" . $suffix;
            $suffix++;
        }

        $apiKeyPrefix = "dt_live_" . Str::lower(Str::random(10));
        $secret = rtrim(strtr(base64_encode(random_bytes(32)), "+/", "-_"), "=");
        $apiKey = $apiKeyPrefix . "." . $secret;

        $apiKeyHash = hash("sha256", $apiKey);

        $project = Project::create([
            "user_id" => $user->id,
            "name" => $validated["name"],
            "slug" => $slug,
            "api_key_prefix" => $apiKeyPrefix,
            "api_key_hash" => $apiKeyHash,
        ]);

        return response()->json(
            [
                "project" => [
                    "id" => $project->id,
                    "name" => $project->name,
                    "slug" => $project->slug,
                    "api_key" => $apiKey,
                ],
            ],
            201,
        );
    }

    public function getProjects(Request $request)
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(
                [
                    "message" => "Unauthenticated.",
                ],
                401,
            );
        }

        $projects = $user->projects()->latest()->paginate(10)->through(
            fn(Project $project) => [
                "id" => $project->id,
                "name" => $project->name,
                "slug" => $project->slug,
                "api_key_prefix" => $project->api_key_prefix,
                "is_active" => $project->is_active,
                "created_at" => $project->created_at,
            ],
        );

        return response()->json(
            [
                "projects" => $projects,
            ],
            200,
        );
    }
}
