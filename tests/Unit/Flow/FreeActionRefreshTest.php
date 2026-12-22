<?php

declare(strict_types=1);

namespace IRevolveTests\Unit\Flow;

use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Effects\Catalog\CatalogSpecSource;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Flow\Transition;
use Bga\Games\IRevolveThereforeIAm\Game;
use Bga\Games\IRevolveThereforeIAm\Material\Event;
use Bga\Games\IRevolveThereforeIAm\Material\MemoryCards;
use Bga\Games\IRevolveThereforeIAm\States\Analysis;
use Bga\Games\IRevolveThereforeIAm\States\Compose;
use Bga\Games\IRevolveThereforeIAm\States\Construct;
use Bga\Games\IRevolveThereforeIAm\States\EffectChoice;
use Bga\Games\IRevolveThereforeIAm\States\FloorActionChoose;
use Bga\Games\IRevolveThereforeIAm\States\HandLimitDiscard;
use Bga\Games\IRevolveThereforeIAm\States\Move;
use IRevolveTests\Support\CardBench;
use IRevolveTests\Support\MoveFixture;
use PHPUnit\Framework\TestCase;

/**
 * 心光への変換の後の遷移と、手札に依存する選択の作り直し（仕様書 016 §A-4）。状態クラスを、部品だけ本物の `Game` で動かす。
 */
final class FreeActionRefreshTest extends TestCase
{
    private const P = CardBench::P;

    private CardBench $b;

    private Game $game;

    protected function setUp(): void
    {
        $this->b = new CardBench(new MoveFixture(new CatalogSpecSource()));
        $fx = $this->b->fx;
        $this->game = $this->createStub(Game::class);
        $this->game->method('irTurn')->willReturn($fx->kit);
        $this->game->method('irGlobals')->willReturn($fx->globals);
        $this->game->method('irHandLimit')->willReturn($fx->handLimit);
    }

    /** 51・60 は入り直して args を取り直す。31・61・62 は画面の選択を保つため入り直さない。 */
    public function testStatesThatReenterAfterTheConversion(): void
    {
        $expected = [
            FloorActionChoose::class => Transition::REFRESH,
            Construct::class => Transition::REFRESH,
            Move::class => null,
            Compose::class => null,
            Analysis::class => null,
        ];
        foreach ($expected as $class => $transition) {
            $state = new $class($this->game);
            $hand = $this->b->fx->giveHandAny(self::P, 2);

            self::assertSame($transition, $state->actDiscardForLight($hand, self::P), $class);
            if ($transition !== null) {
                self::assertSame($state->id, $state->transitions[$transition] ?? null, "$class: 同じ状態へ戻る");
            }
        }
    }

    public function testHandLimitReentersWhileStillOverTheLimit(): void
    {
        $state = new HandLimitDiscard($this->game);
        $hand = $this->b->fx->giveHandAny(self::P, 12);

        self::assertSame(Transition::REFRESH, $state->actDiscardForLight([$hand[0], $hand[1]], self::P));
        self::assertSame(StateId::HAND_LIMIT_DISCARD, $state->transitions[Transition::REFRESH] ?? null);
        self::assertSame(Transition::DISCARDED, $state->actDiscardForLight([$hand[2], $hand[3]], self::P));
    }

    /** 手札から捨てる選択中に手札を全部変換すると、選ぶものが無くなるので自動で解決する。 */
    public function testDiscardChoiceResolvesItselfWhenTheHandIsGone(): void
    {
        $this->b->fx->place(self::P, 3); // ATHENA: 3 枚引いて 1 枚捨てる
        $this->b->fx->kit->floor->start();
        self::assertSame(Transition::CHOICE, $this->b->fx->kit->resolver->resolve()->transition);
        $hand = $this->b->fx->view->handIds(self::P);

        $state = new EffectChoice($this->game);
        self::assertSame(Transition::ANSWERED, $state->actDiscardForLight($hand, self::P));
        self::assertSame(Transition::RESUME_CONSTRUCT, $this->b->drive());

        self::assertSame([], $this->b->choices);
        self::assertSame([0, 0], [$this->b->hand(), $this->b->fx->stack->count()]);
    }

