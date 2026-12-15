<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create("monitoring_events", function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->foreignUuid("project_id")->constrained("projects")->cascadeOnDelete();

            $table->uuid("event_id");

            $table->smallInteger("schema_version");

            $table->timestampTz("occurred_at");
            $table->timestampTz("received_at")->useCurrent();

            $table->text("request_id")->nullable();
            $table->text("method")->nullable();
            $table->text("path")->nullable();
            $table->text("route")->nullable();

            $table->smallInteger("status_code")->nullable();
            $table->double("duration_ms")->nullable();

            $table->bigInteger("request_size_bytes")->nullable();
            $table->bigInteger("response_size_bytes")->nullable();

            $table->text("outcome");
            $table->jsonb("error")->nullable();

            $table->unique(["project_id", "event_id"], "monitoring_events_project_event_unique");

            $table->index(["project_id", "received_at"], "monitoring_events_project_received_idx");
        });

        DB::statement("
            ALTER TABLE monitoring_events
            ADD CONSTRAINT monitoring_events_status_check
            CHECK (status_code IS NULL OR status_code BETWEEN 100 AND 599)
        ");

        DB::statement("
            ALTER TABLE monitoring_events
            ADD CONSTRAINT monitoring_events_duration_check
            CHECK (duration_ms IS NULL OR duration_ms >= 0)
        ");

        DB::statement("
            ALTER TABLE monitoring_events
            ADD CONSTRAINT monitoring_events_outcome_check
            CHECK (outcome IN ('completed', 'aborted', 'error'))
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists("monitoring_events");
    }
};
