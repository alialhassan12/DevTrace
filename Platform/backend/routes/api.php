<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\OAuthController;
use App\Http\Controllers\IngestionController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\Workspace\EnvironmentController;
use App\Http\Controllers\Workspace\ErrorsController;
use App\Http\Controllers\Workspace\OverviewController;
use App\Http\Controllers\Workspace\PerformanceController;
use App\Http\Controllers\Workspace\RequestsController;
use App\Http\Controllers\Workspace\RoutesController;
use App\Http\Controllers\Workspace\SettingsController;
use App\Http\Middleware\IngestionGuard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post("v1/ingest", [IngestionController::class, "ingest"])->middleware(IngestionGuard::class);

// auth
Route::post("/auth/register", [AuthController::class, "register"]);
Route::post("/auth/login", [AuthController::class, "login"]);

// oAuth
Route::get("/auth/{provider}/redirect", [OAuthController::class, "redirect"]);
Route::get("/auth/{provider}/callback", [OAuthController::class, "callback"]);

Route::middleware("auth:sanctum")->group(function () {
    Route::get("auth/me", [AuthController::class, "checkAuth"]);
    Route::post("auth/logout", [AuthController::class, "logout"]);

    //projects
    Route::get("projects", [ProjectController::class, "getProjects"]);
    Route::post("projects", [ProjectController::class, "createProject"]);

    // environments
    Route::get("/workspace/{projectId}/environments", [
        EnvironmentController::class,
        "getEnvironments",
    ])->whereUuid("projectId");

    // overview
    Route::get("/workspace/{projectId}/overview", [OverviewController::class, "show"])->whereUuid(
        "projectId",
    );

    //requests
    Route::get("/workspace/{projectId}/requests", [RequestsController::class, "index"])->whereUuid(
        "projectId",
    );
    Route::get("/workspace/{projectId}/requests/{eventId}", [
        RequestsController::class,
        "show",
    ])->whereUuid(["projectId", "eventId"]);

    // routes
    Route::get("/workspace/{projectId}/routes", [RoutesController::class, "getRoutes"])->whereUuid(
        "projectId",
    );
    Route::get("/workspace/{projectId}/routes/summary", [
        RoutesController::class,
        "summary",
    ])->whereUuid("projectId");

    // errors
    Route::get("/workspace/{projectId}/errors", [ErrorsController::class, "getErrors"])->whereUuid(
        "projectId",
    );
    Route::get("/workspace/{projectId}/errors/{eventId}", [
        ErrorsController::class,
        "getError",
    ])->whereUuid(["projectId", "eventId"]);

    // performance
    Route::get("/workspace/{projectId}/performance/summary", [
        PerformanceController::class,
        "summary",
    ])->whereUuid("projectId");

    Route::get("/workspace/{projectId}/performance/trend", [
        PerformanceController::class,
        "latencyTrend",
    ])->whereUuid("projectId");

    Route::get("/workspace/{projectId}/performance/distribution", [
        PerformanceController::class,
        "latencyDistribution",
    ])->whereUuid("projectId");

    Route::get("/workspace/{projectId}/performance/slowest-requests", [
        PerformanceController::class,
        "slowestRequests",
    ])->whereUuid("projectId");

    // settings
    Route::get("/workspace/{projectId}/settings", [
        SettingsController::class,
        "getProjectGeneral",
    ])->whereUuid("projectId");

    Route::put("/workspace/{projectId}/settings/update-name", [
        SettingsController::class,
        "updateProjectName",
    ])->whereUuid("projectId");

    Route::put("/workspace/{projectId}/settings/api-key/regenerate", [
        SettingsController::class,
        "regenerateApiKey",
    ])->whereUuid("projectId");

    Route::delete("/workspace/{projectId}/settings/project/delete", [
        SettingsController::class,
        "deleteProject",
    ])->whereUuid("projectId");
});
