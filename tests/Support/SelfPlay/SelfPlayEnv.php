<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\GameFramework\Db\Globals;
use IRevolveTests\Support\ArrayStatStore;
use IRevolveTests\Support\SqliteDatabase;

/**
 * 自動対戦で、リクエストをまたいで残るもの（本番の DB・globals・統計にあたる）と、フレームワークの代わりになるもの。
 */
final class SelfPlayEnv
{
    public readonly SqliteDatabase $db;

    public readonly Globals $globals;

    public readonly ArrayStatStore $stats;

    /** いまのリクエストで送った通知 @var list<array{to: ?int, type: string, args: array<string, mixed>}> */
    public array $notices = [];

    /** 通知の種類ごとの通算 @var array<string, int> */
    public array $noticeCounts = [];

    public int $activePlayer = 0;

    /**
     * @param list<int> $seats
     */
    public function __construct(public readonly array $seats)
    {
        $this->db = SqliteDatabase::create($seats);
        $this->globals = new Globals();
        $this->stats = new ArrayStatStore($seats);
    }

    public function notify(?int $to, string $type, string $message, array $args): void
    {
        // 本番と同じく、通知の引数は JSON にできなければならない
        json_encode($args, JSON_THROW_ON_ERROR);
        foreach (['${player_name}' => 'player_name', '${count}' => 'count', '${card_name}' => 'card_name'] as $token => $key) {
            if (str_contains($message, $token) && !array_key_exists($key, $args)) {
                throw new Violation('notify.args', "$type: message uses $token but args has no $key");
            }
        }
        $this->notices[] = ['to' => $to, 'type' => $type, 'args' => $args];
    }
}
