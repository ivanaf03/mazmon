import Phaser from 'phaser';
import { knockbackVelocity } from '../../core/combat/knockback.js';
import { angleToFacing } from '../../core/movement/direction.js';
import { spriteDataFor } from '../assets/pokemonSprites.js';
import { animationKey, resolveAction, totalDuration } from './animations.js';

export class Actor extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, { x, y, textureKey, behavior, feet }) {
    super(scene, x, y, textureKey);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.behavior = behavior;
    this.feet = feet;
    this.stunnedUntil = 0;
    this.body.setSize(feet.width, feet.height, false);
    this.become(textureKey);
  }

  become(textureKey) {
    this.textureKey = textureKey;
    this.spriteData = spriteDataFor(this.scene, textureKey);
    this.oneShot = { action: null, until: 0 };
    this.facing = { row: 0, flipX: false };
    this.setTexture(textureKey).setFlipX(false);
    this.play(this.animationFor('idle'));
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    this.alignBodyToFeet();
    this.setDepth(this.y);
  }

  alignBodyToFeet() {
    const { width, height, belowCenter } = this.feet;
    this.body.setOffset((this.width - width) / 2, this.height / 2 + belowCenter - height / 2);
  }

  act(now, speed) {
    const intent = this.behavior.decide(this);
    if (now >= this.stunnedUntil) this.setVelocity(intent.move.x * speed, intent.move.y * speed);
    this.face(intent.faceAngle);
    this.animate(intent.move, now);
    return intent;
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

  flash(feedback) {
    this.setTint(feedback.flashColor).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(feedback.flashMs, () => this.clearTint());
  }

  defeat() {
    this.disableBody(true, true);
  }
}
