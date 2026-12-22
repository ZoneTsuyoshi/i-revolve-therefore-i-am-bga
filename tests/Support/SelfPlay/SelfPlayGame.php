<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Data\Database;
use Bga\Games\IRevolveThereforeIAm\Game;
use Bga\Games\IRevolveThereforeIAm\Stats\StatsRecorder;

/**
 * 本番の `Game` をそのまま使い、フレームワークに触れる口（DB・globals・通知・統計・手番）だけを差し替えた試験用クラス。
 * 本番の 1 リクエストと同じく、アクション 1 回ごとに作り直す（`SelfPlayGame::create()`）。
 */
final class SelfPlayGame extends Game
{
    public object $bga;

    public object $gamestate;

    private SelfPlayEnv $env;

    private ?StatsRecorder $recorder = null;

    public static function create(SelfPlayEnv $env): self
    {
        // Table のスタブにはコンストラクタが無いので、Game のコンストラクタは呼ばずに作る（プロパティの初期値は入る）
        $game = (new \ReflectionClass(self::class))->newInstanceWithoutConstructor();
        $game->env = $env;
        $game->bga = new class ($env) {
            public object $globals;

            public object $notify;

            public object $playerScore;

            /** @var array<int, int> */
            public array $scores = [];

            public function __construct(SelfPlayEnv $env)
            {
                $this->globals = $env->globals;
                $this->notify = new class ($env) {
                    public function __construct(private readonly SelfPlayEnv $env)
                    {
                    }

                    public function all(string $type, string $message = '', array $args = []): void
                    {
                        $this->env->notify(null, $type, $message, $args);
                    }

                    public function player(int $playerId, string $type, string $message = '', array $args = []): void
                    {
                        $this->env->notify($playerId, $type, $message, $args);
                    }
                };
                $this->playerScore = new class () {
                    /** @var array<int, int> */
                    public array $values = [];

                    public function set(int $playerId, int $value, mixed $message = null): void
                    {
                        $this->values[$playerId] = $value;
                    }
                };
            }
        };
        $game->gamestate = new class ($env) {
            public function __construct(private readonly SelfPlayEnv $env)
            {
            }

            public function changeActivePlayer(int $playerId): void
            {
                if (!in_array($playerId, $this->env->seats, true)) {
                    throw new Violation('activePlayer', "changeActivePlayer($playerId) is not a seat");
                }
                $this->env->activePlayer = $playerId;
            }
        };

        return $game;
    }

    public function irDatabase(): Database
    {
        return $this->env->db;
    }

    public function irStats(): StatsRecorder
    {
        return $this->recorder ??= new StatsRecorder($this->env->stats);
    }

    public function getPlayerNameById(int $playerId): string
    {
        return "P$playerId";
    }

    public function giveExtraTime(int $playerId): void
    {
    }
}
