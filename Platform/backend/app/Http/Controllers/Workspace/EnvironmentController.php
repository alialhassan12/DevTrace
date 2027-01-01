<?php

namespace App\Http\Controllers\Workspace;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;

class EnvironmentController extends Controller
{
    public function getEnvironments(Request $request, string $projectId)
    {
        $user = $request->user();

        $project = Project::with("environments")
            ->where("id", $projectId)
            ->where("user_id", $user->id)
            ->first();

        if (!$project) {
            return response()->json(
                [
                    "message" => "Project not found",
                ],
                404,
            );
        }

        $project->ensureDefaultEnvironment();

        return response()->json(
            [
                "environments" => $project->environments->values(),
            ],
            200,
        );
    }

    
}
