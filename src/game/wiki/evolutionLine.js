import { evolutionTree } from '../../core/wiki/evolutionTree.js';
import { stoneKeyFor } from '../assets/stones.js';
import { FILLS, TEXT_STYLES } from '../ui/theme.js';
import { createEvolutionNode } from './evolutionNode.js';

const PORTRAIT = { size: 40, compactSize: 24, nameHeight: 16 };
const STONE = { spacing: 22, compactScale: 0.75, captionOffset: 13 };
const ARROW = { gap: 6, length: 6, halfHeight: 4, width: 1, elbow: 14 };

function layoutOf({ rows, stages }, area) {
  const rowHeight = area.height / rows;
  const compact = rowHeight < PORTRAIT.size + PORTRAIT.nameHeight;
  const columnWidth = area.width / stages;
  const centerOf = ({ stage, row }) => ({
    x: area.x + (stage + 0.5) * columnWidth,
    y: area.y + (row + 0.5) * rowHeight - (compact ? 0 : PORTRAIT.nameHeight / 2),
  });
  return { compact, centerOf, size: compact ? PORTRAIT.compactSize : PORTRAIT.size };
}

function drawArrow(graphics, { start, end }) {
  const elbowX = start.x + ARROW.elbow;
  const tipX = end.x - ARROW.length;
  graphics.lineStyle(ARROW.width, FILLS.frame);
  graphics.lineBetween(start.x, start.y, elbowX, start.y);
  graphics.lineBetween(elbowX, start.y, elbowX, end.y);
  graphics.lineBetween(elbowX, end.y, tipX, end.y);
  graphics
    .fillStyle(FILLS.frame)
    .fillTriangle(tipX, end.y - ARROW.halfHeight, tipX, end.y + ARROW.halfHeight, end.x, end.y);
}

function drawStones(scene, { start, end, types, compact, captionOf }) {
  const centerX = (start.x + ARROW.elbow + end.x) / 2;
  const firstX = centerX - ((types.length - 1) * STONE.spacing) / 2;
  types.forEach((type, index) =>
    scene.add
      .image(firstX + index * STONE.spacing, end.y, stoneKeyFor(type))
      .setScale(compact ? STONE.compactScale : 1),
  );
  if (compact) return;
  scene.add
    .text(centerX, end.y + STONE.captionOffset, captionOf(types), TEXT_STYLES.chip)
    .setOrigin(0.5, 0);
}

export function createEvolutionLine(scene, config) {
  const { pokemon, area, pokedex, portraits, isKnown, unknownName, captionOf, onOpen } = config;
  const tree = evolutionTree(pokemon, pokedex.getPokemon);
  const { compact, centerOf, size } = layoutOf(tree, area);
  const centers = new Map(tree.nodes.map((node) => [node.id, centerOf(node)]));
  const graphics = scene.add.graphics();
  const reach = size / 2 + ARROW.gap;

  tree.links.forEach(({ from, to, types }) => {
    const start = { ...centers.get(from), x: centers.get(from).x + reach };
    const end = { ...centers.get(to), x: centers.get(to).x - reach };
    drawArrow(graphics, { start, end });
    drawStones(scene, { start, end, types, compact, captionOf });
  });
  const nodes = tree.nodes.map((node) => {
    const member = pokedex.getPokemon(node.id);
    return createEvolutionNode(scene, {
      ...centers.get(node.id),
      pokemon: member,
      known: isKnown(member),
      current: member.id === pokemon.id,
      beside: compact && node.isLeaf,
      size,
      portraits,
      unknownName,
      onOpen: () => onOpen(member),
      onFocus: () => focusOn(member.id),
    });
  });
  const openable = nodes.filter((node) => isKnown(node.pokemon));
  let focused = null;

  function focusOn(pokemonId) {
    focused = openable.findIndex((node) => node.pokemon.id === pokemonId);
    nodes.forEach((node) => node.setFocused(node === openable[focused]));
  }

  focusOn(pokemon.id);
  return {
    isSingle: tree.nodes.length === 1,
    move(step) {
      if (openable.length === 0) return;
      const next = (Math.max(focused, 0) + step + openable.length) % openable.length;
      focusOn(openable[next].pokemon.id);
    },
    confirm() {
      if (openable[focused]) onOpen(openable[focused].pokemon);
    },
  };
}
