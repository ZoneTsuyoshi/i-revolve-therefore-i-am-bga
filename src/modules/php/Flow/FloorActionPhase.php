<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\IRevolveThereforeIAm\Flow;

use Bga\Games\IRevolveThereforeIAm\Data\EffectFrame;
use Bga\Games\IRevolveThereforeIAm\Data\EffectStack;
use Bga\Games\IRevolveThereforeIAm\Data\GlobalValues;
use Bga\Games\IRevolveThereforeIAm\Data\PlayerValues;
use Bga\Games\IRevolveThereforeIAm\Data\RoomRepository;
use Bga\Games\IRevolveThereforeIAm\Effects\Context\ActionAvailability;
use Bga\Games\IRevolveThereforeIAm\Effects\EffectEngine;
use Bga\Games\IRevolveThereforeIAm\Effects\EffectViolation;
use Bga\Games\IRevolveThereforeIAm\Material\ActionKind;
use Bga\Games\IRevolveThereforeIAm\Material\ComposeContext;
use Bga\Games\IRevolveThereforeIAm\Material\EffectNode;
use Bga\Games\IRevolveThereforeIAm\Material\FloorCards;
use Bga\Games\IRevolveThereforeIAm\Material\Op;

/**
 * 50 `FloorActionStart` と 51 `FloorActionChoose`: 床アクションフェイズ（001 §8、006 §5.3）。
 *
 * ターンプレイヤーの現在の部屋（想起で移動していれば移動先。FAQ 行 8）の床アクションと、想起で記録された代替から選択肢を作る。
 * 選択肢の `kind`:
 * - `FLOOR`: 床アクション。「/」の分岐がある床（APHRODITE・HEPHAESTUS）は分岐ごとに `FLOOR_A`・`FLOOR_B`（分岐の順）。
 * - `ALT_ANALYSIS` / `ALT_COMPOSE`: 想起効果の代替（同じ種類は割引が最大の 1 つだけ。FAQ 行 12）。床アクションが精神分析だけの
 *   部屋（HERMES・DIONYSUS）では、割引が床以下の精神分析の代替は同じ中身なので出さない（016 B-11）。
 * 選択肢が 1 つなら 51 を経由せずに実行する。実行は frame を積むことで行い（床アクション全体と代替が手札上限の単位）、
 * 戻り先は 60。代替の自己構成・精神分析は床アクション扱いで、取り消すと 50 から選び直せる。
 */
final class FloorActionPhase
{
    public function __construct(
        private readonly RoomRepository $rooms,
        private readonly PlayerValues $players,
        private readonly GlobalValues $globals,
        private readonly EffectStack $stack,
        private readonly EffectEngine $engine,
        private readonly \Closure $nameOf,
        private readonly ActionAvailability $availability,
    ) {
    }

    /**
     * 現在の部屋の床カードの番号（1〜12。`F01` なら 1）。
     */
    public function floorNumber(): int
    {
        return $this->rooms->floorAt($this->players->persona($this->globals->turnPlayer()));
    }

    /**
     * 51 の args。`options` は公開情報だけから決まる。行えるか（`possible`: kind → 真偽値）は手札で決まるので、
     * ターンプレイヤーだけに届く `_private[本人]` に入れる（016 §A-5）。
     *
     * @return array<string, mixed>
     */
    public function args(): array
    {
        $turn = $this->globals->turnPlayer();
        $floorId = sprintf('F%02d', $this->floorNumber());
        $options = $this->options();

        return [
            'turnPlayer' => $turn,
            'floor' => $floorId,
            'roomName' => FloorCards::get($floorId)->roomName,
            'options' => $options,
            '_private' => [$turn => ['possible' => $this->possibility($options)]],
        ];
    }

    /**
     * 選択肢の一覧。
     *
     * @return list<array{kind: string, branch?: int, discount?: int}>
     */
    public function options(): array
    {
        $floorId = sprintf('F%02d', $this->floorNumber());
        $branches = $this->engine->branchCount($floorId);
        $options = [];
        if ($branches > 0) {
            for ($branch = 0; $branch < $branches; $branch++) {
                $options[] = ['kind' => 'FLOOR_' . chr(ord('A') + $branch), 'branch' => $branch];
            }
        } else {
            $options[] = ['kind' => 'FLOOR'];
        }
        foreach ($this->globals->turnContext()->floorAlternatives as $alternative) {
            $kind = ActionKind::tryFrom((string) ($alternative['kind'] ?? ''));
            $discount = (int) ($alternative['discount'] ?? 0);
            if ($kind !== null && !($kind === ActionKind::ANALYSIS && $branches === 0 && $this->coversAnalysis($floorId, $discount))) {
                $options[] = ['kind' => 'ALT_' . $kind->value, 'discount' => $discount];
            }
        }

        return $options;
    }

    /**
     * 床アクションが精神分析 1 つだけで、その割引が `$discount` 以上か（代替の精神分析と同じかそれより得。016 B-11）。
     */
    private function coversAnalysis(string $floorId, int $discount): bool
    {
        $nodes = $this->engine->opsOf($floorId);
        $ops = [];
        while ($nodes !== []) {
            $node = array_shift($nodes);
            array_unshift($nodes, ...$node->children);
            if ($node->atomicOp() !== null) {
                $ops[] = $node;
            }
        }

        return count($ops) === 1 && $ops[0]->atomicOp() === Op::ANALYZE && $discount <= $ops[0]->intParam('discount', 0);
    }

