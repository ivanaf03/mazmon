import { isTouching } from '../../platform/touchMode.js';
import { fitText } from './fitText.js';
import { COLORS, FILLS, HUD_STRIP, SPACING, TEXT_STYLES } from './theme.js';
import { typeFillOf } from './typeChip.js';

const LEFT = 90;
const CHIP = { width: 116, gap: 6 };
const MOUSE = { width: 7, height: 9, y: 0, buttonWidth: 2, buttonHeight: 3 };
const RECHARGE_HEIGHT = 2;
const BUTTONS = 2;
const READY = 1;

function drawMouse(graphics, x, buttonIndex) {
  const inner = { x: x + 1, y: MOUSE.y + 1 };
  const buttonX = inner.x + buttonIndex * (MOUSE.buttonWidth + 1);
  graphics
    .fillStyle(FILLS.silk)
    .fillRect(x, MOUSE.y, MOUSE.width, MOUSE.height)
    .fillStyle(FILLS.background)
    .fillRect(inner.x, inner.y, MOUSE.width - 2, MOUSE.height - 2)
    .fillStyle(FILLS.accent)
    .fillRect(buttonX, inner.y, MOUSE.buttonWidth, MOUSE.buttonHeight);
}

function createChip(scene, index) {
  const x = LEFT + index * (CHIP.width + CHIP.gap);
  const nameX = x + MOUSE.width + SPACING.small;
  const width = CHIP.width - MOUSE.width - SPACING.small;
  const rechargeY = HUD_STRIP.height - RECHARGE_HEIGHT;
  const mouse = scene.add.graphics();
  drawMouse(mouse, x, index);
  const name = scene.add.text(nameX, HUD_STRIP.textY, '', TEXT_STYLES.body).setOrigin(0, 0.5);
  const bar = (color) =>
    scene.add.rectangle(nameX, rechargeY, width, RECHARGE_HEIGHT, color).setOrigin(0);
  const track = bar(FILLS.barTrack);
  const recharge = bar(FILLS.unknownType);
  return { parts: [name, track, recharge], mouse, name, recharge, width };
}

export function createAttackBar(scene, { typeChart }) {
  const chips = Array.from({ length: BUTTONS }, (unused, index) => createChip(scene, index));
  let view = null;
  let chosen = 0;

  function draw(nextView) {
    view = nextView;
    chips.forEach((chip, index) => {
      const move = view?.moves[index];
      chip.parts.forEach((part) => part.setVisible(Boolean(move)));
      chip.mouse.setVisible(Boolean(move) && !isTouching());
      chip.name.setColor(isTouching() && index === chosen ? COLORS.highlight : COLORS.text);
      if (!move) return;
      fitText(chip.name, move.name, chip.width);
      chip.recharge.setFillStyle(typeFillOf(typeChart, move.type));
    });
  }

  function update(now) {
    if (!view) return;
    const remaining = Math.max(0, view.readyAt - now);
    const ready =
      view.rechargeMs > 0 ? READY - Math.min(READY, remaining / view.rechargeMs) : READY;
    chips.forEach(({ recharge }) => recharge.setScale(ready, 1));
  }

  draw(null);
  return {
    draw,
    update,
    refresh: () => draw(view),
    choose(slot) {
      chosen = slot ?? 0;
      draw(view);
    },
  };
}
