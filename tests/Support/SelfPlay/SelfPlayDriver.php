<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\GameFramework\GameResult\GameResult;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\IRevolveThereforeIAm\Effects\Objective\ObjectiveWindow;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Setup\GameSetup;
use Bga\Games\IRevolveThereforeIAm\Setup\SetupPlanner;
use IRevolveTests\Support\SeededRandom;

/**
 * 本物の状態クラスで 1 ゲームを回す駆動部。1 リクエスト = `Game` のインスタンス 1 つ
 * （アクション → 続く GAME 状態の連鎖 → 次の ACTIVE_PLAYER 状態の getArgs）。
 */
final class SelfPlayDriver
{
    /** 1 ターンのリクエスト数の上限（終わらない循環の検出） */
    public const MAX_REQUESTS_PER_TURN = 300;

    /** 1 ゲームのリクエスト数の上限 */
    public const MAX_REQUESTS = 6000;

    public readonly SelfPlayEnv $env;

    public readonly Invariants $invariants;

    public int $stateId = 0;

    public bool $ended = false;

    public int $requests = 0;

    /** アクションと、続く GAME 状態の処理にかかった秒数の合計（時間の比較用。検査の時間は含めない） */
    public float $actionSeconds = 0.0;

    /** @var list<string> 直前の行動（新しいものが後ろ） */
    public array $history = [];

    /** @var array<string, mixed> */
    public array $args = [];

    /** @var array<int, class-string<GameState>>|null */
    private static ?array $classes = null;

    private int $turnRequests = 0;

    private int $lastTurnNo = 0;

    private bool $injected = false;

    /** プレイヤーが最後に N23 で受け取った「獲得できる目標」 @var array<int, list<int>> */
    private array $lastStatus = [];

    /** 最後に N21 で送られた点 @var array<int, int> */
    private array $lastScores = [];

    /** いまずれている目標の表示（キー → ずれ始めた場面） @var array<string, string> */
    private array $mismatches = [];

    private ?ScreenModel $screen = null;

    private readonly RandomPlayer $player;

    /** 状態に入るたびに呼ぶ（画面との橋渡し用。引数は状態） @var \Closure(GameState): void|null */
    public ?\Closure $onState = null;

    /** 文面の照合（zombie の行動は行動の中身が分からないので、zombie を混ぜるときは使わない） */
    private readonly ?CardTextOracle $oracle;

    /**
     * @param \Closure(SelfPlayDriver): void|null $scenario セットアップの後（最初のターンの前）に盤面を差し替える（場面の注入）
     */
    public function __construct(
        public readonly int $playerCount,
        public readonly int $seed,
        public readonly int $layout,
        public readonly Coverage $coverage,
        private readonly ?\Closure $scenario = null,
        public readonly float $zombieRate = 0.0,
    ) {
        $this->env = new SelfPlayEnv(array_slice([11, 22, 33, 44], 0, $playerCount));
        $this->invariants = new Invariants($this->env);
        $this->player = new RandomPlayer(new SeededRandom($seed * 7919 + 13), $coverage);
        $this->oracle = $zombieRate > 0 ? null : new CardTextOracle($coverage, $playerCount, $seed);
    }

    /**
     * セットアップから終局まで回す。
     */
    public function run(): void
    {
        $this->setup();
        while (!$this->ended) {
            $this->step();
        }
    }

    /**
     * 打ち手に、先に自己構成する札の種類を教える。
     *
     * @param list<int> $types
     */
    public function prefer(array $types): void
    {
        $this->player->preferredTypes = $types;
    }

    public function setup(): void
    {
        // setupNewGame はフレームワークの関数と random_int を使うので、同じ中身を種付きの乱数で行う
        $game = SelfPlayGame::create($this->env);
        (new GameSetup(
            new SetupPlanner(new SeededRandom($this->seed)),
            $game->irMemoryCards(),
            $game->irRooms(),
            $game->irSpirits(),
            $game->irEgos(),
            $game->irObjectives(),
            $game->irPlayerValues(),
            $game->irGlobals(),
        ))->run($game->irPlayerValues()->playerIds(), $this->layout);
        $game->irStats()->initialize();
        $this->invariants->remember($game);
        $this->env->notices = [];
        $this->enter($game, StateId::SETUP_EGO_DRAFT_NEXT);
        $this->afterRequest($game);
    }

