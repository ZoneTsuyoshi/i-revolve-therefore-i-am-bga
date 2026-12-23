<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Material\MemoryCardDefinition;
use Bga\Games\IRevolveThereforeIAm\Material\MemoryCards;

/**
 * 盤面の写し。DB を直接読み、通知を順に当てて「その出来事の時点」の盤面を追う。
 */
final class OracleBoard
{
    /** @var array<int, array<string, mixed>> player_id → persona / spirit / light / wild / wildUsed / compose / analysis */
    public array $players = [];

    /** @var array<int, int> card_id → 種類（番号） */
    public array $types = [];

    /** @var array<int, array<int, bool>> player_id → card_id → 横向き */
    public array $tableau = [];

    /** @var array<int, array<int, bool>> */
    public array $hand = [];

    /** @var array<int, list<string>> player_id → 持っている自我（I01…、E01…） */
    public array $egos = [];

    /** @var array<int, int> 位置 → 床番号 */
    public array $floors = [];

    /** @var array<int, int> 位置 → 部屋の想い出カードの card_id */
    public array $rooms = [];

    /** @var array<int, int> card_id → 枠 */
    public array $open = [];

    /** @var array<int, list<int>> 位置 → 床の下の card_id */
    public array $under = [];

    /** @var array<int, int> card_id → 下に入っている枚数（I08） */
    public array $attached = [];

    /** @var array<string, bool> 精神カード → 心光が乗っている */
    public array $spiritLight = [];

    /** @var array<string, int> */
    public array $spiritTier = [];

    /** @var array<int, array{state: string, owner: ?int}> */
    public array $objectives = [];

    public int $deck1 = 0;

    public int $deck2 = 0;

    public static function read(SelfPlayEnv $env): self
    {
        $board = new self();
        $db = $env->db;
        foreach ($db->rows('SELECT * FROM `player`') as $r) {
            $p = (int) $r['player_id'];
            $board->players[$p] = [
                'persona' => (int) $r['player_persona'],
                'spirit' => $r['player_spirit'] === null ? null : (string) $r['player_spirit'],
                'light' => (int) $r['player_light'],
                'wild' => (int) $r['player_wild_up'],
                'wildUsed' => (int) $r['player_wild_used'],
                'compose' => (int) $r['player_compose_tok'],
                'analysis' => (int) $r['player_analysis_tok'],
            ];
            $board->tableau[$p] = $board->hand[$p] = $board->egos[$p] = [];
        }
        foreach ($db->rows('SELECT * FROM `memory_card` ORDER BY `card_pos`') as $r) {
            $id = (int) $r['card_id'];
            $arg = (int) $r['card_loc_arg'];
            $board->types[$id] = (int) $r['card_type'];
            switch ($r['card_loc']) {
                case 'HAND':
                    $board->hand[$arg][$id] = true;
                    break;
                case 'TABLEAU':
                    $board->tableau[$arg][$id] = (int) $r['card_tapped'] === 1;
                    break;
                case 'ROOM':
                    $board->rooms[$arg] = $id;
                    break;
                case 'OPEN':
                    $board->open[$id] = $arg;
                    break;
                case 'UNDER_FLOOR':
                    $board->under[$arg][] = $id;
                    break;
                case 'UNDER_CARD':
                    $board->attached[$arg] = ($board->attached[$arg] ?? 0) + 1;
                    break;
                case 'DECK1':
                    $board->deck1++;
                    break;
                case 'DECK2':
                    $board->deck2++;
                    break;
            }
        }
        foreach ($db->rows('SELECT * FROM `room`') as $r) {
            $board->floors[(int) $r['room_pos']] = (int) $r['room_floor'];
        }
        foreach ($db->rows('SELECT * FROM `spirit_card`') as $r) {
            $board->spiritLight[(string) $r['spirit_id']] = (int) $r['spirit_light'] === 1;
            $board->spiritTier[(string) $r['spirit_id']] = (int) $r['spirit_tier'];
        }
        foreach ($db->rows("SELECT * FROM `ego_card` WHERE `ego_loc` IN ('OWNED', 'ENH_DECK') OR `ego_owner` IS NOT NULL") as $r) {
            if ($r['ego_loc'] === 'OWNED' || ($r['ego_loc'] === 'PICKED' && $r['ego_owner'] !== null)) {
                $board->egos[(int) $r['ego_owner']][] = (string) $r['ego_id'];
            }
        }
        foreach ($db->rows('SELECT * FROM `objective_card`') as $r) {
            $board->objectives[(int) $r['obj_id']] = [
                'state' => (string) $r['obj_state'],
                'owner' => $r['obj_owner'] === null ? null : (int) $r['obj_owner'],
            ];
        }

        return $board;
    }

    public function def(int $cardId): MemoryCardDefinition
    {
        return MemoryCards::get(sprintf('M%03d', $this->types[$cardId]));
    }

    /** 自己構成済みに番号のカードがあるか */
    public function has(int $player, int $type, ?int $except = null): bool
    {
        foreach (array_keys($this->tableau[$player]) as $id) {
            if ($id !== $except && $this->types[$id] === $type) {
                return true;
            }
        }

        return false;
    }

    public function ego(int $player, string $ego): bool
    {
        return in_array($ego, $this->egos[$player], true);
    }

    /** 自己構成済みの印刷された鍵の本数（万能は WILD） */
    public function keyCounts(int $player): array
    {
        $counts = ['WISDOM' => 0, 'WILL' => 0, 'EMOTION' => 0, 'WILD' => 0];
        foreach (array_keys($this->tableau[$player]) as $id) {
            foreach ($this->def($id)->keys as $key) {
                $counts[$key->value]++;
            }
        }

        return $counts;
    }

    public function tier(int $player): int
    {
        $spirit = $this->players[$player]['spirit'];

        return $spirit === null ? 0 : $this->spiritTier[$spirit];
    }

    public function others(int $player, int $pos): bool
    {
        foreach ($this->players as $p => $data) {
            if ($p !== $player && $data['persona'] === $pos) {
                return true;
            }
        }

        return false;
    }

    /** 手札にあるときの自己構成エネルギー（M098 は自己構成済みの感情鍵 1 本につき -1） */
    public function heldEnergy(int $player, int $cardId): int
    {
        $def = $this->def($cardId);
        $energy = $def->energy;
        if ($this->types[$cardId] === 98) {
            $energy -= $this->keyCounts($player)['EMOTION'];
        }

        return max(0, $energy);
    }

    /** 部屋の想い出カードの裏の錠前の鍵の種類 */
    public function lockAt(int $pos): string
    {
        return match (substr($this->def($this->rooms[$pos])->back->value, -1)) {
            'B' => 'WISDOM',
            'F' => 'WILL',
            'H' => 'EMOTION',
        };
    }
}
