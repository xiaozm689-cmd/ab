import Phaser from 'phaser';
import { vibrateShort, playWoodBreak, setSoundEnabled, setMusicEnabled, isSoundEnabled, isMusicEnabled } from '../platform/runtime.js';
import { VISUAL } from '../theme/visual.js';
import LEVELS from '../data/levels.json';

const COLORS = VISUAL.colors;
const TYPE = VISUAL.typography;
const SHAPE = VISUAL.geometry;

export class GameScene extends Phaser.Scene {
  init(data) { this.startLevelIndex = data?.levelIndex ?? 0; }

  constructor() {
    super('GameScene');
    this.levelIndex = 0;
    this.moves = 0;
    this.pieces = [];
    this.selected = null;
    this.dragStart = null;
    this.completed = false;
    this.g = null;
    this.combo = 0;
    this.lastConsumeAt = 0;
    this.timeLimit = 120;
    this.timeRemaining = 120;
    this.isPaused = false;
    this.timeExpired = false;
    this.countdownAccumulator = 0;
  }

  create() {
    this.g = this.add.graphics();
    this.title = this.add.text(0, 0, 'COLOR BLOCK', {
      fontFamily: TYPE.family, fontSize: TYPE.titleSize, fontStyle: 'bold',
      color: COLORS.titleText, letterSpacing: 3
    }).setOrigin(0.5);
    this.subtitle = this.add.text(0, 0, '同色出逃', {
      fontFamily: TYPE.family, fontSize: TYPE.subtitleSize, fontStyle: 'bold',
      color: COLORS.subtitleText
    }).setOrigin(0.5);
    this.levelText = this.add.text(0, 0, '', {
      fontFamily: TYPE.family, fontSize: TYPE.bodySize, color: COLORS.levelText
    }).setOrigin(0.5);
    this.message = this.add.text(0, 0, '上下左右拖动方块，让它从同色出口离开', {
      fontFamily: TYPE.family, fontSize: TYPE.messageSize, color: COLORS.messageText,
      align: 'center'
    }).setOrigin(0.5);
    this.footer = this.add.text(0, 0, '拖动积木  ·  对准同色出口  ·  清空棋盘', {
      fontFamily: TYPE.family, fontSize: TYPE.footerSize, color: COLORS.footerText
    }).setOrigin(0.5);
    this.timerText = this.add.text(0, 0, '02:00', {
      fontFamily: TYPE.family, fontSize: TYPE.bodySize, fontStyle: 'bold',
      color: COLORS.levelText
    }).setOrigin(0, 0.5).setDepth(40);
    this.topIconsG = this.add.graphics().setDepth(40);
    this.pausePanelG = this.add.graphics().setDepth(50);
    this.pauseIconsG = this.add.graphics().setDepth(52);
    this.pauseTitle = this.add.text(0, 0, '', {
      fontFamily: TYPE.family, fontSize: '24px', fontStyle: 'bold',
      color: '#FFFFFF', align: 'center'
    }).setOrigin(0.5).setDepth(51);
    this.pauseHint = this.add.text(0, 0, '', {
      fontFamily: TYPE.family, fontSize: TYPE.messageSize,
      color: '#E5EAF2', align: 'center'
    }).setOrigin(0.5).setDepth(51);
    this.pauseActionRects = [];

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);
    this.scale.on('resize', this.layout, this);

