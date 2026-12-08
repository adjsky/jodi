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
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('todo_positions');
    }
};
