import Phaser from 'phaser';
import { balance } from '../content/balance.js';
import { pokedex } from '../content/registry.js';
import { roomLayout } from '../content/roomLayout.js';
import { text } from '../content/text.js';
import { slowestSpeedOf } from '../core/combat/boss/bossStats.js';
import { findUnfairPatterns } from '../core/combat/boss/formations/index.js';
import { findUnhandledEffects } from '../core/combat/effects/handlers.js';
import { parseSeed } from '../core/random/seed.js';
import { attackTraits } from '../core/wiki/attackTraits.js';
import { createFloorPlanner } from '../game/run/floorPlanner.js';
import { Boot } from '../game/scenes/Boot.js';
import { Credits } from '../game/scenes/Credits.js';
import { Dungeon } from '../game/scenes/Dungeon.js';
import { GameOver } from '../game/scenes/GameOver.js';
import { Hud } from '../game/scenes/Hud.js';
import { Menu } from '../game/scenes/Menu.js';
import { Pause } from '../game/scenes/Pause.js';
import { RecruitCard } from '../game/scenes/RecruitCard.js';
import { Settings } from '../game/scenes/Settings.js';
import { TeamSelect } from '../game/scenes/TeamSelect.js';
import { TestSetup } from '../game/scenes/TestSetup.js';
import { Wiki } from '../game/scenes/Wiki.js';
import { WikiBiomes } from '../game/scenes/WikiBiomes.js';
import { WikiBosses } from '../game/scenes/WikiBosses.js';
import { WikiMoves } from '../game/scenes/WikiMoves.js';
import { WikiTypes } from '../game/scenes/WikiTypes.js';
import { assertSoundsListed, registerServices } from './services.js';

const GAME_WIDTH = 480;
const GAME_HEIGHT = 270;
const CONTAINER_ID = 'game';
const DEV_TOOLS = import.meta.env.DEV;
const SEED_PARAMETER = 'seed';
const MS_PER_SECOND = 1000;
const LIST_SEPARATOR = '; ';

function seedFromAddress() {
  return parseSeed(new URLSearchParams(window.location.search).get(SEED_PARAMETER));
}

function bossPatternEffects() {
  return pokedex
    .allBossPatterns()
    .map((pattern) => ({ id: `boss ${pattern.type}`, effects: pattern.effects }));
}

function assertEffectsHandled() {
  const unhandled = findUnhandledEffects([...pokedex.allAttacks(), ...bossPatternEffects()]);
  if (unhandled.length > 0) throw new Error(`Effects without handler: ${unhandled.join(', ')}`);
}

function assertTraitsDescribed() {
  const traitIds = pokedex
    .allAttacks()
    .flatMap((attack) => attackTraits(attack).map((trait) => trait.id));
  const undescribed = [...new Set(traitIds)].filter((id) => !text.wiki.moves.traits[id]);
  if (undescribed.length > 0)
    throw new Error(`text.js wiki.moves.traits: missing ${undescribed.join(', ')}`);
}

function assertBossPatternsFair() {
  const slowestSpeed = slowestSpeedOf(balance.formulas, balance.boss.slowestSpeedRating);
  const limits = {
    hurtRadius: balance.actor.hurtRadius,
    slowestSpeed,
    reach: (ms) => (slowestSpeed * ms) / MS_PER_SECOND,
  };
  const unfair = findUnfairPatterns(pokedex.allBossPatterns(), limits);
  if (unfair.length > 0) throw new Error(`Unfair boss patterns: ${unfair.join(LIST_SEPARATOR)}`);
}

export function createGameConfig() {
  assertEffectsHandled();
  assertTraitsDescribed();
  assertBossPatternsFair();
  assertSoundsListed();
  return {
    type: Phaser.AUTO,
    parent: CONTAINER_ID,
    backgroundColor: '#000000',
    pixelArt: true,
    disableContextMenu: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      min: { width: GAME_WIDTH, height: GAME_HEIGHT },
      snap: { width: GAME_WIDTH, height: GAME_HEIGHT },
    },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 } },
    },
    scene: [
      Boot,
      Menu,
      Wiki,
      WikiTypes,
      WikiMoves,
      WikiBiomes,
      WikiBosses,
      TeamSelect,
      Dungeon,
      Hud,
      RecruitCard,
      GameOver,
      Credits,
      Pause,
      Settings,
      ...(DEV_TOOLS ? [TestSetup] : []),
    ],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('balance', balance);
        game.registry.set('pokedex', pokedex);
        game.registry.set('roomLayout', roomLayout);
        game.registry.set('text', text);
        game.registry.set('devTools', DEV_TOOLS);
        registerServices(game);
        game.registry.set(
          'floorPlanner',
          createFloorPlanner({ pokedex, balance, layout: roomLayout }),
        );
        game.registry.set('seedOverride', seedFromAddress());
      },
    },
  };
}
