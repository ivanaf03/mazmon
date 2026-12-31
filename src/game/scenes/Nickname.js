import Phaser from 'phaser';
import {
  NICKNAME_LENGTH,
  cleanNickname,
  isNicknameCharacter,
  isNicknameValid,
} from '../../core/meta/nickname.js';
import { addPanelBackControl } from '../ui/backControl.js';
import { fontSizeOf, shrinkText } from '../ui/fitText.js';
import { fillTemplate } from '../ui/format.js';
import { addBackdrop } from '../ui/kit/backdrop.js';
import { createButton } from '../ui/kit/button.js';
import { addCenteredPanel } from '../ui/kit/overlay.js';
import { createTextField } from '../ui/kit/textField.js';
import { goTo } from '../ui/sceneTransition.js';
import { trackVisit } from '../ui/sceneVisit.js';
import { SPACING, TEXT_STYLES } from '../ui/theme.js';
import { VIEW } from '../ui/viewport.js';

const PANEL = { width: 320, height: 150 };
const FIELD = { width: 200, height: 16 };
const LAYOUT = {
  titleY: 20,
  fieldY: 40,
  bodyY: 64,
  bodyHeight: 58,
  buttonY: 132,
  buttonWidth: 140,
};
const ENTER_KEY = `${Phaser.Input.Keyboard.Events.KEY_DOWN}ENTER`;

export class Nickname extends Phaser.Scene {
  constructor() {
    super('Nickname');
  }

  init({ nickname }) {
    this.nickname = nickname;
    this.text = this.registry.get('text').nickname;
    this.isBusy = false;
  }

  create() {
    addBackdrop(this);
    const centerX = VIEW.width / 2;
    const area = addCenteredPanel(this, PANEL.width, PANEL.height);
    const { y: top } = area;
    this.isVisiting = trackVisit(this);
    this.add.text(centerX, top + LAYOUT.titleY, this.text.title, TEXT_STYLES.title).setOrigin(0.5);
    this.body = this.add
      .text(centerX, top + LAYOUT.bodyY, '', {
        ...TEXT_STYLES.muted,
        align: 'center',
        lineSpacing: SPACING.tiny,
      })
      .setOrigin(0.5, 0);
    this.bodySize = fontSizeOf(this.body);
    this.showBody(fillTemplate(this.text.body, NICKNAME_LENGTH));
    this.saveButton = createButton(this, {
      x: centerX,
      y: top + LAYOUT.buttonY,
      width: LAYOUT.buttonWidth,
      label: this.text.save,
      onPress: () => this.save(),
    });
    this.addField(centerX - FIELD.width / 2, top + LAYOUT.fieldY);
    addPanelBackControl(this, area, {
      label: this.text.back,
      onBack: () => goTo(this, 'Ranking'),
    });
    this.input.keyboard.on(ENTER_KEY, () => this.saveButton.press());
    this.refresh();
  }

  addField(x, y) {
    const field = createTextField(this, {
      ...FIELD,
      x,
      y,
      template: this.text.field,
      value: this.nickname,
      startTyping: true,
      maxLength: NICKNAME_LENGTH.max,
      accepts: isNicknameCharacter,
      onChange: (value) => {
        this.nickname = value;
        this.refresh();
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, field.stop);
  }

  refresh() {
    this.saveButton.setDisabled(this.isBusy || !isNicknameValid(cleanNickname(this.nickname)));
  }

  showBody(message) {
    shrinkText(this.body.setText(message), { height: LAYOUT.bodyHeight }, this.bodySize);
  }

  setBusy(isBusy, message) {
    this.isBusy = isBusy;
    this.showBody(message);
    this.refresh();
  }

  async save() {
    this.setBusy(true, this.text.saving);
    try {
      await this.registry.get('ranking').rename(cleanNickname(this.nickname));
      if (this.isVisiting()) goTo(this, 'Ranking');
    } catch (error) {
      console.warn('Nickname not saved', error);
      if (this.isVisiting()) this.setBusy(false, this.text.failed);
    }
  }
}
