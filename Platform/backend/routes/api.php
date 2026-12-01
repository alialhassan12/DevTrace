<?php

use App\Http\Controllers\IngestionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post("v1/ingest",[IngestionController::class,"ingest"]);
