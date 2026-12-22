<?php

declare(strict_types=1);

namespace IRevolveTests\Unit\Cards;

use Bga\Games\IRevolveThereforeIAm\Data\PlayerValues;
use Bga\Games\IRevolveThereforeIAm\Effects\Catalog\CatalogSpecSource;
use Bga\Games\IRevolveThereforeIAm\Flow\Notification;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Flow\Transition;
use Bga\Games\IRevolveThereforeIAm\Material\ComposeContext;
use Bga\Games\IRevolveThereforeIAm\Material\Event;
use Bga\Games\IRevolveThereforeIAm\Material\MemoryCards;
use IRevolveTests\Support\CardBench;
use IRevolveTests\Support\MoveFixture;
use PHPUnit\Framework\TestCase;

/**
 * カード効果の点検（仕様書 016 §A）の回帰テスト: M071 の誘発（A-1）、建築家の入れ替えと自己構成の可否（A-2）、確認の重複（A-3）、
 * O006 の英語名（A-7）。定義は本番の `EffectCatalog` を使う。
 */
final class CardAuditTest extends TestCase
{
    private const P = CardBench::P;

    private static function bench(): CardBench
    {
        return new CardBench(new MoveFixture(new CatalogSpecSource()));
    }

    // ---- A-1: M071 の誘発 ----

    /** 使えない想起効果（代替アクション・移動。Q-54）のカードを自己構成しても、誘発しない（確認も通知も無い）。 */
    public function testLullabyDoesNotTriggerForUnusableRecallEffects(): void
    {
        // M031 ALT_ANALYSIS、M095 ALT_COMPOSE_DISCOUNT_1、M033 MOVE_NEXT_LV1
        foreach ([31, 95, 33] as $type) {
            $b = self::bench();
            $b->fx->giveTableau(self::P, [71, $type]);

            self::assertFalse($b->emit(Event::COMPOSED, ['card_type' => sprintf('M%03d', $type), 'ctx' => 'PHASE', 'composed_count' => 2]));
            $b->drive();
            self::assertSame([[], []], [$b->choices, $b->notices], "M$type");
        }
    }

    /** 引く・得るは選ぶものが無いので、`CONFIRM_USE` を聞く。 */
    public function testLullabyStillConfirmsDrawAndGainEffects(): void
    {
        $b = self::bench();
        $b->fx->giveTableau(self::P, [71, 1]);
        self::assertTrue($b->emit(Event::COMPOSED, ['card_type' => 'M001', 'ctx' => 'PHASE', 'composed_count' => 2]));
        $b->fx->kit->resolver->resolve();
        self::assertSame('M001', $b->fx->kit->choices->args()['public']['data']['recall'], '画面に、使う想起効果のカードを渡す');
        $b->drive(['use']);

        self::assertSame(['CONFIRM_USE'], $b->choices);
        self::assertSame(1, $b->hand());
    }

    // ---- A-3: 確認を重ねない ----

    /** 交換の想起効果は選択そのものをスキップできるので、M071 は確認を挟まない。スキップすれば何も起きず次へ進む。 */
    public function testLullabyAsksTheExchangeChoiceWithoutConfirmation(): void
    {
        // RC-05 心光への交換、RC-06 手札と場札、RC-07 同コスト
        foreach (['DISCARD_FOR_LIGHT', 'SWAP_HAND_FIELD', 'SWAP_SAME_COST'] as $recall) {
            $type = self::typeWithRecall($recall);
            $b = self::bench();
            $b->fx->giveTableau(self::P, [71, $type]);
            // RC-07 の対ができるよう、同じコストのカードとレベル 1 のカードを持つ
            $energy = MemoryCards::get(sprintf('M%03d', $type))->energy;
            $b->fx->giveHand(self::P, [self::freeType($b, $energy, [71, $type])]);
            $b->fx->giveHandAny(self::P, 1);
            $b->emit(Event::COMPOSED, ['card_type' => sprintf('M%03d', $type), 'ctx' => 'PHASE', 'composed_count' => 2]);

            self::assertSame(Transition::RESUME_MOVE, $b->drive(['skip']), $recall);
            self::assertCount(1, $b->choices, $recall);
            self::assertStringStartsWith('SELECT_', $b->choices[0], $recall);
            self::assertSame([2, 0, 0], [$b->hand(), $b->light(), $b->fx->stack->count()], $recall);
        }
    }

    /** ターン開始時の「してもよい」（M052・M055・M072・I05）は、最初からスキップできる選択を出す。 */
    public function testTurnStartEffectsGoStraightToTheSkippableChoice(): void
    {
        foreach (['M052' => 'SWAP_ROOM_CARDS', 'M055' => 'SWAP_ROOM_FLOORS', 'M072' => 'WARP_ROOM', 'I05' => 'ENTREPRENEUR_SWAP'] as $card => $kind) {
            $b = self::bench();
            $b->fx->place(self::P, 4);
            if ($card === 'I05') {
                $b->ego($card);
                $b->fx->giveHand(self::P, [1]);
            } else {
                $b->fx->giveTableau(self::P, [(int) substr($card, 1)]);
            }
            $rooms = $b->fx->db->rows('SELECT * FROM `memory_card` ORDER BY `card_id`');
            $b->emit(Event::TURN_START);

            self::assertSame(Transition::CHOICE, $b->fx->kit->resolver->resolve()->transition, $card);
            $args = $b->fx->kit->choices->args()['public'];
            self::assertSame([$kind, true], [$args['choiceKind'], $args['skippable']], $card);
            $b->fx->kit->choices->skip(self::P);
            self::assertSame(Transition::RESUME_MOVE, $b->drive(), $card);
            self::assertSame([], $b->choices, $card);
            self::assertSame(4, $b->fx->players->persona(self::P), $card);
            self::assertSame($rooms, $b->fx->db->rows('SELECT * FROM `memory_card` ORDER BY `card_id`'), "$card: 何も動かない");
        }
    }

