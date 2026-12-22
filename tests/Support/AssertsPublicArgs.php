<?php

declare(strict_types=1);

namespace IRevolveTests\Support;

/**
 * public の args に、手札から分かる値（行えるかどうか）が入っていないことを確かめる。
 */
trait AssertsPublicArgs
{
    /** @param array<array-key, mixed> $args */
    private static function assertHidesAvailability(array $args): void
    {
        foreach ($args as $key => $value) {
            self::assertNotContains($key, ['canMove', 'possible', 'composable', 'canCompose', 'canAnalyze'], 'public の args に可否がある');
            if (is_array($value)) {
                self::assertHidesAvailability($value);
            }
        }
    }
}