    /**
     * 選択肢ごとの、今その行動を行えるか（自己構成・精神分析だけが false になりうる。016 §A-5）。
     * 画面の案内用で、false の選択肢も選べる。
     *
     * @param list<array{kind: string, branch?: int, discount?: int}> $options
     * @return array<string, bool>
     */
    private function possibility(array $options): array
    {
        $turn = $this->globals->turnPlayer();
        $nodes = $this->engine->opsOf(sprintf('F%02d', $this->floorNumber()));
        $possible = [];
        foreach ($options as $option) {
            $kind = $option['kind'];
            $discount = $option['discount'] ?? 0;
            $possible[$kind] = match (true) {
                $kind === 'ALT_' . ActionKind::ANALYSIS->value => $this->availability->canAnalyze($turn, $discount),
                str_starts_with($kind, 'ALT_') => $this->availability->canCompose($turn, ComposeContext::FLOOR, $discount),
                isset($option['branch']) => $this->canPerform([$nodes[0]->children[$option['branch']]]),
                default => $this->canPerform($nodes),
            };
        }

        return $possible;
    }

    /**
     * 床アクション（分岐）を行えるか。引く・得るを含むなら常に行える。自己構成・精神分析だけなら、どれかが行えるとき。
     *
     * @param list<EffectNode> $nodes
     */
    private function canPerform(array $nodes): bool
    {
        $turn = $this->globals->turnPlayer();
        $turnDiscount = 0;
        $results = [];
        while ($nodes !== []) {
            $node = array_shift($nodes);
            array_unshift($nodes, ...$node->children);
            $discount = $node->intParam('discount', 0);
            switch ($node->atomicOp()) {
                case Op::DRAW_DECK:
                case Op::GAIN_OPEN:
                case Op::GAIN_LIGHT:
                    return true;
                case Op::SET_TURN_COMPOSE_DISCOUNT:
                    // まだ実行していない床の軽減（POSEIDON）を判定に入れる
                    $turnDiscount = $node->intParam('n', 0);
                    break;
                case Op::COMPOSE:
                    $results[] = $this->availability->canCompose($turn, ComposeContext::FLOOR, $discount + $turnDiscount);
                    break;
                case Op::ANALYZE:
                    $results[] = $this->availability->canAnalyze($turn, $discount);
                    break;
                default:
                    break;
            }
        }

        return $results === [] || in_array(true, $results, true);
    }

    /**
     * 50: 選択肢が 1 つならそのまま実行する。
     *
     * @return array{choose: bool, notices: list<Notice>} `choose` が真なら 51 で選ぶ
     */
    public function start(): array
    {
        $this->globals->setResume(StateId::CONSTRUCT);
        $options = $this->options();
        if (count($options) > 1) {
            return ['choose' => true, 'notices' => []];
        }

        return ['choose' => false, 'notices' => $this->execute($options[0]['kind'])];
    }

    /**
     * 51: 選択肢を選んで実行する。空文字は床アクション自体（分岐は先頭。zombie）。
     *
     * @return list<Notice>
     * @throws EffectViolation
     */
    public function choose(string $kind): array
    {
        $options = $this->options();
        if ($kind === '') {
            $kind = $options[0]['kind'];
        }
        if (!in_array($kind, array_column($options, 'kind'), true)) {
            throw new EffectViolation(clienttranslate('That floor action is not available'));
        }
        $this->globals->setResume(StateId::CONSTRUCT);

        return $this->execute($kind);
    }

    /**
     * @return list<Notice>
     */
    private function execute(string $kind): array
    {
        $turn = $this->globals->turnPlayer();
        $floorId = sprintf('F%02d', $this->floorNumber());
        $floor = FloorCards::get($floorId);
        if (str_starts_with($kind, 'ALT_')) {
            $alternative = ActionKind::from(substr($kind, 4));
            $discount = 0;
            foreach ($this->options() as $option) {
                if ($option['kind'] === $kind) {
                    $discount = $option['discount'] ?? 0;
                }
            }
            $main = EffectFrame::action(
                $alternative === ActionKind::ANALYSIS ? EffectFrame::KIND_ANALYZE : EffectFrame::KIND_COMPOSE,
                $turn,
                'FLOOR',
                $discount,
                StateId::FLOOR_ACTION_START,
            );
            $name = Notification::alternativeName($kind);
        } else {
            $frame = $this->engine->start($floorId, $turn, $floorId);
            if (str_starts_with($kind, 'FLOOR_')) {
                $this->engine->selectBranch($frame, ord(substr($kind, 6)) - ord('A'));
            }
            $main = EffectFrame::specRun($floorId, $turn, $floorId, params: ['decisions' => $frame->decisions]);
            $main = new EffectFrame(
                $main->kind,
                $main->owner,
                source: $main->source,
                spec: $main->spec,
                step: $frame->step,
                params: $main->params,
            );
            $name = $floor->roomName;
        }
        $this->stack->pushFront([$main, EffectFrame::handLimitCheck($turn)]);

        return [Notification::floorActionChosen($turn, ($this->nameOf)($turn), $kind, $name)];
    }
}
