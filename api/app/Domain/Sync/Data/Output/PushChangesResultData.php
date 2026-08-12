<?php

declare(strict_types=1);

namespace App\Domain\Sync\Data\Output;

use App\Support\Data\JodiData;
use Illuminate\Support\Collection;

class PushChangesResultData extends JodiData
{
    public function __construct(
        /** @var Collection<int, PushConflictData> */
        public Collection $conflicts,
    ) {}
}
