<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Data\PublicView;
use Bga\Games\IRevolveThereforeIAm\Effects\Catalog\CatalogSpecSource;
use Bga\Games\IRevolveThereforeIAm\Effects\Condition\ConditionContext;
use Bga\Games\IRevolveThereforeIAm\Effects\Condition\ConditionEvaluator;
use Bga\Games\IRevolveThereforeIAm\Effects\Query\ActiveSpecs;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Material\MemoryCards;
use Bga\Games\IRevolveThereforeIAm\Material\Modifier;
use IRevolveTests\Support\SeededRandom;

/**
 * 乱数の打ち手。`getArgs`（公開部分と本人の `_private`）と、本人の `getAllDatas`（画面が持っている手札・目標の状況）だけから
 * 合法手を作る。盤面の DB は読まない（`$game` は、修飾が効いた回数の集計にだけ使う）。
 */
final class RandomPlayer
{
    private SelfPlayGame $game;

    private int $me = 0;

    /** @var array<string, mixed> 本人の getAllDatas */
    private array $view = [];

    /** @var list<int> 払えるなら先に自己構成する札の種類（まれな札の場面だけ） */
    public array $preferredTypes = [];

    public function __construct(private readonly SeededRandom $random, private readonly Coverage $coverage)
    {
    }

    public function chance(float $p): bool
    {
        return ($this->random)(0, 9999) < $p * 10000;
    }

    /**
     * @template T
     * @param list<T> $items
     * @return T
     */
    private function pick(array $items): mixed
    {
        if ($items === []) {
            throw new \LogicException('nothing to pick');
        }

        return $items[($this->random)(0, count($items) - 1)];
    }

    /**
     * @template T
     * @param list<T> $items
     * @return list<T>
     */
    private function shuffle(array $items): array
    {
        for ($i = count($items) - 1; $i > 0; $i--) {
            $j = ($this->random)(0, $i);
            [$items[$i], $items[$j]] = [$items[$j], $items[$i]];
        }

        return $items;
    }

    private function fail(string $check, string $message): never
    {
        throw new Violation($check, $message);
    }

    /**
     * @param array<string, mixed> $args
     * @param array<string, mixed> $view
     * @return array{string, array<string, mixed>} アクション名と引数
     */
    public function act(SelfPlayGame $game, int $state, int $player, array $args, array $view): array
    {
        $this->game = $game;
        $this->me = $player;
        $this->view = $view;

        $free = $this->freeAction($state);
        if ($free !== null) {
            return $free;
        }
        $private = $args['_private'][$player] ?? [];
        // 本人の手札に依存する値（canCompose、canAnalyze など）は、公開部分と `_private` のどちらにあっても読めるようにする
        $args += $private;

        return match ($state) {
            StateId::SETUP_EGO_PICK => ['actPickInitialEgo', ['egoId' => $this->pick($private['candidates'])]],
            StateId::SETUP_MEEPLE_PLACE => ['actPlaceMeeple', ['pos' => $this->pick($args['freeCorners'])]],
            StateId::MOVE => ['actMove', ['plan' => $this->move($args, $private)]],
            StateId::FLOOR_ACTION_CHOOSE => ['actChooseFloorAction', ['kind' => $this->pick(array_column($args['options'], 'kind'))]],
            StateId::CONSTRUCT => $this->construct($args),
            StateId::COMPOSE => $this->compose($args, $private),
            StateId::ANALYSIS => $this->analyze($args, $private),
            StateId::EFFECT_CHOICE => $this->choice($args, $private),
            StateId::HAND_LIMIT_DISCARD => ['actDiscardExcess', [
                'cardIds' => array_slice($this->shuffle($this->handIds()), 0, $args['excess']),
            ]],
            StateId::TURN_END => ['actEndTurn', []],
            default => $this->fail('player.state', "no player for state $state"),
        };
    }

