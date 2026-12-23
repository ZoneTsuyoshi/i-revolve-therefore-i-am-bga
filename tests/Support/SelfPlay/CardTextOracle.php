<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Effects\Objective\ObjectiveWindow;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Material\AnalysisCards;

/**
 * 文面の照合: カードの文面から「得る量・払う量・点」を独自に計算し、自動対戦の結果と比べる（独立した期待値）。
 *
 * - 支払いと画面に出る必要量は、そのリクエストで照合する。
 * - 得るもの（心光・引き・場札・トークン・階層・強化自我）は、出来事のたびに期待値を積み、効果の解決が落ち着いた時点で照合する。
 * - 食い違いは `Coverage::softFail('text.…')`、規則を当てた回数は `Coverage::add('oracle', ID)`。
 */
final class CardTextOracle
{
    private const RESOURCES = ['light', 'draw', 'field', 'wild', 'compose', 'analysis', 'tier', 'ego'];

    /** 効果の解決が落ち着いている（照合してよい）状態 */
    private const SETTLED = [StateId::MOVE, StateId::FLOOR_ACTION_CHOOSE, StateId::CONSTRUCT, StateId::TURN_END];

    /** 目標の得点表: X の下限 → 点（card.csv の効果欄） */
    private const POINTS = [
        1 => [1 => 1, 2 => 2, 4 => 3, 6 => 4],
        2 => [1 => 1, 2 => 2, 3 => 3, 4 => 4],
        3 => [1 => 1, 2 => 2, 4 => 3, 6 => 4],
        4 => [1 => 1, 3 => 2, 5 => 3, 7 => 4],
        5 => [1 => 1, 2 => 2, 4 => 3, 6 => 4],
        6 => [1 => 1, 2 => 2, 3 => 3, 4 => 4],
        7 => [1 => 1, 2 => 2, 3 => 3, 4 => 4],
    ];

    private ?OracleBoard $board = null;

    private string $context = '';

    // ---- このターンの記録 ----

    private int $turn = 0;

    private int $entries = 0;

    /** @var array<int, true> */
    private array $distinct = [];

    private int $lv2Entries = 0;

    private int $lights = 0;

    /** 手番でない人がこのターンに得た心光（食い違いの説明に出すだけ） */
    private int $otherLights = 0;

    private int $analysisDone = 0;

    private int $composeDone = 0;

    private int $nextDiscount = 0;

    private int $turnDiscount = 0;

    private string $floorKind = '';

    private int $floorNo = 0;

    /** @var array<string, int> 'ANALYSIS' / 'COMPOSE' → 割引 */
    private array $alternatives = [];

    /** @var array<string, true> */
    private array $once = [];

    private bool $claimed = false;

    // ---- 照合待ち ----

    /** @var array<int, array<string, int>> */
    private array $expected = [];

    /** @var array<int, array<string, int>> */
    private array $actual = [];

    /** @var array<int, array<string, list<string>>> */
    private array $sources = [];

    /** @var list<array{p: int, source: string, key: string, need: string}> 与えられるべき選択の機会 */
    private array $chances = [];

    /** @var array<string, true> */
    private array $offered = [];

    private int $openStart = 0;

    /** 直前のリクエストの行動（before で受ける） @var array{action: string, params: array<string, mixed>, args: array<string, mixed>, state: int, player: int} */
    private array $request = ['action' => '', 'params' => [], 'args' => [], 'state' => 0, 'player' => 0];

    public function __construct(private readonly Coverage $coverage, private readonly int $players, private readonly int $seed)
    {
    }

    /** 場面の注入の後など、盤面を作り直したとき */
    public function reset(SelfPlayGame $game, SelfPlayEnv $env): void
    {
        $this->board = OracleBoard::read($env);
        $this->turn = $game->irGlobals()->turnPlayer();
        $this->request = ['action' => '', 'params' => [], 'args' => [], 'state' => 0, 'player' => 0];
        $this->expected = $this->actual = $this->sources = $this->chances = $this->offered = $this->under = $this->pickUps = [];
        $this->openStart = count($this->board->open);
        // 場面の注入は手番の最初の行動の後に起きることがある。それまでに得た心光は引き継ぐ
        $this->lights = $game->irGlobals()->turnContext()->lightsGained;
    }

    /**
     * @param array<string, mixed> $args
     * @param array<string, mixed> $params
     */
    public function before(SelfPlayEnv $env, int $state, array $args, string $action, array $params, int $player): void
    {
        $this->board = OracleBoard::read($env);
        $this->request = ['action' => $action, 'params' => $params, 'args' => $args, 'state' => $state, 'player' => $player];
    }

    /**
     * @param array<string, mixed> $args いまの状態の args
     * @param list<array<string, mixed>> $history
     */
    public function after(SelfPlayGame $game, SelfPlayEnv $env, int $state, array $args, bool $ended, array $history): void
    {
        $this->context = "players {$this->players} seed {$this->seed} state $state turn {$game->irGlobals()->turnNo()} "
            . json_encode(array_slice($history, -6));
        if ($this->board === null) {
            $this->reset($game, $env);
        }
        $board = $this->board;
        $request = $this->request;
        $this->request = ['action' => '', 'params' => [], 'args' => [], 'state' => 0, 'player' => 0];
        $notices = $env->notices;
        $this->action($request, $notices);
        foreach ($notices as $notice) {
            $this->notice($notice['type'], $notice['args']);
        }
        if ($request['action'] === 'actMove') {
            $this->moveEnded($request['player'], $notices);
            // 移動の通知は先に当て終えているので、同じリクエストで手札に加わった分はここで消し込む
            foreach ($notices as $notice) {
                foreach ($notice['type'] === 'cardsGained' ? $notice['args']['cards'] : [] as $card) {
                    unset($this->pickUps[$card['id']]);
                }
            }
        }
        $now = OracleBoard::read($env);
        $this->checkModel($board, $now);
        $this->board = $now;
        // 2 枚捨てて心光（フリーアクション）で手札が減り、待っている効果の対象が無くなることがある
        if ($request['action'] === 'actDiscardForLight') {
            foreach ($this->chances as &$chance) {
                $chance['now'] = $chance['now'] && $this->possible($chance['p'], $chance['need']);
            }
            unset($chance);
        }

        if ($ended) {
            $this->settle(true);
        } else {
            $this->offers($state, $args);
            if (in_array($state, self::SETTLED, true) && $game->irEffectStack()->isEmpty()) {
                $this->settle(false);
            }
            $this->checkArgs($state, $args, $env->activePlayer);
            $this->checkObjectives($game, $state, $env->activePlayer);
        }
        $this->checkScoresAndVictory($game, $env, $ended);
    }

    private function fail(string $key, string $detail): void
    {
        $this->coverage->softFail("text.$key", "$detail | {$this->context}");
    }

    private function used(string $id): void
    {
        $this->coverage->add('oracle', $id);
    }

    private function same(string $key, mixed $expected, mixed $actual): void
    {
        if ($expected !== $actual) {
            $this->fail($key, 'expected ' . json_encode($expected) . ' actual ' . json_encode($actual));
        }
    }

    private function expect(int $p, string $resource, int $n, string $source): void
    {
        if ($n <= 0) {
            return;
        }
        $this->expected[$p][$resource] = ($this->expected[$p][$resource] ?? 0) + $n;
        $this->sources[$p][$resource][] = $source;
    }

    private function chance(int $p, string $source, string $need): void
    {
        // 作った時点でできることが無ければ数えない（想起の後で手札が増えることがある）
        $this->chances[] = ['p' => $p, 'source' => $source, 'need' => $need, 'now' => $this->possible($p, $need),
            'info' => "made at turn {$this->context} hand " . json_encode($this->handNames($p)) . " {$this->lastComposed}"];
    }

    // ---- 照合（落ち着いた時点） ----

