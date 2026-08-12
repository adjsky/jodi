<?php

declare(strict_types=1);

namespace App\Domain\Sync\Data\Input;

use App\Support\Data\JodiData;

class PullChangesData extends JodiData
{
    public ?int $cursor;
}