    // ---- A-2: 建築家と「自己構成を行えるか」 ----

    /** エネルギーは払えないが建築家の入れ替えならできるとき、自己構成は行える。 */
    public function testArchitectSwapCountsAsBeingAbleToConstruct(): void
    {
        $b = self::architect();

        self::assertTrue($b->fx->kit->composePlanner->canCompose(self::P, ComposeContext::TOKEN, 0));
        self::assertTrue($b->fx->kit->composePlanner->canCompose(self::P, ComposeContext::PHASE, 0));

        // I03 が無ければ行えない
        $without = self::bench();
        $without->fx->giveTableau(self::P, [97]);
        $without->fx->giveHand(self::P, [99]);
        self::assertFalse($without->fx->kit->composePlanner->canCompose(self::P, ComposeContext::TOKEN, 0));
    }

    /** 自己構成トークンから、入れ替えだけの自己構成を確定できる。 */
    public function testArchitectSwapWithAConstructionToken(): void
    {
        $b = self::architect();
        $b->fx->players->setToken(self::P, PlayerValues::COLUMN_COMPOSE, 1);
        self::assertTrue($b->fx->kit->construct->args(self::P)['_private'][self::P]['canComposeToken']);

        $b->fx->kit->construct->useComposeToken(self::P);
        self::assertSame(Transition::COMPOSE, $b->fx->kit->resolver->resolve()->transition);
        self::swap($b);

        self::assertSame(0, $b->fx->players->composeTokens(self::P));
    }

    /** HEPHAESTUS・POSEIDON の自己構成が飛ばされず、入れ替えを確定できる。 */
    public function testArchitectSwapFromTheFloorAction(): void
    {
        // [部屋, 選ぶ床アクション]
        foreach ([[12, 'FLOOR_A'], [4, null]] as [$pos, $kind]) {
            $b = self::architect();
            $b->fx->place(self::P, $pos);
            $started = $b->fx->kit->floor->start();
            if ($started['choose']) {
                $b->fx->kit->floor->choose((string) $kind);
            }

            self::assertSame(Transition::COMPOSE, $b->fx->kit->resolver->resolve()->transition, "floor $pos");
            self::swap($b);
        }
    }

    // ---- B-4: やめると元に戻るか ----

    public function testCancelReturnsOnlyWhenTheActionIsNotLost(): void
    {
        // 床アクション自体（POSEIDON）: やめるとその行動を失う
        $b = self::architect();
        $b->fx->place(self::P, 4);
        $b->fx->kit->floor->start();
        $b->fx->kit->resolver->resolve();
        self::assertFalse($b->fx->kit->compose->args(self::P)['public']['cancelReturns']);

        // 自己構成トークン: やめると自己構成フェイズの選択に戻り、トークンは減らない
        $b = self::architect();
        $b->fx->players->setToken(self::P, PlayerValues::COLUMN_COMPOSE, 1);
        $b->fx->kit->construct->useComposeToken(self::P);
        $b->fx->kit->resolver->resolve();
        self::assertTrue($b->fx->kit->compose->args(self::P)['public']['cancelReturns']);
        $b->fx->kit->compose->cancel(self::P);
        self::assertSame(Transition::RESUME_CONSTRUCT, $b->drive());
        self::assertSame(1, $b->fx->players->composeTokens(self::P));
    }

    // ---- A-7 ----

    public function testPsychoanalysisTierGoalName(): void
    {
        self::assertSame('Psychoanalysis Tier Goal', Notification::objectiveName('O006'));
    }

    /**
     * I03 を持ち、自己構成済みは M097（コスト 3）、手札は払えない高コストの M099 だけ。
     */
    private static function architect(): CardBench
    {
        $b = self::bench();
        $b->ego('I03');
        $b->fx->giveTableau(self::P, [97]);
        $b->fx->giveHand(self::P, [99]);
        $b->fx->globals->setResume(StateId::CONSTRUCT);

        return $b;
    }

    /** 61 の args の入れ替えの組を使って `actComposeArchitect` の中身を実行する。 */
    private static function swap(CardBench $b): void
    {
        $pairs = $b->fx->kit->compose->args(self::P)['private']['architectPairs'];
        self::assertCount(1, $pairs);
        $b->fx->kit->compose->architect(self::P, $pairs[0][0], $pairs[0][1]);
        self::assertSame([$pairs[0][1]], $b->fx->view->tableauIds(self::P));
    }

    private static function typeWithRecall(string $recall): int
    {
        foreach (MemoryCards::all() as $id => $def) {
            if ($def->recall->value === $recall) {
                return (int) substr($id, 1);
            }
        }
        throw new \LogicException($recall);
    }

    /**
     * 山・場札・山外に残っている、コストが `$energy` のカードの種類。
     *
     * @param list<int> $except
     */
    private static function freeType(CardBench $b, int $energy, array $except): int
    {
        $rows = $b->fx->db->rows("SELECT `card_type` FROM `memory_card` WHERE `card_loc` IN ('DECK1', 'DECK2', 'OUT', 'OPEN')");
        foreach ($rows as $row) {
            $type = (int) $row['card_type'];
            if (!in_array($type, $except, true) && MemoryCards::get(sprintf('M%03d', $type))->energy === $energy) {
                return $type;
            }
        }
        throw new \LogicException("energy $energy");
    }
}
