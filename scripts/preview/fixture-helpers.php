<?php

declare(strict_types=1);

/**
 * プレビュー用の固定データを作るスクリプト（dump-fixtures.php・dump-choices.php）の共通の部品。
 */

use IRevolveTests\Support\PreviewRig;

/**
 * @param array<string, mixed> $data
 */
function writeJson(string $dir, string $name, array $data): void
{
    file_put_contents(
        "$dir/$name.json",
        json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) . "\n",
    );
}

/**
 * @param array<string, mixed> $args
 * @param list<array<string, mixed>> $steps
 * @return array<string, mixed>
 */
function scene(PreviewRig $rig, int $me, string $state, array $args, bool $active = true, ?int $actplayer = null, array $steps = []): array
{
    $gamedatas = $rig->gamedatas($me);
    unset($gamedatas['catalog']); // 全場面で同じなので catalog.json に分ける（preview.js が足す）
    foreach ($gamedatas['playerData'] as $id => $row) {
        $gamedatas['players'][$id]['score'] = $row['score'];
    }
    $preview = ['me' => $me, 'state' => ['name' => $state, 'active' => $active, 'args' => $args]];
    if ($actplayer !== null) {
        $preview['state']['actplayer'] = $actplayer;
    }
    if ($steps !== []) {
        $preview['steps'] = $steps;
    }

    return ['preview' => $preview, 'gamedatas' => $gamedatas];
}
