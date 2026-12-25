export const CREDIT_KINDS = Object.freeze({ heading: 'heading', line: 'line', names: 'names' });

const LINK = /\[((?:[^[\]]|\[[^\]]*\])+)\]\([^)]+\)/g;
const CODE = /`([^`]*)`/g;
const BOLD = /\*\*/g;
const DISCORD_MENTION = /<@!?\d+>/g;
const TABLE_START = '<!-- pokemon-sprites:start -->';
const TABLE_END = '<!-- pokemon-sprites:end -->';
const TITLE_PREFIX = '# ';
const HEADING_PREFIX = '## ';
const BULLET_PREFIX = '- ';
const TABLE_PREFIX = '|';
const TABLE_HEADER_ROWS = 2;
const AUTHOR_COLUMNS = [3, 4];
const NAME_SEPARATOR = ',';
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

function plain(text) {
  return text.replace(LINK, '$1').replace(CODE, '$1').replace(BOLD, '').trim();
}

function authorsOf(row) {
  const cells = row.split(TABLE_PREFIX);
  return AUTHOR_COLUMNS.flatMap((column) =>
    plain((cells[column] ?? '').replace(DISCORD_MENTION, '')).split(NAME_SEPARATOR),
  );
}

function uniqueAuthors(rows) {
  const names = rows.slice(TABLE_HEADER_ROWS).flatMap(authorsOf);
  const unique = new Set(
    names.map((name) => name.trim()).filter((name) => HAS_LETTER_OR_DIGIT.test(name)),
  );
  return [...unique].sort((first, second) => first.localeCompare(second));
}

function entryOf(line) {
  if (line.startsWith(TITLE_PREFIX) || line.trim() === '') return null;
  if (line.startsWith(HEADING_PREFIX))
    return { kind: CREDIT_KINDS.heading, text: plain(line.slice(HEADING_PREFIX.length)) };
  const text = line.startsWith(BULLET_PREFIX) ? line.slice(BULLET_PREFIX.length) : line;
  return { kind: CREDIT_KINDS.line, text: plain(text) };
}

export function creditEntries(markdown) {
  const entries = [];
  let tableRows = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (line === TABLE_START) {
      tableRows = [];
    } else if (line === TABLE_END) {
      entries.push({ kind: CREDIT_KINDS.names, names: uniqueAuthors(tableRows ?? []) });
      tableRows = null;
    } else if (tableRows) {
      if (line.startsWith(TABLE_PREFIX)) tableRows.push(line);
    } else {
      const entry = entryOf(line);
      if (entry) entries.push(entry);
    }
  }
  return entries;
}