    this.loadLevel(this.startLevelIndex);
    this.layout();
  }

  update(time, delta) {
    if (!this.isPaused && !this.completed && !this.timeExpired) {
      this.countdownAccumulator += Math.max(0, delta);
      while (this.countdownAccumulator >= 1000 && this.timeRemaining > 0) {
        this.countdownAccumulator -= 1000;
        this.timeRemaining--;
        this.updateTimerText();
      }
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.timeExpired = true;
        this.isPaused = true;
        this.showPauseOverlay();
      }
    }
    if (this.isPaused) return;
    const blend = 1 - Math.exp(-Math.max(0, delta) / 42);
    let changed = false;
    for (const p of this.pieces) {
      const tx = Number.isFinite(p.visualTargetX) ? p.visualTargetX : p.x;
      const ty = Number.isFinite(p.visualTargetY) ? p.visualTargetY : p.y;
      const rx = Number.isFinite(p.renderX) ? p.renderX : p.x;
      const ry = Number.isFinite(p.renderY) ? p.renderY : p.y;
      const nx = rx + (tx - rx) * blend;
      const ny = ry + (ty - ry) * blend;
      if (Math.abs(nx - rx) > 0.0005 || Math.abs(ny - ry) > 0.0005) changed = true;
      p.renderX = Math.abs(tx - nx) < 0.002 ? tx : nx;
      p.renderY = Math.abs(ty - ny) < 0.002 ? ty : ny;
    }
    if (changed) this.draw();
  }

  loadLevel(index) {
    this.levelIndex = index;
    const source = LEVELS[index];
    this.gateStage = 0;
    this.isConsuming = false;
    this.level = source;
    this.pieces = source.pieces.map(p => ({ ...p }));
    this.moves = 0;
    this.selected = null;
    this.dragStart = null;
    this.dragPointer = null;
    this.dragAxis = null;
    this.combo = 0;
    this.lastConsumeAt = 0;
    this.completed = false;
    this.timeRemaining = this.timeLimit;
    this.countdownAccumulator = 0;
    this.isPaused = false;
    this.timeExpired = false;
    this.updateTimerText();
    this.hidePauseOverlay();
    this.message.setText('上下左右拖动方块，让它从同色出口离开');
    this.layout();
    this.draw();
  }

  layout() {
    if (!this.g || !this.level) return;
    const w = this.scale.width, h = this.scale.height;
    // Keep the playfield clean: only the timer and pause icon remain at the top.
    this.title.setVisible(false);
    this.subtitle.setVisible(false);
    this.levelText.setVisible(false);
    this.message.setVisible(false);
    this.footer.setVisible(false);
    const statusY = Math.max(28, h * 0.075);
    this.timerText?.setPosition(52, statusY);
    this.drawTopIcons();
    this.message.setPosition(w / 2, h * 0.235);
    const availableW = w - 48;
    const availableH = h * 0.48;
    this.cell = Math.floor(Math.min(availableW / this.level.cols, availableH / this.level.rows, SHAPE.maxCellSize));
    this.cell = Math.max(SHAPE.minCellSize, this.cell);
    this.boardW = this.cell * this.level.cols;
    this.boardH = this.cell * this.level.rows;
    this.boardX = (w - this.boardW) / 2;
    this.boardY = Math.max(h * 0.15, (h - this.boardH) / 2 + 6);
    this.footer.setPosition(w / 2, h - 34);
    this.buttonY = h - 88;
    this.buttons = [
      { x: w / 2 - 112, label: '重置', action: 'reset' },
      { x: w / 2, label: '选关', action: 'select' },
      { x: w / 2 + 112, label: this.levelIndex < LEVELS.length - 1 ? '下一关' : '选关', action: 'next' }
    ];
    this.draw();
  }

  draw() {
    if (!this.g || !this.level) return;
    const g = this.g, w = this.scale.width, h = this.scale.height;
    g.clear();
    g.fillStyle(COLORS.background, 1);
    g.fillRect(0, 0, w, h);

    // Soft floating backdrop accents.
    g.fillStyle(COLORS.backdrop, 0.35);
    g.fillCircle(w * 0.08, h * 0.37, 34);
    g.fillCircle(w * 0.91, h * 0.68, 48);

    // Board tray.
    g.fillStyle(COLORS.boardShadow, 0.18);
    g.fillRoundedRect(this.boardX - 8, this.boardY - 8, this.boardW + 16, this.boardH + 16, SHAPE.boardOuterRadius);
    g.fillStyle(COLORS.boardFrame, 1);
    g.fillRoundedRect(this.boardX - 6, this.boardY - 6, this.boardW + 12, this.boardH + 12, SHAPE.boardFrameRadius);
    g.fillStyle(COLORS.boardCell, 1);
    g.fillRoundedRect(this.boardX, this.boardY, this.boardW, this.boardH, SHAPE.boardInnerRadius);

    // Cell guides.
    g.lineStyle(1, COLORS.gridLine, 0.85);
    for (let c = 1; c < this.level.cols; c++) {
      const x = this.boardX + c * this.cell;
      g.lineBetween(x, this.boardY + 5, x, this.boardY + this.boardH - 5);
    }
    for (let r = 1; r < this.level.rows; r++) {
      const y = this.boardY + r * this.cell;
      g.lineBetween(this.boardX + 5, y, this.boardX + this.boardW - 5, y);
    }

    this.drawGates();
    for (const obstacle of (this.level.obstacles || [])) this.drawObstacle(obstacle);
    // Draw every idle piece first, then the actively dragged piece last so it is always visually on top.
    for (const p of this.pieces) {
      if (p !== this.selected) this.drawPiece(p, false);
    }
    if (this.selected && this.pieces.includes(this.selected)) this.drawPiece(this.selected, true);
    this.drawButtons();
    this.updateTimerText();
    this.drawTopIcons();
    if (this.isPaused) this.showPauseOverlay();
  }

  updateTimerText() {
    if (!this.timerText) return;
    const seconds = Math.max(0, Math.ceil(this.timeRemaining ?? this.timeLimit));
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    this.timerText.setText(mm + ':' + ss);
    this.timerText.setColor(seconds <= 20 ? '#D94B45' : COLORS.levelText);
  }

  drawTopIcons() {
    if (!this.topIconsG) return;
    const g = this.topIconsG;
    const x = this.scale.width - 42;
    const y = Math.max(28, this.scale.height * 0.075);
    g.clear();
    this.drawIcon(g, x, y, 13, 'pause', 0x536174, true);
    this.pauseIconHit = { x, y, r: 25 };
    // Small clock symbol sits beside the numeric countdown.
    this.drawIcon(g, 28, y, 12, 'clock', 0x536174, true);
  }

  drawIcon(g, x, y, r, type, color = 0xFFFFFF, active = true) {
    g.lineStyle(2.2, color, 1);
    if (type === 'pause') {
      g.fillStyle(color, 1);
      g.fillRoundedRect(x - r * 0.58, y - r * 0.72, r * 0.38, r * 1.44, 2);
      g.fillRoundedRect(x + r * 0.2, y - r * 0.72, r * 0.38, r * 1.44, 2);
    } else if (type === 'clock') {
      g.strokeCircle(x, y, r * 0.82);
      g.lineBetween(x, y, x, y - r * 0.48);
      g.lineBetween(x, y, x + r * 0.38, y + r * 0.22);
    } else if (type === 'sound') {
      g.fillStyle(color, 1);
      g.fillTriangle(x - r * 0.78, y - r * 0.28, x - r * 0.3, y - r * 0.28, x - r * 0.3, y + r * 0.28);
      g.fillRect(x - r * 0.88, y - r * 0.28, r * 0.28, r * 0.56);
      g.lineStyle(2, color, 1);
      g.beginPath(); g.arc(x - r * 0.12, y, r * 0.48, -0.85, 0.85, false); g.strokePath();
      if (!active) g.lineBetween(x - r * 0.65, y - r * 0.72, x + r * 0.72, y + r * 0.72);
    } else if (type === 'music') {
      g.lineBetween(x + r * 0.25, y - r * 0.65, x + r * 0.25, y + r * 0.28);
      g.lineBetween(x + r * 0.25, y - r * 0.65, x + r * 0.78, y - r * 0.78);
      g.lineBetween(x + r * 0.78, y - r * 0.78, x + r * 0.78, y + r * 0.1);
      g.fillStyle(color, 1); g.fillEllipse(x - r * 0.02, y + r * 0.32, r * 0.55, r * 0.34);
      g.fillEllipse(x + r * 0.5, y + r * 0.12, r * 0.55, r * 0.34);
      if (!active) g.lineBetween(x - r * 0.65, y - r * 0.72, x + r * 0.72, y + r * 0.72);
    } else if (type === 'back') {
      g.lineBetween(x + r * 0.7, y, x - r * 0.55, y);
      g.lineBetween(x - r * 0.55, y, x - r * 0.05, y - r * 0.5);
      g.lineBetween(x - r * 0.55, y, x - r * 0.05, y + r * 0.5);
    } else if (type === 'play') {
      g.fillStyle(color, 1);
      g.fillTriangle(x - r * 0.35, y - r * 0.62, x - r * 0.35, y + r * 0.62, x + r * 0.62, y);
    } else if (type === 'restart') {
      g.beginPath(); g.arc(x, y, r * 0.58, -0.8, 4.7, false); g.strokePath();
      g.lineBetween(x + r * 0.38, y - r * 0.72, x + r * 0.76, y - r * 0.68);
      g.lineBetween(x + r * 0.76, y - r * 0.68, x + r * 0.66, y - r * 0.28);
    }
  }

  hidePauseOverlay() {
    if (!this.pausePanelG) return;
    this.pausePanelG.clear();
    this.pauseIconsG.clear();
    this.pauseTitle.setVisible(false);
    this.pauseHint.setVisible(false);
    this.pauseActionRects = [];
  }

  showPauseOverlay() {
    if (!this.pausePanelG || !this.boardX) return;
    const g = this.pausePanelG;
    const x = this.boardX - 8, y = this.boardY - 8;
    const width = this.boardW + 16, height = this.boardH + 16;
    g.clear();
    g.fillStyle(0x172033, 0.93);
    g.fillRoundedRect(x, y, width, height, SHAPE.boardOuterRadius);
    g.lineStyle(2, 0xFFFFFF, 0.28);
    g.strokeRoundedRect(x, y, width, height, SHAPE.boardOuterRadius);
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    this.pauseTitle.setText(this.timeExpired ? '时间到' : '游戏暂停');
    this.pauseTitle.setPosition(centerX, centerY - 62).setVisible(true);
    this.pauseHint.setText(this.timeExpired ? '本关挑战失败' : '休息一下，准备继续');
    this.pauseHint.setPosition(centerX, centerY - 24).setVisible(true);

    const g2 = this.pauseIconsG;
    g2.clear();
    this.pauseActionRects = [];
    const actions = [
      { type: 'sound', action: 'sound', x: centerX - 78, y: centerY + 35, active: isSoundEnabled() },
      { type: 'music', action: 'music', x: centerX - 26, y: centerY + 35, active: isMusicEnabled() },
      { type: this.timeExpired ? 'restart' : 'play', action: this.timeExpired ? 'restart' : 'continue', x: centerX + 26, y: centerY + 35, active: true },
      { type: 'back', action: 'back', x: centerX + 78, y: centerY + 35, active: true }
    ];
    for (const item of actions) {
      g2.fillStyle(0xFFFFFF, 1);
      g2.fillCircle(item.x, item.y, 20);
      this.drawIcon(g2, item.x, item.y, 12, item.type, 0x344054, item.active);
      this.pauseActionRects.push({ action: item.action, x: item.x, y: item.y, r: 24 });
    }
  }

  drawGates() {
    const g = this.g;
    const gates = this.level.gates;
    for (let gateIndex = 0; gateIndex < gates.length; gateIndex++) {
      const gate = gates[gateIndex];
      const isActive = !this.level.sequentialGates || gateIndex === this.gateStage;
      // Locked gates remain visible as neutral grey outlines, without revealing their color.
      const color = isActive
        ? Phaser.Display.Color.HexStringToColor(gate.color).color
        : 0xAEB8C6;
      const glowAlpha = isActive ? 0.16 : 0;
      const bodyAlpha = isActive ? 1 : 0.32;
      const lineAlpha = isActive ? 0.95 : 0.45;
      const span = 2 * this.cell; // Render every gate at the fixed two-cell length.

      if (gate.side === 'left' || gate.side === 'right') {
        const x = gate.side === 'left' ? this.boardX - 4 : this.boardX + this.boardW - 4;
        const y = this.boardY + gate.lane * this.cell + this.cell * 0.08;
        if (isActive) {
          g.fillStyle(color, glowAlpha);
          g.fillRoundedRect(x - 6, y, 12, span - this.cell * 0.16, 6);
        }
        g.fillStyle(color, bodyAlpha);
        g.fillRoundedRect(x - 3, y + 4, 6, span - this.cell * 0.16 - 8, 3);
        g.lineStyle(2, color, lineAlpha);
        const midY = y + span / 2 - this.cell * 0.08;
        g.lineBetween(gate.side === 'left' ? x - 11 : x + 5, midY,
          gate.side === 'left' ? x - 5 : x + 11, midY);
      } else {
        const x = this.boardX + gate.lane * this.cell + this.cell * 0.08;
        const y = gate.side === 'top' ? this.boardY - 4 : this.boardY + this.boardH - 4;
        if (isActive) {
          g.fillStyle(color, glowAlpha);
          g.fillRoundedRect(x, y - 6, span - this.cell * 0.16, 12, 6);
        }
        g.fillStyle(color, bodyAlpha);
        g.fillRoundedRect(x + 4, y - 3, span - this.cell * 0.16 - 8, 6, 3);
        g.lineStyle(2, color, lineAlpha);
        const midX = x + span / 2 - this.cell * 0.08;
        g.lineBetween(midX, y - 11, midX, y - 5);
      }
    }
  }

  drawObstacle(obstacle) {
    const g = this.g;
    const x = this.boardX + obstacle.x * this.cell + SHAPE.pieceInset;
    const y = this.boardY + obstacle.y * this.cell + SHAPE.pieceInset;
    const size = (obstacle.size || 2) * this.cell - SHAPE.pieceInset * 2;
    g.fillStyle(0x596273, 1);
    g.fillRoundedRect(x + 2, y + 4, size, size, SHAPE.pieceRadius);
    g.fillStyle(0x8792A2, 1);
    g.fillRoundedRect(x, y, size, size, SHAPE.pieceRadius);
    g.lineStyle(2, 0x4B5563, 1);
    g.strokeRoundedRect(x, y, size, size, SHAPE.pieceRadius);
    g.lineStyle(2, 0xD5DAE1, 0.75);
    g.lineBetween(x + 8, y + 8, x + size - 8, y + size - 8);
    g.lineBetween(x + size - 8, y + 8, x + 8, y + size - 8);
  }

  drawPiece(p, selected) {
    const g = this.g;
    const drawX = Number.isFinite(p.renderX) ? p.renderX : p.x;
    const drawY = Number.isFinite(p.renderY) ? p.renderY : p.y;
    let x = this.boardX + drawX * this.cell + SHAPE.pieceInset;
    let y = this.boardY + drawY * this.cell + SHAPE.pieceInset;
    const { w: pieceW, h: pieceH } = this.pieceSize(p);
    let pw = pieceW * this.cell - SHAPE.pieceInset * 2;
    let ph = pieceH * this.cell - SHAPE.pieceInset * 2;
    const scaleX = p.squashX ?? 1;
    const scaleY = p.squashY ?? 1;
    x += (pw - pw * scaleX) / 2;
    y += (ph - ph * scaleY) / 2;
    pw *= scaleX;
    ph *= scaleY;
    const color = Phaser.Display.Color.HexStringToColor(p.color).color;
    const base = Phaser.Display.Color.IntegerToColor(color);
    const dark = Phaser.Display.Color.GetColor(
      Math.round(base.red * 0.72), Math.round(base.green * 0.72), Math.round(base.blue * 0.72)
    );
    const light = Phaser.Display.Color.GetColor(
      Math.min(255, base.red + 45), Math.min(255, base.green + 45), Math.min(255, base.blue + 45)
    );
    g.fillStyle(COLORS.pieceShadow, selected ? 0.24 : 0.14);
    g.fillRoundedRect(x + 2, y + 4, pw, ph, 11);
    g.fillStyle(color, 1);
    g.fillRoundedRect(x, y, pw, ph, SHAPE.pieceRadius);
    g.lineStyle(selected ? 3 : 1.5, selected ? 0xFFFFFF : dark, 1);
    g.strokeRoundedRect(x, y, pw, ph, SHAPE.pieceRadius);
    g.fillStyle(light, 0.62);
    g.fillRoundedRect(x + 5, y + 5, Math.max(8, pw - 10), 5, 3);

    const across = pieceW;
    const along = pieceH;
    for (let a = 0; a < across; a++) {
      for (let b = 0; b < along; b++) {
        const cx = x + (a + 0.5) * this.cell;
        const cy = y + (b + 0.5) * this.cell;
        const r = this.cell * 0.105;
        g.fillStyle(dark, 0.65); g.fillCircle(cx + 1.5, cy + 2, r + 1);
        g.fillStyle(light, 1); g.fillCircle(cx - 1, cy - 1, r);
        g.fillStyle(0xFFFFFF, 0.52); g.fillCircle(cx - 3, cy - 4, Math.max(2, r * 0.28));
      }
    }
  }

  drawButtons() {
    if (!this.buttonLabels) this.buttonLabels = [];
    for (let i = 0; i < this.buttons.length; i++) {
      const button = this.buttons[i];
      const active = button.action === 'reset' || button.action === 'select' || this.completed;
      const fill = active ? COLORS.white : COLORS.buttonIdle;
      this.g.fillStyle(COLORS.buttonShadow, 0.12);
      this.g.fillRoundedRect(button.x - SHAPE.buttonWidth / 2, this.buttonY - 19, SHAPE.buttonWidth, SHAPE.buttonHeight, SHAPE.buttonRadius);
      this.g.fillStyle(fill, 1);
      this.g.fillRoundedRect(button.x - SHAPE.buttonWidth / 2, this.buttonY - 22, SHAPE.buttonWidth, SHAPE.buttonHeight, SHAPE.buttonRadius);
      this.g.lineStyle(1, COLORS.buttonBorder, 1);
      this.g.strokeRoundedRect(button.x - SHAPE.buttonWidth / 2, this.buttonY - 22, SHAPE.buttonWidth, SHAPE.buttonHeight, SHAPE.buttonRadius);

      let label = this.buttonLabels[i];
      if (!label) {
        label = this.add.text(button.x, this.buttonY - 1, button.label, {
          fontFamily: TYPE.family, fontSize: TYPE.buttonSize, fontStyle: 'bold',
          color: active ? COLORS.buttonTextHex : COLORS.buttonDisabledTextHex
        }).setOrigin(0.5).setDepth(10);
        this.buttonLabels[i] = label;
      }
      label.setPosition(button.x, this.buttonY - 1);
      label.setText(button.label);
      label.setStyle({ color: active ? COLORS.buttonTextHex : COLORS.buttonDisabledTextHex });
    }
  }

  returnToLevelSelect() {
    // Explicitly stop the gameplay scene before returning. This guarantees a
    // clean scene lifecycle so the level cards can start a fresh game again.
    this.input.enabled = false;
    this.scene.stop('GameScene');
    this.scene.start('LevelSelectScene');
  }

  onDown(pointer) {
    if (this.isPaused) {
      const hit = this.pauseActionRects.find(item =>
        Math.hypot(pointer.x - item.x, pointer.y - item.y) <= item.r
      );
      if (!hit) return;
      if (hit.action === 'back') {
        this.returnToLevelSelect();
      } else if (hit.action === 'continue') {
        this.isPaused = false;
        this.hidePauseOverlay();
        this.draw();
      } else if (hit.action === 'restart') {
        this.loadLevel(this.levelIndex);
      } else if (hit.action === 'sound') {
        setSoundEnabled(!isSoundEnabled());
        this.showPauseOverlay();
      } else if (hit.action === 'music') {
        setMusicEnabled(!isMusicEnabled());
        this.showPauseOverlay();
      }
      return;
    }
    if (this.pauseIconHit && Math.hypot(pointer.x - this.pauseIconHit.x, pointer.y - this.pauseIconHit.y) <= this.pauseIconHit.r) {
      this.isPaused = true;
      this.showPauseOverlay();
      return;
    }
    if (this.isConsuming) return;
    if (pointer.y > this.buttonY - 28 && pointer.y < this.buttonY + 28) {
      const button = this.buttons.find(b => Math.abs(pointer.x - b.x) < 60);
      if (button?.action === 'reset') this.loadLevel(this.levelIndex);
      else if (button?.action === 'select') this.scene.start('LevelSelectScene');
      else if (button?.action === 'next' && this.completed) {
        if (this.levelIndex < LEVELS.length - 1) this.loadLevel(this.levelIndex + 1);
        else this.scene.start('LevelSelectScene');
      }
      return;
    }
    if (this.completed) return;
    const cell = this.pointToCell(pointer.x, pointer.y);
    if (!cell) return;
    const piece = this.pieces.find(p => this.contains(p, cell.x, cell.y));
    if (!piece) return;
    this.selected = piece;
    this.pendingExitSide = null;
    this.pauseAssistDone = false;
    this.lastDragMoveAt = this.time.now;
    this.lastDragPointer = { x: pointer.x, y: pointer.y };
    this.dragStart = { px: piece.x, py: piece.y, pointerX: pointer.x, pointerY: pointer.y };
    this.dragPointer = { x: pointer.x, y: pointer.y };
    this.dragAxis = null;
    piece.renderX = piece.x;
    piece.renderY = piece.y;
    piece.visualTargetX = piece.x;
    piece.visualTargetY = piece.y;
    this.draw();
  }

  onMove(pointer) {
    if (this.isPaused || this.isConsuming || !this.selected || !this.dragStart || !pointer.isDown) return;
    const p = this.selected;
    this.lastDragPointer = { x: pointer.x, y: pointer.y };

    // Recompute the desired position from the drag's absolute pointer offset.
    // If a collision stopped the block, moving back into a free path lets it
    // catch up to the finger instead of losing the blocked pointer movement.
    const desiredX = this.dragStart.px + (pointer.x - this.dragStart.pointerX) / this.cell;
    const desiredY = this.dragStart.py + (pointer.y - this.dragStart.pointerY) / this.cell;
    const currentX = Number.isFinite(p.visualTargetX) ? p.visualTargetX : p.x;
    const currentY = Number.isFinite(p.visualTargetY) ? p.visualTargetY : p.y;
    const moved = this.applyFreeDragAxis(p, currentX, currentY, desiredX - currentX, desiredY - currentY);
    if (moved?.exit) {
      p.x = moved.x; p.y = moved.y;
      this.consumePieceAtGate(p, moved.exit);
      return;
    }
    p.visualTargetX = moved.x;
    p.visualTargetY = moved.y;
    this.draw();
  }

  applyFreeDragAxis(piece, fromX, fromY, dx, dy) {
    const { w, h } = this.pieceSize(piece);
    if (!dx && !dy) return { x: fromX, y: fromY };

    // Move along the actual pointer vector. Do not split X/Y into separate
    // passes: doing so would create an unintended corner-sliding assist.
    const distance = Math.hypot(dx, dy);
    const count = Math.max(1, Math.ceil(distance / 0.025));
    const stepX = dx / count, stepY = dy / count;
    const edgeBleed = 0.18; // A small, consistent overhang at the board rim is allowed.
    const blockers = this.pieces.filter(other => other !== piece)
      .concat(this.level.obstacles || []);
    const gates = this.level.sequentialGates
      ? [this.level.gates[this.gateStage]].filter(Boolean) : this.level.gates;
    let x = fromX, y = fromY;

    const clearOfBlocks = (testX, testY, minOverlap = edgeBleed) => !blockers.some(other => {
      const size = other.shape === 'square'
        ? { w: other.size || 2, h: other.size || 2 } : this.pieceSize(other);
      const overlapX = Math.min(testX + w, other.x + size.w) - Math.max(testX, other.x);
      const overlapY = Math.min(testY + h, other.y + size.h) - Math.max(testY, other.y);
      return overlapX > minOverlap && overlapY > minOverlap;
    });
    // The board rim blocks movement beyond the edge, just like a wall.
    // Resolve collisions per axis so a blocked vertical move never freezes
    // valid horizontal movement (and vice versa).
    const canOccupy = (testX, testY) =>
      testX >= -edgeBleed && testY >= -edgeBleed &&
      testX + w <= this.level.cols + edgeBleed &&
      testY + h <= this.level.rows + edgeBleed &&
      clearOfBlocks(testX, testY);

    for (let i = 0; i < count; i++) {
      const nx = x + stepX, ny = y + stepY;
      let exit = null;
      // Detect the gate from the candidate bounds, not only the current
      // pointer direction. This keeps gate detection active while the
      // player adjusts alignment after a small initial wall penetration.
      if (nx < 0) exit = 'left';
      else if (nx + w > this.level.cols) exit = 'right';
      else if (ny < 0) exit = 'top';
      else if (ny + h > this.level.rows) exit = 'bottom';

      if (exit) {
        const laneStart = exit === 'left' || exit === 'right' ? ny : nx;
        const laneEnd = exit === 'left' || exit === 'right' ? ny + h : nx + w;
        const pieceSpan = exit === 'left' || exit === 'right' ? h : w;
        const fits = gates.some(g => {
          if (g.side !== exit || g.color.toLowerCase() !== piece.color.toLowerCase()) return false;
          const gateStart = g.lane;
          const gateEnd = g.lane + 2; // Every exit is exactly two grid cells long.
          const overlap = Math.max(0, Math.min(laneEnd, gateEnd) - Math.max(laneStart, gateStart));
          return overlap >= pieceSpan * 0.9;
        });

        if (fits) {
          // The 90%-alignment rule permits a tiny corner overlap at the gate lip.
          // Ignore only that sub-0.22-cell sliver; real blockers still stop the piece.
          if (!clearOfBlocks(nx, ny, 0.22)) break;
          const enteredDepth = exit === 'left' ? -nx
            : exit === 'right' ? nx + w - this.level.cols
            : exit === 'top' ? -ny : ny + h - this.level.rows;
          // The 90% rule is only for alignment along the wall, not penetration.
          // Consume once the block has crossed the visible wall thickness.
          const wallThickness = 6 / this.cell;
          if (enteredDepth >= wallThickness) return { x: nx, y: ny, exit };
          x = nx;
          y = ny;
          continue;
        }

        // The edge blocks only the component that pushes through it.
        // Keep the other free component following the pointer.
        const candidateX = x + stepX;
        if (canOccupy(candidateX, y)) x = candidateX;
        const candidateY = y + stepY;
        if (canOccupy(x, candidateY)) y = candidateY;
        continue;
      }

      // Test collision independently for each candidate position. When a
      // diagonal step is blocked, keep the unblocked component following the
      // pointer instead of freezing both axes (e.g. horizontal motion while
      // the pointer is vertically offset from the block).
      if (canOccupy(nx, ny)) {
        x = nx;
        y = ny;
      } else {
        // Resolve the free axis only. This is collision sliding, not corner
        // forgiveness: no extra turn or snap is introduced during dragging.
        const candidateX = x + stepX;
        if (canOccupy(candidateX, y)) x = candidateX;
        const candidateY = y + stepY;
        if (canOccupy(x, candidateY)) y = candidateY;
      }
    }
    return { x, y };
  }

  onUp(pointer) {
    if (this.isPaused || this.isConsuming || !this.selected) return;
    const piece = this.selected;
    const start = this.dragStart;
    const freeX = Number.isFinite(piece.visualTargetX) ? piece.visualTargetX : piece.x;
    const freeY = Number.isFinite(piece.visualTargetY) ? piece.visualTargetY : piece.y;
    const { w, h } = this.pieceSize(piece);
    const blockers = this.pieces.filter(other => other !== piece)
      .concat(this.level.obstacles || []);

    const clearAt = (x, y) => {
      if (x < 0 || y < 0 || x + w > this.level.cols || y + h > this.level.rows) return false;
      return blockers.every(other => {
        const size = other.shape === 'square'
          ? { w: other.size || 2, h: other.size || 2 }
          : this.pieceSize(other);
        return !(x < other.x + size.w && x + w > other.x &&
          y < other.y + size.h && y + h > other.y);
      });
    };

    // Snap directly from the block's actual drag endpoint. Resolve X and Y
    // independently; a blocked axis must not cancel movement on the other.
    const nearestGrid = (value, max) => {
      const low = Phaser.Math.Clamp(Math.floor(value), 0, max);
      const high = Phaser.Math.Clamp(Math.ceil(value), 0, max);
      return [...new Set([low, high])].sort((a, b) =>
        Math.abs(a - value) - Math.abs(b - value)
      );
    };

    const xOptions = nearestGrid(freeX, this.level.cols - w);
    const yOptions = nearestGrid(freeY, this.level.rows - h);
    let snappedX = xOptions[0];
    let snappedY = yOptions[0];

    // Prefer the nearest X at the current drag Y. If that exact combination
    // is blocked, try the other adjacent X grid line; do not jump to drag-start.
    let xAtDragY = xOptions.find(x => blockers.every(other => {
      const size = other.shape === 'square'
        ? { w: other.size || 2, h: other.size || 2 }
        : this.pieceSize(other);
      const overlapX = Math.min(x + w, other.x + size.w) - Math.max(x, other.x);
      const overlapY = Math.min(freeY + h, other.y + size.h) - Math.max(freeY, other.y);
      return !(overlapX > 0 && overlapY > 0);
    }));
    if (xAtDragY !== undefined) snappedX = xAtDragY;

    // Then resolve Y independently at the snapped X. If the nearest Y is
    // blocked, use the other adjacent grid line when it is clear.
    const yAtSnappedX = yOptions.find(y => clearAt(snappedX, y));
    if (yAtSnappedX !== undefined) snappedY = yAtSnappedX;

    // Keep the result on legal integer cells. If independent rounding still
    // creates a corner overlap, prefer a clear adjacent Y, not the drag origin.
    if (!clearAt(snappedX, snappedY)) {
      const alternateY = yOptions.find(y => clearAt(snappedX, y));
      if (alternateY !== undefined) snappedY = alternateY;
      else {
        const alternateX = xOptions.find(x => clearAt(x, snappedY));
        if (alternateX !== undefined) snappedX = alternateX;
      }
    }

    // Last-resort safety for an impossible local corner: retain the nearest
    // legal grid location to the actual endpoint, never automatically reset
    // to the original drag position.
    if (!clearAt(snappedX, snappedY)) {
      const nearby = [];
      for (const x of xOptions) for (const y of yOptions) {
        if (clearAt(x, y)) nearby.push({ x, y });
      }
      if (nearby.length) {
        nearby.sort((a, b) =>
          (a.x - freeX) ** 2 + (a.y - freeY) ** 2 -
          ((b.x - freeX) ** 2 + (b.y - freeY) ** 2)
        );
        snappedX = nearby[0].x;
        snappedY = nearby[0].y;
      }
    }

    piece.x = snappedX;
    piece.y = snappedY;
    piece.visualTargetX = snappedX;
    piece.visualTargetY = snappedY;

    if (Math.abs(piece.x - freeX) > 0.001 || Math.abs(piece.y - freeY) > 0.001) {
      this.bumpPiece(piece, Math.sign(piece.x - freeX), Math.sign(piece.y - freeY));
    }

    this.selected = null;
    this.dragStart = null;
    this.dragPointer = null;
    this.dragAxis = null;
    this.lastDragPointer = null;
    this.settlePiece(piece);

    if (Math.abs(piece.x - start.px) > 0.001 || Math.abs(piece.y - start.py) > 0.001) this.moves++;
    this.message.setText('上下左右移动，寻找同色出口');
    this.draw();
  }

  pointToCell(x, y) {
    const col = Math.floor((x - this.boardX) / this.cell);
    const row = Math.floor((y - this.boardY) / this.cell);
    if (col < 0 || row < 0 || col >= this.level.cols || row >= this.level.rows) return null;
    return { x: col, y: row };
  }

  pieceSize(p) {
    if (p.shape === 'square') return { w: p.size || 2, h: p.size || 2 };
    return p.axis === 'h' ? { w: p.len, h: 1 } : { w: 1, h: p.len };
  }

  contains(p, x, y) {
    const { w, h } = this.pieceSize(p);
    return x >= p.x && x < p.x + w && y >= p.y && y < p.y + h;
  }

  gateFor(p, side, laneStart, laneEnd) {
    const color = p.color.toLowerCase();
    const availableGates = this.level.sequentialGates ? [this.level.gates[this.gateStage]].filter(Boolean) : this.level.gates;
    return availableGates.some(g =>
      g.side === side &&
      g.color.toLowerCase() === color &&
      laneStart >= g.lane &&
      laneEnd <= g.lane + 2 - 1
    );
  }

  consumePieceAtGate(p, side) {
    if (this.isConsuming) return;
    this.isConsuming = true;
    this.selected = null;
    this.dragStart = null;
    const { w, h } = this.pieceSize(p);
    const startX = this.boardX + (p.x + w / 2) * this.cell;
    const startY = this.boardY + (p.y + h / 2) * this.cell;
    const color = Phaser.Display.Color.HexStringToColor(p.color).color;
    const visual = this.add.rectangle(
      startX, startY,
      Math.max(12, w * this.cell - 8),
      Math.max(12, h * this.cell - 8),
      color, 1
    ).setDepth(20).setStrokeStyle(2, 0xFFFFFF, 0.9);

    const direction = {
      left: [-this.cell * 0.8, 0],
      right: [this.cell * 0.8, 0],
      top: [0, -this.cell * 0.8],
      bottom: [0, this.cell * 0.8]
    }[side];

    this.pieces = this.pieces.filter(piece => piece.id !== p.id);
    this.moves++;
    const now = this.time.now;
    this.combo = this.lastConsumeAt && now - this.lastConsumeAt < 1800 ? this.combo + 1 : 1;
    this.lastConsumeAt = now;
    playWoodBreak(1 + Math.min(8, this.combo - 1) * 0.035);
    const unlockedNextGate = this.level.sequentialGates && this.level.gates.length > 0;
    if (unlockedNextGate) this.gateStage = (this.gateStage + 1) % this.level.gates.length;
    if (this.pieces.length === 0) {
      this.completed = true;
      this.isPaused = false;
      this.message.setText(this.levelIndex === LEVELS.length - 1
        ? '本轮完成！点击「再来一轮」从第一关开始'
        : '关卡完成！点击「下一关」继续');
    } else if (unlockedNextGate) {
      this.message.setText('第 ' + (this.gateStage + 1) + ' 扇门已开启，前一扇门已关闭');
    } else {
      this.message.setText('漂亮！方块被出口吸入了');
    }
    vibrateShort();
    const gatePoint = {
      left: [this.boardX, this.boardY + (p.y + h / 2) * this.cell],
      right: [this.boardX + this.boardW, this.boardY + (p.y + h / 2) * this.cell],
      top: [this.boardX + (p.x + w / 2) * this.cell, this.boardY],
      bottom: [this.boardX + (p.x + w / 2) * this.cell, this.boardY + this.boardH]
    }[side];
    this.emitGateBurst(gatePoint[0], gatePoint[1], color, side);
    this.draw();

    this.tweens.add({
      targets: visual,
      x: startX + direction[0],
      y: startY + direction[1],
      scaleX: 0.08,
      scaleY: 0.08,
      alpha: 0,
      duration: 390,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        visual.destroy();
        this.isConsuming = false;
        this.draw();
      }
    });
  }

  isAtExit(p) {
    const { w, h } = this.pieceSize(p);
    if (p.x + w <= 0) return this.gateFor(p, 'left', p.y, p.y + h - 1);
    if (p.x >= this.level.cols) return this.gateFor(p, 'right', p.y, p.y + h - 1);
    if (p.y + h <= 0) return this.gateFor(p, 'top', p.x, p.x + w - 1);
    if (p.y >= this.level.rows) return this.gateFor(p, 'bottom', p.x, p.x + w - 1);
    return false;
  }

  moveSelectedAxis(targetX, targetY, axis) {
    const p = this.selected;
    if (!p) return false;
    const others = this.pieces.filter(other => other !== p);
    const dx = axis === 'x' ? targetX - p.x : 0;
    const dy = axis === 'y' ? targetY - p.y : 0;
    const steps = Math.abs(dx || dy);
    const sx = Math.sign(dx), sy = Math.sign(dy);
    const { w, h } = this.pieceSize(p);
    let movedAny = false;

    for (let step = 0; step < steps; step++) {
      const nx = p.x + sx, ny = p.y + sy;

      // Board edges are blockers during snapping. Exit handling belongs
      // exclusively to the live drag path, never to pointer release.
      if (nx < 0 || ny < 0 || nx + w > this.level.cols || ny + h > this.level.rows) {
        this.bumpPiece(p, sx, sy);
        break;
      }

      let blocked = false;
      for (const other of [...others, ...(this.level.obstacles || [])]) {
        const size = other.shape === 'square'
          ? { w: other.size || 2, h: other.size || 2 }
          : this.pieceSize(other);
        if (nx < other.x + size.w && nx + w > other.x &&
            ny < other.y + size.h && ny + h > other.y) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        this.bumpPiece(p, sx, sy);
        break;
      }

      if (!Number.isFinite(p.renderX)) p.renderX = p.x;
      if (!Number.isFinite(p.renderY)) p.renderY = p.y;
      p.x = nx;
      p.y = ny;
      p.visualTargetX = nx;
      p.visualTargetY = ny;
      movedAny = true;
    }
    return movedAny;
  }

  settlePiece(p) {
    if (!p) return;
    p.visualTargetX = p.x;
    p.visualTargetY = p.y;
  }

  bumpPiece(p, dx, dy) {
    if (!p) return;
    this.tweens.killTweensOf(p);
    p.squashX = dx ? 0.94 : 1.04;
    p.squashY = dy ? 0.94 : 1.04;
    this.tweens.add({ targets: p, squashX: 1, squashY: 1, duration: 115, ease: 'Back.easeOut', onUpdate: () => this.draw() });
    vibrateShort();
  }

  emitGateBurst(x, y, color, side) {
    // Break into small shards at the gate mouth; the burst is biased outward
    // so the pieces visibly smash through the exit instead of exploding in place.
    const baseAngle = {
      left: Math.PI,
      right: 0,
      top: -Math.PI / 2,
      bottom: Math.PI / 2
    }[side];

    const flash = this.add.circle(x, y, 7, 0xFFFFFF, 0.9).setDepth(31);
    this.tweens.add({
      targets: flash,
      radius: 38,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy()
    });

    for (let i = 0; i < 30; i++) {
      const angle = baseAngle + Phaser.Math.FloatBetween(-0.9, 0.9);
      const distance = Phaser.Math.Between(42, 92);
      const size = Phaser.Math.Between(4, 10);
      const shard = this.add.rectangle(
        x, y, size, size * Phaser.Math.FloatBetween(0.55, 1.4), color, 1
      ).setDepth(32).setRotation(Phaser.Math.FloatBetween(-Math.PI, Math.PI));
      this.tweens.add({
        targets: shard,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        rotation: shard.rotation + Phaser.Math.FloatBetween(-2.8, 2.8),
        alpha: 0,
        scale: 0.18,
        duration: Phaser.Math.Between(520, 760),
        ease: 'Cubic.easeOut',
        onComplete: () => shard.destroy()
      });
    }

    // A few tiny white splinters add a crisp impact highlight.
    for (let i = 0; i < 12; i++) {
      const angle = baseAngle + Phaser.Math.FloatBetween(-0.75, 0.75);
      const distance = Phaser.Math.Between(30, 68);
      const spark = this.add.circle(x, y, Phaser.Math.FloatBetween(1.2, 2.2), 0xFFFFFF, 0.95)
        .setDepth(33);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(360, 560),
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }
}