    private function settle(bool $ended): void
    {
        $board = $this->board;
        $fieldExpected = $fieldActual = 0;
        foreach (array_keys($board->players) as $p) {
            foreach (self::RESOURCES as $r) {
                $e = $this->expected[$p][$r] ?? 0;
                $a = $this->actual[$p][$r] ?? 0;
                $src = implode('+', array_unique($this->sources[$p][$r] ?? []));
                if ($r === 'field') {
                    $fieldExpected += $e;
                    $fieldActual += $a;
                    if ($a > $e) {
                        $this->fail("gain.field.over [$src]", "P$p expected $e actual $a (open at start {$this->openStart})");
                    }
                    continue;
                }
                if ($a > $e) {
                    $this->fail("gain.$r.over [$src]", "P$p expected $e actual $a");
                } elseif ($a < $e && !$ended) {
                    $this->fail("gain.$r.under [$src]", "P$p expected $e actual $a");
                }
            }
        }
        $fieldExpected = min($fieldExpected, $this->openStart);
        if (!$ended && $fieldActual !== $fieldExpected) {
            $src = implode('+', array_unique(array_merge(...array_values(array_map(
                static fn (array $s): array => $s['field'] ?? [],
                $this->sources,
            )))));
            $this->fail("gain.field.total [$src]", "expected $fieldExpected actual $fieldActual (open at start {$this->openStart})");
        }
        if (!$ended) {
            foreach ($this->chances as $c) {
                if (!isset($this->offered["{$c['p']}:{$c['source']}"]) && $c['now'] && $this->possible($c['p'], $c['need'])) {
                    $this->fail("notOffered.{$c['source']} {$c['need']}", "P{$c['p']} {$c['info']}");
                }
            }
        }
        foreach ($ended ? [] : $this->pickUps as $id => $where) {
            $this->fail('I04.pickUp', "card $id was not taken ($where)");
        }
        $this->expected = $this->actual = $this->sources = $this->chances = $this->offered = $this->pickUps = [];
        $this->openStart = count($board->open);
    }

    private string $lastComposed = '';

    private string $composeContext = '';

    /** @var array<string, true> M071 で直接の選択が出るはずのカード（player:カード） */
    private array $lullaby = [];

    /** @return list<string> */
    private function handNames(int $p): array
    {
        return array_map(fn (int $id): string => $this->board->def($id)->id, array_keys($this->board->hand[$p]));
    }

    /** いまの盤面で、その選択にできることがあるか */
    private function possible(int $p, string $need): bool
    {
        $board = $this->board;
        $hand = array_keys($board->hand[$p]);
        $composable = fn (bool $lv1): bool => array_filter(
            $hand,
            static fn (int $id): bool => !$board->has($p, $board->types[$id]) && (!$lv1 || $board->def($id)->level === 1),
        ) !== [];

        return match ($need) {
            'always' => true,
            'hand' => $hand !== [],
            'hand-open' => $board->open !== [] && array_filter($hand, static fn (int $id): bool => $board->def($id)->level === 1) !== [],
            'same-cost' => array_filter(
                $hand,
                fn (int $id): bool => array_filter(
                    array_keys($board->tableau[$p]),
                    static fn (int $t): bool => $board->def($t)->energy === $board->heldEnergy($p, $id) && $board->types[$t] !== $board->types[$id],
                ) !== [],
            ) !== [],
            'free-lv1' => $composable(true),
            'free-any' => $composable(false),
            'open' => $board->open !== [],
            // 人格のいない部屋と同じレベルの手札がある
            'entrepreneur' => array_filter($hand, static fn (int $id): bool => array_filter(
                array_keys($board->rooms),
                static fn (int $pos): bool => (in_array($pos, CardText::CORNERS, true) ? 2 : 1) === $board->def($id)->level
                    && !in_array($pos, array_column($board->players, 'persona'), true),
            ) !== []) !== [],
            default => false,
        };
    }

    private function offers(int $state, array $args): void
    {
        if ($state === StateId::EFFECT_CHOICE) {
            $source = $args['data']['source'] ?? $args['source'] ?? '';
            if (($args['data']['nth'] ?? 0) >= 2) {
                $source = 'M062';
            }
            $this->offered["{$args['chooser']}:$source"] = true;
        }
        if ($state === StateId::COMPOSE) {
            $source = ['BONUS_LV1' => 'R2', 'BONUS_ANY' => 'R4', 'EFFECT_FREE_LV1' => 'M089'][$args['context']] ?? null;
            if ($source !== null) {
                $this->offered["{$this->turn}:$source"] = true;
            }
        }
    }

    /** 通知を当てた盤面が、DB の盤面と一致すること（照合の土台と、通知の漏れの確認） */
    private function checkModel(OracleBoard $model, OracleBoard $now): void
    {
        foreach ($now->players as $p => $data) {
            foreach (['light', 'wild', 'compose', 'analysis', 'persona', 'spirit'] as $key) {
                $this->same("model.$key", $model->players[$p][$key], $data[$key]);
            }
            foreach (['hand', 'tableau'] as $zone) {
                $a = array_keys($model->{$zone}[$p]);
                $b = array_keys($now->{$zone}[$p]);
                sort($a);
                sort($b);
                $this->same("model.$zone", $a, $b);
            }
        }
        $this->same('model.floors', $model->floors, $now->floors);
        ksort($model->rooms);
        ksort($now->rooms);
        $this->same('model.rooms', $model->rooms, $now->rooms);
    }

    // ---- 行動（支払い） ----

    private function action(array $request, array $notices): void
    {
        $p = $request['player'];
        $params = $request['params'];
        switch ($request['action']) {
            case 'actMove':
                $this->checkMove($p, $params['plan'] ?? [], $notices);
                break;
            case 'actCompose':
                $this->checkCompose($p, $request['args'], $params, $notices);
                break;
            case 'actComposeArchitect':
                $this->checkArchitect($p, $request['args'], $params);
                break;
            case 'actAnalyze':
                $this->checkAnalyze($p, $request['args'], $params, $notices);
                break;
            case 'actDiscardForLight':
                $units = array_sum(array_map(fn (int $id): int => $this->board->def($id)->level, $params['cardIds']));
                $this->expect($p, 'light', intdiv($units, 2), 'discard-for-light');
                break;
            case 'actResolveChoice':
                $this->choice($p, $request['args'], $params['payload']);
                $this->chosen($request['args'], $params['payload'], $notices);
                break;
            case 'actSkipChoice':
                foreach ($notices as $n) {
                    if (
                        in_array($n['type'], ['roomsSwapped', 'roomCardSwappedWithHand', 'cardsExchanged'], true)
                        || ($n['type'] === 'personaMoved' && $n['args']['reason'] === 'WARP')
                    ) {
                        // スキップで何かが動くのは、続けて解決した別の効果だけ（選択が要る種類は続けて解決しない）
                        $this->fail("skip.{$request['args']['choiceKind']}", $n['type']);
                    }
                }
                break;
        }
    }

    /** 心光の行使の n 回目に払う個数。軽減（M059 精神分析 / M063 移動 / M070 自己構成）は 1/1/2/2/3、6 回目から n */
    private function lightCost(int $n, bool $reduced): int
    {
        return $reduced && $n <= 5 ? [1, 1, 2, 2, 3][$n - 1] : $n;
    }

    private function moveReduction(int $p): int
    {
        return (int) $this->board->has($p, 64) + (int) $this->board->has($p, 65) + (int) $this->board->has($p, 66);
    }

