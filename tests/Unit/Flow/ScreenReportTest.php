<?php

declare(strict_types=1);

namespace IRevolveTests\Unit\Flow;

use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Data\PlayerValues;
use Bga\Games\IRevolveThereforeIAm\Effects\Objective\ObjectiveEvaluator;
use Bga\Games\IRevolveThereforeIAm\Effects\Objective\ObjectiveWindow;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Material\KeyType;
use Bga\Games\IRevolveThereforeIAm\Material\MemoryCards;
use IRevolveTests\Support\SelfPlay\Coverage;
use IRevolveTests\Support\SelfPlay\SelfPlayDriver;
use PHPUnit\Framework\TestCase;

/**
 * 画面に送る点数（N21）と目標の状況（N23）がサーバーと一致すること（016 §A）。
 * 1 回の操作は 1 リクエスト（`Game` を作り直す）で行う。
 */
final class ScreenReportTest extends TestCase
{
    public function testClaimingSendsTheScoreAndTheRemainingGoalsOfTheSameRequest(): void
    {
        [$driver, $turn] = $this->atMove(['O005', 'O006']);
        $game = $driver->game();
        $context = $game->irGlobals()->turnContext();
        $context->lightsGained = 4;
        $context->analysisActionsDone = 2;
        $game->irGlobals()->setTurnContext($context);
        $game->irPlayerValues()->addToken($turn, PlayerValues::COLUMN_LIGHT, 4);
        $spirit = array_values(array_filter($game->irSpirits()->all(), static fn (array $c): bool => $c['tier'] === 1))[0];
        $game->irSpirits()->advance($turn, $spirit['id']);
        $claimable = [$this->objectiveId($driver, 'O005'), $this->objectiveId($driver, 'O006')];

        $driver->perform('actClaimObjective', ['objectiveId' => $claimable[0]]);

        $scores = $this->notices($driver, 'scoreUpdated');
        self::assertCount(1, $scores);
        self::assertGreaterThan(0, $scores[0]['args']['scores'][$turn]['objective']);
        $statuses = $this->notices($driver, 'objectiveStatus', $turn);
        self::assertCount(1, $statuses);
        self::assertSame([], array_filter($statuses[0]['args']['statuses'], static fn (array $s): bool => $s['claimable']));
    }

    public function testTheMoveKeyReadingIsSentWhenTheMoveStarts(): void
    {
        [$driver, $turn] = $this->atMove(['O007']);
        // M096（移動中の鍵の読み替え）
        $this->constructAllKinds($driver, $turn, 'M096');
        $objective = $this->objectiveId($driver, 'O007');

        $driver->enterState(StateId::TURN_START);

        self::assertSame(StateId::MOVE, $driver->stateId);
        $statuses = $this->notices($driver, 'objectiveStatus', $turn);
        self::assertTrue(array_column(end($statuses)['args']['statuses'], 'claimable', 'obj_id')[$objective]);
    }

    public function testAClaimedGoalWhoseValueDropsSendsTheScore(): void
    {
        [$driver, $turn] = $this->atMove(['O005']);
        $game = $driver->game();
        // O005 の得点は心光の枚数で決まる。移動で心光を払うと下がる
        $game->irPlayerValues()->setToken($turn, PlayerValues::COLUMN_LIGHT, 1);
        $game->irPlayerValues()->setPersona($turn, 1);
        $game->irObjectives()->claim($this->objectiveId($driver, 'O005'), $turn, 1);
        self::assertSame(1, $game->irScoreCalculator()->scores($driver->env->seats)[$turn]['total']);

        $driver->perform('actMove', ['plan' => ['rooms' => [2], 'payments' => [[['src' => 'LIGHT']]]]]);

        $now = $driver->game()->irScoreCalculator()->scores($driver->env->seats)[$turn]['total'];
        $scores = $this->notices($driver, 'scoreUpdated');
        self::assertCount(1, $scores);
        self::assertSame($now, $scores[0]['args']['scores'][$turn]['total']);
    }

