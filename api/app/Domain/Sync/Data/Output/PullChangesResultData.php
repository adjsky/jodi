<?php

declare(strict_types=1);

namespace App\Domain\Sync\Data\Output;

use App\Support\Data\JodiData;
use Illuminate\Support\Collection;

class PullChangesResultData extends JodiData
{
    public function __construct(
        /** @var Collection<int, SyncChangeData> */
        public Collection $changes,
        public int $cursor,
    ) {}
}
