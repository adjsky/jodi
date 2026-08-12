<?php

declare(strict_types=1);

namespace App\Domain\Identity\Data\Output;

use App\Domain\Identity\Models\User;
use App\Domain\Identity\ValueObjects\UserPreferences;
use App\Support\Data\JodiData;

class UserData extends JodiData
{
    public function __construct(
        public string $id,
        public string $name,
        public string $email,
        public UserPreferences $preferences,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            $user->sqid,
            $user->name,
            $user->email,
            $user->preferences,
        );
    }
}
