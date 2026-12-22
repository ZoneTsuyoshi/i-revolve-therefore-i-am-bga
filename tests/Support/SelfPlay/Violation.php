<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

/**
 * 自動対戦の検査の違反。`$check` が検査の名前（集計の単位）。
 */
final class Violation extends \RuntimeException
{
    public function __construct(public readonly string $check, string $message, ?\Throwable $previous = null)
    {
        parent::__construct($message, 0, $previous);
    }
}