    /**
     * フリーアクション（目標の獲得、捨てて心光）。
     *
     * @return array{string, array<string, mixed>}|null
     */
    private function freeAction(int $state): ?array
    {
        $states = [
            StateId::MOVE, StateId::FLOOR_ACTION_CHOOSE, StateId::CONSTRUCT, StateId::COMPOSE, StateId::ANALYSIS,
            StateId::EFFECT_CHOICE, StateId::HAND_LIMIT_DISCARD, StateId::TURN_END,
        ];
        if (!in_array($state, $states, true) || $this->view['turnPlayer'] !== $this->me) {
            return null;
        }
        $claimable = array_values(array_filter($this->view['myObjectiveStatus'], static fn (array $s): bool => $s['claimable']));
        // まれな札の場面では目標を取らない（点が伸びてすぐ終わり、まれな札の出番が減る）
        if ($claimable !== [] && $this->preferredTypes === [] && $this->chance(0.5)) {
            return ['actClaimObjective', ['objectiveId' => $this->pick($claimable)['id']]];
        }
        $rate = match ($state) {
            StateId::HAND_LIMIT_DISCARD => 0.3,
            StateId::EFFECT_CHOICE => 0.08,
            default => 0.03,
        };
        // まれな札の場面では、手札を心光に変えて札を失わない（手札上限のときは捨てる）
        if ($this->preferredTypes !== [] && $state !== StateId::HAND_LIMIT_DISCARD) {
            $rate = 0.0;
        }
        if (count($this->view['myHand']) >= 2 && $this->chance($rate)) {
            $ids = array_slice($this->shuffle($this->handIds()), 0, ($this->random)(2, min(4, count($this->view['myHand']))));

            return ['actDiscardForLight', ['cardIds' => $ids]];
        }

        return null;
    }

    /**
     * @return list<int>
     */
    private function handIds(): array
    {
        return array_column($this->view['myHand'], 'id');
    }

    private function levelOf(int $cardId): int
    {
        foreach ($this->view['myHand'] as $card) {
            if ($card['id'] === $cardId) {
                return PublicView::definition($card['type'])->level;
            }
        }
        $this->fail('args.unknownCard', "card $cardId is not in my hand (gamedatas)");
    }

    /**
     * 集計: いまの行動に効きうる修飾（カードの常時・起動の効果）。
     */
    private function modifierUsed(Modifier $modifier, ?ConditionContext $context = null, string $note = ''): void
    {
        $view = $this->game->irGameView();
        $active = new ActiveSpecs($view, new CatalogSpecSource(), new ConditionEvaluator($view));
        foreach ($active->modifiers($this->me, $modifier, $context ?? new ConditionContext($this->me)) as $spec) {
            $this->coverage->add('modifier', $spec->id . $note);
        }
    }

    // ---- 移動 ----

    /**
     * @return array<string, mixed>
     */
    private function move(array $args, array $private): array
    {
        $greedy = $this->chance(0.12);
        $length = 1;
        while ($length < $args['maxRooms'] && ($greedy || $this->chance(0.4))) {
            $length++;
        }
        // まれな札は、移動の鍵に使わずに残す（動けないときは下で全部の手札を使う）
        $spare = array_values(array_filter($private['hand'], fn (array $c): bool => !in_array($c['type'], $this->preferredTypes, true)));
        $plan = $this->route($args, $spare, $length, false);
        if ($plan['rooms'] === []) {
            $plan = $this->route($args, $private['hand'], 1, true);
        }
        // 必ず移動できる（016 A-14）。表向きの万能移動鍵トークンがあり、1 部屋以上の移動を組み立てられること
        if ($args['resources']['wildUp'] < 1) {
            $this->fail('move.noToken', 'no face-up Omni-Move Key at the start of the move: ' . json_encode([$args, $private]));
        }
        if ($plan['rooms'] === []) {
            $this->fail('move.stuck', 'no move can be built from args: ' . json_encode([$args, $private]));
        }
        $this->coverage->add('move', 'rooms=' . min(count($plan['rooms']), 12));
        foreach ($plan['payments'] as $items) {
            foreach ($items as $item) {
                $this->coverage->add('payment', 'move ' . $item['src']);
                if ($item['src'] === 'LIGHT') {
                    $this->modifierUsed(Modifier::LIGHT_SCHEDULE, null, ' (move/any)');
                }
            }
        }
        if (($args['resources']['lockReduction'] ?? 0) > 0 && $plan['rooms'] !== []) {
            $this->modifierUsed(Modifier::MOVE_LOCK_REDUCTION, new ConditionContext($this->me, null, ['entering_level' => 2]));
        }

        return $plan;
    }

