<?php

declare(strict_types=1);

namespace App\Domain\Sync\Data\Input;

use App\Support\Data\JodiData;
use Illuminate\Support\Collection;
use Spatie\LaravelData\Attributes\Validation\ListType;

class PushChangesData extends JodiData
{
    public function __construct(
        /** @var Collection<int, PushChangeData> */
        #[ListType]
        public Collection $changes,
    ) {}
}