    /** 手札がまだ足りなければ、同じ段の選択を作り直す（引き直さない）。 */
    public function testDiscardChoiceIsRebuiltFromTheSameStep(): void
    {
        $this->b->fx->place(self::P, 3);
        $this->b->fx->giveHandAny(self::P, 2);
        $this->b->fx->kit->floor->start();
        $this->b->fx->kit->resolver->resolve();
        $hand = $this->b->fx->view->handIds(self::P);

        $state = new EffectChoice($this->game);
        self::assertSame(Transition::ANSWERED, $state->actDiscardForLight([$hand[0], $hand[1]], self::P));
        self::assertSame(Transition::CHOICE, $this->b->fx->kit->resolver->resolve()->transition);

        self::assertSame(3, $this->b->hand(), '引き直さない');
        self::assertSame(Transition::RESUME_CONSTRUCT, $this->b->drive(['auto']));
        self::assertSame(2, $this->b->hand());
    }

    /** 手札に依存する任意の選択（RC-05〜RC-07、I05）も、選べるものが無くなれば飛ばす。 */
    public function testOptionalHandChoicesAreSkippedWhenNothingIsLeft(): void
    {
        foreach (['RC-05', 'RC-06', 'RC-07', 'I05.1'] as $spec) {
            $this->setUp();
            if ($spec === 'I05.1') {
                $this->b->ego('I05');
                $hand = $this->b->fx->giveHandAny(self::P, 2);
                $this->b->emit(Event::TURN_START);
            } else {
                // 同コストの交換（RC-07）の対になるよう、自己構成済みは手札と同じカード
                $hand = $this->b->fx->giveHandAny(self::P, 2);
                $types = array_map(fn (int $id): int => (int) substr($this->b->fx->view->cardType($id), 1), $hand);
                $energy = MemoryCards::get($this->b->fx->view->cardType($hand[0]))->energy;
                $this->b->fx->giveTableau(self::P, [$this->freeType($energy, $types)]);
                $this->b->fx->stack->pushFront([\Bga\Games\IRevolveThereforeIAm\Data\EffectFrame::specRun($spec, self::P)]);
            }
            self::assertSame(Transition::CHOICE, $this->b->fx->kit->resolver->resolve()->transition, $spec);

            (new EffectChoice($this->game))->actDiscardForLight($hand, self::P);
            self::assertSame(Transition::RESUME_MOVE, $this->b->drive(), $spec);
            self::assertSame([[], 0], [$this->b->choices, $this->b->fx->stack->count()], $spec);
        }
    }

    /**
     * 山・場札・山外に残っている、コストが `$energy` のカードの種類。
     *
     * @param list<int> $except
     */
    private function freeType(int $energy, array $except): int
    {
        $rows = $this->b->fx->db->rows("SELECT `card_type` FROM `memory_card` WHERE `card_loc` IN ('DECK1', 'DECK2', 'OUT', 'OPEN')");
        foreach ($rows as $row) {
            $type = (int) $row['card_type'];
            if (!in_array($type, $except, true) && MemoryCards::get(sprintf('M%03d', $type))->energy === $energy) {
                return $type;
            }
        }
        throw new \LogicException("energy $energy");
    }

    /** 手札に依存しない選択（確認）は、すでに決めたことを保ったまま入り直す。 */
    public function testOtherChoicesAreKept(): void
    {
        $this->b->fx->giveTableau(self::P, [71, 1]);
        $hand = $this->b->fx->giveHandAny(self::P, 2);
        $this->b->emit(Event::COMPOSED, ['card_type' => 'M001', 'ctx' => 'PHASE', 'composed_count' => 2]);
        $this->b->fx->kit->resolver->resolve();

        $state = new EffectChoice($this->game);
        self::assertSame(Transition::REFRESH, $state->actDiscardForLight($hand, self::P));
        self::assertSame(StateId::EFFECT_CHOICE, $state->transitions[Transition::REFRESH] ?? null);
        self::assertSame('CONFIRM_USE', $this->b->fx->kit->choices->args()['public']['choiceKind']);
        self::assertSame(0, $this->b->fx->memory->count(MemoryLocation::Hand, self::P));
    }
}
