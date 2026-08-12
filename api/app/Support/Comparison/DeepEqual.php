<?php

declare(strict_types=1);

namespace App\Support\Comparison;

class DeepEqual
{
    public static function check(mixed $left, mixed $right): bool
    {
        if ($left instanceof \stdClass) {
            $left = get_object_vars($left);
        }

        if ($right instanceof \stdClass) {
            $right = get_object_vars($right);
        }

        if (! is_array($left) || ! is_array($right)) {
            return $left === $right;
        }

        if (count($left) !== count($right)) {
            return false;
        }

        foreach ($left as $key => $value) {
            if (
                ! array_key_exists($key, $right)
                || ! self::check($value, $right[$key])
            ) {
                return false;
            }
        }

        return true;
    }
}
