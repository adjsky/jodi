<?php

declare(strict_types=1);

namespace App\Domain\Event\Models;

use App\Domain\Identity\Models\User;
use App\Domain\Recurrence\Models\RecurrenceException;
use Database\Factories\EventFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Attributes\WithoutTimestamps;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

#[Table(keyType: 'string', incrementing: false)]
#[Fillable(
    'id',
    'user_id',
    'title',
    'description',
    'location',
    'color',
    'rrule',
    'recurring',
    'starts_at',
    'ends_at',
    'notify_before',
    'timezone',
    'created_at',
    'updated_at',
)]
#[WithoutTimestamps]
#[UseFactory(EventFactory::class)]
class Event extends Model
{
    use HasFactory;

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return MorphMany<RecurrenceException, $this> */
    public function recurrenceExceptions(): MorphMany
    {
        return $this->morphMany(RecurrenceException::class, 'recurrenceable');
    }
}
