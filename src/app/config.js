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
import { uploadTexturesOnce } from '../game/assets/textureUpload.js';
import { STAGINGS } from '../game/boss/cinematic/stagings.js';
import { createFloorPlanner } from '../game/run/floorPlanner.js';
import { Account } from '../game/scenes/Account.js';
import { Bag } from '../game/scenes/Bag.js';
import { BossCinematic } from '../game/scenes/BossCinematic.js';
import { Boot } from '../game/scenes/Boot.js';
import { CapsuleMachine } from '../game/scenes/CapsuleMachine.js';
import { ChoiceMenu } from '../game/scenes/ChoiceMenu.js';
import { Controls } from '../game/scenes/Controls.js';
import { Credits } from '../game/scenes/Credits.js';
import { Dungeon } from '../game/scenes/Dungeon.js';
import { Evolution } from '../game/scenes/Evolution.js';
import { FloorIntro } from '../game/scenes/FloorIntro.js';
import { GameOver } from '../game/scenes/GameOver.js';
import { Hud } from '../game/scenes/Hud.js';
import { Menu } from '../game/scenes/Menu.js';
import { Pause } from '../game/scenes/Pause.js';
import { RecruitCard } from '../game/scenes/RecruitCard.js';
import { Nickname } from '../game/scenes/Nickname.js';
import { PokemonPicker } from '../game/scenes/PokemonPicker.js';
import { Ranking } from '../game/scenes/Ranking.js';
import { RestCinematic } from '../game/scenes/RestCinematic.js';
import { Settings } from '../game/scenes/Settings.js';
import { Stats } from '../game/scenes/Stats.js';
import { TeamSelect } from '../game/scenes/TeamSelect.js';
import { TestSetup } from '../game/scenes/TestSetup.js';
import { Trade } from '../game/scenes/Trade.js';
import { Wiki } from '../game/scenes/Wiki.js';
import { WikiBiomes } from '../game/scenes/WikiBiomes.js';
import { WikiBosses } from '../game/scenes/WikiBosses.js';
import { WikiEvolution } from '../game/scenes/WikiEvolution.js';
import { WikiItems } from '../game/scenes/WikiItems.js';
import { WikiLegends } from '../game/scenes/WikiLegends.js';
import { WikiMoves } from '../game/scenes/WikiMoves.js';
import { WikiStones } from '../game/scenes/WikiStones.js';
import { WikiTypes } from '../game/scenes/WikiTypes.js';
import { installCursor } from '../game/ui/cursor.js';
import { createLiveText } from '../game/ui/keyText.js';
import { installSceneTransitions } from '../game/ui/sceneTransition.js';
import { COLORS } from '../game/ui/theme.js';
import { installViewport } from '../game/ui/viewport.js';
import { assertCapsuleEffectsListed, assertSoundsListed, registerServices } from './services.js';

const CONTAINER_ID = 'game';
const SEED_PARAMETER = 'seed';
const MS_PER_SECOND = 1000;
const LIST_SEPARATOR = '; ';

function seedFromAddress() {
  return parseSeed(new URLSearchParams(window.location.search).get(SEED_PARAMETER));
}

function bossPatternEffects() {
  return pokedex
    .allBossPatterns()
    .flatMap(({ type, patterns }) =>
      patterns.map((pattern) => ({ id: `boss ${type} ${pattern.id}`, effects: pattern.effects })),
    );
}

function assertMastersTrained() {
  const hosts = balance.specialRooms.hosts.dojo;
  const trained = pokedex.allMasters().map(({ pokemonId }) => pokemonId);
  const unmatched = [
    ...hosts.filter((id) => !trained.includes(id)),
    ...trained.filter((id) => !hosts.includes(id)),
  ];
  if (unmatched.length > 0)
    throw new Error(`Dojo masters without file or host entry: ${unmatched.join(', ')}`);
}

function masterStrikes() {
  return pokedex.allMasters().flatMap(({ strikes }) => strikes.map(({ attack }) => attack));
}