    public function testTheAnalysisKeyReadingIsVisibleInTheScreenData(): void
    {
        [$driver, $turn] = $this->atMove(['O007']);
        // M094（精神分析中の鍵の読み替え）
        $this->constructAllKinds($driver, $turn, 'M094');
        $game = $driver->game();
        $game->irPlayerValues()->addToken($turn, PlayerValues::COLUMN_ANALYSIS, 1);
        $game->irPlayerValues()->addToken($turn, PlayerValues::COLUMN_LIGHT, 30);
        $objective = $this->objectiveId($driver, 'O007');
        // 移動して自己構成フェイズまで進める
        while ($driver->stateId !== StateId::CONSTRUCT) {
            $driver->step();
        }
        self::assertSame($turn, $driver->game()->irGlobals()->turnPlayer());

        $driver->perform('actUseAnalysisToken');

        self::assertSame(StateId::ANALYSIS, $driver->stateId);
        $view = $driver->game()->irPublicView()->allDatas($turn)['myObjectiveStatus'];
        self::assertTrue(array_column($view, 'claimable', 'id')[$objective]);
        $statuses = $this->notices($driver, 'objectiveStatus', $turn);
        self::assertNotSame([], $statuses);
        self::assertTrue(array_column(end($statuses)['args']['statuses'], 'claimable', 'obj_id')[$objective]);
    }

    /** 周遊ボーナスのトークンで目標の得点が上がり 20 点に届いたら、その移動で終わる（001 §14、006 §9.1）。 */
    public function testTheGameEndsWhenATourBonusRaisesAClaimedGoal(): void
    {
        [$driver, $turn] = $this->atMove(['O001']);
        $game = $driver->game();
        $room = array_values(array_filter($driver->args['rooms'], static fn (array $r): bool => $r['bonus'] === 'WILD_MOVE_KEY'))[0];
        $game->irPlayerValues()->setPersona($turn, ($room['pos'] + 10) % 12 + 1);
        $game->irPlayerValues()->setToken($turn, PlayerValues::COLUMN_LIGHT, 30);
        // 万能移動鍵トークン 5 個で 3 点、6 個で 4 点
        $game->irPlayerValues()->setToken($turn, PlayerValues::COLUMN_WILD_UP, 5);
        $game->irObjectives()->claim($this->objectiveId($driver, 'O001'), $turn, 1);
        $this->composeScore($driver, $turn, 16);
        self::assertSame(19, $game->irScoreCalculator()->scores($driver->env->seats)[$turn]['total']);
        $payment = array_fill(0, $room['locks'], ['src' => 'LIGHT']);

        $driver->perform('actMove', ['plan' => ['rooms' => [$room['pos']], 'payments' => [$payment]]]);

        self::assertSame('FRAGMENTS', $driver->game()->irGlobals()->endReason());
        self::assertSame(StateId::GAME_END, $driver->stateId);
    }

    /** 移動の途中の周遊ボーナスで 20 点に届いたら、後の支払いで下がる経路でも、そこで終わる（Q-09）。 */
    public function testTheMoveStopsAtTheRoomWhereTheTourBonusReachesTheGoalScore(): void
    {
        [$driver, $turn, $room] = $this->aboutToReach20WithLightBonus();
        $next = $room['pos'] % 12 + 1;

        $driver->perform('actMove', ['plan' => [
            'rooms' => [$room['pos'], $next],
            'payments' => [array_fill(0, $room['locks'], ['src' => 'TOKEN']), [['src' => 'LIGHT']]],
        ]]);

        $game = $driver->game();
        self::assertSame(StateId::GAME_END, $driver->stateId);
        self::assertSame('FRAGMENTS', $game->irGlobals()->endReason());
        self::assertSame($room['pos'], $game->irPlayerValues()->persona($turn));
        self::assertSame(6, $game->irPlayerValues()->light($turn));
        self::assertCount(1, $this->notices($driver, 'roomEntered'));
        self::assertSame(20, $this->notices($driver, 'scoreUpdated')[0]['args']['scores'][$turn]['total']);
        $context = $game->irGlobals()->turnContext();
        self::assertSame([$room['pos']], $context->enteredRooms);
        self::assertSame(0, $context->moveSummary['light_spent']);
        self::assertSame($room['locks'], $context->moveSummary['wild_tokens_used']);
    }

