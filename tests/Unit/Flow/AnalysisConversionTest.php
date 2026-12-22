<?php

declare(strict_types=1);

namespace IRevolveTests\Unit\Flow;

use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Data\TurnContext;
use Bga\Games\IRevolveThereforeIAm\Flow\Transition;
use Bga\Games\IRevolveThereforeIAm\Material\ComposeContext;
use Bga\Games\IRevolveThereforeIAm\Material\KeyType;
use Bga\Games\IRevolveThereforeIAm\Material\MemoryCards;
use IRevolveTests\Support\MoveFixture;
use PHPUnit\Framework\TestCase;

/**
 * 手札を心光に変える（フリーアクション。001 §11-3）ことを数えた「精神分析を行えるか」（016 A-12）と、中身が同じ床アクションの二択（016 B-11）。
 * 3 人戦の第一階層は R1A（知恵 2）・R1B（意志 2）。M001 は知恵鍵のレベル 1、M002・M005・M008 は感情鍵のレベル 1。
 */
final class AnalysisConversionTest extends TestCase
{
    private const P = 11;

    private MoveFixture $fx;

    protected function setUp(): void
    {
        $this->fx = new MoveFixture();
    }

    private function enterDionysus(): void
    {
        $this->fx->place(self::P, 6);
        self::assertFalse($this->fx->kit->floor->start()['choose']);
    }

    public function testDionysusEntersTheAnalysisWhenConvertingTwoCardsCanPay(): void
    {
        [$w, $e1, $e2] = $this->fx->giveHand(self::P, [1, 2, 5]);
        $this->enterDionysus();

        self::assertSame(Transition::ANALYSIS, $this->fx->kit->resolver->resolve()->transition);
        self::assertFalse($this->fx->kit->analysis->args(self::P)['private']['canAnalyze'], '今すぐは払えない');

        $this->fx->kit->free->discardForLight(self::P, [$e1, $e2]);
        self::assertTrue($this->fx->kit->analysis->args(self::P)['private']['canAnalyze']);
        $this->fx->kit->analysis->analyze(self::P, 'R1A', ['removed' => [], 'keys' => [
            ['src' => 'HAND', 'card' => $w, 'key' => 0, 'for' => 'WISDOM'],
            ['src' => 'LIGHT', 'for' => 'WISDOM'],
        ]]);

        self::assertSame('R1A', $this->fx->players->spirit(self::P));
    }

    public function testDionysusIsSkippedWhenEvenConvertingCannotPay(): void
    {
        $this->fx->giveHand(self::P, [1, 2]); // 知恵 1 つ + 変換できるのは 1 枚分だけ
        $this->enterDionysus();

        self::assertSame(Transition::RESUME_CONSTRUCT, $this->fx->kit->resolver->resolve()->transition);
        self::assertSame(2, $this->fx->memory->count(MemoryLocation::Hand, self::P));
    }

    /** 51 の `possible`（床・代替）と 60 の精神分析トークンも変換を数える。トークンは取り消すと戻る（Q-28）。 */
    public function testPossibleAndTheTokenCountTheConversion(): void
    {
        $this->fx->giveHand(self::P, [1, 2, 5]);
        $context = $this->fx->globals->turnContext();
        $context->floorAlternatives = [['kind' => 'ANALYSIS', 'discount' => 0]];
        $this->fx->globals->setTurnContext($context);
        $this->fx->place(self::P, 1);
        self::assertTrue($this->fx->kit->floor->args()['_private'][self::P]['possible']['ALT_ANALYSIS']);

        $this->fx->players->setToken(self::P, 'player_analysis_tok', 1);
        self::assertTrue($this->fx->kit->construct->args(self::P)['_private'][self::P]['canAnalysisToken']);
        $this->fx->kit->construct->useAnalysisToken(self::P);
        self::assertSame(Transition::ANALYSIS, $this->fx->kit->resolver->resolve()->transition);
        $this->fx->kit->analysis->cancel(self::P);

        self::assertSame(1, $this->fx->players->analysisTokens(self::P));
        self::assertSame(Transition::RESUME_CONSTRUCT, $this->fx->kit->resolver->resolve()->transition);
    }

    // ---- B-11 ----