    private function checkMove(int $p, array $plan, array $notices): void
    {
        $board = $this->board;
        $light = $board->players[$p]['light'];
        $tokens = $board->players[$p]['wild'];
        $uses = 0;
        $lv2 = $this->lv2Entries;
        $last = [];
        $index = 0;
        $used = [];
        $kinds = [];
        $tokenUsed = 0;
        $paidCards = [];
        foreach ($notices as $notice) {
            $a = $notice['args'];
            if ($notice['type'] === 'roomSkipped') {
                $bonus = CardText::TOUR[$board->floors[$a['pos']]] ?? '';
                $light += (int) ($bonus === 'light');
                $tokens += (int) ($bonus === 'wild');
                continue;
            }
            if ($notice['type'] !== 'roomEntered') {
                continue;
            }
            $pos = $a['pos'];
            $level = in_array($pos, CardText::CORNERS, true) ? 2 : 1;
            $reduction = $level === 2 && $lv2 === 0 ? min(2, $this->moveReduction($p)) : 0;
            if ($reduction > 0) {
                foreach ([64, 65, 66] as $m) {
                    if ($board->has($p, $m)) {
                        $this->used("M0$m");
                    }
                }
            }
            $locks = $level - $reduction;
            $lock = $board->lockAt($pos);
            $items = $plan['payments'][$index] ?? [];
            $this->same('move.lockCount', $locks, count($items));
            $this->same('move.lockReduction', $reduction, $a['payment']['lock_reduction']);
            $cost = $count = 0;
            $tapped = $discarded = [];
            foreach ($items as $item) {
                if ($item['src'] === 'TOKEN') {
                    $count++;
                    $tokenUsed++;
                    continue;
                }
                if ($item['src'] === 'LIGHT') {
                    $reduced = $board->has($p, 63);
                    $uses++;
                    $cost += $this->lightCost($uses, $reduced);
                    if ($reduced && $uses > 1) {
                        $this->used('M063');
                    }
                    continue;
                }
                $id = $item['card'];
                $zone = $item['src'] === 'TABLEAU' ? $board->tableau[$p] : $board->hand[$p];
                if (!isset($zone[$id]) || ($item['src'] === 'TABLEAU' && $zone[$id])) {
                    $this->fail('move.badCard', "{$item['src']} $id is not available");
                    continue;
                }
                $key = $board->def($id)->keys[$item['key']]->value;
                $asWild = $key === 'WILL' && $board->has($p, 96);
                if ($key !== $lock && $key !== 'WILD') {
                    if ($asWild) {
                        $this->used('M096');
                    } else {
                        $this->fail('move.keyMismatch', "M{$board->types[$id]} $key for $lock");
                    }
                }
                if (isset($used["$id:{$item['key']}"])) {
                    $this->fail('move.keyTwice', "card $id");
                }
                if (isset($last[$id]) && $last[$id] < $index - 1) {
                    $this->fail('move.split', "card $id");
                }
                $used["$id:{$item['key']}"] = true;
                $last[$id] = $index;
                if ($key !== 'WILD') {
                    $kinds[$key] = true;
                }
                if ($item['src'] === 'TABLEAU') {
                    $tapped[$id] = $id;
                } else {
                    $discarded[$id] = $id;
                }
            }
            $this->same('move.lightCost', $cost, $a['payment']['light']);
            $this->same('move.tokens', $count, $a['payment']['wild_tokens']);
            // 同じカードの 2 本目の鍵は、もう横向き（捨札）なので通知に出ない
            $this->same('move.tapped', count(array_diff_key($tapped, $paidCards)), count($a['payment']['tapped']));
            $this->same('move.discarded', count(array_diff_key($discarded, $paidCards)), count($a['payment']['discarded']));
            $paidCards += $tapped + $discarded;
            $light -= $cost;
            $tokens -= $count;
            if ($light < 0 || $tokens < 0) {
                $this->fail('move.overdraw', "light $light tokens $tokens");
            }
            $bonus = CardText::TOUR[$board->floors[$pos]] ?? '';
            $light += (int) ($bonus === 'light');
            $tokens += (int) ($bonus === 'wild');
            $lv2 += $level === 2 ? 1 : 0;
            $index++;
        }
        // 移動の途中で勝てば、残りの部屋には入らない
        $won = array_filter($notices, static fn (array $n): bool => $n['type'] === 'gameEnded') !== [];
        if ($index < 1 || ($index !== count($plan['rooms'] ?? []) && !$won)) {
            $this->fail('move.rooms', "entered $index of " . json_encode($plan['rooms'] ?? []));
        }
        $this->moveSummary = ['kinds' => array_keys($kinds), 'tokens' => $tokenUsed];
    }

    /** @var array{kinds: list<string>, tokens: int} */
    private array $moveSummary = ['kinds' => [], 'tokens' => 0];

    /** 移動フェイズの終了時の効果（I06・I07・M061・M067・M069・I04） */
    private function moveEnded(int $p, array $notices): void
    {
        $board = $this->board;
        $path = [];
        foreach ($notices as $n) {
            if ($n['type'] === 'roomEntered' || $n['type'] === 'roomSkipped') {
                $path[] = [$n['type'], $n['args']['pos']];
            }
        }
        $stop = null;
        foreach ($path as [$type, $pos]) {
            if ($type === 'roomEntered') {
                $stop = $pos;
            }
        }
        if ($stop === null) {
            return;
        }
        if ($board->ego($p, 'I07') && !isset($this->once['I07'])) {
            // 最後に止まった所は通過ではない。周回して同じ部屋を先に通っていれば通過に数える
            foreach (array_slice($path, 0, -1) as [, $pos]) {
                if ($board->others($p, $pos)) {
                    $this->once['I07'] = true;
                    $this->used('I07');
                    $this->expect($p, 'draw', 1, 'I07');
                    break;
                }
            }
        }
        if ($board->ego($p, 'I06') && $this->moveSummary['tokens'] === 0) {
            $this->used('I06');
            $this->expect($p, 'draw', 1, 'I06');
        }
        if ($board->has($p, 61) && count($this->moveSummary['kinds']) === 3) {
            $this->used('M061');
            $this->expect($p, 'draw', 1, 'M061');
        }
        $this->fourRooms($p);
        $this->pickUp($p, $stop);
    }

    /** M067（心光 +1）・M069（場札 +1）: 1 ターンに 4 部屋以上移動したら 1 回 */
    private function fourRooms(int $p): void
    {
        if ($this->entries < 4) {
            return;
        }
        foreach ([67 => 'light', 69 => 'field'] as $type => $resource) {
            if ($this->board->has($p, $type) && !isset($this->once["M0$type"])) {
                $this->once["M0$type"] = true;
                $this->used("M0$type");
                $this->expect($p, $resource, 1, "M0$type");
            }
        }
    }

    /** I04: 床の下にカードがある部屋に止まったら全部手札に加える */
    private function pickUp(int $p, int $pos): void
    {
        $under = $this->under[$pos] ?? [];
        if ($under === [] || !$this->board->ego($p, 'I04')) {
            return;
        }
        $this->used('I04');
        // 手札へ移る通知は、同じリクエストの後ろか、解決順の選択の後に来る。落ち着いた時点で残っていないことを調べる
        foreach ($under as $id) {
            $this->pickUps[$id] = "P$p room $pos";
        }
        unset($this->under[$pos]);
    }

    /** @var array<int, string> 手札に加わるはずの床の下のカード（card_id → 説明） */
    private array $pickUps = [];

    /** @var array<int, list<int>> I04 が床の下に置いたカード（位置 → card_id） */
    private array $under = [];

    /** 自己構成エネルギー（文面の合計。0 未満にしない） */
    private function need(int $p, int $cardId, string $context): int
    {
        if (!in_array($context, ['PHASE', 'TOKEN', 'FLOOR'], true)) {
            return 0;
        }
        $board = $this->board;
        $def = $board->def($cardId);
        $need = $board->heldEnergy($p, $cardId);
        $need -= (int) ($def->level === 2 && $board->has($p, 60));
        $need -= (int) ($p === $this->turn && $this->entries >= 4 && $this->composeDone === 0 && $board->has($p, 68));
        $need -= (int) ($board->has($p, 77) && in_array('EMOTION', array_column($def->keys, 'value'), true));
        $need -= (int) $board->ego($p, 'E01');
        $need -= $this->turnDiscount + $this->nextDiscount;
        if ($context === 'FLOOR') {
            $need -= $this->floorKind === 'ALT_COMPOSE' ? ($this->alternatives['COMPOSE'] ?? 0)
                : (int) ($this->floorNo === 12 && $this->floorKind === 'FLOOR_A');
        }

        return max(0, $need);
    }

