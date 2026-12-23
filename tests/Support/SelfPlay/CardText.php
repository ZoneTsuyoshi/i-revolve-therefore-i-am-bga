<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

/**
 * 照合に使う「文面」の表。根拠は card.csv・faq.csv・仕様書 001/002（実装の効果定義は参照しない）。
 */
final class CardText
{
    /** 四隅（レベル 2）の位置。001 §3 */
    public const CORNERS = [1, 4, 7, 10];

    /** 周遊ボーナス: 床番号 → 得るもの（001 §3 の表） */
    public const TOUR = [1 => 'analysis', 4 => 'light', 7 => 'wild', 10 => 'compose'];

    /** 床アクションの「得る」要素（001 §3）。F09・F12 は枝（A / B）ごと */
    public const FLOOR = [
        1 => ['FLOOR' => ['draw' => 3]],
        2 => ['FLOOR' => []],
        3 => ['FLOOR' => ['draw' => 3]],
        4 => ['FLOOR' => []],
        5 => ['FLOOR' => ['field' => 1, 'light' => 1]],
        6 => ['FLOOR' => []],
        7 => ['FLOOR' => ['field' => 1, 'draw' => 1, 'light' => 1]],
        8 => ['FLOOR' => ['draw' => 3]],
        9 => ['FLOOR_A' => ['field' => 2], 'FLOOR_B' => ['light' => 2]],
        10 => ['FLOOR' => ['light' => 1]],
        11 => ['FLOOR' => ['field' => 1, 'light' => 1]],
        12 => ['FLOOR_A' => [], 'FLOOR_B' => ['draw' => 2]],
    ];

    /** 「→ 手札を 1 枚捨てる」のある床（F03 ATHENA・F08 APOLLO） */
    public const FLOOR_DISCARD = [3, 8];

    /**
     * 想起効果（002 §3.4 の表）。
     *
     * @return string DRAW / FIELD / LIGHT / DISCOUNT / DISCARD_LIGHT / SWAP_FIELD / SWAP_COST / ALT_ANALYSIS / ALT_COMPOSE /
     *                ALT_ANALYSIS_1 / ALT_COMPOSE_1 / MOVE_1 / MOVE_2
     */
    public static function recall(int $type): string
    {
        static $table = null;
        if ($table === null) {
            $table = [];
            $rows = [
                'DRAW' => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 40, 41, 42, 73, 74, 75, 82, 83, 84, 97, 98, 99],
                'FIELD' => [15, 18, 21, 45, 62, 63, 78, 90, 93],
                'LIGHT' => [13, 16, 19, 43, 58, 59, 76, 88, 91],
                'DISCOUNT' => [14, 17, 20, 44, 60, 61, 77, 89, 92],
                'DISCARD_LIGHT' => [22, 25, 28, 46, 70, 79, 85],
                'SWAP_FIELD' => [24, 27, 30, 48, 72, 81, 87],
                'SWAP_COST' => [23, 26, 29, 47, 71, 80, 86],
                'ALT_ANALYSIS' => [31, 34, 37, 49, 52, 55, 64, 67],
                'ALT_COMPOSE' => [32, 35, 38, 50, 53, 56, 65, 68],
                'ALT_ANALYSIS_1' => [94],
                'ALT_COMPOSE_1' => [95],
                'MOVE_1' => [33, 36, 39, 51, 54, 57, 66, 69],
                'MOVE_2' => [96],
            ];
            foreach ($rows as $kind => $types) {
                foreach ($types as $t) {
                    $table[$t] = $kind;
                }
            }
        }

        return $table[$type];
    }

    /** M071 で使える想起効果（引く・獲得・交換。FAQ: 床の代替と移動は使えない） */
    public static function lullabyUsable(int $type): bool
    {
        return !str_starts_with(self::recall($type), 'ALT_') && !str_starts_with(self::recall($type), 'MOVE_');
    }

    /** カバレッジの表に出す ID の一覧（全部の規則） */
    public static function allIds(): array
    {
        $ids = [];
        foreach ([...range(52, 81), ...range(85, 90), ...range(94, 99)] as $n) {
            $ids[] = sprintf('M%03d', $n);
        }
        foreach (range(1, 8) as $n) {
            $ids[] = "I0$n";
        }
        foreach (range(1, 5) as $n) {
            $ids[] = "E0$n";
        }
        foreach (range(1, 12) as $n) {
            $ids[] = sprintf('F%02d', $n);
        }
        array_push($ids, 'TOUR F01', 'TOUR F04', 'TOUR F07', 'TOUR F10');
        array_push($ids, 'R1A', 'R1B', 'R1C', 'R2', 'R3A', 'R3B', 'R3C', 'R4', 'R5');
        foreach (
            ['DRAW', 'FIELD', 'LIGHT', 'DISCOUNT', 'DISCARD_LIGHT', 'SWAP_FIELD', 'SWAP_COST', 'ALT_ANALYSIS',
            'ALT_COMPOSE', 'ALT_ANALYSIS_1', 'ALT_COMPOSE_1', 'MOVE_1', 'MOVE_2'] as $kind
        ) {
            $ids[] = "RECALL $kind";
        }
        foreach (range(1, 7) as $n) {
            $ids[] = "O00$n";
        }

        return $ids;
    }
}
