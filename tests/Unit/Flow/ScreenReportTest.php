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
        $memory = $game->irMemoryCards();
        $sum = 0;
        for ($i = 1; $i <= 144 && $sum < 16; $i++) {
            $card = $memory->find($i);
            $score = $card === null ? 0 : MemoryCards::all()[sprintf('M%03d', $card->type)]->score;
            if ($score > 0 && $sum + $score <= 16) {
                $memory->move($i, MemoryLocation::Hand, $turn);
                $memory->compose($i, $turn);
                $sum += $score;
            }
        }
        self::assertSame(19, $game->irScoreCalculator()->scores($driver->env->seats)[$turn]['total']);
        $payment = array_fill(0, $room['locks'], ['src' => 'LIGHT']);

        $driver->perform('actMove', ['plan' => ['rooms' => [$room['pos']], 'payments' => [$payment]]]);

        self::assertSame('FRAGMENTS', $driver->game()->irGlobals()->endReason());
        self::assertSame(StateId::GAME_END, $driver->stateId);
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
