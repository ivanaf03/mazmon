import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const START_MARKER = '<!-- pokemon-sprites:start -->';
const END_MARKER = '<!-- pokemon-sprites:end -->';
const AUTHOR_COLUMN = 1;

export function parseCreditNames(text) {
  const rows = text
    .split('\n')
    .slice(1)
    .map((line) => line.split('\t'));
  const names = new Map();
  for (const [name, discord, contact] of rows) {
    if (!name) continue;
    const author = { name: name.trim(), contact: (contact ?? '').trim() };
    names.set(name.trim(), author);
    if (discord) names.set(discord.trim(), author);
  }
  return names;
}

export function authorKeys(creditsText) {
  const keys = creditsText
    .split('\n')
    .map((line) => line.split('\t')[AUTHOR_COLUMN]?.trim())
    .filter(Boolean);
  return [...new Set(keys)];
}

function readAuthors(path) {
  return existsSync(path) ? authorKeys(readFileSync(path, 'utf8')) : [];
}

export function readCreditEntry({ number, name, assetFolder, repaintedFrom }) {
  return {
    number,
    name,
    repaintedFrom,
    spriteAuthors: readAuthors(join(assetFolder, 'credits.txt')),
    portraitAuthors: readAuthors(join(assetFolder, 'portrait-credits.txt')),
  };
}

function describeAuthor(key, names) {
  const author = names.get(key);
  if (!author) return key;
  if (author.contact.startsWith('http')) return `[${author.name}](${author.contact})`;
  return author.name;
}

function renderRow(entry, names) {
  const sprite = entry.spriteAuthors.map((key) => describeAuthor(key, names)).join(', ');
  const portrait = entry.portraitAuthors.map((key) => describeAuthor(key, names)).join(', ');
  const change = entry.repaintedFrom ? ` (repainted from ${entry.repaintedFrom})` : '';
  return `| ${entry.number} | ${entry.name} | ${sprite || '-'}${change} | ${portrait || '-'} |`;
}

export function renderSpriteCredits(entries, names) {
  const header = ['| # | Pokémon | Sprite | Portrait |', '| --- | --- | --- | --- |'];
  const rows = entries.map((entry) => renderRow(entry, names));
  return [START_MARKER, ...header, ...rows, END_MARKER].join('\n');
}

export function replaceSpriteCredits(document, section) {
  const start = document.indexOf(START_MARKER);
  const end = document.indexOf(END_MARKER);
  if (start === -1 || end === -1) return `${document.trimEnd()}\n\n${section}\n`;
  return `${document.slice(0, start)}${section}${document.slice(end + END_MARKER.length)}`;
}
