import Phaser from 'phaser';
import { knockbackVelocity } from '../../core/combat/knockback.js';
import { MOVEMENT_MODES } from '../../core/movement/movementMode.js';
import { angleToFacing, directionBetween } from '../../core/movement/direction.js';
import { headOffsetFor, spriteDataFor } from '../assets/pokemonSprites.js';
import { animationKey, resolveAction, totalDuration } from './animations.js';

const MS_PER_SECOND = 1000;
const NO_DRIFT = Object.freeze({ x: 0, y: 0 });

export class Actor extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, { x, y, textureKey, behavior, feet, motion, looks }) {
    super(scene, x, y, textureKey);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.behavior = behavior;
    this.feet = feet;
    this.motion = motion;
    this.topSpeed = 0;
    this.stunnedUntil = 0;
    this.baseTint = null;
    this.movementMode = MOVEMENT_MODES.ground;
    this.dashing = false;
    this.charging = true;
    this.drift = NO_DRIFT;
    this.body.setSize(feet.width, feet.height, false);
    this.become(textureKey);
    this.look = looks.dress(this);
  }

  feetY() {
    return this.y + this.feet.belowCenter;
  }

  headY() {
    return this.y - this.headOffset - this.look.rise();
  }

  become(textureKey) {
    this.textureKey = textureKey;
    this.headOffset = headOffsetFor(this.scene, textureKey);
    this.spriteData = spriteDataFor(this.scene, textureKey);
    this.oneShot = { action: null, until: 0 };
    this.facing = { row: 0, flipX: false };
    this.setTexture(textureKey).setFlipX(false);
    this.play(this.animationFor('idle'));
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    this.alignBodyToFeet();
    const depth = this.y + this.feet.belowCenter + this.feet.height / 2;
    this.setDepth(depth);
    this.look.placeAt(depth);
  }

  alignBodyToFeet() {
    const { width, height, belowCenter } = this.feet;
    this.body.setOffset((this.width - width) / 2, this.height / 2 + belowCenter - height / 2);
  }

  setMovementMode(mode) {
    this.movementMode = mode;
    this.look.setHovering(mode === MOVEMENT_MODES.phase);
  }

  setDashing(dashing) {
    this.dashing = dashing;
  }

  driftToward(point, speed) {
    const direction = directionBetween(this, point);
    this.drift = { x: direction.x * speed, y: direction.y * speed };
  }

  act(now, speed, delta) {
    const intent = this.behavior.decide(this);
    if (now >= this.stunnedUntil) this.steer(intent.move, speed, delta);
    this.face(intent.faceAngle);
    this.animate(intent.move, now);
    this.look.follow(intent.move, now);
    return intent;
  }

  steer(move, speed, delta) {
    const moving = move.x !== 0 || move.y !== 0;
    this.topSpeed = Math.max(this.topSpeed, speed);
    const rampMs = moving ? this.motion.accelerationMs : this.motion.brakingMs;
    const maxChange = (this.topSpeed * delta) / rampMs;
    const { velocity } = this.body;
    const { drift } = this;
    this.drift = NO_DRIFT;
    const change = {
      x: move.x * speed + drift.x - velocity.x,
      y: move.y * speed + drift.y - velocity.y,
    };
    const length = Math.hypot(change.x, change.y);
    const step = length <= maxChange ? 1 : maxChange / length;
    this.setVelocity(velocity.x + change.x * step, velocity.y + change.y * step);
  }

  face(angle) {
    this.facing = angleToFacing(angle, this.spriteData.directions);
    this.setFlipX(this.facing.flipX);
  }

  animate(move, now) {
    const isMoving = move.x !== 0 || move.y !== 0;
    const loopAction = isMoving ? 'walk' : 'idle';
    const action = now < this.oneShot.until ? this.oneShot.action : loopAction;
    this.play(this.animationFor(action), true);
  }

  performOnce(action, now) {
    const resolved = resolveAction(this.spriteData, action);
    this.oneShot = {
      action: resolved,
      until: now + totalDuration(this.spriteData.animations[resolved]),
    };
    this.play(this.animationFor(resolved));
    this.look.react(action);
  }

  animationFor(action) {
    return animationKey(this.textureKey, resolveAction(this.spriteData, action), this.facing.row);
  }

  knockBack(source, knockback, now) {
    const velocity = knockbackVelocity(source, this, knockback.speed);
    this.setVelocity(velocity.x, velocity.y);
    this.stunnedUntil = now + knockback.durationMs;
    this.performOnce('hurt', now);
  }

  lunge(destination, durationMs, now) {
    const seconds = durationMs / MS_PER_SECOND;
    this.setVelocity((destination.x - this.x) / seconds, (destination.y - this.y) / seconds);
    this.stunnedUntil = now + durationMs;
    this.performOnce('attack', now);
  }

  teleport(destination) {
    this.body.reset(destination.x, destination.y);
    this.alignBodyToFeet();
    this.body.updateFromGameObject();
    this.body.prev.copy(this.body.position);
    this.body.prevFrame.copy(this.body.position);
  }

  flash(feedback) {
    this.setTint(feedback.flashColor).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(feedback.flashMs, () => this.restoreTint());
  }

  setBaseTint(color) {
    this.baseTint = color;
    this.restoreTint();
  }

  restoreTint() {
    if (this.baseTint === null) {
      this.clearTint();
      return;
    }
    this.setTint(this.baseTint).setTintMode(Phaser.TintModes.MULTIPLY);
  }

  defeat() {
    this.disableBody(true, false);
    this.look.fall(() => this.setVisible(false));
  }
}
