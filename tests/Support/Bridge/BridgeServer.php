<?php

declare(strict_types=1);

namespace IRevolveTests\Support\Bridge;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\JsonParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use IRevolveTests\Support\SelfPlay\Coverage;
use IRevolveTests\Support\SelfPlay\RichScenario;
use IRevolveTests\Support\SelfPlay\SelfPlayDriver;
use IRevolveTests\Support\SelfPlay\SelfPlayGame;

/**
 * ブラウザの画面（scripts/preview/bridge/）と本物のサーバーをつなぐ。要求 1 つ = BGA の 1 リクエスト。
 * フレームワークがすること（引数の型の変換、手番とアクションの確認、拒否のときの巻き戻し、`_private` の振り分け）を代わりに行う。
 */
final class BridgeServer
{
    private const COLORS = ['b3202a', '2a4fa0', '5f9c3a', 'd6b61e'];

    private ?SelfPlayDriver $driver = null;

    private Coverage $coverage;

    /** いまのリクエストで入った状態（その時点の通知の数と、状態） @var list<array{at: int, state: GameState, active: int}> */
    private array $entered = [];

    private bool $injected = false;

    private ?GameState $current = null;

    /**
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    public function handle(array $request): array
    {
        return match ($request['cmd']) {
            'new' => $this->start($request),
            'act' => $this->act((int) $request['seat'], (string) $request['action'], (array) ($request['args'] ?? []), $request['seats']),
            'auto' => $this->auto($request['seats']),
            'reload' => ['ok' => true, 'view' => $this->view((int) $request['seat'])],
            'coverage' => ['ok' => true, 'counts' => $this->coverage->counts, 'soft' => $this->coverage->soft],
            default => throw new \InvalidArgumentException('unknown command'),
        };
    }

    /**
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function start(array $request): array
    {
        $this->coverage ??= new Coverage();
        $this->injected = false;
        $scenario = ($request['rich'] ?? false) ? function (SelfPlayDriver $driver): void {
            RichScenario::apply($driver);
            $this->injected = true;
        } : null;
        $driver = new SelfPlayDriver(
            (int) $request['players'],
            (int) $request['seed'],
            (int) ($request['layout'] ?? 1),
            $this->coverage,
            $scenario,
        );
        // 名前は SelfPlayGame::getPlayerNameById と同じ（P11 など）。色だけ入れる
        foreach ($driver->env->seats as $i => $id) {
            $driver->env->db->execute("UPDATE `player` SET `player_color` = '" . self::COLORS[$i] . "' WHERE `player_id` = $id");
        }
        $driver->onState = function (GameState $state) use ($driver): void {
            $this->current = $state;
            $this->entered[] = ['at' => count($driver->env->notices), 'state' => $state, 'active' => $driver->env->activePlayer];
        };
        $this->driver = $driver;
        $this->entered = [];
        $driver->setup();

        return ['ok' => true, 'seats' => $driver->env->seats] + $this->status();
    }

    /**
     * @param array<string, mixed> $args
     * @param list<int> $seats 画面を持つ席
     * @return array<string, mixed>
     */
    private function act(int $seat, string $action, array $args, array $seats): array
    {
        $driver = $this->driver();
        $state = $this->current ?? throw new \LogicException('no state');
        if ($driver->ended) {
            return $this->rejected('user', 'the game has ended');
        }
        if ($seat !== $driver->env->activePlayer) {
            return $this->rejected('user', 'It is not your turn');
        }
        if (!method_exists($state, $action) || (new \ReflectionMethod($state, $action))->getAttributes(PossibleAction::class) === []) {
            return $this->rejected('user', 'This game action is impossible right now: ' . $action);
        }
        $converted = [];
        foreach ((new \ReflectionMethod($state, $action))->getParameters() as $parameter) {
            $name = $parameter->getName();
            if ($name === 'activePlayerId') {
                continue;
            }
            $error = $this->convert($parameter, $args[$name] ?? null, $converted[$name]);
            if ($error !== null) {
                return $this->rejected('param', "$action($name): $error");
            }
        }

        // 本番はトランザクションが巻き戻る
        $driver->env->db->execute('SAVEPOINT ir_bridge');
        $globals = new \ReflectionProperty($driver->env->globals, 'values');
        $savedGlobals = $globals->getValue($driver->env->globals);
        $savedStats = [$driver->env->stats->table, $driver->env->stats->player];
        $savedActive = $driver->env->activePlayer;
        $savedState = $driver->stateId;
        $this->entered = [];
        try {
            $driver->perform($action, $converted);
        } catch (UserException $e) {
            $driver->env->db->execute('ROLLBACK TO ir_bridge');
            $driver->env->db->execute('RELEASE ir_bridge');
            $globals->setValue($driver->env->globals, $savedGlobals);
            [$driver->env->stats->table, $driver->env->stats->player] = $savedStats;
            $driver->env->activePlayer = $savedActive;
            $driver->stateId = $savedState;
            $this->current = $state;

            return $this->rejected('user', $e->getMessage());
        }
        $driver->env->db->execute('RELEASE ir_bridge');
        $driver->requests++;

        return $this->result($seats);
    }

    /**
     * 画面を持たない席（または画面で進めない手）を、乱数の打ち手が 1 リクエストだけ進める。
     *
     * @param list<int> $seats
     * @return array<string, mixed>
     */
    private function auto(array $seats): array
    {
        $this->entered = [];
        $this->driver()->step();

        return $this->result($seats);
    }

