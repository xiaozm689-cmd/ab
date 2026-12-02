import Phaser from 'phaser';
import { VISUAL } from '../theme/visual.js';
import LEVELS from '../data/levels.json';

const C = VISUAL.colors;
const T = VISUAL.typography;

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
    this.cardZones = [];
    this.cardTexts = [];
  }

  create() {
    this.input.enabled = true;
    this.cardZones = [];
    this.cardTexts = [];
    this.g = this.add.graphics();
    this.title = this.add.text(0, 0, 'COLOR BLOCK', {
      fontFamily: T.family, fontSize: T.titleSize, fontStyle: 'bold',
      color: C.titleText, letterSpacing: 3
    }).setOrigin(0.5);
    this.subtitle = this.add.text(0, 0, '选择关卡', {
      fontFamily: T.family, fontSize: '30px', fontStyle: 'bold',
      color: C.subtitleText
    }).setOrigin(0.5);
    this.hint = this.add.text(0, 0, '选择一个关卡开始挑战', {
      fontFamily: T.family, fontSize: T.messageSize, color: C.messageText
    }).setOrigin(0.5);
    this.scale.off('resize', this.layout, this);
    this.scale.on('resize', this.layout, this);
    this.layout();
  }

  layout() {
    if (!this.g) return;
    const w = this.scale.width, h = this.scale.height;
    this.g.clear();
    this.g.fillStyle(C.background, 1);
    this.g.fillRect(0, 0, w, h);
    this.g.fillStyle(C.backdrop, 0.35);
    this.g.fillCircle(w * 0.08, h * 0.34, 34);
    this.g.fillCircle(w * 0.92, h * 0.72, 46);

    this.title.setPosition(w / 2, Math.max(38, h * 0.075));
    this.subtitle.setPosition(w / 2, h * 0.16);
    this.hint.setPosition(w / 2, h * 0.215);

    this.cardZones.forEach(z => z.destroy());
    this.cardTexts.forEach(t => t.destroy());
    this.cardZones = [];
    this.cardTexts = [];

    const cols = 2;
    const cardW = Math.min(150, (w - 60) / 2);
    const cardH = Math.min(76, Math.max(60, h * 0.085));
    const gapX = 18;
    const gapY = Math.min(22, Math.max(12, h * 0.018));
    const startY = h * 0.29;
    const startX = w / 2 - (cardW + gapX) / 2;
    const available = new Set([1, 2, 3, 4, 10]);

    for (let n = 1; n <= 10; n++) {
      const i = n - 1;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      const enabled = available.has(n);
      const fill = enabled ? C.white : C.buttonIdle;
      this.g.fillStyle(C.buttonShadow, 0.13);
      this.g.fillRoundedRect(x - cardW / 2, y - cardH / 2 + 3, cardW, cardH, 16);
      this.g.fillStyle(fill, 1);
      this.g.fillRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 16);
      this.g.lineStyle(1, C.buttonBorder, 1);
      this.g.strokeRoundedRect(x - cardW / 2, y - cardH / 2, cardW, cardH, 16);

      const label = enabled ? '第 ' + n + ' 关' : '第 ' + n + ' 关';
      const sub = n === 10 ? '双阶段出口' : n === 4 ? '固定障碍' : enabled ? '点击进入' : '未开放';
      const main = this.add.text(x, y - 8, label, {
        fontFamily: T.family, fontSize: '18px', fontStyle: 'bold',
        color: enabled ? C.buttonTextHex : C.buttonDisabledTextHex
      }).setOrigin(0.5).setDepth(2);
      const detail = this.add.text(x, y + 17, sub, {
        fontFamily: T.family, fontSize: '11px',
        color: enabled ? C.levelText : C.buttonDisabledTextHex
      }).setOrigin(0.5).setDepth(2);
      this.cardTexts.push(main, detail);

      if (enabled) {
        const zone = this.add.zone(x, y, cardW, cardH).setInteractive({ useHandCursor: true });
        zone.on('pointerup', () => this.scene.start('GameScene', { levelIndex: n === 10 ? 4 : n - 1 }));
        this.cardZones.push(zone);
      }
    }
  }
}
