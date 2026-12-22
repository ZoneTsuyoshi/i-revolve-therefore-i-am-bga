<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

/**
 * 画面の盤面の写し。開始時の `getAllDatas`（観戦者）に、全員向けの通知の公開の値だけを順に当てていき、
 * いまの `getAllDatas` と一致するかを調べる（通知の漏れ・順序の誤りの検出）。画面の JS と同じ読み方をする。
 */
final class ScreenModel
{
    /** @var array<string, mixed> 比べる項目 → 値 */
    private array $state;

    /**
     * @param array<string, mixed> $data 観戦者の `getAllDatas`
     */
    public function __construct(array $data)
    {
        $this->state = self::read($data);
    }

    /**
     * @param list<array{to: int|null, type: string, args: array<string, mixed>}> $notices 1 リクエストの通知
     */
    public function apply(array $notices): void
    {
        foreach ($notices as $notice) {
            if ($notice['to'] === null) {
                $this->applyOne($notice['type'], $notice['args']);
            }
        }
    }

    /**
     * ずれた項目を返し、以後は実際の値に合わせる（同じずれを数え続けない）。
     *
     * @param array<string, mixed> $data 観戦者の `getAllDatas`
     * @return array<string, string> 項目 → ずれの内容
     */
    public function diff(array $data): array
    {
        $actual = self::read($data);
        $out = [];
        foreach ($actual as $key => $value) {
            if (($this->state[$key] ?? null) !== $value) {
                $field = preg_replace('/\.\d+/', '', $key);
                $out[(string) $field] = "$key screen " . json_encode($this->state[$key] ?? null) . ' server ' . json_encode($value);
            }
        }
        $this->state = $actual;

        return $out;
    }

    /**
     * @return array<string, mixed>
     */
    private static function read(array $data): array
    {
        $state = [
            'turnPlayer' => $data['turnPlayer'],
            'enhDeckCount' => $data['enhDeckCount'],
            'deck1' => $data['decks'][1]['count'],
            'deck2' => $data['decks'][2]['count'],
            'discard1' => count($data['discards'][1]),
            'discard2' => count($data['discards'][2]),
            'open' => self::sorted(array_column($data['open'], 'id')),
        ];
        foreach ($data['rooms'] as $room) {
            $state["room.{$room['pos']}"] = $room['card']['id'] ?? null;
            $state["floor.{$room['pos']}"] = $room['floor'];
        }
        foreach ($data['objectives'] as $goal) {
            if ($goal['owner'] !== null) {
                $state["goalPoints.{$goal['id']}"] = $goal['points'];
            }
        }
        foreach ($data['playerData'] as $id => $player) {
            foreach (['persona', 'tier', 'handCount', 'score', 'enhancedEgo'] as $key) {
                $state["$key.$id"] = $player[$key];
            }
            foreach ($player['tokens'] as $token => $count) {
                $state["token_$token.$id"] = $count;
            }
            $state["composed.$id"] = self::sorted(array_column($player['composed'], 'id'));
            $state["tapped.$id"] = self::sorted(array_column(array_filter($player['composed'], static fn (array $c): bool => $c['tapped']), 'id'));
        }

        return $state;
    }

    /**
     * @param list<int> $ids
     * @return list<int>
     */
    private static function sorted(array $ids): array
    {
        sort($ids);

        return $ids;
    }

    private function add(string $key, int ...$ids): void
    {
        $this->state[$key] = self::sorted(array_values(array_unique([...$this->state[$key], ...$ids])));
    }

    private function remove(string $key, int ...$ids): void
    {
        $this->state[$key] = array_values(array_diff($this->state[$key], $ids));
    }

