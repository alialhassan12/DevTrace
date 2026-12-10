<?php

namespace App\Http\Controllers;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;

class IngestionController extends Controller
{
    public function ingest(Request $request)
    {
        $project = $request->attributes->get('project');

        // Do not log headers: they include the Authorization bearer token.
        Log::info('DevTrace ingestion received', [
            'project_id' => $project?->id,
            'payload' => $request->all(),
        ]);

        return response()->json([
                'message' => 'Event received'
            ], 202);
    }
}
