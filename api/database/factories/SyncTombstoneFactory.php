<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domain\Sync\Models\SyncTombstone;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SyncTombstone>
 */
class SyncTombstoneFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [];
    }
}
