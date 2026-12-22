<?php

declare(strict_types=1);

namespace IRevolveTests\Support\SelfPlay;

use Bga\Games\IRevolveThereforeIAm\Data\EgoRepository;
use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Data\PlayerValues;
use Bga\Games\IRevolveThereforeIAm\Data\PublicView;
use IRevolveTests\Support\SeededRandom;

/**
 * 場面の注入: 最初のターンの前に、自己構成済みカード・手札・精神階層・強化自我・トークンを乱数で配る。
 * 乱数の打ち手だけでは踏みにくい効果（常時・起動の修飾、高い階層、強化自我）を踏むためのもの。
 */
final class RichScenario
{
    /** 配ってよい自己構成スコアの上限（始まった時点で勝っていないように） */
    private const MAX_SCORE = 10;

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