    /** 必要エネルギーの内訳（食い違いの説明用） */
    private function breakdown(int $p, int $cardId, string $context): string
    {
        $board = $this->board;

        return "(P$p turn P{$this->turn} held {$board->heldEnergy($p, $cardId)} turnD {$this->turnDiscount} nextD {$this->nextDiscount} "
            . "floor {$this->floorNo} {$this->floorKind} entries {$this->entries} done {$this->composeDone} ctx $context egos "
            . json_encode($board->egos[$p]) . ' tableau '
            . json_encode(array_map(fn (int $id): string => $board->def($id)->id, array_keys($board->tableau[$p]))) . ')';
    }

    private function usedDiscounts(int $p, int $cardId, int $need): void
    {
        $board = $this->board;
        $def = $board->def($cardId);
        if ($def->level === 2 && $board->has($p, 60)) {
            $this->used('M060');
        }
        if ($this->entries >= 4 && $this->composeDone === 0 && $board->has($p, 68)) {
            $this->used('M068');
        }
        if ($board->has($p, 77) && in_array('EMOTION', array_column($def->keys, 'value'), true)) {
            $this->used('M077');
        }
        if ($board->ego($p, 'E01')) {
            $this->used('E01');
        }
        if ($this->types($cardId) === 98 && $need < $def->energy) {
            $this->used('M098');
        }
        if ($this->floorNo === 4 && $this->turnDiscount > 0) {
            $this->used('F04');
        }
    }

    private function types(int $cardId): int
    {
        return $this->board->types[$cardId];
    }

    private function checkCompose(int $p, array $args, array $params, array $notices): void
    {
        $board = $this->board;
        $context = $args['context'];
        $cardId = $params['cardId'];
        $payment = (array) $params['payment'];
        $def = $board->def($cardId);
        if ($board->has($p, $this->types($cardId))) {
            $this->fail('compose.sameName', $def->id);
        }
        if (in_array($context, ['BONUS_LV1', 'EFFECT_FREE_LV1'], true) && $def->level !== 1) {
            $this->fail('compose.freeLevel', "$context {$def->id}");
        }
        $need = $this->need($p, $cardId, $context);
        $this->usedDiscounts($p, $cardId, $need);
        $uses = (int) ($payment['light'] ?? 0);
        $cost = 0;
        for ($i = 1; $i <= $uses; $i++) {
            $cost += $this->lightCost($i, $board->has($p, 70));
        }
        if ($uses > 1 && $board->has($p, 70)) {
            $this->used('M070');
        }
        $paid = $uses;
        foreach ($payment['discard'] ?? [] as $id) {
            $paid += $board->def($id)->level;
        }
        $taps = $payment['tap'] ?? [];
        foreach ($taps as $id) {
            $keys = array_column($board->def($id)->keys, 'value');
            if (!$board->has($p, 95) || ($board->tableau[$p][$id] ?? true) || !in_array('EMOTION', $keys, true)) {
                $this->fail('M095.tap', "card $id");
            }
            $paid++;
            $this->used('M095');
        }
        if ($paid < $need) {
            $this->fail('compose.underpaid', "{$def->id} need $need paid $paid " . json_encode($payment));
        }
        if (count($payment['extra'] ?? []) > ($board->ego($p, 'I08') ? 2 : 0)) {
            $this->fail('I08.extra', json_encode($payment));
        }
        if (($payment['extra'] ?? []) !== []) {
            $this->used('I08');
        }
        foreach ($notices as $n) {
            if ($n['type'] === 'cardComposed') {
                // 通知の energy は、M095 の横向きの分を引いた後の、手札と心光で払う量
                $rest = max(0, $need - count($taps));
                $this->same("compose.energy {$def->id}", "$rest", "{$n['args']['payment']['energy']}" . ($rest === $n['args']['payment']['energy'] ? ''
                    : ' ' . $this->breakdown($p, $cardId, $context)));
                $this->same('compose.lightCost', $cost, $n['args']['payment']['light']);
                $this->same('compose.discardCount', count($payment['discard'] ?? []), count($n['args']['payment']['discarded']));
                break;
            }
        }
        $spent = $board->players[$p]['compose'];
        if ($context === 'TOKEN' && $spent < 1) {
            $this->fail('compose.token', 'no token');
        }
    }

    private function checkArchitect(int $p, array $args, array $params): void
    {
        $board = $this->board;
        $this->composeContext = $args['context'];
        [$old, $new] = [$params['tableauCardId'], $params['newCardId']];
        if (
            !$board->ego($p, 'I03') || !isset($board->tableau[$p][$old]) || !isset($board->hand[$p][$new])
            || !in_array($args['context'], ['PHASE', 'TOKEN', 'FLOOR'], true)
        ) {
            $this->fail('I03.illegal', "$old $new {$args['context']}");

            return;
        }
        // 捨てる処理が先（FAQ 行 32）
        $oldEnergy = $board->def($old)->energy;
        $after = clone $board;
        unset($after->tableau[$p][$old]);
        if ($after->heldEnergy($p, $new) > $oldEnergy + 2) {
            $this->fail('I03.energy', "new {$after->heldEnergy($p, $new)} old $oldEnergy");
        }
        if ($after->has($p, $after->types[$new])) {
            $this->fail('I03.sameName', "$old $new");
        }
        $this->used('I03');
    }

    private function analysisReduction(int $p, string $context): int
    {
        return (int) $this->board->ego($p, 'E02')
            + ($context === 'FLOOR' && $this->floorKind === 'ALT_ANALYSIS' ? ($this->alternatives['ANALYSIS'] ?? 0) : 0);
    }

    private function checkAnalyze(int $p, array $args, array $params, array $notices): void
    {
        $board = $this->board;
        $destination = $params['destination'];
        $payment = $params['payment'];
        $cost = [];
        foreach (AnalysisCards::get($destination)->cost as $key => $n) {
            $cost[$key] = $n;
        }
        $this->same('analysis.tier', $board->tier($p) + 1, $board->spiritTier[$destination]);
        $reduction = min($this->analysisReduction($p, $args['context']), array_sum($cost));
        $removed = (array) $payment['removed'];
        $this->same('analysis.removed', $reduction, (int) array_sum($removed));
        if ($board->ego($p, 'E02')) {
            $this->used('E02');
        }
        foreach ($removed as $key => $n) {
            $cost[$key] = ($cost[$key] ?? 0) - $n;
        }
        $uses = $light = 0;
        $got = [];
        $discarded = [];
        foreach ($payment['keys'] as $item) {
            $got[$item['for']] = ($got[$item['for']] ?? 0) + 1;
            if ($item['src'] === 'LIGHT') {
                $uses++;
                $light += $this->lightCost($uses, $board->has($p, 59));
                if ($uses > 1 && $board->has($p, 59)) {
                    $this->used('M059');
                }
                continue;
            }
            $zone = $item['src'] === 'TABLEAU' ? $board->tableau[$p] : $board->hand[$p];
            if (!isset($zone[$item['card']])) {
                $this->fail('analysis.badCard', (string) $item['card']);
                continue;
            }
            $key = $board->def($item['card'])->keys[$item['key']]->value;
            if ($key !== $item['for'] && $key !== 'WILD') {
                if ($key === 'WISDOM' && $board->has($p, 94)) {
                    $this->used('M094');
                } else {
                    $this->fail('analysis.keyMismatch', "$key for {$item['for']}");
                }
            }
            if ($item['src'] === 'HAND') {
                $discarded[$item['card']] = $item['card'];
            }
        }
        foreach ($cost as $key => $n) {
            $this->same("analysis.keys $destination", max(0, $n), $got[$key] ?? 0);
        }
        foreach ($notices as $n) {
            if ($n['type'] === 'spiritAdvanced' && $n['args']['via'] === 'ACTION') {
                $this->same('analysis.lightCost', $light, $n['args']['payment']['light']);
            }
        }
        $this->analysisDone++;
        $this->expect($p, 'tier', 1, 'analysis');
        if ($board->ego($p, 'I04') && $discarded !== []) {
            // 現在の部屋から反時計回りに 1 枚ずつ床の下へ
            $pos = $board->players[$p]['persona'];
            $placed = [];
            foreach ($notices as $n) {
                if ($n['type'] === 'cardsPlacedUnderFloor') {
                    foreach ($n['args']['cards'] as $card) {
                        $placed[$card['id']] = $n['args']['pos'];
                    }
                }
            }
            foreach (array_values($discarded) as $i => $id) {
                $want = ($pos - 1 - $i + 24) % 12 + 1;
                $this->same('I04.place', $want, $placed[$id] ?? null);
                $this->under[$want][] = $id;
            }
            $this->used('I04');
        }
    }