    /**
     * 経路と支払いを 1 部屋ずつ作る。`$thorough` なら次の部屋とスキップ先の両方を試す。
     *
     * @return array{rooms: list<int>, payments: list<list<array<string, mixed>>>}
     */
    private function route(array $args, array $hand, int $length, bool $thorough): array
    {
        $rooms = [];
        foreach ($args['rooms'] as $room) {
            $rooms[$room['pos']] = $room;
        }
        $resources = $args['resources'];
        $lights = $resources['light'];
        $tokens = $resources['wildUp'];
        $uses = 0;
        $lv2 = 0;
        $pos = $args['position'];
        $used = [];
        $last = [];
        $out = ['rooms' => [], 'payments' => []];
        for ($i = 0; $i < $length; $i++) {
            $next = $pos % 12 + 1;
            $options = [$next];
            if ($rooms[$next]['level'] === 2) {
                $options[] = $next % 12 + 1;
                if ($this->chance(0.4)) {
                    $options = array_reverse($options);
                }
                if (!$thorough) {
                    $options = [$options[0]];
                }
            }
            $done = false;
            foreach ($options as $target) {
                $room = $rooms[$target];
                if ($room['lock'] === null) {
                    continue;
                }
                [$l, $t] = [$lights, $tokens];
                if ($target !== $next) {
                    [$l, $t] = $this->bonus($rooms[$next]['bonus'], $l, $t);
                }
                $locks = $room['level'] - ($room['level'] === 2 && $lv2 === 0 ? $resources['lockReduction'] : 0);
                [$u, $usedNow, $lastNow, $items] = [$uses, $used, $last, []];
                for ($k = 0; $k < $locks; $k++) {
                    $sources = [];
                    foreach (['TABLEAU' => $args['tableau'], 'HAND' => $hand] as $src => $cards) {
                        foreach ($cards as $card) {
                            if ($card['tapped'] || (isset($lastNow[$card['id']]) && $lastNow[$card['id']] < $i - 1)) {
                                continue;
                            }
                            foreach ($card['keys'] as $key => $kind) {
                                if (
                                    !isset($usedNow["$src:{$card['id']}:$key"])
                                    && in_array($room['lock'], $args['keyServes'][$kind], true)
                                ) {
                                    $weight = ($src === 'TABLEAU' ? 6 : 2) + (isset($lastNow[$card['id']]) ? 6 : 0);
                                    for ($w = 0; $w < $weight; $w++) {
                                        $sources[] = ['src' => $src, 'card' => $card['id'], 'key' => $key];
                                    }
                                }
                            }
                        }
                    }
                    if ($t > 0) {
                        array_push($sources, ...array_fill(0, 2, ['src' => 'TOKEN']));
                    }
                    if ($l >= $resources['lightCosts'][$u]) {
                        array_push($sources, ...array_fill(0, 3, ['src' => 'LIGHT']));
                    }
                    if ($sources === []) {
                        break;
                    }
                    $item = $this->pick($sources);
                    if ($item['src'] === 'TOKEN') {
                        $t--;
                    } elseif ($item['src'] === 'LIGHT') {
                        $l -= $resources['lightCosts'][$u++];
                    } else {
                        $usedNow["{$item['src']}:{$item['card']}:{$item['key']}"] = true;
                        $lastNow[$item['card']] = $i;
                    }
                    $items[] = $item;
                }
                if (count($items) !== $locks) {
                    continue;
                }
                [$lights, $tokens] = $this->bonus($room['bonus'], $l, $t);
                [$uses, $used, $last] = [$u, $usedNow, $lastNow];
                $out['rooms'][] = $target;
                $out['payments'][] = $items;
                if ($target !== $next) {
                    $this->coverage->add('move', 'skip');
                }
                $pos = $target;
                $lv2 += $room['level'] === 2 ? 1 : 0;
                $done = true;
                break;
            }
            if (!$done) {
                break;
            }
        }

        return $out;
    }

    /**
     * @return array{int, int}
     */
    private function bonus(string $bonus, int $lights, int $tokens): array
    {
        return [$lights + ($bonus === 'LIGHT' ? 1 : 0), $tokens + ($bonus === 'WILD_MOVE_KEY' ? 1 : 0)];
    }

    // ---- 自己構成フェイズ ----

    private function construct(array $args): array
    {
        $options = [];
        if ($args['canPhaseCompose'] && ($this->preferredTypes !== [] || $this->chance(0.85))) {
            $options[] = 'actStartCompose';
        }
        if ($args['canComposeToken'] && $this->chance(0.7)) {
            $options[] = 'actUseComposeToken';
        }
        if ($args['canAnalysisToken'] && $this->chance(0.8)) {
            $options[] = 'actUseAnalysisToken';
        }

        return [$options === [] ? 'actEndConstruct' : $this->pick($options), []];
    }

