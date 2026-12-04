<?php

declare(strict_types=1);

namespace App\Domain\Sync\Actions;

use App\Domain\Event\Models\Event;
use App\Domain\Identity\Models\User;
use App\Domain\Recurrence\Models\RecurrenceException;
use App\Domain\Sync\Contracts\AllowsSyncRecreation;
use App\Domain\Sync\Data\Input\PushChangesData;
use App\Domain\Sync\Data\Output\PushChangesResultData;
use App\Domain\Sync\Data\Output\PushConflictData;
use App\Domain\Sync\Models\SyncTombstone;
use App\Domain\Sync\Support\SyncStateMapper;
use App\Domain\Todo\Models\Category;
use App\Domain\Todo\Models\Todo;
use App\Domain\Todo\Models\TodoPosition;
use App\Support\Actions\JodiAction;
use App\Support\Cache\CacheKey;
use App\Support\Comparison\DeepEqual;
use App\Support\Http\JodiRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PushChanges extends JodiAction
{
    public function handle(User $user, PushChangesData $data): PushChangesResultData
    {
        return Cache::lock(CacheKey::make('sync', $user->id), 60)->block(
            5,
            fn () => DB::transaction(function () use ($user, $data) {
                $conflicts = $data->changes->flatMap(function ($change) use ($user) {
                    $class = match ($change->table) {
                        'todos' => Todo::class,
                        'events' => Event::class,
                        'categories' => Category::class,
                        'todo_positions' => TodoPosition::class,
                        'recurrence_exceptions' => RecurrenceException::class,
                    };

                    $model = $class::query()->find($change->recordId);

                    $owned = $model === null || $model->user_id === $user->id;

                    if (! $owned) {
                        return [new PushConflictData($change->operationId, null)];
                    }

                    $masterState = $model !== null ? SyncStateMapper::map($model) : null;

                    if (! DeepEqual::check($change->assumedMasterState, $masterState)) {
                        return [new PushConflictData($change->operationId, $masterState)];
                    }

                    if ($change->assumedMasterState === null && $change->clientState === null) {
                        return [];
                    }

                    if ($change->clientState === null) {
                        SyncTombstone::query()->insertOrIgnore(
                            [
                                'user_id' => $user->id,
                                'table' => $change->table,
                                'record_id' => $model->id,
                                'deleted_at' => now()->getTimestampMs(),
                            ],
                        );

                        $model->delete();

                        return [];
                    }

                    $tombstone = SyncTombstone::query()->where([
                        'user_id' => $user->id,
                        'table' => $change->table,
                        'record_id' => $change->recordId,
                    ]);

                    $canRecreate = is_a($class, AllowsSyncRecreation::class, true);

                    if ($model === null && ! $canRecreate && $tombstone->exists()) {
                        return [new PushConflictData($change->operationId, null)];
                    }

                    $model ??= new $class;

                    $now = now()->getTimestampMs();

                    $model->fill([
                        ...$change->clientState,
                        'id' => $change->recordId,
                        'user_id' => $user->id,
                        'created_at' =>
                            $change->clientState['created_at'] ?? $model->created_at ?? $now,
                        'updated_at' => $now,
                    ])->save();

                    if ($canRecreate) {
                        $tombstone->delete();
                    }

                    return [];
                });

                return PushChangesResultData::from(['conflicts' => $conflicts]);
            }),
        );
    }

    public function asController(JodiRequest $request): JsonResponse
    {
        $result = $this->handle($this->user(), PushChangesData::from($request));

        return response()->json($result, 200);
    }
}
