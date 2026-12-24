const TICKS_PER_SECOND = 60;
const MS_PER_SECOND = 1000;

export const ACTION_SOURCES = {
  idle: ['Idle'],
  walk: ['Walk'],
  attack: ['Attack', 'Swing'],
  shoot: ['Shoot'],
  charge: ['Charge'],
  hurt: ['Hurt'],
};

function readTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}>([^<]*)</${tag}>`));
  return match ? match[1].trim() : null;
}

function ticksToMs(ticks) {
  return Math.round((Number(ticks) * MS_PER_SECOND) / TICKS_PER_SECOND);
}

function parseAnim(block) {
  const name = readTag(block, 'Name');
  const copyOf = readTag(block, 'CopyOf');
  if (copyOf) return { name, copyOf };
  return {
    name,
    frameWidth: Number(readTag(block, 'FrameWidth')),
    frameHeight: Number(readTag(block, 'FrameHeight')),
    durations: [...block.matchAll(/<Duration>(\d+)<\/Duration>/g)].map((match) =>
      ticksToMs(match[1]),
    ),
  };
}

export function parseAnimData(xml) {
  const blocks = xml.match(/<Anim>[\s\S]*?<\/Anim>/g) ?? [];
  return new Map(blocks.map(parseAnim).map((anim) => [anim.name, anim]));
}

function resolveCopy(anims, name, visited = new Set()) {
  const anim = anims.get(name);
  if (!anim || visited.has(name)) return null;
  if (!anim.copyOf) return anim;
  return resolveCopy(anims, anim.copyOf, new Set([...visited, name]));
}

function firstAvailable(anims, sourceNames) {
  return sourceNames.map((name) => resolveCopy(anims, name)).find(Boolean) ?? null;
}

export function pickActions(anims) {
  const picked = Object.entries(ACTION_SOURCES)
    .map(([action, sourceNames]) => [action, firstAvailable(anims, sourceNames)])
    .filter(([, anim]) => anim);
  return Object.fromEntries(picked);
}

export function isUsable(actions) {
  return Boolean(actions.idle);
}
