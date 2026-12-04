<?php

declare(strict_types=1);

namespace App\Domain\Sync\Support;

use App\Domain\Event\Models\Event;
use App\Domain\Recurrence\Models\RecurrenceException;
use App\Domain\Todo\Models\Category;
use App\Domain\Todo\Models\Todo;
use App\Domain\Todo\Models\TodoPosition;

class SyncStateMapper
{
    public static function map(Todo|Event|TodoPosition|Category|RecurrenceException $model): array
    {
        return match ($model::class) {
            Todo::class => [
                'id' => $model->id,
                'title' => $model->title,
                'description' => $model->description,
                'category_id' => $model->category_id,
                'color' => $model->color,
                'rrule' => $model->rrule,
                'recurring' => (int) $model->recurring,
                'scheduled_at' => $model->scheduled_at,
                'has_time' => (int) $model->has_time,
                'completed_at' => $model->completed_at,
                'created_at' => $model->created_at,
                'notify_before' => $model->notify_before,
                'timezone' => $model->timezone,
            ],
            Event::class => [
                'id' => $model->id,
                'title' => $model->title,
                'description' => $model->description,
                'location' => $model->location,
                'color' => $model->color,
                'rrule' => $model->rrule,
                'recurring' => (int) $model->recurring,
                'starts_at' => $model->starts_at,
                'ends_at' => $model->ends_at,
                'created_at' => $model->created_at,
                'notify_before' => $model->notify_before,
                'timezone' => $model->timezone,
            ],
            TodoPosition::class => [
                'id' => $model->id,
                'todo_id' => $model->todo_id,
                'date' => $model->date->format('Y-m-d'),
                'position' => (int) $model->position,
            ],
            Category::class => [
                'id' => $model->id,
                'name' => $model->name,
                'created_at' => $model->created_at,
            ],
            RecurrenceException::class => [
                'id' => $model->id,
                'recurrenceable_type' => $model->recurrenceable_type,
                'recurrenceable_id' => $model->recurrenceable_id,
                'occurs_at' => $model->occurs_at->format('Y-m-d'),
                'is_cancelled' => (int) $model->is_cancelled,
                'overrides' => (object) $model->overrides,
            ],
        };
    }
}