    /** @return list<string> */
    private function optionKinds(int $pos, int $discount): array
    {
        $context = $this->fx->globals->turnContext();
        $context->floorAlternatives = [['kind' => 'ANALYSIS', 'discount' => $discount]];
        $this->fx->globals->setTurnContext($context);
        $this->fx->place(self::P, $pos);

        return array_column($this->fx->kit->floor->options(), 'kind');
    }

    public function testAnIdenticalAnalysisAlternativeIsNotOffered(): void
    {
        self::assertSame(['FLOOR'], $this->optionKinds(2, 0), 'HERMES');
        self::assertSame(['FLOOR'], $this->optionKinds(6, 0), 'DIONYSUS');
        self::assertSame(['FLOOR', 'ALT_ANALYSIS'], $this->optionKinds(2, 1), '割引つきは残す');
        self::assertSame(['FLOOR', 'ALT_ANALYSIS'], $this->optionKinds(10, 0), 'HADES は心光があるので残す');
        self::assertSame(['FLOOR_A', 'FLOOR_B', 'ALT_ANALYSIS'], $this->optionKinds(12, 0), '分岐がある床は残す');
    }

    /** 1 つになった HERMES は 51 を経由せず 62 へ。行わない（zombie と同じ）と失って終わる。 */
    public function testTheSingleOptionGoesStraightToTheAnalysisAndSkippingEndsIt(): void
    {
        $this->fx->giveHand(self::P, [1, 4]);
        $this->optionKinds(2, 0);
        self::assertFalse($this->fx->kit->floor->start()['choose']);
        self::assertSame(Transition::ANALYSIS, $this->fx->kit->resolver->resolve()->transition);
        self::assertFalse($this->fx->kit->analysis->args(self::P)['public']['cancelReturns']);

        $this->fx->kit->analysis->cancel(self::P);

        self::assertSame(Transition::RESUME_CONSTRUCT, $this->fx->kit->resolver->resolve()->transition);
        self::assertSame(0, $this->fx->stack->count());
    }

    // ---- 総当たりとの突き合わせ ----

    /**
     * 「どれか（か 0 枚）を捨てて心光に変えた後で、今すぐ払える」を、実際に手札を減らして `canAnalyze` を呼ぶ総当たりで求め、
     * `canAnalyzeWithConversion` と一致することを乱数の盤面で確かめる。
     */
    public function testMatchesBruteForceOnRandomBoards(): void
    {
        mt_srand(20261222);
        $cases = 0;
        $only = 0;
        $yes = 0;
        for ($i = 0; $i < 600; $i++) {
            $fx = new MoveFixture();
            [$hand, $discount] = $this->randomBoard($fx);
            $planner = $fx->kit->analysisPlanner;
            $expected = $this->bruteForce($fx, $hand, $discount);
            $now = $planner->canAnalyze(self::P, $discount);

            self::assertSame($expected, $planner->canAnalyzeWithConversion(self::P, $discount), "case $i");
            $cases++;
            $yes += $expected ? 1 : 0;
            $only += $expected && !$now ? 1 : 0;
        }
        self::assertSame(600, $cases);
        self::assertGreaterThan(30, $only, '変換しないと払えない盤面も含む');
        self::assertGreaterThan(30, $cases - $yes, '払えない盤面も含む');
    }

    /** 自己構成は、心光に変えても行えるようにはならない（心光 1 の行使にカード 2 枚分以上が要り、直接捨てるほうが得）。 */
    public function testConvertingNeverMakesAConstructionPossible(): void
    {
        mt_srand(20261223);
        $checked = 0;
        $impossible = 0;
        for ($i = 0; $i < 200; $i++) {
            $fx = new MoveFixture();
            [$hand] = $this->randomBoard($fx, [98, 95, 94, 70]);
            foreach ([ComposeContext::PHASE, ComposeContext::FLOOR] as $context) {
                $discount = mt_rand(0, 1);
                $before = $fx->kit->composePlanner->canCompose(self::P, $context, $discount);
                $impossible += $before ? 0 : 1;
                $light = $fx->players->light(self::P);
                foreach ($this->subsets($fx, $hand) as [$gone, $weight]) {
                    if ($weight < 2) {
                        continue;
                    }
                    $this->move($fx, $gone, MemoryLocation::Out, 0);
                    $fx->players->setToken(self::P, 'player_light', $light + intdiv($weight, 2));
                    $after = $fx->kit->composePlanner->canCompose(self::P, $context, $discount);
                    $this->move($fx, $gone, MemoryLocation::Hand, self::P);
                    $fx->players->setToken(self::P, 'player_light', $light);
                    self::assertFalse($after && !$before, "case $i: conversion made a construction possible");
                    $checked++;
                }
            }
        }
        self::assertGreaterThan(1000, $checked);
        self::assertGreaterThan(30, $impossible);
    }