    // ---- 選択 ----

    private function choice(int $p, array $args, array $payload): void
    {
        $board = $this->board;
        $key = "$p:" . ($args['data']['source'] ?? $args['source'] ?? '');
        if (isset($this->lullaby[$key]) && str_starts_with($args['choiceKind'], 'SELECT_')) {
            unset($this->lullaby[$key]);
            $this->used('M071');
        }
        switch ($args['choiceKind']) {
            case 'CONFIRM_USE':
                $data = $args['data'];
                if (!$payload['use']) {
                    break;
                }
                if (($data['nth'] ?? 0) >= 2) {
                    $this->used('M062');
                    $this->recallEffect($p, (int) substr($data['source'], 1), 'M062');
                } elseif (($data['source'] ?? '') === 'M071') {
                    $this->used('M071');
                    $this->recallEffect($p, (int) substr($data['recall'], 1), 'M071');
                }
                break;
            case 'SELECT_DISCARD_FOR_LIGHT':
                $this->expect($p, 'light', count($payload['cards']), 'recall DISCARD_LIGHT');
                break;
            case 'SELECT_SWAP_HAND_FIELD':
                foreach ($payload['hand'] as $id) {
                    if ($board->def($id)->level !== 1) {
                        $this->fail('recall.SWAP_FIELD level', (string) $id);
                    }
                }
                $this->same('recall.SWAP_FIELD count', count($payload['hand']), count($payload['field']));
                break;
            case 'SELECT_SWAP_SAME_COST':
                $this->same(
                    'recall.SWAP_COST cost',
                    $board->def($payload['tableau'])->energy,
                    $board->heldEnergy($p, $payload['hand']),
                );
                break;
            case 'SWAP_ROOM_CARDS':
            case 'SWAP_ROOM_FLOORS':
                $corner = static fn (int $pos): bool => in_array($pos, CardText::CORNERS, true);
                [$a, $b] = [$payload['a'], $payload['b']];
                $source = $args['data']['source'] ?? $args['source'];
                if ($a === $b || $corner($a) !== $corner($b) || ($args['choiceKind'] === 'SWAP_ROOM_FLOORS' && $corner($a))) {
                    $this->fail("$source.illegalRooms", "$a $b");
                }
                $this->used($source);
                break;
            case 'WARP_ROOM':
                $this->used('M072');
                break;
            case 'ENTREPRENEUR_SWAP':
                [$id, $pos] = [$payload['hand'], $payload['pos']];
                foreach ($board->players as $data) {
                    if ($data['persona'] === $pos) {
                        $this->fail('I05.occupied', (string) $pos);
                    }
                }
                $this->same('I05.level', in_array($pos, CardText::CORNERS, true) ? 2 : 1, $board->def($id)->level);
                $this->used('I05');
                break;
        }
    }

    /** 選んだとおりのことが起きること（使わないと答えた移動は起きない） */
    private function chosen(array $args, array $payload, array $notices): void
    {
        $kind = $args['choiceKind'];
        $of = static fn (string $type): array => array_values(array_map(
            static fn (array $n): array => $n['args'],
            array_filter($notices, static fn (array $n): bool => $n['type'] === $type),
        ));
        $ids = static function (array $list): array {
            $out = array_merge([], ...array_map(static fn (array $a): array => array_column($a['cards'], 'id'), $list));
            sort($out);

            return $out;
        };
        $sorted = static function (array $list): array {
            sort($list);

            return $list;
        };
        $ok = match ($kind) {
            'SWAP_ROOM_CARDS', 'SWAP_ROOM_FLOORS' => ($n = $of('roomsSwapped')[0] ?? null) !== null
                && $sorted([$n['pos_a'], $n['pos_b']]) === $sorted([$payload['a'], $payload['b']])
                && $n['kind'] === ($kind === 'SWAP_ROOM_CARDS' ? 'CARD' : 'FLOOR'),
            'WARP_ROOM' => ($of('personaMoved')[0]['pos'] ?? null) === $payload['pos'],
            'ENTREPRENEUR_SWAP' => ($of('roomCardSwappedWithHand')[0]['pos'] ?? null) === $payload['pos']
                && ($of('roomCardSwappedWithHand')[0]['hand_card_id'] ?? null) === $payload['hand'],
            'SELECT_SWAP_HAND_FIELD' => $payload['hand'] === [] || count($of('cardsExchanged')[0]['pairs'] ?? []) === count($payload['hand']),
            'SELECT_SWAP_SAME_COST' => ($of('cardsExchanged')[0]['pairs'][0]['out']['id'] ?? null) === $payload['hand']
                && ($of('cardsExchanged')[0]['pairs'][0]['in']['id'] ?? null) === $payload['tableau'],
            'SELECT_DISCARD_FOR_LIGHT', 'PICK_DISCARD' => array_diff($payload['cards'], $ids($of('cardsDiscarded'))) === [],
            'PICK_FIELD_CARD' => array_diff($payload['cards'], $ids($of('cardsGained'))) === [],
            'PICK_ENHANCED_EGO' => ($of('enhancedEgoObtained')[0]['ego_id'] ?? null) === $payload['ego'],
            'CONFIRM_MOVE' => ($of('personaMoved') !== []) === $payload['use'],
            default => true,
        };
        if (!$ok) {
            $this->fail("chosen.$kind", json_encode($payload) . ' notices ' . json_encode(array_column($notices, 'type')));
        }
    }

    // ---- 出来事 ----

