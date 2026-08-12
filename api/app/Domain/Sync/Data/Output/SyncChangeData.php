<?php

declare(strict_types=1);

namespace App\Domain\Sync\Data\Output;

use App\Support\Data\JodiData;

class SyncChangeData extends JodiData
{
    public function __construct(
        public string $table,
        public string $recordId,
        /** @var array<string, mixed>|null */
        public ?array $state,
    ) {}
}