function assertEffectsHandled() {
  const unhandled = findUnhandledEffects([
    ...pokedex.allAttacks(),
    ...masterStrikes(),
    ...bossPatternEffects(),
  ]);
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

function assertHeldEffectsDescribed() {
  const ids = [...pokedex.allHeldItems(), ...pokedex.allBerries()].flatMap(({ effects }) =>
    effects.map(({ id }) => id),
  );
  const missing = [...new Set(ids)].filter((id) => !text.heldEffects[id]);
  if (missing.length > 0) throw new Error(`text.js heldEffects: missing ${missing.join(', ')}`);
}

function assertFloorNewsDescribed() {
  const keys = pokedex.allFloors().flatMap((floor) => floor.news);
  const missing = [...new Set(keys)].filter((key) => !text.floorIntro.news[key]);
  if (missing.length > 0) throw new Error(`text.js floorIntro.news: missing ${missing.join(', ')}`);
}

function assertLegendsStaged() {
  const ids = pokedex.allLegends().flatMap(({ scenes }) => scenes.map(({ staging }) => staging));
  const missing = [...new Set(ids)].filter((id) => !STAGINGS[id]);
  if (missing.length > 0) throw new Error(`Legends without staging: ${missing.join(', ')}`);
}

function assertBossPatternsFair() {
  const slowestSpeed = slowestSpeedOf(balance.formulas, balance.boss.slowestSpeedRating);
  const limits = {
    hurtRadius: balance.actor.hurtRadius,
    slowestSpeed,
    reach: (ms) => (slowestSpeed * ms) / MS_PER_SECOND,
  };
  const typeWaves = pokedex
    .allBosses()
    .filter((boss) => boss.typeCycle)
    .map(({ pokemonId, typeCycle }) => ({ type: `boss ${pokemonId}`, patterns: [typeCycle.wave] }));
  const unfair = findUnfairPatterns([...pokedex.allBossPatterns(), ...typeWaves], limits);
  if (unfair.length > 0) throw new Error(`Unfair boss patterns: ${unfair.join(LIST_SEPARATOR)}`);
}

export function createGameConfig() {
  assertMastersTrained();
  assertEffectsHandled();
  assertTraitsDescribed();
  assertBossPatternsFair();
  assertHeldEffectsDescribed();
  assertFloorNewsDescribed();
  assertLegendsStaged();
  assertSoundsListed();
  assertCapsuleEffectsListed();
  return {
    type: Phaser.AUTO,
    parent: CONTAINER_ID,
    backgroundColor: COLORS.background,
    pixelArt: true,
    disableContextMenu: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
    },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 } },
    },
    scene: [
      Boot,
      Menu,
      Wiki,
      WikiLegends,
      Stats,
      CapsuleMachine,
      WikiTypes,
      WikiMoves,
      WikiBiomes,
      WikiBosses,
      WikiItems,
      WikiStones,
      WikiEvolution,
      TeamSelect,
      FloorIntro,
      Dungeon,
      Hud,
      BossCinematic,
      RestCinematic,
      RecruitCard,
      GameOver,
      Credits,
      Pause,
      Bag,
      Trade,
      Evolution,
      Settings,
      Controls,
      Account,
      Ranking,
      Nickname,
      TestSetup,
      PokemonPicker,
      ChoiceMenu,
    ],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('balance', balance);
        game.registry.set('pokedex', pokedex);
        game.registry.set('roomLayout', roomLayout);
        game.registry.set('text', createLiveText(text));
        registerServices(game);
        game.registry.set(
          'floorPlanner',
          createFloorPlanner({ pokedex, balance, layout: roomLayout }),
        );
        game.registry.set('seedOverride', seedFromAddress());
      },
      postBoot: (game) => {
        uploadTexturesOnce(game);
        installViewport(game);
        installCursor(game);
        installSceneTransitions(game);
      },
    },
  };
}
