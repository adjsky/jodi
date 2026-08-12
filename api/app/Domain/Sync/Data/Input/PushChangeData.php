<?php

declare(strict_types=1);

namespace App\Domain\Sync\Data\Input;

use App\Support\Data\JodiData;
use Spatie\LaravelData\Attributes\Validation\In;
use Spatie\LaravelData\Attributes\Validation\Present;
use Spatie\LaravelData\Attributes\Validation\Uuid;

class PushChangeData extends JodiData
{
    public function __construct(
        #[In('todos', 'events', 'categories', 'todo_positions', 'recurrence_exceptions')]
        public string $table,
        #[Uuid]
        public string $recordId,
        #[Uuid]
        public string $operationId,
        #[Present]
        /** @var array<string, mixed>|null */
        public ?array $assumedMasterState,
        #[Present]
        /** @var array<string, mixed>|null */
        public ?array $clientState,
    ) {}
}