    /**
     * 乱数の打ち手のアクション 1 回（= 1 リクエスト）。
     */
    public function step(): void
    {
        if (++$this->requests > self::MAX_REQUESTS) {
            throw new Violation('loop.game', 'the game does not end');
        }
        $game = SelfPlayGame::create($this->env);
        $turnNo = $game->irGlobals()->turnNo();
        if ($turnNo !== $this->lastTurnNo) {
            $this->lastTurnNo = $turnNo;
            $this->turnRequests = 0;
        }
        if (++$this->turnRequests > self::MAX_REQUESTS_PER_TURN) {
            throw new Violation('loop.turn', "turn $turnNo takes more than " . self::MAX_REQUESTS_PER_TURN . ' requests');
        }

        $this->env->notices = [];
        $active = $this->env->activePlayer;
        $started = 0.0;
        $state = $this->state($game, $this->stateId);
        if ($this->zombieRate > 0 && $this->player->chance($this->zombieRate)) {
            $this->record($active, 'zombie', []);
            $this->coverage->add('action', "zombie@{$this->stateId}");
            $started = microtime(true);
            $result = $state->zombie($active);
        } else {
            $view = $game->irPublicView()->allDatas($active);
            [$action, $params] = $this->player->act($game, $this->stateId, $active, $this->args, $view);
            $this->record($active, $action, $params);
            $this->coverage->add('action', "$action@{$this->stateId}");
            // クライアントから届くのと同じく JSON を通す
            $params = json_decode(json_encode($params, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
            $this->oracle?->before($this->env, $this->stateId, $this->args, $action, $params, $active);
            $started = microtime(true);
            $result = $state->{$action}(...$params, activePlayerId: $active);
        }
        if ($result !== null) {
            $this->enter($game, $this->target($state, $result));
        }
        $this->actionSeconds += microtime(true) - $started;
        $this->afterRequest($game);
    }

    /**
     * 単体テスト用: いまの状態のアクションを 1 回（= 1 リクエスト）行う。`env->notices` にそのリクエストの通知が残る。
     *
     * @param array<string, mixed> $params
     */
    public function perform(string $action, array $params = []): void
    {
        $game = SelfPlayGame::create($this->env);
        $this->env->notices = [];
        $state = $this->state($game, $this->stateId);
        $this->oracle?->before($this->env, $this->stateId, $this->args, $action, $params, $this->env->activePlayer);
        $result = $state->{$action}(...$params, activePlayerId: $this->env->activePlayer);
        if ($result !== null) {
            $this->enter($game, $this->target($state, $result));
        }
        $this->afterRequest($game);
    }

    /**
     * 単体テスト用: 盤面を作ったあと、指定の状態へ入る（1 リクエスト）。
     */
    public function enterState(int $stateId): void
    {
        $game = SelfPlayGame::create($this->env);
        $this->env->notices = [];
        $this->enter($game, $stateId);
        $this->afterRequest($game);
    }

    public function game(): SelfPlayGame
    {
        return SelfPlayGame::create($this->env);
    }

    private function record(int $player, string $action, array $params): void
    {
        $turn = $this->game()->irGlobals()->turnNo();
        $this->history[] = "#{$this->requests} turn $turn state {$this->stateId} P$player $action " . json_encode($params);
        if (count($this->history) > 25) {
            array_shift($this->history);
        }
    }

    private function state(SelfPlayGame $game, int $id): GameState
    {
        if (self::$classes === null) {
            self::$classes = [];
            foreach (glob(dirname(__DIR__, 3) . '/src/modules/php/States/*.php') ?: [] as $file) {
                $class = 'Bga\\Games\\IRevolveThereforeIAm\\States\\' . basename($file, '.php');
                self::$classes[(new $class($game))->id] = $class;
            }
        }

        return new self::$classes[$id]($game);
    }

    private function target(GameState $from, string $transition): int
    {
        if (class_exists($transition)) {
            return (new $transition(SelfPlayGame::create($this->env)))->id;
        }
        $to = $from->transitions[$transition] ?? throw new Violation('transition', "state {$from->id} has no transition $transition");
        $this->coverage->add('transition', "{$from->id} -$transition-> $to");

        return $to;
    }

    /**
     * 状態に入る。GAME 状態が続くあいだ進める。
     */
    private function enter(SelfPlayGame $game, int $id): void
    {
        for ($hops = 0; $hops < 200; $hops++) {
            $state = $this->state($game, $id);
            $this->coverage->add('state', (string) $id);
            $this->stateId = $id;
            if ($this->onState !== null) {
                ($this->onState)($state);
            }
            if ($state->type !== StateType::GAME) {
                if (method_exists($state, 'onEnteringState')) {
                    $state->onEnteringState();
                }

                return;
            }
            $this->invariants->beforeState($game, $id);
            $result = $state->onEnteringState();
            if ($state->updateGameProgression) {
                $progress = $game->getGameProgression();
                if ($progress < 0 || $progress > 100) {
                    throw new Violation('progress', "progression $progress");
                }
            }
            if ($result instanceof GameResult) {
                $this->ended = true;
                $this->invariants->gameEnd($game);

                return;
            }
            $next = $this->target($state, $result);
            $this->invariants->afterState($game, $id, $next);
            $id = $next;
        }
        throw new Violation('loop.states', 'GAME states do not stop');
    }

    private function afterRequest(SelfPlayGame $game): void
    {
        foreach ($this->env->notices as $notice) {
            $this->coverage->notice($notice['type'], $notice['args']);
        }
        if (!$this->injected && $this->scenario !== null && $this->stateId === StateId::MOVE) {
            // 最初のターンの移動の前に場面を差し替える
            $this->injected = true;
            ($this->scenario)($this);
            $game = SelfPlayGame::create($this->env);
            // 注入した盤面と点は画面も知っている扱いにする（注入より前の通知は、もう反映済み）
            $this->env->notices = [];
            $this->screen = new ScreenModel($game->irPublicView()->allDatas(0));
            $this->oracle?->reset($game, $this->env);
            foreach ($game->irScoreCalculator()->scores($this->env->seats) as $player => $row) {
                $this->lastScores[$player] = $row['total'];
                $this->lastStatus[$player] = $this->claimable(
                    $game->irObjectiveBoard()->statuses($player, ObjectiveWindow::move()),
                    'obj_id',
                );
            }
        }
        if (!$this->ended) {
            // 本番は同じリクエストで args を作る。読み込み直し（別のインスタンス）でも同じになること
            $this->args = $this->argsOf($game);
            $reloaded = $this->argsOf(SelfPlayGame::create($this->env));
            if ($this->args != $reloaded) {
                throw new Violation('args.cached', "state {$this->stateId}: args differ after reload: "
                    . json_encode($this->args) . ' / ' . json_encode($reloaded));
            }
        } else {
            $this->args = [];
        }
        $game = SelfPlayGame::create($this->env);
        $this->invariants->afterRequest($game, $this->stateId, $this->args, $this->ended);
        $this->oracle?->after($game, $this->env, $this->stateId, $this->args, $this->ended, $this->history);
        $this->checkScreen($game);
        $this->checkScores($game);
        $this->checkObjectives($game);
    }

    /**
     * 目標の「獲得できる」が、画面（本人の allDatas と最後の N23）とサーバー（その状態の窓）で一致すること。
     * 不一致はゲームを打ち切らずに記録する。
     */
    private function checkObjectives(SelfPlayGame $game): void
    {
        foreach ($this->env->notices as $notice) {
            if ($notice['type'] === 'objectiveStatus' && $notice['to'] !== null) {
                $this->lastStatus[$notice['to']] = $this->claimable($notice['args']['statuses'], 'obj_id');
            }
        }
        if ($this->ended) {
            return;
        }
        $state = $this->state($game, $this->stateId);
        if (!method_exists($state, 'actClaimObjective')) {
            return;
        }
        $turn = $game->irGlobals()->turnPlayer();
        if ($this->env->activePlayer !== $turn) {
            return;
        }
        // サーバー側の実装に頼らず、状態ごとの窓をここで決める
        $window = match ($this->stateId) {
            StateId::MOVE => ObjectiveWindow::move(),
            StateId::ANALYSIS => ObjectiveWindow::analysis(),
            StateId::TURN_END => ObjectiveWindow::turnEnd(),
            default => ObjectiveWindow::none(),
        };
        $server = $this->claimable($game->irObjectiveBoard()->statuses($turn, $window), 'obj_id');
        $view = $this->claimable($game->irPublicView()->allDatas($turn)['myObjectiveStatus'], 'id');
        $context = "players {$this->playerCount} seed {$this->seed} state {$this->stateId} phase "
            . $game->irGlobals()->phase()->value . ' server ' . json_encode($server);
        if ($server !== $view) {
            $this->coverage->softFail(
                "objective.reload@{$this->stateId}",
                "$context allDatas " . json_encode($view) . ' ' . json_encode($this->history),
            );
        }
        $notified = $this->lastStatus[$turn] ?? $server;
        $action = explode(' ', end($this->history) ?: '')[6] ?? '';
        $now = [];
        foreach (['stale' => array_diff($notified, $server), 'missing' => array_diff($server, $notified)] as $kind => $ids) {
            foreach ($ids as $id) {
                // ずれ始めたリクエストの行動と状態で分ける
                $key = "$turn $kind $id";
                $now[$key] = $this->mismatches[$key] ?? ($action === 'actClaimObjective' ? 'after claim' : "on state {$this->stateId}");
                $this->coverage->softFail(
                    "objective.$kind obj=$id {$now[$key]}",
                    "$context notified " . json_encode($notified) . ' ' . json_encode($this->history),
                );
            }
        }
        $this->mismatches = $now;
    }

    /**
     * 通知を順に当てた画面の盤面が、`getAllDatas` と一致すること。不一致はゲームを打ち切らずに記録する。
     */
    private function checkScreen(SelfPlayGame $game): void
    {
        $data = $game->irPublicView()->allDatas(0);
        if ($this->screen === null) {
            // 最初の読み込み
            $this->screen = new ScreenModel($data);

            return;
        }
        $this->screen->apply($this->env->notices);
        foreach ($this->screen->diff($data) as $field => $difference) {
            $this->coverage->softFail(
                "screen.$field",
                "players {$this->playerCount} seed {$this->seed} state {$this->stateId} $difference " . json_encode($this->history),
            );
        }
    }

    /**
     * 画面の点数（最後の N21）が、サーバーの自己構成スコアと一致すること。不一致はゲームを打ち切らずに記録する。
     */
    private function checkScores(SelfPlayGame $game): void
    {
        foreach ($this->env->notices as $notice) {
            if ($notice['type'] === 'scoreUpdated') {
                foreach ($notice['args']['scores'] as $player => $row) {
                    $this->lastScores[$player] = $row['total'];
                }
            }
        }
        $action = explode(' ', end($this->history) ?: '')[6] ?? '';
        $state = $this->stateId;
        foreach ($game->irScoreCalculator()->scores($this->env->seats) as $player => $row) {
            if ($row['total'] === ($this->lastScores[$player] ?? 0)) {
                continue;
            }
            $this->coverage->softFail(
                'score.notified ' . ($action === 'actClaimObjective' ? 'after claim' : "other: $action"),
                "players {$this->playerCount} seed {$this->seed} state $state P$player server {$row['total']} notified "
                    . ($this->lastScores[$player] ?? 0) . ' ' . json_encode($this->history),
            );
            // 同じずれを数え続けない
            $this->lastScores[$player] = $row['total'];
        }
    }

    /**
     * @param list<array<string, mixed>> $statuses
     * @return list<int>
     */
    private function claimable(array $statuses, string $key): array
    {
        return array_values(array_map(
            static fn (array $s): int => $s[$key],
            array_filter($statuses, static fn (array $s): bool => $s['claimable']),
        ));
    }

    /**
     * @return array<string, mixed>
     */
    private function argsOf(SelfPlayGame $game): array
    {
        $state = $this->state($game, $this->stateId);
        if (!method_exists($state, 'getArgs')) {
            return [];
        }
        $method = new \ReflectionMethod($state, 'getArgs');
        $args = $method->getNumberOfParameters() > 0 ? $state->getArgs($this->env->activePlayer) : $state->getArgs();

        return json_decode(json_encode($args, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
    }
}
