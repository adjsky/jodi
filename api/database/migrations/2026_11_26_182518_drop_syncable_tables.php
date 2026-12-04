<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::drop('recurrence_exceptions');
        Schema::drop('todo_positions');
        Schema::drop('event_attendees');
        Schema::drop('todos');
        Schema::drop('events');
        Schema::drop('categories');
        Schema::drop('journal_entries');
        Schema::drop('mood_tracker_entries');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void {}
};