    private function notice(string $type, array $a): void
    {
        $board = $this->board;
        $p = $a['player_id'] ?? 0;
        switch ($type) {
            case 'turnStarted':
                $this->turnStarted($p);
                break;
            case 'roomEntered':
                $this->entered($p, $a['pos']);
                $this->tour($p, $a['pos']);
                $board->players[$p]['persona'] = $a['pos'];
                break;
            case 'roomSkipped':
                $this->tour($p, $a['pos']);
                break;
            case 'personaMoved':
                $from = $board->players[$p]['persona'];
                $board->players[$p]['persona'] = $a['pos'];
                if ($a['reason'] === 'RECALL') {
                    $this->recallMoved($p, $from, $a['pos']);
                } elseif ($a['counts_as_entry']) {
                    $this->fail('M072.entry', 'warp counted as entry');
                }
                break;
            case 'personaPlaced':
                $board->players[$p]['persona'] = $a['pos'];
                break;
            case 'recallStarted':
                $this->recallStarted($a);
                break;
            case 'floorActionChosen':
                $this->floorChosen($p, $a['kind']);
                break;
            case 'cardComposed':
                unset($board->hand[$p][$a['card']['id']]);
                $board->tableau[$p][$a['card']['id']] = false;
                // I03 の通知の文脈は ARCHITECT。割引の消費と「自己構成アクション」の数え方は、行っていたアクションの文脈
                $this->composed($p, $a['card']['id'], $a['context'] === 'ARCHITECT' ? $this->composeContext : $a['context']);
                break;
            case 'spiritAdvanced':
                $this->advanced($p, $a);
                break;
            case 'enhancedEgoObtained':
                $board->egos[$p][] = $a['ego_id'];
                $this->actual[$p]['ego'] = ($this->actual[$p]['ego'] ?? 0) + 1;
                break;
            case 'tokensChanged':
                foreach ($a['delta'] as $key => $delta) {
                    $column = ['light' => 'light', 'wild_up' => 'wild', 'wild_used' => 'wildUsed', 'compose' => 'compose', 'analysis' => 'analysis'][$key];
                    $board->players[$p][$column] += $delta;
                    if ($delta > 0 && $column !== 'wildUsed') {
                        $resource = $column;
                        $this->actual[$p][$resource] = ($this->actual[$p][$resource] ?? 0) + $delta;
                        if ($resource === 'light') {
                            if ($p === $this->turn) {
                                $this->lights += $delta;
                            } else {
                                $this->otherLights += $delta;
                            }
                        }
                    }
                }
                break;
            case 'cardsDrawn':
                $this->actual[$p]['draw'] = ($this->actual[$p]['draw'] ?? 0) + $a['count'];
                foreach ($a['_private'][$p]['cards'] as $card) {
                    $board->hand[$p][$card['id']] = true;
                    $board->types[$card['id']] = $card['type'];
                }
                break;
            case 'cardsGained':
                foreach ($a['cards'] as $card) {
                    unset($this->pickUps[$card['id']]);
                    $board->hand[$p][$card['id']] = true;
                    $board->types[$card['id']] = $card['type'];
                    unset($board->open[$card['id']]);
                }
                if ($a['source'] === 'OPEN') {
                    $this->actual[$p]['field'] = ($this->actual[$p]['field'] ?? 0) + $a['count'];
                }
                break;
            case 'roomCardAcquired':
                $board->hand[$p][$a['card']['id']] = true;
                unset($board->rooms[$a['pos']]);
                if ($p !== $this->turn) {
                    $this->fail('acquire.notTurnPlayer', "P$p");
                }
                break;
            case 'cardsDiscarded':
                foreach ($a['cards'] as $card) {
                    if ($a['from_tableau'] ?? false) {
                        unset($board->tableau[$p][$card['id']]);
                    } else {
                        unset($board->hand[$p][$card['id']]);
                    }
                }
                break;
            case 'cardsPlacedUnderFloor':
                foreach ($a['cards'] as $card) {
                    unset($board->hand[$p][$card['id']]);
                }
                break;
            case 'cardsExchanged':
                foreach ($a['pairs'] as $pair) {
                    unset($board->hand[$p][$pair['out']['id']]);
                    $board->hand[$p][$pair['in']['id']] = true;
                    if ($a['kind'] === 'TABLEAU_HAND') {
                        $tapped = $board->tableau[$p][$pair['in']['id']] ?? false;
                        unset($board->tableau[$p][$pair['in']['id']]);
                        $board->tableau[$p][$pair['out']['id']] = $tapped;
                    } else {
                        $board->open[$pair['out']['id']] = $pair['slot'];
                        unset($board->open[$pair['in']['id']]);
                    }
                }
                break;
            case 'roomCardSwappedWithHand':
                unset($board->hand[$p][$a['hand_card_id']]);
                $board->hand[$p][$a['room_card_id']] = true;
                $board->rooms[$a['pos']] = $a['hand_card_id'];
                break;
            case 'roomsSwapped':
                $zone = $a['kind'] === 'FLOOR' ? $board->floors : $board->rooms;
                $field = $a['kind'] === 'FLOOR' ? 'floor_id' : 'card_id';
                $after = array_column($a['after'], $field, 'pos');
                $this->same('swap.exchanged', [$zone[$a['pos_b']], $zone[$a['pos_a']]], [$after[$a['pos_a']] ?? null, $after[$a['pos_b']] ?? null]);
                foreach ($a['after'] as $room) {
                    if ($a['kind'] === 'FLOOR') {
                        $board->floors[$room['pos']] = $room['floor_id'];
                    } else {
                        $board->rooms[$room['pos']] = $room['card_id'];
                    }
                }
                break;
            case 'cardsAttached':
                foreach ($a['_private'][$p]['cards'] as $card) {
                    unset($board->hand[$p][$card['id']]);
                }
                break;
            case 'cleanup':
                foreach ($a['rooms'] as $room) {
                    $board->rooms[$room['pos']] = $room['card_id'];
                }
                foreach ($a['open'] as $card) {
                    $board->open[$card['id']] = $card['slot'];
                    $board->types[$card['id']] = $card['type'];
                }
                $board->players[$p]['wild'] += $a['wild_restored'];
                break;
            case 'objectiveClaimed':
                $this->claimed = true;
                $board->objectives[$a['obj_id']] = ['state' => 'OWNED', 'owner' => $p];
                break;
        }
    }

    private function turnStarted(int $p): void
    {
        $this->settle(false);
        $this->turn = $p;
        $this->entries = $this->lv2Entries = $this->lights = $this->analysisDone = $this->composeDone = 0;
        $this->nextDiscount = $this->turnDiscount = $this->floorNo = $this->otherLights = 0;
        $this->floorKind = '';
        $this->distinct = $this->alternatives = $this->once = [];
        $this->claimed = false;
        $board = $this->board;
        foreach (['E03' => 'draw', 'E04' => 'light', 'E05' => 'wild'] as $ego => $resource) {
            if ($board->ego($p, $ego)) {
                $this->used($ego);
                $this->expect($p, $resource, 1, $ego);
            }
        }
        foreach ([52, 53, 54, 55, 56, 57, 72] as $m) {
            if ($board->has($p, $m)) {
                $this->chance($p, "M0$m", 'always');
            }
        }
        if ($board->ego($p, 'I05')) {
            $this->chance($p, 'I05', 'entrepreneur');
        }
    }

    private function entered(int $p, int $pos): void
    {
        $this->entries++;
        $this->distinct[$pos] = true;
        if (in_array($pos, CardText::CORNERS, true)) {
            $this->lv2Entries++;
        }
    }

    private function tour(int $p, int $pos): void
    {
        $floor = $this->board->floors[$pos];
        if (isset(CardText::TOUR[$floor])) {
            $id = sprintf('TOUR F%02d', $floor);
            $this->used($id);
            $this->expect($p, CardText::TOUR[$floor], 1, $id);
        }
    }

    private function recallMoved(int $p, int $from, int $to): void
    {
        $level = in_array($to, CardText::CORNERS, true) ? 2 : 1;
        for ($pos = $from % 12 + 1; $pos !== $to; $pos = $pos % 12 + 1) {
            if ((in_array($pos, CardText::CORNERS, true) ? 2 : 1) === $level) {
                $this->fail('recall.move skipped a room of the level', "$from -> $to");
            }
            if (in_array($pos, CardText::CORNERS, true)) {
                $this->tour($p, $pos);
            }
        }
        $this->entered($p, $to);
        $this->tour($p, $to);
        $this->expect($p, 'field', 1, "recall MOVE_$level");
        $this->fourRooms($p);
        $this->pickUp($p, $to);
    }

    private function recallStarted(array $a): void
    {
        $board = $this->board;
        $turn = $a['player_id'];
        $type = $a['card']['type'];
        $board->types[$a['card']['id']] = $type;
        $pos = $board->players[$turn]['persona'];
        $want = [];
        foreach ($board->players as $p => $data) {
            if ($data['persona'] === $pos) {
                $want[] = $p;
            }
        }
        $got = $a['activators'];
        sort($want);
        sort($got);
        $this->same('recall.activators', $want, $got);
        foreach ($got as $p) {
            $this->recallEffect($p, $type, 'recall');
        }
        if ($board->has($turn, 62) && count($want) > 1 && !str_starts_with(CardText::recall($type), 'ALT_')) {
            $this->chance($turn, 'M062', 'always');
        }
    }

