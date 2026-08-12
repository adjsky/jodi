<?php

declare(strict_types=1);

namespace App\Domain\Recurrence\Models;

use App\Domain\Identity\Models\User;
use App\Domain\Sync\Contracts\AllowsSyncRecreation;
use Database\Factories\RecurrenceExceptionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Attributes\WithoutTimestamps;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

#[Table(keyType: 'string', incrementing: false)]
#[Fillable(
    'id',
    'user_id',
    'recurrenceable_type',
    'recurrenceable_id',
    'occurs_at',
    'is_cancelled',
    'overrides',
    'created_at',
    'updated_at',
)]
#[WithoutTimestamps]
#[UseFactory(RecurrenceExceptionFactory::class)]
class RecurrenceException extends Model implements AllowsSyncRecreation
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'occurs_at' => 'date:Y-m-d',
            'is_cancelled' => 'boolean',
            'overrides' => 'array',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function recurrenceable(): MorphTo
    {
        return $this->morphTo();
    }
}