    private function compose(array $args, array $private): array
    {
        $hand = $private['hand'];
        $pairs = $private['architectPairs'];
        if ($pairs !== [] && $this->chance(0.3)) {
            [$tableauId, $newId] = $this->pick($pairs);
            $this->modifierUsed(Modifier::ARCHITECT_SUBSTITUTE);

            return ['actComposeArchitect', ['tableauCardId' => $tableauId, 'newCardId' => $newId]];
        }
        $composedTypes = array_column($this->view['playerData'][$this->me]['composed'], 'type');
        $candidates = array_values(array_filter($hand, static fn (array $c): bool => $c['composable']));
        // まだ持っていない、点や効果の大きいカードを優先しつつ混ぜる
        $candidates = $this->shuffle($candidates);
        if ($this->chance(0.4)) {
            usort($candidates, static fn (array $a, array $b): int => $b['need'] <=> $a['need']);
        }
        if ($this->preferredTypes !== []) {
            $preferred = $this->preferredTypes;
            // 並びの先の種類ほど先に試す。それ以外は後ろ
            $rank = static function (array $card) use ($preferred): int {
                $at = array_search($card['type'], $preferred, true);

                return $at === false ? count($preferred) : $at;
            };
            usort($candidates, static fn (array $a, array $b): int => $rank($a) <=> $rank($b));
        }
        $payments = [];
        foreach ($candidates as $card) {
            $payment = $this->payment($args, $hand, $card);
            if ($payment !== null) {
                $payments[] = [$card, $payment];
                break;
            }
        }
        if ($args['context'] === 'TOKEN' && $payments === [] && $pairs === []) {
            $this->coverage->add('note', 'compose token without payable card');
        }
        if ($payments === [] || $this->chance(0.05)) {
            if ($composedTypes !== [] && $payments === [] && $pairs !== []) {
                [$tableauId, $newId] = $this->pick($pairs);

                return ['actComposeArchitect', ['tableauCardId' => $tableauId, 'newCardId' => $newId]];
            }

            return ['actCancel', []];
        }
        [$card, $payment] = $payments[0];
        $def = MemoryCards::get($card['type']);
        $this->modifierUsed(Modifier::COMPOSE_ENERGY_DELTA, new ConditionContext($this->me, $def));
        if ($payment['light'] ?? 0) {
            $this->modifierUsed(Modifier::LIGHT_SCHEDULE, null, ' (compose/any)');
            $this->coverage->add('payment', 'compose LIGHT');
        }
        if ($payment['tap'] ?? []) {
            $this->modifierUsed(Modifier::TAP_FOR_ENERGY);
            $this->coverage->add('payment', 'compose TAP');
        }
        if ($payment['extra'] ?? []) {
            $this->modifierUsed(Modifier::EXTRA_PAY_SCORE);
            $this->coverage->add('payment', 'compose EXTRA');
        }
        if ($payment['discard'] ?? []) {
            $this->coverage->add('payment', 'compose HAND');
        }
        if ($def->id === 'M098' && $card['need'] < $def->energy) {
            $this->coverage->add('modifier', 'M098 (held energy)');
        }

        return ['actCompose', ['cardId' => $card['id'], 'payment' => $payment === [] ? (object) [] : $payment]];
    }

