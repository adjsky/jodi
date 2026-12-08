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
        Schema::dropIfExists('recurrence_exceptions');
    }
};
