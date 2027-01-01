<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('monitoring_events', function (Blueprint $table) {
            $table->foreignUuid('environment_id')->nullable()->constrained('environments')->nullOnDelete();
            $table->string('sdk_name')->nullable();
            $table->string('sdk_version')->nullable();
            $table->string('host_name')->nullable();
            $table->string('user_agent')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('monitoring_events', function (Blueprint $table) {
            //
        });
    }
};
