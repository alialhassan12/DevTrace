<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\IngestionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post("v1/ingest",[IngestionController::class,"ingest"]);

Route::post("/auth/register",[AuthController::class,"register"]);
Route::post("/auth/login",[AuthController::class,"login"]);

Route::middleware("auth:sanctum")->group(function(){
    Route::get("auth/me",[AuthController::class,"checkAuth"]);
    Route::get("auth/logout",[AuthController::class,"logout"]);
});