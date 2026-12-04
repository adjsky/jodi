<?php

declare(strict_types=1);

namespace App\Domain\Todo\Models;

use App\Domain\Identity\Models\User;
use App\Domain\Recurrence\Models\RecurrenceException;
use Database\Factories\TodoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Attributes\WithoutTimestamps;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

#[Table(keyType: 'string', incrementing: false)]
#[Fillable(
    'id',
    'user_id',
    'title',
    'description',
    'category_id',
    'color',
    'rrule',
    'recurring',
    'scheduled_at',
    'completed_at',
    'has_time',
    'notify_before',
    'timezone',
    'created_at',
    'updated_at',
)]
#[WithoutTimestamps]
#[UseFactory(TodoFactory::class)]
class Todo extends Model
{
    use HasFactory;

    const OVERRIDABLE_ATTRIBUTES = [
        'title',
        'description',
        'color',
        'category_id',
        'scheduled_at',
        'has_time',
        'notify_at',
    ];

    protected function casts(): array
    {
        return [
            'has_time' => 'boolean',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** @return HasMany<TodoPosition, $this> */
    public function positions(): HasMany
    {
        return $this->hasMany(TodoPosition::class);
    }

    /** @return MorphMany<RecurrenceException, $this> */
    public function recurrenceExceptions(): MorphMany
    {
        return $this->morphMany(RecurrenceException::class, 'recurrenceable');
    }
}
