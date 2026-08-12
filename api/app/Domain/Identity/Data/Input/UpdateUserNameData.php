<?php

declare(strict_types=1);

namespace App\Domain\Identity\Data\Input;

use App\Support\Data\Attributes\PreprocessWith;
use App\Support\Data\JodiData;
use App\Support\Data\Preprocessors\TrimPreprocessor;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\Min;

class UpdateUserNameData extends JodiData
{
    #[PreprocessWith(TrimPreprocessor::class)]
    #[Min(1), Max(36)]
    public string $name;
}