    /**
     * @return array<string, mixed>|null 払えなければ null
     */
    private function payment(array $args, array $hand, array $card): ?array
    {
        $free = in_array($args['context'], ['BONUS_LV1', 'BONUS_ANY', 'EFFECT_FREE_LV1'], true);
        $others = $this->shuffle(array_values(array_filter(array_column($hand, 'id'), static fn (int $id): bool => $id !== $card['id'])));
        if ($this->preferredTypes !== []) {
            // まれな札は支払いの最後に回す
            $types = array_column($hand, 'type', 'id');
            usort($others, fn (int $a, int $b): int => in_array($types[$a], $this->preferredTypes, true) <=> in_array($types[$b], $this->preferredTypes, true));
        }
        $payment = [];
        if (!$free) {
            $need = $card['need'];
            $taps = [];
            if ($need > 0 && $args['tapCandidates'] !== [] && $this->chance(0.7)) {
                $taps = array_slice($this->shuffle($args['tapCandidates']), 0, ($this->random)(1, min($need, count($args['tapCandidates']))));
                $need -= count($taps);
            }
            $discard = [];
            $lights = 0;
            while ($need > 0) {
                if ($lights < $args['maxLightUses'] && ($others === [] || $this->chance(0.35))) {
                    $lights++;
                    $need--;
                } elseif ($others !== []) {
                    $id = array_shift($others);
                    $discard[] = $id;
                    $need -= $this->levelOf($id);
                } else {
                    return null;
                }
            }
            if ($others !== [] && $this->chance(0.05)) {
                $discard[] = array_shift($others);
            }
            $payment = ['discard' => $discard, 'light' => $lights, 'tap' => $taps];
        }
        if ($args['extraMax'] > 0 && $others !== [] && $this->chance(0.6)) {
            $payment['extra'] = array_slice($others, 0, ($this->random)(1, min($args['extraMax'], count($others))));
        }

        return $payment;
    }

    // ---- 精神分析 ----

    private function analyze(array $args, array $private): array
    {
        $supplies = [];
        foreach (['TABLEAU' => $args['tableau'], 'HAND' => $private['hand']] as $src => $cards) {
            foreach ($cards as $card) {
                if (!$card['tapped']) {
                    foreach ($card['keys'] as $key => $kind) {
                        $supplies[] = ['src' => $src, 'card' => $card['id'], 'key' => $key, 'kind' => $kind];
                    }
                }
            }
        }
        $supplies = $this->shuffle($supplies);
        $found = null;
        foreach ($this->shuffle($args['destinations']) as $destination) {
            $units = [];
            foreach ($destination['cost'] as $key => $count) {
                for ($i = 0; $i < $count; $i++) {
                    $units[] = $key;
                }
            }
            $remove = min($args['reduction'], count($units));
            for ($try = 0; $try < 40 && $found === null; $try++) {
                $shuffled = $this->shuffle($units);
                $removed = array_count_values(array_slice($shuffled, 0, $remove));
                $keys = $this->assign(array_slice($shuffled, $remove), $supplies, $args['keyServes'], $args['maxLightUses']);
                if ($keys !== null) {
                    $found = ['destination' => $destination['id'], 'payment' => ['removed' => $removed === [] ? (object) [] : $removed, 'keys' => $keys]];
                }
            }
            if ($found !== null) {
                break;
            }
        }
        if ($args['canAnalyze'] !== ($found !== null)) {
            $this->fail(
                'analysis.canAnalyze',
                'canAnalyze is ' . var_export($args['canAnalyze'], true) . ' but the player '
                . ($found === null ? 'cannot' : 'can') . ' build a payment: ' . json_encode([$args, $private]),
            );
        }
        if ($found === null || $this->chance(0.05)) {
            return ['actCancel', []];
        }
        if ((array) $found['payment']['removed'] !== []) {
            $this->modifierUsed(Modifier::ANALYSIS_COST_DELTA);
            $this->coverage->add('payment', 'analysis reduced');
        }
        $this->modifierUsed(Modifier::ANALYSIS_PAY_REDIRECT);
        foreach ($found['payment']['keys'] as $key) {
            $this->coverage->add('payment', 'analysis ' . $key['src']);
            if ($key['src'] === 'LIGHT') {
                $this->modifierUsed(Modifier::LIGHT_SCHEDULE, null, ' (analysis/any)');
            }
        }

        return ['actAnalyze', $found];
    }

    /**
     * コストの鍵 1 つずつに、鍵か心光を割り当てる（全探索）。
     *
     * @return list<array<string, mixed>>|null
     */
    private function assign(array $units, array $supplies, array $serves, int $lights): ?array
    {
        if ($units === []) {
            return [];
        }
        $need = array_shift($units);
        $lightFirst = $lights > 0 && $this->chance(0.25);
        $tryLight = function () use ($units, $supplies, $serves, $lights, $need): ?array {
            $rest = $lights > 0 ? $this->assign($units, $supplies, $serves, $lights - 1) : null;

            return $rest === null ? null : [['src' => 'LIGHT', 'for' => $need], ...$rest];
        };
        if ($lightFirst && ($result = $tryLight()) !== null) {
            return $result;
        }
        foreach ($supplies as $i => $supply) {
            if (!in_array($need, $serves[$supply['kind']], true)) {
                continue;
            }
            $others = $supplies;
            array_splice($others, $i, 1);
            $rest = $this->assign($units, $others, $serves, $lights);
            if ($rest !== null) {
                return [['src' => $supply['src'], 'card' => $supply['card'], 'key' => $supply['key'], 'for' => $need], ...$rest];
            }
        }

        return $lightFirst ? null : $tryLight();
    }

