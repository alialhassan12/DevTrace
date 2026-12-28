<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table("login_providers", function (Blueprint $table) {
            $table->unique(["provider", "provider_user_id"]);
            $table->unique(["user_id", "provider"]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table("login_providers", function (Blueprint $table) {
            $table->dropUnique(["provider", "provider_user_id"]);
            $table->dropUnique(["user_id", "provider"]);
        });
    }
};
