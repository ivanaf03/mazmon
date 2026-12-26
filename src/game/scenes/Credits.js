import Phaser from 'phaser';
import { listenNavigation } from '../../platform/input.js';
import { CREDIT_KINDS, creditEntries } from '../credits/creditEntries.js';
import { addBackControl } from '../ui/backControl.js';
import { fillTemplate } from '../ui/format.js';
import { goTo } from '../ui/sceneTransition.js';
import { FILLS, TEXT_STYLES } from '../ui/theme.js';
import { VIEW, coverOf } from '../ui/viewport.js';

const CREDITS_KEY = 'credits';
const CREDITS_URL = 'assets/CREDITS.md';
const LAYOUT = {
  margin: 8,
  top: 24,
  bandHeight: 20,
  bottomBand: 18,
  entryGap: 4,
  headingGap: 10,
  back: { x: 476, y: 2, origin: [1, 0] },
};
const SCROLL_STEP = 24;
const BAND_DEPTH = 10;
const NAME_JOINER = ' - ';
const LINE_SPACING = 2;

export class Credits extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  preload() {
    this.load.text(CREDITS_KEY, CREDITS_URL);
  }

  create() {
    this.text = this.registry.get('text');
    this.content = this.add.container(0, LAYOUT.top);
    const markdown = this.cache.text.get(CREDITS_KEY);
    const entries = markdown ? creditEntries(markdown) : [];
    this.contentHeight =
      entries.length === 0
        ? this.addEntry(this.text.credits.failed, TEXT_STYLES.body, 0)
        : entries.reduce((y, entry) => this.addCredit(entry, y), 0);
    this.drawFrame();
    this.listenScroll();
  }

  addCredit(entry, y) {
    if (entry.kind === CREDIT_KINDS.heading) {
      return this.addEntry(entry.text, TEXT_STYLES.accent, y + LAYOUT.headingGap);
    }
    if (entry.kind === CREDIT_KINDS.names) {
      const title = fillTemplate(this.text.credits.spriteArtists, { count: entry.names.length });
      const afterTitle = this.addEntry(title, TEXT_STYLES.body, y + LAYOUT.headingGap);
      return this.addEntry(entry.names.join(NAME_JOINER), TEXT_STYLES.muted, afterTitle);
    }
    return this.addEntry(entry.text, TEXT_STYLES.muted, y);
  }

  addEntry(line, style, y) {
    const width = VIEW.width - LAYOUT.margin * 2;
    const text = this.add.text(LAYOUT.margin, y, line, {
      ...style,
      wordWrap: { width },
      lineSpacing: LINE_SPACING,
    });
    this.content.add(text);
    return y + text.height + LAYOUT.entryGap;
  }

  drawFrame() {
    const { width, height } = VIEW;
    const cover = coverOf(this);
    const coverBottom = cover.y + cover.height;
    const top = LAYOUT.bandHeight - cover.y;
    this.add.rectangle(cover.x, cover.y, cover.width, top, FILLS.background).setOrigin(0);
    this.add.rectangle(0, 0, width, LAYOUT.bandHeight, FILLS.panel).setOrigin(0);
    this.add.rectangle(0, LAYOUT.bandHeight, width, 1, FILLS.divider).setOrigin(0);
    const bottomY = height - LAYOUT.bottomBand;
    this.add
      .rectangle(cover.x, bottomY, cover.width, coverBottom - bottomY, FILLS.background)
      .setOrigin(0);
    this.add.rectangle(0, bottomY, width, LAYOUT.bottomBand, FILLS.panel).setOrigin(0);
    this.add.text(LAYOUT.margin, 2, this.text.credits.title, TEXT_STYLES.accent);
    this.add.text(width / 2, height, this.text.credits.help, TEXT_STYLES.muted).setOrigin(0.5, 1);
    addBackControl(this, {
      ...LAYOUT.back,
      label: this.text.back,
      onBack: () => goTo(this, 'Menu'),
    });
    this.children.list
      .filter((child) => child !== this.content)
      .forEach((child) => child.setDepth(BAND_DEPTH));
  }

  scrollBy(amount) {
    const visible = VIEW.height - LAYOUT.top - LAYOUT.bottomBand;
    const lowest = Math.min(LAYOUT.top, LAYOUT.top - (this.contentHeight - visible));
    this.content.y = Phaser.Math.Clamp(this.content.y - amount, lowest, LAYOUT.top);
  }

  listenScroll() {
    const onWheel = (pointer, currentlyOver, deltaX, deltaY) =>
      this.scrollBy(Math.sign(deltaY) * SCROLL_STEP);
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, onWheel);
    const stopNavigation = listenNavigation(this.input.keyboard, {
      up: () => this.scrollBy(-SCROLL_STEP),
      down: () => this.scrollBy(SCROLL_STEP),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopNavigation();
      this.input.off(Phaser.Input.Events.POINTER_WHEEL, onWheel);
    });
  }
}