    /** スキップした部屋の周遊ボーナスで届いたら、その先の支払いと入室はしない。 */
    public function testTheMoveStopsWhenTheSkippedRoomBonusReachesTheGoalScore(): void
    {
        [$driver, $turn, $room] = $this->aboutToReach20WithLightBonus();
        $from = $driver->game()->irPlayerValues()->persona($turn);

        $driver->perform('actMove', ['plan' => [
            'rooms' => [$room['pos'] % 12 + 1],
            'payments' => [[['src' => 'TOKEN']]],
        ]]);

        $game = $driver->game();
        self::assertSame(StateId::GAME_END, $driver->stateId);
        self::assertSame('FRAGMENTS', $game->irGlobals()->endReason());
        self::assertSame($from, $game->irPlayerValues()->persona($turn));
        self::assertSame(0, $game->irPlayerValues()->wildUsed($turn));
        self::assertSame([], $this->notices($driver, 'roomEntered'));
        self::assertSame([$room['pos']], $game->irGlobals()->turnContext()->skippedRooms);
        self::assertSame(0, $game->irGlobals()->turnContext()->moveSummary['wild_tokens_used']);
    }

    /** 想起の移動で通過した部屋の周遊ボーナスで届いたら、そこで終わる。 */
    public function testTheRecallMoveStopsWhenATourBonusReachesTheGoalScore(): void
    {
        [$driver, $turn, $room] = $this->aboutToReach20WithLightBonus();
        $game = $driver->game();
        $from = $game->irPlayerValues()->persona($turn);
        // 通過する部屋（レベル 2）の手前に「次のレベル 1 の部屋に移動」（M033）のカードを置く
        $memory = $game->irMemoryCards();
        $reader = null;
        for ($i = 1; $i <= 144; $i++) {
            if ($memory->find($i)?->type === 33) {
                $reader = $i;
                break;
            }
        }
        $old = $memory->inLoc(MemoryLocation::Room, $from)[0];
        if ($old->id !== $reader) {
            $memory->move($old->id, MemoryLocation::Hand, $turn);
            $memory->move((int) $reader, MemoryLocation::Room, $from);
        }
        $driver->enterState(StateId::RECALL_START);
        self::assertSame(StateId::EFFECT_CHOICE, $driver->stateId);

        $driver->perform('actResolveChoice', ['payload' => ['use' => true]]);

        $game = $driver->game();
        self::assertSame(StateId::GAME_END, $driver->stateId);
        self::assertSame('FRAGMENTS', $game->irGlobals()->endReason());
        self::assertSame($from, $game->irPlayerValues()->persona($turn));
        self::assertSame([], $this->notices($driver, 'personaMoved'));
    }

    /**
     * 心光の目標（O005）を持つ手番の人が 19 点で、次の部屋（心光の周遊ボーナスを持つ四隅）のボーナスで 20 点になる場面。
     *
     * @return array{SelfPlayDriver, int, array<string, mixed>} 駆動部、手番のプレイヤー、その部屋の args
     */
    private function aboutToReach20WithLightBonus(): array
    {
        [$driver, $turn] = $this->atMove(['O005']);
        $game = $driver->game();
        $room = array_values(array_filter($driver->args['rooms'], static fn (array $r): bool => $r['bonus'] === 'LIGHT'))[0];
        self::assertSame(2, $room['level']);
        $game->irPlayerValues()->setPersona($turn, ($room['pos'] + 10) % 12 + 1);
        // 心光 5 個で 3 点、6 個で 4 点
        $game->irPlayerValues()->setToken($turn, PlayerValues::COLUMN_LIGHT, 5);
        $game->irPlayerValues()->setToken($turn, PlayerValues::COLUMN_WILD_UP, 10);
        $game->irObjectives()->claim($this->objectiveId($driver, 'O005'), $turn, 1);
        $this->composeScore($driver, $turn, 16);
        self::assertSame(19, $game->irScoreCalculator()->scores($driver->env->seats)[$turn]['total']);

        return [$driver, $turn, $room];
    }

