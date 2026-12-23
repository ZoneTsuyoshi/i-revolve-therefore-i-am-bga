<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Data\EgoRepository;
use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Data\ObjectiveRepository;
use Bga\Games\IRevolveThereforeIAm\Data\PlayerValues;
use Bga\Games\IRevolveThereforeIAm\Data\PublicView;
use IRevolveTests\Support\SeededRandom;

/**
 * 場面の注入: 最初のターンの前に、自己構成済みカード・手札・精神階層・強化自我・トークンを乱数で配る。
 * 乱数の打ち手だけでは踏みにくい効果（常時・起動の修飾、高い階層、強化自我）を踏むためのもの。
 * {@see applyRare} は、それでもまれな札をまとめて配る。
 */
final class RichScenario
{
    /** 配ってよい自己構成スコアの上限（始まった時点で勝っていないように） */
    private const MAX_SCORE = 10;

    /** rare: 始めの自己構成スコアの上限（低くして、ゲームを長く続かせる） */
    private const RARE_MAX_SCORE = 7;

    /** rare: 始めから自己構成済みに配るまれな札（起動・常時） */
    private const RARE_TABLEAU = [85, 87, 86, 60, 85, 87, 94, 95];

    /** rare: 手札に配るまれな札（自己構成したときに働く） */
    private const RARE_HAND = [88, 89, 90, 97, 98, 99];

    /**
     * まれな規則を厚く通す場面: rich に加えて、まれな札を全員に 2 枚ずつ自己構成済みと手札へ配り、
     * 支払える手札・心光・自己構成トークンを足し、O002 を公開する。
     */
    public static function applyRare(SelfPlayDriver $driver): void
    {
        $random = new SeededRandom($driver->seed * 37 + 11);
        $game = $driver->game();
        $memory = $game->irMemoryCards();
        $players = $game->irPlayerValues();
        // 出にくい順に先に自己構成する（98・97 は 1 枚だけで重い）
        $driver->prefer([98, 97, 90, 88, 99, 89]);
        $queues = ['tableau' => self::RARE_TABLEAU, 'hand' => self::RARE_HAND];
        foreach ($queues as &$queue) {
            for ($i = count($queue) - 1; $i > 0; $i--) {
                $j = $random(0, $i);
                [$queue[$i], $queue[$j]] = [$queue[$j], $queue[$i]];
            }
        }
        unset($queue);
        // M098 は 1 枚だけで支払いも重いので、毎局、最初の席へ配る
        $queues['hand'] = [98, ...array_values(array_diff($queues['hand'], [98]))];
        // 山札にある 1 枚を指定の種類から取る（場や部屋に出ていたら配らない）
        $take = static function (int $type) use ($memory): ?int {
            foreach ($memory->peekDeck(PublicView::definition($type)->level, 200) as $id) {
                if ($memory->find($id)?->type === $type) {
                    return $id;
                }
            }

            return null;
        };
        $emotion = static fn (int $id): int => count(array_filter(
            PublicView::definition($memory->find($id)->type ?? 0)->keys,
            static fn ($key): bool => $key->value === 'EMOTION',
        ));
        foreach ($driver->env->seats as $seat) {
            $score = 0;
            $mine = [];
            foreach (['tableau', 'hand'] as $zone) {
                for ($i = 0; $i < 2; $i++) {
                    $type = array_shift($queues[$zone]);
                    $queues[$zone][] = $type;
                    $id = $take($type);
                    // 同じ人に同じ札を 2 枚は自己構成できない
                    if ($id === null || ($zone === 'tableau' && in_array($type, array_column(array_map($memory->find(...), $mine), 'type'), true))) {
                        continue;
                    }
                    $memory->move($id, MemoryLocation::Hand, $seat);
                    if ($zone === 'tableau') {
                        $mine[] = $id;
                        $memory->compose($id, $seat);
                        $score += PublicView::definition($type)->score;
                    }
                }
            }
            // 鍵の本数を数える札のために、点数の上限まで自己構成済みを足す
            $types = [];
            $fillers = $memory->peekDeck(1, 12);
            $held = array_map(static fn ($card): int => $card->type, $memory->inLoc(MemoryLocation::Hand, $seat));
            if (in_array(98, $held, true)) {
                // M098 の持ち主には感情鍵の札から配る（構成エネルギーが下がる）
                usort($fillers, static fn (int $a, int $b): int => $emotion($b) <=> $emotion($a));
            }
            foreach ($fillers as $id) {
                $type = $memory->find($id)?->type ?? throw new \LogicException('no card');
                $points = PublicView::definition($type)->score;
                if (!isset($types[$type]) && $score + $points <= self::RARE_MAX_SCORE) {
                    $types[$type] = true;
                    $score += $points;
                    $memory->move($id, MemoryLocation::Hand, $seat);
                    $memory->compose($id, $seat);
                }
            }
            // 手札は上限の 8 枚を超えない（まれな札 2 + 5）
            $memory->drawFromDeck(1, 3, MemoryLocation::Hand, $seat);
            $memory->drawFromDeck(2, 2, MemoryLocation::Hand, $seat);
            $players->addToken($seat, PlayerValues::COLUMN_LIGHT, $random(8, 10));
            $players->addToken($seat, PlayerValues::COLUMN_WILD_UP, $random(1, 3));
            $players->addToken($seat, PlayerValues::COLUMN_COMPOSE, 2);
            $players->addToken($seat, PlayerValues::COLUMN_ANALYSIS, $random(1, 2));
        }
        // O002 が公開されていなければ、公開の 1 枚と入れ替える
        $objectives = array_column($game->irObjectives()->all(), null, 'id');
        if ($objectives[2]['state'] !== ObjectiveRepository::OPEN) {
            $open = array_values(array_filter($objectives, static fn (array $o): bool => $o['state'] === ObjectiveRepository::OPEN))[0];
            $driver->env->db->execute("UPDATE `objective_card` SET `obj_state` = 'OUT', `obj_slot` = NULL WHERE `obj_id` = {$open['id']}");
            $driver->env->db->execute("UPDATE `objective_card` SET `obj_state` = 'OPEN', `obj_slot` = {$open['slot']} WHERE `obj_id` = 2");
        }
    }

