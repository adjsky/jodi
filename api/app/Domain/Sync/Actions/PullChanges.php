<?php

declare(strict_types=1);

namespace App\Domain\Sync\Actions;

use App\Domain\Event\Models\Event;
use App\Domain\Identity\Models\User;
use App\Domain\Recurrence\Models\RecurrenceException;
use App\Domain\Sync\Data\Input\PullChangesData;
use App\Domain\Sync\Data\Output\PullChangesResultData;
use App\Domain\Sync\Models\SyncTombstone;
use App\Domain\Sync\Support\SyncStateMapper;
use App\Domain\Todo\Models\Category;
use App\Domain\Todo\Models\Todo;
use App\Domain\Todo\Models\TodoPosition;
use App\Support\Actions\JodiAction;
use App\Support\Cache\CacheKey;
use App\Support\Http\JodiRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PullChanges extends JodiAction
{
    public function handle(User $user, PullChangesData $data): PullChangesResultData
    {
        return Cache::lock(CacheKey::make('sync', $user->id), 60)->block(
            5,
            fn () => DB::transaction(function () use ($user, $data) {
                $cursor = now()->getTimestampMs();
                $since = $data->cursor ?? 0;

                $tombstones = SyncTombstone::query()
                    ->where('user_id', $user->id)
                    ->where('deleted_at', '>=', $since)
                    ->get();

                $todos = Todo::query()
                    ->where('user_id', $user->id)
                    ->where('updated_at', '>=', $since)
                    ->get();

                $events = Event::query()
                    ->where('user_id', $user->id)
                    ->where('updated_at', '>=', $since)
                    ->get();

                $positions = TodoPosition::query()
                    ->where('user_id', $user->id)
                    ->where('updated_at', '>=', $since)
                    ->get();

                $categories = Category::query()
                    ->where('user_id', $user->id)
                    ->where('updated_at', '>=', $since)
                    ->get();

                $exceptions = RecurrenceException::query()
                    ->where('user_id', $user->id)
                    ->where('updated_at', '>=', $since)
                    ->get();

                return PullChangesResultData::from([
                    'changes' => [
                        ...$todos->map(fn (Todo $todo) => [
                            'table' => 'todos',
                            'recordId' => $todo->id,
                            'state' => SyncStateMapper::map($todo),
                        ]),
                        ...$events->map(fn (Event $event) => [
                            'table' => 'events',
                            'recordId' => $event->id,
                            'state' => SyncStateMapper::map($event),
                        ]),
                        ...$positions->map(fn (TodoPosition $position) => [
                            'table' => 'todo_positions',
                            'recordId' => $position->id,
                            'state' => SyncStateMapper::map($position),
                        ]),
                        ...$categories->map(fn (Category $category) => [
                            'table' => 'categories',
                            'recordId' => $category->id,
                            'state' => SyncStateMapper::map($category),
                        ]),
                        ...$exceptions->map(fn (RecurrenceException $exception) => [
                            'table' => 'recurrence_exceptions',
                            'recordId' => $exception->id,
                            'state' => SyncStateMapper::map($exception),
                        ]),
                        ...$tombstones->map(fn (SyncTombstone $tombstone) => [
                            'table' => $tombstone->table,
                            'recordId' => $tombstone->record_id,
                            'state' => null,
                        ]),
                    ],
                    'cursor' => $cursor,
                ]);
            }),
        );
    }

    public function asController(JodiRequest $request): JsonResponse
    {
        $result = $this->handle($this->user(), PullChangesData::from($request));

        return response()->json($result, 200);
    }
}