    /**
     * BGA の引数の受け取り方。画面の `performAction` が渡した値（JSON を通ったもの）を、PHP の引数にする。
     * 配列は `1,2,3` の文字列で送られ、空の配列はリクエストに載らない（仕様書 003）。
     */
    private function convert(\ReflectionParameter $parameter, mixed $value, mixed &$out): ?string
    {
        $type = $parameter->getType();
        $typeName = $type instanceof \ReflectionNamedType ? $type->getName() : '';
        if ($parameter->getAttributes(IntArrayParam::class) !== []) {
            if (is_array($value)) {
                $value = $value === [] ? null : implode(',', array_map(static fn(mixed $v): string => (string) json_encode($v), $value));
            }
            if ($value === null) {
                return 'missing argument (an empty array is not sent)';
            }
            if (!is_string($value) || preg_match('/^\d+(,\d+)*$/', $value) !== 1) {
                return 'not a list of integers: ' . json_encode($value);
            }
            $out = array_map(intval(...), explode(',', $value));

            return null;
        }
        if ($value === null) {
            return 'missing argument';
        }
        if ($parameter->getAttributes(JsonParam::class) !== []) {
            if (!is_string($value)) {
                return 'not a JSON string: ' . json_encode($value);
            }
            $out = json_decode($value, true);

            return is_array($out) ? null : 'not a JSON array: ' . $value;
        }
        if (!is_scalar($value)) {
            return 'not a scalar: ' . json_encode($value);
        }
        if ($typeName === 'int') {
            if (preg_match('/^-?\d+$/', (string) $value) !== 1) {
                return 'not an integer: ' . json_encode($value);
            }
            $out = (int) $value;

            return null;
        }
        $out = (string) $value;

        return null;
    }

    /**
     * @return array<string, mixed>
     */
    private function rejected(string $kind, string $message): array
    {
        return ['ok' => false, 'kind' => $kind, 'message' => $message];
    }

    private function driver(): SelfPlayDriver
    {
        return $this->driver ?? throw new \LogicException('no game');
    }

    /**
     * @return array<string, mixed>
     */
    private function status(): array
    {
        $driver = $this->driver();

        return [
            'ended' => $driver->ended,
            'stateId' => $driver->stateId,
            'stateName' => $this->current === null ? '' : $this->nameOf($this->current),
            'active' => $driver->env->activePlayer,
            'turnNo' => $driver->game()->irGlobals()->turnNo(),
            'injected' => $this->injected,
        ];
    }

    /**
     * リクエストの結果。席ごとに、通知と状態の切り替えを順に並べる。
     *
     * @param list<int> $seats
     * @return array<string, mixed>
     */
    private function result(array $seats): array
    {
        $driver = $this->driver();
        $timelines = [];
        foreach ($seats as $seat) {
            $timeline = [];
            $next = 0;
            $count = count($driver->env->notices);
            for ($i = 0; $i <= $count; $i++) {
                while ($next < count($this->entered) && $this->entered[$next]['at'] <= $i) {
                    $entry = $this->entered[$next];
                    $last = ++$next === count($this->entered);
                    $timeline[] = ['type' => 'state'] + $this->stateFor($entry['state'], $entry['active'], $seat, $last);
                }
                if ($i < $count) {
                    $notice = $driver->env->notices[$i];
                    if ($notice['to'] !== null && $notice['to'] !== $seat) {
                        continue;
                    }
                    $timeline[] = ['type' => 'notif', 'name' => $notice['type'], 'args' => $this->privateFor($notice['args'], $seat)];
                }
            }
            $timelines[$seat] = $timeline;
        }

        return ['ok' => true, 'timelines' => (object) $timelines] + $this->status();
    }

    /**
     * 本番と同じく、`_private[受け手]` を `_private` にして、他の人の分は消す。
     *
     * @param array<string, mixed> $args
     * @return array<string, mixed>|object
     */
    private function privateFor(array $args, int $seat): array|object
    {
        if (isset($args['_private'])) {
            if (isset($args['_private'][$seat])) {
                $args['_private'] = $args['_private'][$seat];
            } else {
                unset($args['_private']);
            }
        }

        return $args === [] ? (object) [] : $args;
    }

    private function nameOf(GameState $state): string
    {
        return (new \ReflectionClass($state))->getShortName();
    }

    /**
     * @return array<string, mixed>
     */
    private function stateFor(GameState $state, int $active, int $seat, bool $last): array
    {
        $playerState = $state->type !== StateType::GAME;
        $args = $last && $playerState && !$this->driver()->ended ? $this->driver()->args : [];

        return [
            'name' => $this->nameOf($state),
            'args' => $this->privateFor($args, $seat),
            'active' => $playerState && $seat === $active,
            'actplayer' => $active,
            'description' => (string) ($state->description ?? ''),
            'descriptionMyTurn' => (string) ($state->descriptionMyTurn ?? ''),
        ];
    }

    /**
     * 読み込み直し（F5）: getAllDatas と、いまの状態。
     *
     * @return array<string, mixed>
     */
    private function view(int $seat): array
    {
        $driver = $this->driver();
        $game = SelfPlayGame::create($driver->env);
        $players = [];
        $sql = 'SELECT `player_id`, `player_no`, `player_name`, `player_color`, `player_score` FROM `player` ORDER BY `player_no`';
        foreach ($driver->env->db->rows($sql) as $row) {
            $players[(int) $row['player_id']] = [
                'id' => (int) $row['player_id'],
                'no' => (int) $row['player_no'],
                'name' => (string) $row['player_name'],
                'color' => (string) $row['player_color'],
                'score' => (int) $row['player_score'],
            ];
        }
        $gamedatas = ['players' => $players, 'playerorder' => $driver->env->seats] + $game->irPublicView()->allDatas($seat);
        $current = $this->current ?? throw new \LogicException('no state');

        return [
            'me' => $seat,
            'gamedatas' => $gamedatas,
            'state' => $this->stateFor($current, $driver->env->activePlayer, $seat, true),
        ];
    }
}
