import { CAPSULE_MACHINE, FILLS } from '../ui/theme.js';

export const MACHINE = Object.freeze({
  x: 150,
  y: 140,
  width: 120,
  height: 150,
  domeRadius: 42,
  domeY: -32,
  slot: { x: 34, y: 34, width: 12, height: 4 },
  tray: { y: 56, width: 44, height: 14 },
  lever: { x: 66, y: 14, width: 6, height: 26, knob: 6 },
  capsuleRadius: 7,
  trim: 2,
  corner: 10,
  neck: 30,
  trayCorner: 4,
});

const DOME_CAPSULES = [
  [-20, -36],
  [0, -42],
  [20, -36],
  [-12, -22],
  [12, -22],
  [-26, -20],
  [26, -20],
];
const SHINE = { x: -18, y: -52, radius: 5, alpha: 0.5 };

function drawBody(graphics) {
  const { width, height, corner, trim, neck, slot, tray, trayCorner } = MACHINE;
  const top = -height / 2 + neck;
  graphics
    .fillStyle(CAPSULE_MACHINE.body)
    .fillRoundedRect(-width / 2, top, width, height - neck, corner);
  graphics
    .lineStyle(trim, CAPSULE_MACHINE.trim)
    .strokeRoundedRect(-width / 2, top, width, height - neck, corner);
  graphics.fillStyle(CAPSULE_MACHINE.slot);
  graphics.fillRect(slot.x - slot.width / 2, slot.y, slot.width, slot.height);
  graphics.fillRoundedRect(-tray.width / 2, tray.y, tray.width, tray.height, trayCorner);
}

function drawDome(graphics) {
  const { domeRadius, domeY, capsuleRadius, trim } = MACHINE;
  graphics.fillStyle(CAPSULE_MACHINE.glass).fillCircle(0, domeY, domeRadius);
  DOME_CAPSULES.forEach(([x, y], index) => {
    const colors = CAPSULE_MACHINE.capsules;
    graphics.fillStyle(colors[index % colors.length]).fillCircle(x, y, capsuleRadius);
    graphics
      .fillStyle(CAPSULE_MACHINE.capsuleShell)
      .fillRect(x - capsuleRadius, y, capsuleRadius * 2, 1);
  });
  graphics
    .fillStyle(CAPSULE_MACHINE.glassShine, SHINE.alpha)
    .fillCircle(SHINE.x, SHINE.y, SHINE.radius);
  graphics.lineStyle(trim, CAPSULE_MACHINE.trim).strokeCircle(0, domeY, domeRadius);
}

export function createMachine(scene) {
  const container = scene.add.container(MACHINE.x, MACHINE.y);
  const graphics = scene.add.graphics();
  drawBody(graphics);
  drawDome(graphics);
  const { lever } = MACHINE;
  const arm = scene.add
    .rectangle(0, 0, lever.width, lever.height, CAPSULE_MACHINE.lever)
    .setOrigin(0.5, 1)
    .setStrokeStyle(1, FILLS.background);
  const knob = scene.add.circle(0, -lever.height, lever.knob, CAPSULE_MACHINE.lever);
  const leverGroup = scene.add.container(lever.x, lever.y, [arm, knob]);
  container.add([graphics, leverGroup]);
  return { container, lever: leverGroup };
}
