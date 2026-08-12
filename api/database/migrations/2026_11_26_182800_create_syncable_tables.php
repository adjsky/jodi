<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('sync_tombstones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained();
            $table->string('table');
            $table->uuid('record_id');
            $table->bigInteger('deleted_at');

            $table->index(['user_id', 'deleted_at']);
            $table->unique(['user_id', 'table', 'record_id']);
        });

        Schema::create('categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained();
            $table->string('name');

            $table->bigInteger('created_at');
            $table->bigInteger('updated_at');

            $table->index(['user_id', 'updated_at']);
        });

        Schema::create('events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('location')->nullable();
            $table->string('color')->nullable();
            $table->text('rrule')->nullable();
            $table->boolean('recurring');
            $table->bigInteger('starts_at');
            $table->bigInteger('ends_at');
            $table->string('notify_before');
            $table->string('timezone');

            $table->bigInteger('created_at');
            $table->bigInteger('updated_at');

            $table->index(['user_id', 'updated_at']);
        });

        Schema::create('todos', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained();
            $table->string('title');
            $table->text('description')->nullable();
            $table->uuid('category_id')->nullable();
            $table->string('color')->nullable();
            $table->text('rrule')->nullable();
            $table->boolean('recurring');
            $table->bigInteger('scheduled_at');
            $table->boolean('has_time');
            $table->bigInteger('completed_at')->nullable();
            $table->string('notify_before');
            $table->string('timezone');

            $table->bigInteger('created_at');
            $table->bigInteger('updated_at');

            $table->index(['user_id', 'updated_at']);
        });

        Schema::create('todo_positions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained();
            $table->uuid('todo_id');
            $table->date('date');
            $table->unsignedInteger('position');

            $table->bigInteger('created_at');
            $table->bigInteger('updated_at');

            $table->index(['user_id', 'updated_at']);
            $table->unique(['todo_id', 'date']);
        });

        Schema::create('recurrence_exceptions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained();
            $table->string('recurrenceable_type');
            $table->uuid('recurrenceable_id');
            $table->date('occurs_at');
            $table->boolean('is_cancelled');
            $table->json('overrides');

            $table->bigInteger('created_at');
            $table->bigInteger('updated_at');

            $table->index(['user_id', 'updated_at']);
            $table->unique(
                ['recurrenceable_type', 'recurrenceable_id', 'occurs_at'],
                'recurrence_exceptions_occurrence_unique',
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sync_tombstones');
        Schema::dropIfExists('recurrence_exceptions');
        Schema::dropIfExists('todo_positions');
        Schema::dropIfExists('todos');
        Schema::dropIfExists('events');
        Schema::dropIfExists('categories');
    }
};
