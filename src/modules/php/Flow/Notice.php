<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\IRevolveThereforeIAm\Flow;

/**
 * 送る通知 1 件（仕様書 007 §10）。Flow/ はフレームワークを呼ばないので、通知は値として作り、Game が送る。
 */
final readonly class Notice
{
    /**
     * クライアントのログの整形（`ui/log-format.js` の `formatLogArgs()`）が、ログ文に出てこなくても読む引数。
     * BGA は履歴のログ（読み込み直した後など）を送るとき、ログ文に出てこない引数を落とすので、`preserve` で残す（007 §10.1）。
     * `log-format.js` で読む引数を増やしたらここにも足す（一致は `tests/js/log-history.test.mjs` が検査する）。
     */
    public const LOG_ARGS = ['card', 'delta', 'ego_id', 'obj_id', 'source'];

    /**
     * @param string $type 通知名（camelCase）
     * @param string $message ログ文言（clienttranslate で包んだ英語原文。ログに出さないときは空文字）
     * @param array<string, mixed> $args
     * @param int|null $recipient 宛先のプレイヤー。null なら全員（と観戦者）。本人だけの通知（N23）に使う
     */
    public function __construct(
        public string $type,
        public string $message,
        public array $args = [],
        public ?int $recipient = null,
    ) {
    }

    /**
     * 送信する引数。ログに出す通知では、整形に使う引数を BGA の予約キー `preserve` に並べる。
     * 元の引数にある名前だけを並べるので、相手に見える情報は増えない。
     *
     * @return array<string, mixed>
     */
    public function sendArgs(): array
    {
        $preserve = array_values(array_filter(self::LOG_ARGS, fn (string $key): bool => array_key_exists($key, $this->args)));
        if ($this->message === '' || $preserve === []) {
            return $this->args;
        }

        return [...$this->args, 'preserve' => $preserve];
    }
}
