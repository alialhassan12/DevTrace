<?php

namespace App\Http\Controllers;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;

class IngestionController extends Controller
{
    public function ingest(Request $request)
    {
        Log::info('DevTrace ingestion recieved',[
            'payload'=>$request->all(),
            'headers'=>$request->headers->all()
        ]);
        
        return response()->json([
                'message' => 'Event received'
            ], 202);
    }
}