    private function applyOne(string $type, array $args): void
    {
        $player = $args['player_id'] ?? null;
        if (isset($args['hand_count'])) {
            $this->state["handCount.$player"] = $args['hand_count'];
        }
        if (isset($args['decks'])) {
            $this->state['deck1'] = $args['decks'][1]['count'];
            $this->state['deck2'] = $args['decks'][2]['count'];
        }
        if (isset($args['pile_counts'])) {
            $this->state['discard1'] = $args['pile_counts'][1];
            $this->state['discard2'] = $args['pile_counts'][2];
        }
        $ids = array_column($args['cards'] ?? [], 'id');
        switch ($type) {
            case 'turnStarted':
                $this->state['turnPlayer'] = $player;
                break;
            case 'personaPlaced':
            case 'roomEntered':
            case 'personaMoved':
                $this->state["persona.$player"] = $args['pos'];
                break;
            case 'spiritAdvanced':
                $this->state["tier.$player"] = $args['tier'];
                break;
            case 'tokensChanged':
                foreach ($args['totals'] as $token => $count) {
                    $token = ['wild_up' => 'wildUp', 'wild_used' => 'wildUsed'][$token] ?? $token;
                    $this->state["token_$token.$player"] = $count;
                }
                break;
            case 'scoreUpdated':
                foreach ($args['scores'] as $id => $row) {
                    $this->state["score.$id"] = $row['total'];
                    foreach ($row['goals'] as $goal => $points) {
                        $this->state["goalPoints.$goal"] = $points;
                    }
                }
                break;
            case 'enhancedEgoObtained':
                $this->state["enhancedEgo.$player"] = $args['ego_id'];
                $this->state['enhDeckCount'] = $args['deck_count'];
                break;
            case 'cardComposed':
                $this->add("composed.$player", $args['card']['id']);
                break;
            case 'cardsTapped':
                if ($args['tapped']) {
                    $this->add("tapped.$player", ...$args['card_ids']);
                } else {
                    $this->remove("tapped.$player", ...$args['card_ids']);
                }
                break;
            case 'cardsDiscarded':
                if (($args['from_tableau'] ?? false) === true) {
                    $this->remove("composed.$player", ...$ids);
                    $this->remove("tapped.$player", ...$ids);
                }
                break;
            case 'cardsGained':
                if ($args['source'] === 'OPEN') {
                    $this->remove('open', ...$ids);
                }
                break;
            case 'cardsExchanged':
                foreach ($args['pairs'] as $pair) {
                    if ($args['kind'] === 'HAND_OPEN') {
                        $this->remove('open', $pair['in']['id']);
                        $this->add('open', $pair['out']['id']);
                    } else {
                        if (in_array($pair['in']['id'], $this->state["tapped.$player"], true)) {
                            $this->add("tapped.$player", $pair['out']['id']);
                        }
                        $this->remove("tapped.$player", $pair['in']['id']);
                        $this->remove("composed.$player", $pair['in']['id']);
                        $this->add("composed.$player", $pair['out']['id']);
                    }
                }
                break;
            case 'roomCardAcquired':
                $this->state["room.{$args['pos']}"] = null;
                break;
            case 'roomCardSwappedWithHand':
                $this->state["room.{$args['pos']}"] = $args['hand_card_id'];
                break;
            case 'roomsSwapped':
                foreach ($args['after'] as $row) {
                    if ($args['kind'] === 'FLOOR') {
                        $this->state["floor.{$row['pos']}"] = $row['floor_id'];
                    } else {
                        $this->state["room.{$row['pos']}"] = $row['card_id'];
                    }
                }
                break;
            case 'cleanup':
                $this->remove("tapped.$player", ...$args['untapped']);
                if ($args['wild_restored'] > 0) {
                    $this->state["token_wildUp.$player"] += $args['wild_restored'];
                    $this->state["token_wildUsed.$player"] -= $args['wild_restored'];
                }
                foreach ($args['rooms'] as $row) {
                    $this->state["room.{$row['pos']}"] = $row['card_id'];
                }
                $this->add('open', ...array_map(static fn (array $c): int => $c['card']['id'] ?? $c['id'], $args['open']));
                break;
        }
    }
}
