import { SAVE_KINDS, SAVE_STATUS, parseSave, serializeSave } from '../core/run/saveFormat.js';

export const UNREADABLE_RECORD = 'unreadable-record';

function toRecord(kind, data) {
  const { version, data: state } = JSON.parse(serializeSave(kind, data));
  return { version, state };
}

function fromRecord(kind, { version, state }) {
  const { status, data } = parseSave(kind, JSON.stringify({ version, data: state }));
  if (status === SAVE_STATUS.ok) return data;
  throw Object.assign(new Error(`The cloud ${kind} cannot be read by this version`), {
    code: UNREADABLE_RECORD,
  });
}

export function toProgressRecord(collection) {
  const { version, state } = toRecord(SAVE_KINDS.collection, collection);
  const progress = Object.entries(state).filter(([key]) => key !== 'recruited');
  return { version, state: Object.fromEntries(progress) };
}

export function fromProgressRecord({ version, state }, pokemonIds) {
  const recruited = Object.fromEntries(pokemonIds.map((id) => [id, true]));
  return fromRecord(SAVE_KINDS.collection, { version, state: { ...state, recruited } });
}

export const toRunRecord = (data) => toRecord(SAVE_KINDS.run, data);
export const fromRunRecord = (record) => fromRecord(SAVE_KINDS.run, record);
