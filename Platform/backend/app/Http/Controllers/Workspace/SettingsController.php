<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SettingsController extends Controller
{
    public function getProjectGeneral(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();
        if (!$project) {
            return response()->json([
                "message" => "Project not found",
            ], 404);
        }

        $project->ensureDefaultEnvironment();

        return response()->json([
            "project" => $project,
        ]);
    }

    public function regenerateApiKey(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::where("id", $projectId)->where("user_id", $user->id)->first();
        if (!$project) {
            return response()->json([
                "message" => "Project not found",
            ], 404);
        }

        $apiKeyPrefix = "dt_live_" . Str::lower(Str::random(10));
        $secret = rtrim(strtr(base64_encode(random_bytes(32)), "+/", "-_"), "=");
        $apiKey = $apiKeyPrefix . "." . $secret;

        $apiKeyHash = hash("sha256", $apiKey);

        $project->update([
            "api_key_prefix" => $apiKeyPrefix,
            "api_key_hash" => $apiKeyHash,
        ]);

        return response()->json([
            "api_key" => $apiKey,
            "api_key_prefix" => $apiKeyPrefix,
        ]);
    }

    public function updateProjectName(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::where("id", $projectId)->where("user_id", $user->id)->first();

        if (!$project) {
            return response()->json([
                "message" => "Project not found",
            ], 404);
        }

        $validated = $request->validate([
            "name" => ["required", "string", "min:3", "max:255"],
        ]);

        $slug = Str::slug($validated["name"]);
        if ($slug === "") {
            $slug = "project";
        }

        $base = $slug;
        $suffix = 2;
        while (
            Project::where("user_id", $user->id)
                ->where("id", "!=", $project->id)
                ->where("slug", $slug)
                ->exists()
        ) {
            $slug = $base . "-" . $suffix;
            $suffix++;
        }

        $project->update([
            "name" => $validated["name"],
            "slug" => $slug,
        ]);

        $project->load("environments");

        return response()->json([
            "project" => $project,
        ]);
    }

    public function deleteProject(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::where("id", $projectId)->where("user_id", $user->id)->first();

        if (!$project) {
            return response()->json([
                "message" => "Project not found",
            ], 404);
        }

        $project->delete();

        return response()->json(
            [
                "message" => "Project deleted successfully",
            ],
            200,
        );
    }
}