    /** 想起効果 1 回分（`$via` は recall / M062 / M071） */
    private function recallEffect(int $p, int $type, string $via): void
    {
        $kind = CardText::recall($type);
        $turnOnly = str_starts_with($kind, 'ALT_') || str_starts_with($kind, 'MOVE_');
        if ($turnOnly && $p !== $this->turn) {
            return;
        }
        if ($via === 'M071' && !CardText::lullabyUsable($type)) {
            $this->fail('M071.unusable', "recall $kind of M$type was offered");
        }
        $this->used("RECALL $kind");
        $source = "$via $kind";
        $card = sprintf('M%03d', $type);
        $from = $via === 'M071' ? 'M071' : $card;
        match ($kind) {
            'DRAW' => $this->expect($p, 'draw', 1, $source),
            'LIGHT' => $this->expect($p, 'light', 1, $source),
            'FIELD' => $this->expect($p, 'field', 1, $source),
            'DISCOUNT' => $this->nextDiscount += (int) ($p === $this->turn),
            'DISCARD_LIGHT' => $via === 'recall' ? $this->chance($p, $card, 'hand') : null,
            'SWAP_FIELD' => $via === 'recall' ? $this->chance($p, $card, 'hand-open') : null,
            'SWAP_COST' => $via === 'recall' ? $this->chance($p, $card, 'same-cost') : null,
            'ALT_ANALYSIS' => $this->alternative('ANALYSIS', 0),
            'ALT_COMPOSE' => $this->alternative('COMPOSE', 0),
            'ALT_ANALYSIS_1' => $this->alternative('ANALYSIS', 1),
            'ALT_COMPOSE_1' => $this->alternative('COMPOSE', 1),
            default => $this->chance($p, $from, 'always'),
        };
    }

    private function alternative(string $kind, int $discount): void
    {
        $this->alternatives[$kind] = max($discount, $this->alternatives[$kind] ?? 0);
    }

    private function floorChosen(int $p, string $kind): void
    {
        $board = $this->board;
        $floor = $board->floors[$board->players[$p]['persona']];
        $this->floorNo = $floor;
        $this->floorKind = $kind;
        if (str_starts_with($kind, 'ALT_')) {
            if (!isset($this->alternatives[substr($kind, 4)])) {
                $this->fail('floor.alternative not recorded', $kind);
            }

            return;
        }
        $id = sprintf('F%02d', $floor);
        $gains = CardText::FLOOR[$floor][$kind] ?? null;
        if ($gains === null) {
            $this->fail("$id.kind", $kind);

            return;
        }
        $this->used($id);
        foreach ($gains as $resource => $n) {
            $this->expect($p, $resource, $n, "$id $kind");
            foreach (['light' => 85, 'draw' => 86, 'field' => 87] as $r => $m) {
                if ($r === $resource && $board->has($p, $m) && ($resource !== 'field' || $board->open !== [])) {
                    $this->used("M0$m");
                    $this->expect($p, $resource, 1, "M0$m");
                }
            }
        }
        if ($floor === 4) {
            $this->turnDiscount = 1;
        }
        if (in_array($floor, CardText::FLOOR_DISCARD, true)) {
            $this->chance($p, $id, 'hand');
        }
    }

    private function composed(int $p, int $cardId, string $context): void
    {
        $board = $this->board;
        $def = $board->def($cardId);
        $type = $board->types[$cardId];
        $keys = array_column($def->keys, 'value');
        if (in_array($context, ['PHASE', 'TOKEN', 'FLOOR'], true)) {
            $this->composeDone++;
            $this->nextDiscount = 0;
        }
        // 自分以外の自己構成済みの「たび」の効果（自分自身の自己構成には反応しない。FAQ）
        foreach ([73 => ['WISDOM', 'draw'], 74 => ['EMOTION', 'draw'], 75 => ['WILL', 'draw'], 76 => ['WISDOM', 'light'], 78 => ['WILL', 'field']] as $m => [$key, $resource]) {
            if ($board->has($p, $m, $cardId) && in_array($key, $keys, true)) {
                $this->used("M0$m");
                $this->expect($p, $resource, 1, "M0$m");
            }
        }
        $count = count($board->tableau[$p]);
        if ($board->ego($p, 'I01') && in_array($count, [1, 3, 5, 7, 9], true)) {
            $this->used('I01');
            $this->expect($p, 'draw', 1, 'I01');
        }
        $counts = $board->keyCounts($p);
        switch ($type) {
            case 88:
                if ($board->tier($p) < 4) {
                    $this->used('M088');
                    $this->expect($p, 'tier', 1, 'M088');
                }
                break;
            case 89:
                $this->used('M089');
                $this->chance($p, 'M089', 'free-lv1');
                break;
            case 90:
                $this->used('M090');
                $this->expect($p, 'wild', intdiv($count, 3), 'M090');
                break;
            case 97:
                $this->used('M097');
                $this->expect($p, 'light', $counts['WISDOM'], 'M097');
                break;
            case 99:
                $this->used('M099');
                $this->expect($p, 'field', $counts['WILL'], 'M099');
                break;
        }
        $this->lastComposed = "composed {$def->id} $context";
        if ($board->has($p, 71, $cardId) && CardText::lullabyUsable($type)) {
            // 選択そのものがスキップできる想起効果（捨てて心光・交換）は、確認を挟まず、そのカードの選択が直接出る
            $direct = in_array(CardText::recall($type), ['DISCARD_LIGHT', 'SWAP_FIELD', 'SWAP_COST'], true);
            if ($direct) {
                $this->lullaby["$p:{$def->id}"] = true;
            }
            $need = match (CardText::recall($type)) {
                'DISCARD_LIGHT' => 'hand',
                'SWAP_FIELD' => 'hand-open',
                'SWAP_COST' => 'same-cost',
                'FIELD' => 'open',
                default => 'always',
            };
            $this->chance($p, $direct ? $def->id : 'M071', $need);
        }
    }

    private function advanced(int $p, array $a): void
    {
        $board = $this->board;
        $to = $a['to_spirit'];
        $tier = $board->spiritTier[$to];
        $this->same('spirit.oneStep', $board->tier($p) + 1, $tier);
        $this->actual[$p]['tier'] = ($this->actual[$p]['tier'] ?? 0) + 1;
        $hadLight = $board->spiritLight[$to] ?? false;
        $board->players[$p]['spirit'] = $to;
        $board->spiritLight[$to] = false;
        $this->used($to);
        if ($tier === 5) {
            if ($a['via'] !== 'ACTION') {
                $this->fail('M088.tier5', 'an effect raised to tier 5');
            }

            return;
        }
        if ($hadLight) {
            $this->expect($p, 'light', 1, "spirit $to");
            if ($board->ego($p, 'I02')) {
                $this->used('I02');
                $this->expect($p, 'light', 1, 'I02');
            }
        } elseif ($a['via'] === 'ACTION' && $board->has($p, 58)) {
            $this->used('M058');
            $this->expect($p, 'light', 1, 'M058');
        }
        match ($tier) {
            1 => $this->expect($p, 'draw', 1, "bonus $to"),
            2 => $this->chance($p, 'R2', 'free-lv1'),
            3 => $this->enhancement($p, $to),
            4 => $this->chance($p, 'R4', 'free-any'),
        };
        if ($board->has($p, 79)) {
            $this->used('M079');
            $this->expect($p, 'light', 1, 'M079');
        }
        if ($board->has($p, 80)) {
            $this->used('M080');
            $this->nextDiscount++;
        }
        if ($board->has($p, 81)) {
            $this->used('M081');
            $this->expect($p, 'field', 1, 'M081');
        }
    }

    private function enhancement(int $p, string $spirit): void
    {
        if (array_filter($this->board->egos[$p], static fn (string $e): bool => $e[0] === 'E') === []) {
            $this->expect($p, 'ego', 1, "bonus $spirit");
        }
    }

    // ---- 画面に出る必要量 ----

