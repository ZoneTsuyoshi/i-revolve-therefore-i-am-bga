<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\IRevolveThereforeIAm\Flow;

/**
 * N21 `scoreUpdated` の差分を作る（仕様書 007 §11）。前回の値は 1 リクエストの中のメモリにだけ持ち、保存しない
 * （リロード後は getAllDatas が再計算する）。{@see self::prime()} で基準を取り、{@see self::report()} が変わった人だけを返す。
 */
final class ScoreReporter
{
    /** @var array<int, array{total: int, goals: array<int, int>}>|null プレイヤー ID → 前回の合計と、獲得した目標ごとの得点 */
    private ?array $last = null;

    /**
     * @param \Closure(): list<int> $seats 席順のプレイヤー ID
     */
    public function __construct(
        private readonly ScoreCalculator $calculator,
        private readonly \Closure $seats,
    ) {
    }

    /**
     * 基準を取る（変化の比較の起点）。リクエストの最初に呼ぶ。
     */
    public function prime(): void
    {
        $this->last = $this->shown($this->calculator->scores(($this->seats)()));
    }

    public function report(): ?Notice
    {
        $scores = $this->calculator->scores(($this->seats)());
        $shown = $this->shown($scores);
        $changed = [];
        foreach ($scores as $playerId => $row) {
            if ($this->last === null || ($this->last[$playerId] ?? null) !== $shown[$playerId]) {
                $changed[$playerId] = [
                    'total' => $row['total'],
                    'memory' => $row['memory'] + $row['attached'],
                    'objective' => $row['objective'],
                    'goals' => $row['goals'],
                ];
            }
        }
        $this->last = $shown;

        return $changed === [] ? null : Notification::scoreUpdated($changed);
    }

    /**
     * 画面に出ている値。合計が同じでも、目標の得点の札（009 §3.7）が変わることがある。
     *
     * @param array<int, array{total: int, goals: array<int, int>}> $scores
     * @return array<int, array{total: int, goals: array<int, int>}>
     */
    private function shown(array $scores): array
    {
        return array_map(static fn (array $row): array => ['total' => $row['total'], 'goals' => $row['goals']], $scores);
    }
}
