<?php

namespace App\Http\Controllers;

use App\Models\Environment;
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

        $project = DB::transaction(function () use ($user, $validated, $slug, $apiKeyHash,$apiKeyPrefix) {
            $project = new Project();
            $project->user_id = $user->id;
            $project->name = $validated["name"];
            $project->slug = $slug;
            $project->api_key_hash = $apiKeyHash;
            $project->api_key_prefix = $apiKeyPrefix;
            $project->is_active = true;
            $project->save();

            // Create a default environment for the project
            $environment = new Environment();
            $environment->project_id = $project->id;
            $environment->name = "development";
            $environment->slug = "development";
            $environment->is_default = true;
            $environment->save();

            return $project;
        });

        $project->load("environments");

        return response()->json(
            [
                "project" => [
                    "id" => $project->id,
                    "name" => $project->name,
                    "slug" => $project->slug,
                    "api_key" => $apiKey,
                    "environments" => $project->environments->values(),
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

        $projects = $user->projects()
            ->with("environments")
            ->latest()
            ->paginate(10)
            ->through(function (Project $project) {
                $project->ensureDefaultEnvironment();

                return [
                    "id" => $project->id,
                    "name" => $project->name,
                    "slug" => $project->slug,
                    "api_key_prefix" => $project->api_key_prefix,
                    "is_active" => $project->is_active,
                    "created_at" => $project->created_at,
                    "environments" => $project->environments->values(),
                ];
            });

        return response()->json(
            [
                "projects" => $projects,
            ],
            200,
        );
    }
}
