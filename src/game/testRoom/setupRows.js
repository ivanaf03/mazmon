import Phaser from 'phaser';
import { DOOR_COMBINATIONS, stepThrough } from './setupOptions.js';

function pokemonRows(context) {
  const { text, choices, describe, getSetup, save, openPicker } = context;
  const pokemonRow = (key, label) => ({
    label,
    pick: () => openPicker(key, label),
    change: (step) => save({ [key]: stepThrough(choices.pokemonIds, getSetup()[key], step) }),
    describe: () => describe.pokemon(getSetup()[key]),
  });
  return [
    pokemonRow('playerId', text.player),
    levelRow(context, 'playerLevel', text.playerLevel),
    optionRow(context, {
      key: 'heldItem',
      label: text.heldItem,
      options: choices.heldItemIds,
      describeValue: (setup) => describe.heldItem(setup.heldItem),
    }),
    pokemonRow('enemyId', text.enemy),
    levelRow(context, 'enemyLevel', text.enemyLevel),
  ];
}

function levelRow({ getSetup, save, maxLevel }, key, label) {
  return {
    label,
    change: (step) =>
      save({ [key]: Phaser.Math.Wrap(getSetup()[key] - 1 + step, 0, maxLevel) + 1 }),
    describe: () => String(getSetup()[key]),
  };
}

function optionRow({ getSetup, save }, { key, label, options, describeValue }) {
  return {
    label,
    change: (step) => save({ [key]: stepThrough(options, getSetup()[key], step) }),
    describe: () => describeValue(getSetup()),
  };
}

function roomRows(context) {
  const { text, choices, describe, getSetup, save, maxEnemies } = context;
  return [
    {
      label: text.count,
      change: (step) =>
        save({ enemyCount: Phaser.Math.Wrap(getSetup().enemyCount - 1 + step, 0, maxEnemies) + 1 }),
      describe: () => String(getSetup().enemyCount),
    },
    toggleRow(context, 'guardian', text.guardian),
    toggleRow(context, 'livingTerrain', text.livingTerrain),
    toggleRow(context, 'immortal', text.immortal),
    optionRow(context, {
      key: 'roomId',
      label: text.room,
      options: choices.roomIds,
      describeValue: describe.room,
    }),
    optionRow(context, {
      key: 'environmentId',
      label: text.environment,
      options: choices.environmentIds,
      describeValue: describe.environment,
    }),
    {
      label: text.doors,
      change: (step) =>
        save({ doorMask: Phaser.Math.Wrap(getSetup().doorMask + step, 0, DOOR_COMBINATIONS) }),
      describe: () => describe.doors(getSetup()),
    },
  ];
}

function toggleRow({ describe, getSetup, save }, key, label) {
  return {
    label,
    change: () => save({ [key]: !getSetup()[key] }),
    describe: () => describe.flag(getSetup()[key]),
  };
}

function bossRows(context) {
  const { text, choices, describe } = context;
  return [
    optionRow(context, {
      key: 'bossId',
      label: text.boss,
      options: choices.bossIds,
      describeValue: (setup) => describe.boss(setup.bossId),
    }),
    optionRow(context, {
      key: 'partnerId',
      label: text.partner,
      options: choices.bossIds,
      describeValue: (setup) => describe.boss(setup.partnerId),
    }),
    optionRow(context, {
      key: 'bossFloor',
      label: text.bossFloor,
      options: choices.floorIds,
      describeValue: (setup) => String(setup.bossFloor),
    }),
    toggleRow(context, 'secondPhase', text.secondPhase),
    toggleRow(context, 'immortalPlayer', text.immortalPlayer),
  ];
}

export function setupRowDefinitions(context) {
  return [...pokemonRows(context), ...roomRows(context), ...bossRows(context)];
}
