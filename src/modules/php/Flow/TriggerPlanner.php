<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\IRevolveThereforeIAm\Flow;

use Bga\Games\IRevolveThereforeIAm\Data\EffectFrame;
use Bga\Games\IRevolveThereforeIAm\Data\EffectStack;
use Bga\Games\IRevolveThereforeIAm\Effects\Context\GameEvent;
use Bga\Games\IRevolveThereforeIAm\Effects\Context\GameView;
use Bga\Games\IRevolveThereforeIAm\Effects\Ops\Board\RecallActivate;
use Bga\Games\IRevolveThereforeIAm\Effects\Trigger\ConflictResolver;
use Bga\Games\IRevolveThereforeIAm\Effects\Trigger\TriggeredEffect;
use Bga\Games\IRevolveThereforeIAm\Effects\Trigger\TriggerCollector;
use Bga\Games\IRevolveThereforeIAm\Material\EffectLimit;
use Bga\Games\IRevolveThereforeIAm\Material\RecallGroup;

/**
 * 誘発した効果を解決スタックの frame にする（008 §4.2、§6.3、006 §7.5）。
 * 1 つだけ、または衝突が無いときは固定順の `SPEC_RUN` を並べ、衝突する対があれば `ORDER_EFFECTS` を 1 つ積む。
 * 「してもよい」の効果（`EffectSpec::$optional`）は、解決の番が来たところで `CONFIRM_USE` を聞く（門付きの frame）。
 * ただし、続く選択がスキップできるとき（M071 の交換の想起効果）は、確認を重ねない（016 §A-3）。
 */
final class TriggerPlanner
{
    public function __construct(
        private readonly TriggerCollector $collector,
        private readonly ConflictResolver $resolver,
        private readonly GameView $view,
        private readonly EffectStack $stack,
    ) {
    }

    /**
     * イベントを集め、誘発した効果の frame を解決スタックの先頭に積む。
     *
     * @param list<GameEvent> $events
     * @return bool 解決スタックに積んだか（誘発した効果があったか）
     */
    public function emit(array $events): bool
    {
        $frames = $this->framesFor($this->collect($events));
        $this->stack->pushFront($frames);

        return $frames !== [];
    }

    /**
     * @param list<GameEvent> $events
     * @return list<TriggeredEffect>
     */
    public function collect(array $events): array
    {
        $effects = [];
        $once = [];
        foreach ($events as $event) {
            foreach ($this->collector->collect($event) as $effect) {
                // 1 ターンに 1 回の効果は、同時に複数のイベントで誘発しても 1 つにする（M067・M069 の EV-02 と EV-03、I07 の EV-04）
                if ($effect->spec->limit === EffectLimit::ONCE_PER_TURN) {
                    if (isset($once[$effect->spec->id])) {
                        continue;
                    }
                    $once[$effect->spec->id] = true;
                }
                $effects[] = $effect;
            }
        }

        return $effects;
    }

    /**
     * 同時に誘発した効果（同じ持ち主 = ターンプレイヤー）の frame。
     *
     * @param list<TriggeredEffect> $effects
     * @return list<EffectFrame>
     */
    public function framesFor(array $effects): array
    {
        if ($effects === []) {
            return [];
        }
        $owner = $this->view->turnPlayer();
        if (count($effects) > 1 && $this->resolver->needsOrder($effects)) {
            // 候補の並びは固定順（zombie の既定の答えは先頭 = 効果 ID が最小のもの）
            $list = array_map(static fn (TriggeredEffect $e): array => [
                'spec' => $e->spec->id,
                'source' => $e->source,
                'payload' => $e->payload,
            ], $this->resolver->fixedOrder($effects));

            return [new EffectFrame(
                EffectFrame::KIND_ORDER_EFFECTS,
                $owner,
                status: EffectFrame::WAITING,
                params: ['effects' => $list],
                choice: [
                    'kind' => 'ORDER_EFFECTS',
                    'owner' => $owner,
                    'step' => 0,
                    'data' => ['candidates' => array_map(static fn (array $e): array => [
                        'spec' => $e['spec'],
                        'source' => $e['source'],
                    ], $list)],
                ],
            )];
        }

        $frames = [];
        foreach ($this->resolver->fixedOrder($effects) as $e) {
            $recall = RecallActivate::eventRecall($e->spec, $e->payload);
            $confirm = $e->spec->optional && ($recall['group'] ?? null) !== RecallGroup::EXCHANGE;
            $frames[] = EffectFrame::specRun($e->spec->id, $owner, $e->source, $e->payload, $confirm, recall: $recall['card'] ?? null);
            if ($e->spec->unit) {
                // 効果 1 つの解決ごとが手札上限の単位（ターン開始時の効果。008 §6.9）
                $frames[] = EffectFrame::handLimitCheck($owner);
            }
        }

        return $frames;
    }
}