    /** 想い出カードのスコアの合計がちょうど `$target` になるように自己構成済みにする。 */
    private function composeScore(SelfPlayDriver $driver, int $player, int $target): void
    {
        $memory = $driver->game()->irMemoryCards();
        $sum = 0;
        for ($i = 1; $i <= 144 && $sum < $target; $i++) {
            $card = $memory->find($i);
            // 部屋のカードは動かさない。錠前を減らすカード（M064〜M066）は支払いの数が変わるので使わない
            if ($card === null || $card->location === MemoryLocation::Room || in_array($card->type, [64, 65, 66], true)) {
                continue;
            }
            $score = MemoryCards::all()[sprintf('M%03d', $card->type)]->score;
            if ($score > 0 && $sum + $score <= $target) {
                $memory->move($i, MemoryLocation::Hand, $player);
                $memory->compose($i, $player);
                $sum += $score;
            }
        }
        self::assertSame($target, $sum);
    }

    /**
     * `$reader` と、知恵・意志・感情の鍵がそろう想い出カードを自己構成済みにする（印刷の万能鍵は無し）。
     */
    private function constructAllKinds(SelfPlayDriver $driver, int $player, string $reader): void
    {
        $memory = $driver->game()->irMemoryCards();
        $missing = [KeyType::WISDOM->value, KeyType::WILL->value, KeyType::EMOTION->value];
        $wanted = [$reader];
        foreach (MemoryCards::all() as $card) {
            $keys = array_map(static fn (KeyType $k): string => $k->value, $card->keys);
            if (in_array(KeyType::WILD->value, $keys, true) || array_intersect($keys, $missing) === []) {
                continue;
            }
            $wanted[] = $card->id;
            $missing = array_values(array_diff($missing, $keys));
            if ($missing === []) {
                break;
            }
        }
        foreach ($wanted as $id) {
            $cardId = null;
            for ($i = 1; $i <= 144; $i++) {
                if (sprintf('M%03d', $memory->find($i)?->type ?? 0) === $id) {
                    $cardId = $i;
                    break;
                }
            }
            self::assertNotNull($cardId, $id);
            $memory->move($cardId, MemoryLocation::Hand, $player);
            $memory->compose($cardId, $player);
        }
    }

    /**
     * 目標カードが場にあるシードで、最初の移動の手番まで進める。
     *
     * @param list<string> $objectives 場に必要な目標カード
     * @return array{SelfPlayDriver, int} 駆動部と手番のプレイヤー
     */
    private function atMove(array $objectives): array
    {
        for ($seed = 1; $seed < 200; $seed++) {
            $driver = new SelfPlayDriver(4, $seed, 1, new Coverage());
            $driver->setup();
            $game = $driver->game();
            // 場に出ている目標（statuses は場の未獲得のカードだけを返す）
            $present = array_map(
                static fn (array $o): string => ObjectiveEvaluator::cardId($o['obj_id']),
                $game->irObjectiveBoard()->statuses($game->irSeatOrder()[0], ObjectiveWindow::none()),
            );
            if (array_diff($objectives, $present) !== []) {
                continue;
            }
            while ($driver->stateId !== StateId::MOVE) {
                $driver->step();
            }

            return [$driver, $driver->game()->irGlobals()->turnPlayer()];
        }
        self::fail('no seed has ' . implode(' ', $objectives));
    }

    private function objectiveId(SelfPlayDriver $driver, string $card): int
    {
        foreach ($driver->game()->irObjectives()->all() as $objective) {
            if (ObjectiveEvaluator::cardId($objective['id']) === $card) {
                return $objective['id'];
            }
        }
        self::fail("no objective $card");
    }

    /**
     * @return list<array{to: int|null, type: string, args: array<string, mixed>}>
     */
    private function notices(SelfPlayDriver $driver, string $type, ?int $to = null): array
    {
        return array_values(array_filter(
            $driver->env->notices,
            static fn (array $n): bool => $n['type'] === $type && ($to === null || $n['to'] === $to),
        ));
    }
}