    public static function apply(SelfPlayDriver $driver): void
    {
        $random = new SeededRandom($driver->seed * 31 + 5);
        $game = $driver->game();
        $memory = $game->irMemoryCards();
        $players = $game->irPlayerValues();
        $spirits = $game->irSpirits();
        $egos = $game->irEgos();
        foreach ($driver->env->seats as $seat) {
            $want = $random(2, 8);
            $score = 0;
            $types = [];
            for ($i = 0; $i < $want; $i++) {
                $level = $random(0, 3) === 0 ? 2 : 1;
                $deck = $memory->peekDeck($level, 100);
                if (count($deck) < 30) {
                    break;
                }
                $card = $memory->find($deck[$random(0, count($deck) - 1)]) ?? throw new \LogicException('no card');
                $points = PublicView::definition($card->type)->score;
                if (isset($types[$card->type]) || $score + $points > self::MAX_SCORE) {
                    continue;
                }
                $types[$card->type] = true;
                $score += $points;
                $memory->move($card->id, MemoryLocation::Hand, $seat);
                $memory->compose($card->id, $seat);
            }
            $memory->drawFromDeck(1, $random(0, 3), MemoryLocation::Hand, $seat);
            $memory->drawFromDeck(2, $random(0, 1), MemoryLocation::Hand, $seat);

            $tier = $random(0, 4);
            for ($t = 1; $t <= $tier; $t++) {
                $cards = array_values(array_filter($spirits->all(), static fn (array $c): bool => $c['tier'] === $t));
                $id = $cards[$random(0, count($cards) - 1)]['id'];
                $spirits->advance($seat, $id);
                $spirits->takeLight($id);
            }
            $deck = $egos->inLoc(EgoRepository::ENH_DECK);
            if ($tier >= 3 && $deck !== []) {
                $egos->obtainEnhancement($deck[$random(0, count($deck) - 1)]['id'], $seat);
            }
            $players->addToken($seat, PlayerValues::COLUMN_LIGHT, $random(0, 6));
            $players->addToken($seat, PlayerValues::COLUMN_WILD_UP, $random(0, 3));
            $players->addToken($seat, PlayerValues::COLUMN_COMPOSE, $random(0, 2));
            $players->addToken($seat, PlayerValues::COLUMN_ANALYSIS, $random(0, 2));
        }
    }
}