    private function checkArgs(int $state, array $args, int $p): void
    {
        $board = $this->board;
        if ($state === StateId::MOVE) {
            $this->same('args.move.lockReduction', min(2, $this->moveReduction($p)), $args['resources']['lockReduction']);
            foreach (array_slice($args['resources']['lightCosts'], 0, 7) as $i => $cost) {
                $this->same('args.move.lightCosts', $this->lightCost($i + 1, $board->has($p, 63)), $cost);
            }
            $this->same('args.move.M096', $board->has($p, 96), count($args['keyServes']['WILL']) === 3);
        }
        if ($state === StateId::COMPOSE) {
            $context = $args['context'];
            foreach ($args['_private'][$p]['hand'] as $card) {
                $need = $this->need($p, $card['id'], $context);
                if ($this->types($card['id']) === 98 && $need < $this->board->def($card['id'])->energy) {
                    $this->coverage->add('oracleShown', 'M098');
                }
                if ($need !== $card['need']) {
                    $this->fail("args.compose.need {$card['type']} $context", "expected $need actual {$card['need']} " . $this->breakdown($p, $card['id'], $context));
                }
            }
            $total = 0;
            foreach (array_slice($args['lightTotals'], 0, 7) as $i => $cost) {
                $total += $this->lightCost($i + 1, $board->has($p, 70));
                $this->same('args.compose.lightTotals', $total, $cost);
            }
            $taps = [];
            foreach ($board->tableau[$p] as $id => $tapped) {
                if (
                    !$tapped && $board->has($p, 95) && in_array($context, ['PHASE', 'TOKEN', 'FLOOR'], true)
                    && in_array('EMOTION', array_column($board->def($id)->keys, 'value'), true)
                ) {
                    $taps[] = $id;
                }
            }
            $offered = $args['tapCandidates'];
            sort($taps);
            sort($offered);
            $this->same('args.compose.M095', $taps, $offered);
            $this->same('args.compose.extraMax', $board->ego($p, 'I08') && $context !== '' ? 2 : 0, $args['extraMax']);
        }
        if ($state === StateId::ANALYSIS) {
            foreach ($args['destinations'] as $destination) {
                $this->same("args.analysis.cost {$destination['id']}", AnalysisCards::get($destination['id'])->cost, (array) $destination['cost']);
                $this->same('args.analysis.tier', $board->tier($p) + 1, $board->spiritTier[$destination['id']]);
            }
            $this->same('args.analysis.M094', $board->has($p, 94), count($args['keyServes']['WISDOM']) === 3);
            $this->same('args.analysis.reduction', $this->analysisReduction($p, $args['context']), $args['reduction']);
        }
        if ($state === StateId::FLOOR_ACTION_CHOOSE) {
            $floor = $board->floors[$board->players[$p]['persona']];
            $kinds = array_column($args['options'], 'kind');
            $alts = array_map(static fn (string $k): string => "ALT_$k", array_keys($this->alternatives));
            $this->same('args.floor.alternatives', [], array_values(array_diff(
                array_filter($kinds, static fn (string $k): bool => str_starts_with($k, 'ALT_')),
                $alts,
            )));
            $this->same('args.floor.alternatives missing', [], array_values(array_diff($alts, $kinds)));
            $this->same("args.floor.F$floor", [], array_values(array_diff(
                array_filter($kinds, static fn (string $k): bool => !str_starts_with($k, 'ALT_')),
                array_keys(CardText::FLOOR[$floor]),
            )));
        }
    }

    // ---- 点・目標・勝敗 ----

    private function xOf(OracleBoard $board, int $p, int $objective): int
    {
        $counts = $board->keyCounts($p);

        return match ($objective) {
            1 => $board->players[$p]['wild'] + $board->players[$p]['wildUsed'],
            2 => count(array_filter(array_keys($board->tableau[$p]), static fn (int $id): bool => $board->def($id)->level === 2)),
            3 => max($counts['WISDOM'], $counts['WILL'], $counts['EMOTION']),
            4 => count($board->hand[$p]),
            5 => $board->players[$p]['light'],
            6 => $board->tier($p),
            7 => min($counts['WISDOM'], $counts['WILL'], $counts['EMOTION']),
        };
    }

    private function points(int $objective, int $x): int
    {
        $points = 0;
        foreach (self::POINTS[$objective] as $min => $value) {
            if ($x >= $min) {
                $points = $value;
            }
        }

        return $points;
    }

    private function checkScoresAndVictory(SelfPlayGame $game, SelfPlayEnv $env, bool $ended): void
    {
        $board = $this->board;
        $server = $game->irScoreCalculator()->scores($env->seats);
        $totals = [];
        foreach (array_keys($board->players) as $p) {
            $total = 0;
            foreach (array_keys($board->tableau[$p]) as $id) {
                $under = $board->attached[$id] ?? 0;
                $total += $board->def($id)->score + $under;
            }
            foreach ($board->objectives as $obj => $data) {
                if ($data['owner'] === $p) {
                    $points = $this->points($obj, $this->xOf($board, $p, $obj));
                    $total += $points;
                    $this->used("O00$obj");
                }
            }
            $totals[$p] = $total;
            if ($total !== $server[$p]['total']) {
                $this->fail('score.total', "P$p expected $total server " . json_encode($server[$p]) . ' tableau '
                    . json_encode(array_map(fn (int $id): string => $board->def($id)->id, array_keys($board->tableau[$p])))
                    . ' attached ' . json_encode($board->attached));
            }
        }
        $reason = $game->irGlobals()->endReason();
        if (!$ended) {
            foreach ($totals as $p => $total) {
                if ($total >= 20) {
                    $this->fail('victory.fragments missed', "P$p score $total");
                }
                if ($board->tier($p) >= 5) {
                    $this->fail('victory.apex missed', "P$p");
                }
            }
            if (count($this->distinct) >= 12) {
                $this->fail('victory.instant missed', "P{$this->turn}");
            }

            return;
        }
        $winner = $game->irGlobals()->winnerId();
        $ok = match ($reason) {
            'FRAGMENTS' => $totals[$winner] >= 20,
            'APEX_OF_PSYCHE' => $board->tier($winner) === 5,
            'INSTANT_MEMORY' => $winner === $this->turn && count($this->distinct) === 12,
            'DECK_OUT' => $winner === null && ($board->deck1 === 0 || $board->deck2 === 0),
            default => true,
        };
        if (!$ok) {
            $this->fail("victory.$reason", "winner $winner totals " . json_encode($totals) . ' rooms ' . count($this->distinct));
        }
        $this->coverage->add('oracleEnd', (string) $reason);
    }

    private function checkObjectives(SelfPlayGame $game, int $state, int $active): void
    {
        $board = $this->board;
        if ($active !== $this->turn) {
            return;
        }
        $window = match ($state) {
            StateId::MOVE => ObjectiveWindow::move(),
            StateId::ANALYSIS => ObjectiveWindow::analysis(),
            StateId::TURN_END => ObjectiveWindow::turnEnd(),
            StateId::FLOOR_ACTION_CHOOSE, StateId::CONSTRUCT, StateId::COMPOSE => ObjectiveWindow::none(),
            default => null,
        };
        if ($window === null) {
            return;
        }
        $p = $active;
        $counts = $board->keyCounts($p);
        $wild = $counts['WILD'] > 0 || ($state === StateId::MOVE && $board->has($p, 96)) || ($state === StateId::ANALYSIS && $board->has($p, 94));
        $mine = [];
        foreach ($board->objectives as $obj => $data) {
            if ($data['state'] !== 'OPEN' || $this->claimed) {
                continue;
            }
            $met = match ($obj) {
                1 => $this->entries >= 6,
                2 => $this->xOf($board, $p, 2) >= 2,
                3 => $this->xOf($board, $p, 3) >= 4,
                4 => $state === StateId::TURN_END && count($board->hand[$p]) >= 6,
                5 => $this->lights >= 4,
                6 => $this->analysisDone >= 2,
                7 => $counts['WISDOM'] > 0 && $counts['WILL'] > 0 && $counts['EMOTION'] > 0 && $wild,
            };
            if ($met) {
                $mine[] = $obj;
                $this->used("O00$obj");
            }
        }
        $server = [];
        foreach ($game->irObjectiveBoard()->statuses($p, $window) as $status) {
            if ($status['claimable']) {
                $server[] = $status['obj_id'];
            }
        }
        sort($mine);
        sort($server);
        if ($mine !== $server) {
            $this->fail("objective.claimable@$state", 'expected ' . json_encode($mine) . ' actual ' . json_encode($server)
                . " lights {$this->lights} others {$this->otherLights} entries {$this->entries} analyses {$this->analysisDone} P$p");
        }
    }
}