    // ---- 道具 ----

    /**
     * 手札 0〜10 枚、自己構成済み 0〜3 枚（`$favor` は入りやすくする）、心光、階層、E02、割引を乱数で作る。
     *
     * @param list<int> $favor
     * @return array{list<int>, int} 手札のカード ID と割引
     */
    private function randomBoard(MoveFixture $fx, array $favor = [94, 59]): array
    {
        $types = range(1, count(MemoryCards::all()));
        shuffle($types);
        $tableauTypes = array_values(array_filter($favor, static fn (): bool => mt_rand(0, 7) === 0));
        $tableauTypes = array_merge($tableauTypes, array_slice(array_values(array_diff($types, $tableauTypes)), 0, mt_rand(0, 2)));
        // 手札は 1 種類の鍵に偏らせる（偏っていると、足りない種類を心光で払う盤面が多くなる）
        $main = [KeyType::WISDOM, KeyType::WILL, KeyType::EMOTION][mt_rand(0, 2)];
        $rest = array_values(array_diff($types, $tableauTypes));
        $biased = array_values(array_filter(
            $rest,
            static fn (int $type): bool => in_array($main, MemoryCards::get(sprintf('M%03d', $type))->keys, true),
        ));
        $handTypes = array_slice($biased, 0, mt_rand(0, 8));
        $handTypes = array_merge($handTypes, array_slice(array_values(array_diff($rest, $handTypes)), 0, mt_rand(0, 3) === 0 ? 1 : 0));
        $hand = $fx->giveHand(self::P, $handTypes);
        $tableau = $fx->giveTableau(self::P, $tableauTypes);
        if ($tableau !== [] && mt_rand(0, 3) === 0) {
            $fx->memory->setTapped([$tableau[0]], true);
        }
        $tiers = [null, 'R1A', 'R1A', 'R1A', 'R2', 'R3A'];
        $tier = $tiers[mt_rand(0, 5)];
        if ($tier !== null) {
            $fx->db->execute("UPDATE `player` SET `player_spirit` = '$tier' WHERE `player_id` = " . self::P);
        }
        if (mt_rand(0, 3) === 0) {
            $fx->egos->obtainEnhancement('E02', self::P);
        }
        $fx->tokens(self::P, light: mt_rand(0, 7) === 0 ? mt_rand(4, 20) : mt_rand(0, 1));

        return [$hand, mt_rand(0, 3) === 0 ? 1 : 0];
    }

    /** @param list<int> $hand */
    private function bruteForce(MoveFixture $fx, array $hand, int $discount): bool
    {
        $light = $fx->players->light(self::P);
        foreach ($this->subsets($fx, $hand) as [$gone, $weight]) {
            $this->move($fx, $gone, MemoryLocation::Out, 0);
            $fx->players->setToken(self::P, 'player_light', $light + intdiv($weight, 2));
            $ok = $fx->kit->analysisPlanner->canAnalyze(self::P, $discount);
            $this->move($fx, $gone, MemoryLocation::Hand, self::P);
            $fx->players->setToken(self::P, 'player_light', $light);
            if ($ok) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param list<int> $hand
     * @return iterable<array{list<int>, int}> [部分集合, 重み（レベル 1 は 1、レベル 2 は 2）]
     */
    private function subsets(MoveFixture $fx, array $hand): iterable
    {
        $weights = [];
        foreach ($hand as $id) {
            $card = $fx->memory->find($id) ?? throw new \LogicException('unknown card');
            $weights[$id] = MemoryCards::get(sprintf('M%03d', $card->type))->level;
        }
        for ($mask = 0; $mask < (1 << count($hand)); $mask++) {
            $gone = [];
            $weight = 0;
            foreach ($hand as $i => $id) {
                if (($mask >> $i) & 1) {
                    $gone[] = $id;
                    $weight += $weights[$id];
                }
            }
            yield [$gone, $weight];
        }
    }

    /** @param list<int> $ids */
    private function move(MoveFixture $fx, array $ids, MemoryLocation $to, int $arg): void
    {
        foreach ($ids as $id) {
            $fx->memory->move($id, $to, $arg);
        }
    }
}
