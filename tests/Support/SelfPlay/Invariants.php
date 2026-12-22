<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Data\MemoryCard;
use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Data\PublicView;
use Bga\Games\IRevolveThereforeIAm\Data\RoomRepository;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;

/**
 * 各ステップの検査。破れたら {@see Violation}。
 */
final class Invariants
{
    private const AVAILABILITY_KEYS = [
        'canMove', 'possible', 'composable', 'canCompose', 'canAnalyze', 'canPhaseCompose', 'canComposeToken', 'canAnalysisToken',
    ];

    /** @var array<int, int> card_id → card_type（セットアップ時） */
    private array $cards = [];

    /** @var array<int, true> 一度でも全員が表を見たカード */
    private array $seen = [];

    public function __construct(private readonly SelfPlayEnv $env)
    {
    }

    public function remember(SelfPlayGame $game): void
    {
        foreach ($this->env->db->rows('SELECT `card_id`, `card_type` FROM `memory_card`') as $row) {
            $this->cards[(int) $row['card_id']] = (int) $row['card_type'];
        }
        $this->check(count($this->cards) === 144, 'cards.count', 'setup has ' . count($this->cards) . ' cards');
        $this->markPublic($game);
    }

    public function beforeState(SelfPlayGame $game, int $id): void
    {
        if ($id === StateId::TURN_START || $id === StateId::CLEANUP) {
            $this->check($game->irEffectStack()->count() === 0, 'stack.notEmpty', "stack is not empty entering state $id");
        }
        if ($id === StateId::CLEANUP) {
            foreach ($this->env->seats as $seat) {
                $n = $game->irMemoryCards()->count(MemoryLocation::Hand, $seat);
                $this->check($n <= 8, 'hand.limit', "P$seat has $n cards entering cleanup");
            }
        }
    }

    public function afterState(SelfPlayGame $game, int $id, int $next): void
    {
        if ($id !== StateId::CLEANUP) {
            return;
        }
        $deckOut = $game->irGlobals()->deckOut();
        $memory = $game->irMemoryCards();
        if ($deckOut === []) {
            for ($pos = 1; $pos <= 12; $pos++) {
                $this->check(
                    $memory->count(MemoryLocation::Room, $pos) === 1,
                    'cleanup.rooms',
                    "room $pos has " . $memory->count(MemoryLocation::Room, $pos) . ' cards after cleanup',
                );
            }
            $open = $memory->inLocAnyArg(MemoryLocation::Open);
            $this->check(count($open) === 6, 'cleanup.open', count($open) . ' open cards after cleanup');
            foreach ($open as $card) {
                $this->check(PublicView::definition($card->type)->level === 1, 'cleanup.openLevel', 'level 2 card in the open cards');
            }
        }
        foreach ($memory->inLocAnyArg(MemoryLocation::Tableau) as $card) {
            $this->check(!$card->tapped, 'cleanup.tapped', "card {$card->id} of P{$card->locationArg} stays tapped");
        }
        foreach ($this->env->seats as $seat) {
            $this->check($game->irPlayerValues()->wildUsed($seat) === 0, 'cleanup.wild', "P$seat keeps used Omni-Move keys");
        }
    }

    /** public の args に、手札から分かる値（行えるかどうか）が無いこと。 */
    private function hidesAvailability(array $args): void
    {
        foreach ($args as $key => $value) {
            $this->check(
                !in_array($key, self::AVAILABILITY_KEYS, true),
                'leak.availability',
                "state args have public '$key'",
            );
            if (is_array($value)) {
                $this->hidesAvailability($value);
            }
        }
    }