    // ---- 汎用の選択 ----

    private function choice(array $args, array $private): array
    {
        $kind = $args['choiceKind'];
        if ($args['chooser'] !== $this->me || $kind === null) {
            $this->fail('choice.args', 'unexpected choice args ' . json_encode($args));
        }
        $data = $args['data'];
        $this->coverage->add('choice', $kind);
        if ($args['skippable'] && $this->chance(0.2)) {
            $this->coverage->add('choiceSkipped', $kind);

            return ['actSkipChoice', []];
        }
        $level = fn (int $id): int => $this->levelOf($id);
        $payload = match ($kind) {
            'ORDER_EFFECTS' => ['index' => ($this->random)(0, count($data['candidates']) - 1)],
            'CONFIRM_USE', 'CONFIRM_MOVE' => ['use' => $this->chance(0.75)],
            'PICK_FIELD_CARD' => ['cards' => array_slice($this->shuffle($data['candidates']), 0, $data['count'])],
            'PICK_DISCARD' => ['cards' => array_slice($this->shuffle($this->handIds()), 0, $data['count'])],
            'SELECT_DISCARD_FOR_LIGHT' => ['cards' => array_slice(
                $this->shuffle($this->handIds()),
                0,
                ($this->random)(0, min(3, count($this->handIds()))),
            )],
            'SELECT_SWAP_HAND_FIELD' => $this->swapHandField($data, $level),
            'SELECT_SWAP_SAME_COST' => $this->pickPair($private['pairs'] ?? [], 'tableau', 'hand'),
            'SWAP_ROOM_CARDS', 'SWAP_ROOM_FLOORS' => $this->twoRooms($data['rooms'], $kind === 'SWAP_ROOM_CARDS'),
            'WARP_ROOM' => ['pos' => $this->pick($data['rooms'])],
            'ENTREPRENEUR_SWAP' => $this->entrepreneur($data['rooms']),
            'PICK_ENHANCED_EGO' => ['ego' => $this->pick($private['egoCandidates'])],
            'PICK_SPIRIT_BRANCH' => ['spirit' => $this->pick($data['candidates'])],
            default => $this->fail('choice.kind', "unknown choice kind $kind"),
        };
        if ($payload === null) {
            if (!$args['skippable']) {
                $this->fail('choice.noAnswer', "no legal answer for $kind: " . json_encode([$args, $this->view['myHand']]));
            }

            return ['actSkipChoice', []];
        }

        return ['actResolveChoice', ['payload' => $payload]];
    }

    private function swapHandField(array $data, \Closure $level): array
    {
        $hand = $this->shuffle(array_values(array_filter($this->handIds(), static fn (int $id): bool => $level($id) === 1)));
        $field = $this->shuffle($data['field']);
        $n = ($this->random)(0, min(count($hand), count($field)));

        return ['hand' => array_slice($hand, 0, $n), 'field' => array_slice($field, 0, $n)];
    }

    private function pickPair(array $pairs, string $a, string $b): ?array
    {
        if ($pairs === []) {
            return null;
        }
        [$x, $y] = $this->pick($pairs);

        return [$a => $x, $b => $y];
    }

    private function twoRooms(array $rooms, bool $sameLevel): ?array
    {
        $pairs = [];
        foreach ($rooms as $a) {
            foreach ($rooms as $b) {
                if ($a !== $b && (!$sameLevel || in_array($a, [1, 4, 7, 10], true) === in_array($b, [1, 4, 7, 10], true))) {
                    $pairs[] = [$a, $b];
                }
            }
        }

        return $this->pickPair($pairs, 'a', 'b');
    }

    private function entrepreneur(array $rooms): ?array
    {
        $pairs = [];
        foreach ($this->handIds() as $id) {
            foreach ($rooms as $pos) {
                if (in_array($pos, [1, 4, 7, 10], true) === ($this->levelOf($id) === 2)) {
                    $pairs[] = [$id, $pos];
                }
            }
        }

        return $this->pickPair($pairs, 'hand', 'pos');
    }
}
