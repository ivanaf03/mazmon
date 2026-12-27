import Phaser from 'phaser';
import { CONTROLS } from '../ui/kit/formControls.js';
import { DOOR_COMBINATIONS, stepThrough } from './setupOptions.js';

const FIRST = 1;

function pokemonRow(context, { key, label, pokemonIds, allowNone, describe }) {
  const { getSetup, save, openPicker } = context;
  const stepIds = allowNone ? [null, ...pokemonIds] : pokemonIds;
  return {
    control: CONTROLS.select,
    label,
    open: () => openPicker({ key, role: label, pokemonIds, allowNone }),
    change: (step) => save({ [key]: stepThrough(stepIds, getSetup()[key], step) }),
    describe: () => describe(getSetup()[key]),
  };
}

function choiceRow({ getSetup, save, openChoices }, { key, label, ids, optionOf, describe }) {
  return {
    control: CONTROLS.select,
    label,
    open: () =>
      openChoices({
        title: label,
        options: ids.map((id) => ({ value: id, ...optionOf(id, getSetup()) })),
        current: getSetup()[key],
        onPick: (value) => save({ [key]: value }),
      }),
    change: (step) => save({ [key]: stepThrough(ids, getSetup()[key], step) }),
    describe: () => describe(getSetup()),
  };
}

function rangeRow({ getSetup, save }, key, { label, maximum }) {
  return {
    control: CONTROLS.range,
    label,
    minimum: FIRST,
    maximum,
    get: () => getSetup()[key],
    set: (value) => save({ [key]: value }),
    describe: () => String(getSetup()[key]),
  };
}

function toggleRow({ text, getSetup, save }, key, label) {
  return {
    control: CONTROLS.toggle,
    label,
    labels: { on: text.yes, off: text.no },
    isOn: () => getSetup()[key],
    toggle: () => save({ [key]: !getSetup()[key] }),
  };
}

function doorsRow({ text, getSetup, save, doorSides }) {
  const bitOf = (index) => 1 << index;
  return {
    control: CONTROLS.flags,
    label: text.doors,
    flags: doorSides.map((side) => text.doorLetters[side]),
    isOn: (index) => (getSetup().doorMask & bitOf(index)) !== 0,
    toggle: (index) => save({ doorMask: getSetup().doorMask ^ bitOf(index) }),
    change: (step) =>
      save({ doorMask: Phaser.Math.Wrap(getSetup().doorMask + step, 0, DOOR_COMBINATIONS) }),
  };
}

function heldRow(context, { key, label, ids }) {
  const { describe } = context;
  return choiceRow(context, {
    key,
    label,
    ids,
    optionOf: describe.heldItemOption,
    describe: (setup) => describe.heldItem(setup[key]),
  });
}

function pokemonRows(context) {
  const { text, choices, describe, maxLevel } = context;
  const { pokemonIds } = choices;
  return [
    pokemonRow(context, {
      key: 'playerId',
      label: text.player,
      pokemonIds,
      allowNone: false,
      describe: describe.pokemon,
    }),
    rangeRow(context, 'playerLevel', { label: text.playerLevel, maximum: maxLevel }),
    heldRow(context, { key: 'heldItem', label: text.heldItem, ids: choices.heldItemIds }),
    heldRow(context, { key: 'heldBerry', label: text.heldBerry, ids: choices.heldBerryIds }),
    pokemonRow(context, {
      key: 'enemyId',
      label: text.enemy,
      pokemonIds,
      allowNone: false,
      describe: describe.pokemon,
    }),
    rangeRow(context, 'enemyLevel', { label: text.enemyLevel, maximum: maxLevel }),
  ];
}

function roomRows(context) {
  const { text, choices, describe, maxEnemies } = context;
  return [
    rangeRow(context, 'enemyCount', { label: text.count, maximum: maxEnemies }),
    toggleRow(context, 'guardian', text.guardian),
    toggleRow(context, 'livingTerrain', text.livingTerrain),
    toggleRow(context, 'immortal', text.immortal),
    choiceRow(context, {
      key: 'roomId',
      label: text.room,
      ids: choices.roomIds,
      optionOf: describe.roomOption,
      describe: (setup) => describe.roomOption(setup.roomId).label,
    }),
    choiceRow(context, {
      key: 'environmentId',
      label: text.environment,
      ids: choices.environmentIds,
      optionOf: describe.environmentOption,
      describe: (setup) => describe.environmentOption(setup.environmentId, setup).label,
    }),
    doorsRow(context),
  ];
}

function bossRows(context) {
  const { text, choices, describe } = context;
  const bossRow = (key, label) =>
    pokemonRow(context, {
      key,
      label,
      pokemonIds: choices.bossIds,
      allowNone: true,
      describe: describe.boss,
    });
  return [
    bossRow('bossId', text.boss),
    bossRow('partnerId', text.partner),
    rangeRow(context, 'bossFloor', { label: text.bossFloor, maximum: choices.lastFloor }),
    toggleRow(context, 'secondPhase', text.secondPhase),
    toggleRow(context, 'immortalPlayer', text.immortalPlayer),
  ];
}

export function setupRowDefinitions(context) {
  return [...pokemonRows(context), ...roomRows(context), ...bossRows(context)];
}