    public function afterRequest(SelfPlayGame $game, int $stateId, array $args, bool $ended): void
    {
        $this->markPublic($game);
        $this->board($game);
        $hidden = [];
        foreach ([...$this->env->seats, 999] as $viewer) {
            $hidden[$viewer] = $this->hidden($game, $viewer);
            $data = $game->irPublicView()->allDatas($viewer);
            $data = json_decode(json_encode($data, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
            unset($data['catalog']);
            // 想起の記録は公開した時点の情報（カードはその後、手番の人の手札に入る）
            unset($data['turn']['recall']);
            $this->scan($data, $hidden[$viewer], 'leak.allDatas', "allDatas($viewer)");
            $public = $args;
            unset($public['_private']);
            $this->hidesAvailability($public);
            $private = $args['_private'][$viewer] ?? [];
            $this->scan([$public, $private], $hidden[$viewer], 'leak.args', "args of state $stateId for $viewer");
        }
        $this->notices($hidden);

        $globals = $game->irGlobals();
        if (!$ended && $globals->endReason() === null) {
            foreach ($game->irPublicView()->results($this->env->seats) as $row) {
                $this->check(
                    $row['total'] < 20 && $row['tier'] < 5,
                    'win.missed',
                    "state $stateId: P{$row['player_id']} has score {$row['total']} tier {$row['tier']} but the game goes on",
                );
            }
        }
        if (!$ended) {
            $turn = $globals->turnPlayer();
            $head = $game->irEffectStack()->peek();
            $turnOnly = [StateId::MOVE, StateId::FLOOR_ACTION_CHOOSE, StateId::CONSTRUCT, StateId::TURN_END];
            if (in_array($stateId, $turnOnly, true)) {
                $this->check($this->env->activePlayer === $turn, 'activePlayer', "state $stateId: active player is not the turn player");
            }
            if (in_array($stateId, [StateId::EFFECT_CHOICE, StateId::COMPOSE, StateId::ANALYSIS], true)) {
                $owner = $head?->choice['owner'] ?? $head?->owner;
                $this->check($this->env->activePlayer === $owner, 'activePlayer', "state $stateId: active player is not the chooser");
            }
        }
    }

    public function gameEnd(SelfPlayGame $game): void
    {
        $globals = $game->irGlobals();
        $reason = $globals->endReason();
        $winner = $globals->winnerId();
        $results = [];
        foreach ($game->irPublicView()->results($this->env->seats) as $row) {
            $results[$row['player_id']] = $row;
        }
        $deckOut = $globals->deckOut();
        $summary = "reason $reason winner " . var_export($winner, true) . ' ' . json_encode(array_values($results));
        match ($reason) {
            'DECK_OUT' => $this->check($winner === null && $deckOut !== [], 'end.deckOut', $summary),
            'FRAGMENTS' => $this->check($winner !== null && $results[$winner]['total'] >= 20, 'end.fragments', $summary),
            'APEX_OF_PSYCHE' => $this->check($winner !== null && $results[$winner]['tier'] === 5, 'end.apex', $summary),
            'INSTANT_MEMORY' => $this->check(
                $winner === $globals->turnPlayer() && count($globals->turnContext()->enteredRooms) >= 12,
                'end.instant',
                $summary,
            ),
            default => $this->check(false, 'end.reason', $summary),
        };
        if ($reason === 'DECK_OUT') {
            $empty = array_filter($deckOut, fn (int $level): bool => $game->irMemoryCards()->count(MemoryLocation::deck($level)) === 0);
            $this->check(count($empty) === count($deckOut), 'end.deckOutNotEmpty', "$summary: deck is not empty");
        }
        // playerScore は終局のリクエストのインスタンス（= $game）に書かれる
        $scores = $game->bga->playerScore->values;
        foreach ($this->env->seats as $seat) {
            $this->check(($scores[$seat] ?? null) === ($seat === $winner ? 1 : 0), 'end.score', "$summary scores " . json_encode($scores));
        }
    }

    private function board(SelfPlayGame $game): void
    {
        $rows = $this->env->db->rows('SELECT * FROM `memory_card`');
        $this->check(count($rows) === 144, 'cards.count', count($rows) . ' cards');
        $all = array_map(MemoryCard::fromRow(...), $rows);
        $tableau = [];
        $names = [];
        $places = [];
        foreach ($all as $card) {
            $this->check(($this->cards[$card->id] ?? null) === $card->type, 'cards.type', "card {$card->id} changed its type");
            $level = PublicView::definition($card->type)->level;
            if ($card->location === MemoryLocation::Tableau) {
                $tableau[$card->id] = true;
                $key = "{$card->locationArg}:{$card->type}";
                $this->check(!isset($names[$key]), 'tableau.sameName', "same name twice: $key");
                $names[$key] = true;
            }
            if ($card->location === MemoryLocation::Room) {
                $this->check($card->locationArg >= 1 && $card->locationArg <= 12, 'room.pos', "room {$card->locationArg}");
                $this->check(!isset($places["R{$card->locationArg}"]), 'room.two', "two cards in room {$card->locationArg}");
                $places["R{$card->locationArg}"] = true;
                $this->check(
                    RoomRepository::levelOfPosition($card->locationArg) === $level,
                    'room.level',
                    "level $level card in room {$card->locationArg}",
                );
            }
            if ($card->location === MemoryLocation::Open) {
                $this->check(!isset($places["O{$card->locationArg}"]), 'open.two', "two cards in open slot {$card->locationArg}");
                $places["O{$card->locationArg}"] = true;
                $this->check($level === 1 && $card->locationArg < 6, 'open.level', "open slot {$card->locationArg} level $level");
            }
            if (in_array($card->location, [MemoryLocation::Hand, MemoryLocation::Tableau], true)) {
                $this->check(in_array($card->locationArg, $this->env->seats, true), 'card.owner', "card {$card->id} has no owner");
            }
            if (in_array($card->location, [MemoryLocation::Deck1, MemoryLocation::Discard1], true)) {
                $this->check($level === 1, 'pile.level', "level $level card in {$card->location->value}");
            }
            if (in_array($card->location, [MemoryLocation::Deck2, MemoryLocation::Discard2], true)) {
                $this->check($level === 2, 'pile.level', "level $level card in {$card->location->value}");
            }
        }
        foreach ($all as $card) {
            if ($card->location === MemoryLocation::UnderCard) {
                $this->check(isset($tableau[$card->locationArg]), 'under.orphan', "card {$card->id} is under a card that left");
            }
        }
        foreach ($this->env->db->rows('SELECT * FROM `player`') as $row) {
            foreach (['player_light', 'player_wild_up', 'player_wild_used', 'player_compose_tok', 'player_analysis_tok'] as $column) {
                $this->check((int) $row[$column] >= 0, 'tokens.negative', "$column of {$row['player_id']}");
            }
        }
        $claims = array_count_values(array_map(
            static fn (array $o): string => (string) $o['obj_claim_turn'],
            $this->env->db->rows('SELECT * FROM `objective_card` WHERE `obj_claim_turn` IS NOT NULL'),
        ));
        $this->check($claims === [] || max($claims) === 1, 'objective.twice', 'two goals claimed in one turn');
    }

    private function markPublic(SelfPlayGame $game): void
    {
        $rows = $this->env->db->rows(
            "SELECT `card_id` FROM `memory_card` WHERE `card_loc` IN ('OPEN','DISC1','DISC2','TABLEAU','UNDER_FLOOR')"
            . " OR (`card_loc` = 'ROOM' AND `card_face_up` = 1)",
        );
        foreach ($rows as $row) {
            $this->seen[(int) $row['card_id']] = true;
        }
    }

    /**
     * 閲覧者から見えてはいけないカード（card_id の集合）。
     *
     * @return array<int, true>
     */
    private function hidden(SelfPlayGame $game, int $viewer): array
    {
        $own = [];
        foreach ($this->env->db->rows("SELECT * FROM `memory_card` WHERE `card_loc` = 'TABLEAU'") as $row) {
            $own[(int) $row['card_id']] = (int) $row['card_loc_arg'];
        }
        $hidden = [];
        foreach ($this->env->db->rows('SELECT * FROM `memory_card`') as $row) {
            $id = (int) $row['card_id'];
            $arg = (int) $row['card_loc_arg'];
            $isHidden = match ($row['card_loc']) {
                'HAND' => $arg !== $viewer,
                'UNDER_CARD' => ($own[$arg] ?? null) !== $viewer,
                'ROOM' => (int) $row['card_face_up'] === 0,
                'DECK1', 'DECK2', 'OUT' => true,
                default => false,
            };
            if ($isHidden) {
                $hidden[$id] = true;
            }
        }

        return $hidden;
    }

    /**
     * @param array<int, true> $hidden
     */
    private function scan(array $data, array $hidden, string $check, string $where): void
    {
        $id = $data['id'] ?? $data['card_id'] ?? null;
        $type = $data['type'] ?? $data['card_type'] ?? null;
        if (is_int($id) && (is_int($type) || is_string($type)) && isset($hidden[$id])) {
            $this->check(false, $check, "$where shows the type of hidden card $id: " . json_encode($data));
        }
        foreach ($data as $value) {
            if (is_array($value)) {
                $this->scan($value, $hidden, $check, $where);
            }
        }
    }

    /**
     * 通知: 全員宛ての公開部分と、本人宛て（`_private`・個別通知）。
     *
     * @param array<int, array<int, true>> $hidden
     */
    private function notices(array $hidden): void
    {
        foreach ($this->env->notices as $notice) {
            $type = $notice['type'];
            $args = $notice['args'];
            if ($notice['to'] !== null) {
                $this->scan($args, $hidden[$notice['to']], 'leak.notice', "$type to {$notice['to']}");
                continue;
            }
            $private = $args['_private'] ?? [];
            unset($args['_private']);
            // 想起・獲得・交換は、その時点で表を見せるのがルール
            if (!in_array($type, ['recallStarted', 'roomCardAcquired', 'cardsExchanged'], true)) {
                foreach ([999] as $viewer) {
                    $this->scan($args, array_diff_key($hidden[$viewer], $this->seen), 'leak.notice', "public $type");
                }
            }
            foreach ($private as $playerId => $mine) {
                // 手札から部屋に裏向きで置いたカードは、置いた本人には分かっている
                if ($type === 'roomCardSwappedWithHand') {
                    continue;
                }
                // 同じリクエストのうちに移ったカードがあるので、他人の手札に一度も公開されずにある場合だけを違反にする
                $this->scan($mine, array_diff_key($hidden[$playerId], $this->seen), 'leak.private', "_private of $type for $playerId");
            }
        }
    }

    private function check(bool $ok, string $name, string $message): void
    {
        if (!$ok) {
            throw new Violation($name, $message);
        }
    }
}
