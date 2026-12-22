<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

/**
 * 何を何回踏んだかの集計。
 */
final class Coverage
{
    /** @var array<string, array<string, int>> */
    public array $counts = [];

    /** ゲームを打ち切らずに記録する違反（検査の名前 → 件数と最初の例） @var array<string, array{count: int, example: string}> */
    public array $soft = [];

    public function softFail(string $check, string $example): void
    {
        $this->soft[$check] ??= ['count' => 0, 'example' => $example];
        $this->soft[$check]['count']++;
    }

    public function add(string $group, string $key, int $n = 1): void
    {
        $this->counts[$group][$key] = ($this->counts[$group][$key] ?? 0) + $n;
    }

    /**
     * 通知から、発動・使用したカードと選択を数える。
     */
    public function notice(string $type, array $args): void
    {
        $this->add('notice', $type);
        switch ($type) {
            case 'effectActivated':
                $this->add('effect', (string) ($args['spec_id'] ?? '?'));
                $this->add('effectSource', (string) ($args['source'] ?? '?'));
                if (($args['times'] ?? 1) > 1) {
                    $this->add('effect', 'recall twice (M062)');
                }
                break;
            case 'recallStarted':
                $this->add('recalled', sprintf('M%03d', $args['card']['type']));
                break;
            case 'cardComposed':
                $this->add('composed', sprintf('M%03d', $args['card']['type']));
                $this->add('composeContext', (string) ($args['context'] ?? '?'));
                break;
            case 'floorActionChosen':
                $this->add('floorKind', (string) $args['kind']);
                $this->add('floor', (string) ($args['room_name'] ?? $args['action_name']));
                break;
            case 'spiritAdvanced':
                $this->add('spirit', (string) ($args['to_spirit']));
                break;
            case 'objectiveClaimed':
                $this->add('objective', 'O00' . $args['obj_id']);
                break;
            case 'enhancedEgoObtained':
                $this->add('enhancedEgo', (string) ($args['ego_id'] ?? '?'));
                break;
            case 'tokensChanged':
                if (($args['reason'] ?? '') === 'TOUR_BONUS') {
                    $this->add('tourBonus', implode(',', array_keys($args['delta'] ?? [])));
                }
                break;
            case 'gameEnded':
                $this->add('end', (string) ($args['reason'] ?? '?'));
                break;
        }
    }
}
