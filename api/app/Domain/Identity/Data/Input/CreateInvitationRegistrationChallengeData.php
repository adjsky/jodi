<?php

declare(strict_types=1);

namespace App\Domain\Identity\Data\Input;

use App\Domain\Identity\Enums\AuthenticationCredential;
use App\Support\Data\Attributes\PreprocessWith;
use App\Support\Data\JodiData;
use App\Support\Data\Preprocessors\TrimPreprocessor;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\Min;
use Spatie\LaravelData\Attributes\Validation\RequiredIf;
use Spatie\LaravelData\Optional;

class CreateInvitationRegistrationChallengeData extends JodiData
{
    #[PreprocessWith(TrimPreprocessor::class)]
    #[Min(1), Max(36)]
    public string $name;

    public AuthenticationCredential $credential;

    #[PreprocessWith(TrimPreprocessor::class)]
    #[RequiredIf('credential', 'token')]
    #[Min(1), Max(255)]
    public string|Optional $deviceName;
}
