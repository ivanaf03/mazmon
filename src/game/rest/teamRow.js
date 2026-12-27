import Phaser from 'phaser';
import { angleToFacing } from '../../core/movement/direction.js';
import { isMemberDefeated } from '../../core/run/team.js';
import { animationKey, resolveAction } from '../actors/animations.js';
import { headOffsetFor, spriteDataFor, textureKeyFor } from '../assets/pokemonSprites.js';
import { SPEECH_BAR_HEIGHT } from '../cinematic/frame.js';
import { fillTemplate, formatWhole } from '../ui/format.js';
import { createBar } from '../ui/kit/bar.js';
import { DEPTHS, DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { layoutOf } from '../ui/viewport.js';

const TOWARD_LANTERN = Math.PI;
const ROW = { left: 344, spacing: 52, startOffset: 340 };
const FEET_BELOW_CENTER = 7;
const MAXIMUM_HEIGHT = 36;
const BAR = { width: 36, height: 3, offsetY: 2 };
const GAIN_OFFSET_Y = -46;
const HOP_HEIGHT = 8;
const ENTER_EASE = 'Cubic.easeOut';
const HOP_EASE = 'Quad.easeOut';

const healthRatio = ({ health }) => health.current / health.max;

function addCreature(scene, member) {
  const textureKey = textureKeyFor(member.pokemonId);
  const spriteData = spriteDataFor(scene, textureKey);
  const { row, flipX } = angleToFacing(TOWARD_LANTERN, spriteData.directions);
  const height = headOffsetFor(scene, textureKey) + FEET_BELOW_CENTER;
  const scale = Math.min(1, MAXIMUM_HEIGHT / height);
  const sprite = scene.add
    .sprite(0, -FEET_BELOW_CENTER * scale, textureKey)
    .setScale(scale)
    .setFlipX(flipX)
    .play(animationKey(textureKey, resolveAction(spriteData, 'idle'), row));
  if (isMemberDefeated(member)) {
    const { tint, alpha } = FILLS.team.defeated;
    sprite.setTint(tint).setAlpha(alpha);
    sprite.stop();
  }
  return sprite;
}

function createTeammate(scene, { before, after, position, text }) {
  const sprite = addCreature(scene, before);
  const bar = createBar(scene, {
    x: -BAR.width / 2,
    y: BAR.offsetY,
    width: BAR.width,
    height: BAR.height,
    fill: FILLS.health.good,
  });
  bar.setValue(healthRatio(before));
  const gained = after.health.current - before.health.current;
  const gain = scene.add
    .text(0, GAIN_OFFSET_Y, fillTemplate(text.rest.gain, { amount: formatWhole(gained, text) }), {
      ...TEXT_STYLES.success,
      stroke: TEXT_STYLES.chip.stroke,
      strokeThickness: 2,
    })
    .setOrigin(0.5)
    .setAlpha(0);
  const body = scene.add
    .container(position.x + ROW.startOffset, position.y, [...bar.parts, sprite, gain])
    .setDepth(DEPTHS.interface);

  function wakeUp() {
    if (!isMemberDefeated(before)) return;
    sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setAlpha(1);
    sprite.anims.restart();
  }

  return {
    body,
    heal(effects) {
      if (gained <= 0) return;
      wakeUp();
      bar.setValue(healthRatio(after), { animate: true });
      effects.heal({ x: position.x, y: position.y });
      scene.tweens.add({ targets: gain, alpha: 1, duration: DURATIONS.medium });
      scene.tweens.add({
        targets: sprite,
        y: sprite.y - HOP_HEIGHT,
        duration: DURATIONS.fast,
        ease: HOP_EASE,
        yoyo: true,
      });
    },
  };
}

export function createTeamRow(scene, { before, after, text }) {
  const y = layoutOf(scene).height - SPEECH_BAR_HEIGHT;
  const teammates = before.map((member, index) =>
    createTeammate(scene, {
      before: member,
      after: after[index],
      position: { x: ROW.left + ROW.spacing * index, y },
      text,
    }),
  );
  const bodies = teammates.map(({ body }) => body);

  return {
    enter: () =>
      scene.tweens.add({
        targets: bodies,
        x: `-=${ROW.startOffset}`,
        duration: DURATIONS.slow,
        ease: ENTER_EASE,
      }),
    heal: (effects) =>
      teammates.forEach((teammate, index) =>
        scene.time.delayedCall(DURATIONS.fast * (index + 1), () => teammate.heal(effects)),
      ),
    leave: () => scene.tweens.add({ targets: bodies, alpha: 0, duration: DURATIONS.medium }),
  };
}
