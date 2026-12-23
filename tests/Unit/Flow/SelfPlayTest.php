<?php

declare(strict_types=1);

namespace IRevolveTests\Unit\Flow;

use IRevolveTests\Support\SelfPlay\Coverage;
use IRevolveTests\Support\SelfPlay\RichScenario;
use IRevolveTests\Support\SelfPlay\SelfPlayDriver;
use PHPUnit\Framework\TestCase;

/**
 * 自動対戦テスト: 本物の状態クラスを乱数の打ち手で最初から最後まで回し、各ステップで不変条件を調べる。
 *
 * 環境変数:
 * - `IR_SELFPLAY_GAMES`: 人数（2・3・4）ごとのゲーム数（既定 2）。
 * - `IR_SELFPLAY_FROM`: 最初のシード（既定 1）。
 * - `IR_SELFPLAY_MODE`: `plain`（ルールどおりの開始）、`rich`（場面の注入）、`rare`（まれな札を厚く配る）。
 *   指定が無ければ `plain` と `rich`。
 * - `IR_SELFPLAY_ZOMBIE`: 打ち手の代わりに zombie を呼ぶ確率（既定 0）。
 * - `IR_SELFPLAY_REPORT`: 集計（終局理由・ターン数・網羅・失敗）を JSON で書くファイル。
 */
final class SelfPlayTest extends TestCase
{
    /** CI で回すゲーム（開始の仕方・人数・シード） */
    private const CI_GAMES = [['plain', 2, 1], ['rich', 3, 2], ['rare', 4, 3]];

    public function testRandomGamesRunToTheEndWithoutViolations(): void
    {
        $coverage = new Coverage();
        $zombie = (float) (getenv('IR_SELFPLAY_ZOMBIE') ?: 0);
        $failures = [];
        $finished = 0;
        $turns = [];
        $plan = $this->plan();
        foreach ($plan as [$mode, $players, $seed]) {
            // 床の配置は固定（1）とランダム（2）を交互に
            $scenario = match ($mode) {
                'rich' => RichScenario::apply(...),
                'rare' => RichScenario::applyRare(...),
                default => null,
            };
            $driver = new SelfPlayDriver($players, $seed, 1 + $seed % 2, $coverage, $scenario, $zombie);
            try {
                $driver->run();
                $finished++;
                $turns[$players][] = $driver->game()->irGlobals()->turnNo();
            } catch (\Throwable $e) {
                $failures[] = ['mode' => $mode] + $this->describe($driver, $e);
            }
        }
        $report = getenv('IR_SELFPLAY_REPORT');
        if ($report !== false && $report !== '') {
            file_put_contents($report, json_encode(
                ['finished' => $finished, 'turns' => $turns, 'coverage' => $coverage->counts, 'soft' => $coverage->soft, 'failures' => $failures],
                JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE,
            ));
        }
        self::assertSame(
            [],
            array_map(static fn (array $f): string => "{$f['key']}: {$f['summary']}", array_slice($failures, 0, 10)),
            count($failures) . ' games failed',
        );
        self::assertSame(count($plan), $finished);
        self::assertSame([], array_keys($coverage->soft), 'the screen disagrees with the server');
    }

    /**
     * @return list<array{string, int, int}> 開始の仕方・人数・シード
     */
    private function plan(): array
    {
        $games = (int) (getenv('IR_SELFPLAY_GAMES') ?: 0);
        if ($games === 0) {
            return self::CI_GAMES;
        }
        $from = (int) (getenv('IR_SELFPLAY_FROM') ?: 1);
        $mode = getenv('IR_SELFPLAY_MODE');
        $plan = [];
        foreach ($mode === false || $mode === '' ? ['plain', 'rich'] : [$mode] as $mode) {
            foreach ([2, 3, 4] as $players) {
                for ($seed = $from; $seed < $from + $games; $seed++) {
                    $plan[] = [$mode, $players, $seed];
                }
            }
        }

        return $plan;
    }

    /**
     * @return array<string, mixed>
     */
    private function describe(SelfPlayDriver $driver, \Throwable $e): array
    {
        $trace = [];
        for ($x = $e; $x !== null; $x = $x->getPrevious()) {
            $trace[] = get_class($x) . ': ' . $x->getMessage() . ' @ ' . $x->getFile() . ':' . $x->getLine();
            foreach (array_slice($x->getTrace(), 0, 8) as $frame) {
                $trace[] = '  ' . ($frame['file'] ?? '?') . ':' . ($frame['line'] ?? '?') . ' ' . ($frame['function'] ?? '');
            }
        }
        $key = $e instanceof \IRevolveTests\Support\SelfPlay\Violation ? $e->check : get_class($e) . ':' . substr($e->getMessage(), 0, 80);

        return [
            'key' => $key,
            'summary' => "players {$driver->playerCount} seed {$driver->seed} layout {$driver->layout} state {$driver->stateId}: "
                . substr($e->getMessage(), 0, 200),
            'players' => $driver->playerCount,
            'seed' => $driver->seed,
            'state' => $driver->stateId,
            'message' => substr($e->getMessage(), 0, 3000),
            'trace' => $trace,
            'history' => $driver->history,
        ];
    }
}
