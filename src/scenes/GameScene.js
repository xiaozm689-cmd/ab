import Phaser from 'phaser';
import { vibrateShort, playWoodBreak, setSoundEnabled, setMusicEnabled, isSoundEnabled, isMusicEnabled } from '../platform/runtime.js';
import { VISUAL } from '../theme/visual.js';
import { drawIcon, drawGameBackground, drawBoardBase, drawGates, drawObstacle, drawPiece, emitGateBurst } from '../assets/assets.js';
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
    this.powerUps = { freeze: 0, rocket: 0 };
    this.freezeRemainingMs = 0;
    this.stopFreezeAtmosphere();
    this.rocketTargeting = false;
  }

  create() {
    // Temporary browser-only test switch: append ?test=1 to the URL.
    this.powerUpTestMode = new URLSearchParams(window.location.search).get('test') === '1';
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
     this.timerText = this.add.text(0, 0, '02:00', {
      fontFamily: TYPE.family, fontSize: TYPE.bodySize, fontStyle: 'bold',
      color: COLORS.levelText
    }).setOrigin(0, 0.5).setDepth(40);
    this.topIconsG = this.add.graphics().setDepth(40);
    this.powerUpsG = this.add.graphics().setDepth(40);
    this.freezeFxG = this.add.graphics().setDepth(36);
    this.freezeSnow = [];
    this.bombFxG = this.add.graphics().setDepth(36);
    this.bombFxParticles = [];
    this.bombFxRemainingMs = 0;
    this.bombFxActive = false;
    this.bombFxElapsedMs = 0;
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
    const elapsed = Math.max(0, delta);
    // Keep the blast animation alive even if the bomb clears the final tile and opens the result panel.
    if (this.bombFxActive) {
      if (!this.rocketTargeting) {
        this.bombFxRemainingMs = Math.max(0, this.bombFxRemainingMs - elapsed);
        if (this.bombFxRemainingMs <= 0) this.stopBombAtmosphere();
      }
      if (this.bombFxActive) this.drawBombAtmosphere(elapsed);
    }
    if (!this.isPaused && !this.completed && !this.timeExpired) {
      const elapsed = Math.max(0, delta);
      if (this.freezeRemainingMs > 0) {
        this.freezeRemainingMs = Math.max(0, this.freezeRemainingMs - elapsed);
        // Refresh the duration bar and icy perimeter while frozen.
        this.drawPowerUps();
        this.drawFreezeAtmosphere(delta);
        if (this.freezeRemainingMs <= 0) this.stopFreezeAtmosphere();
      } else {
        this.countdownAccumulator += elapsed;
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
    this.freezeRemainingMs = 0;
    this.stopFreezeAtmosphere();
    this.stopBombAtmosphere();
    this.rocketTargeting = false;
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
     const statusY = Math.max(28, h * 0.075);
    this.timerText?.setPosition(52, statusY);
    this.drawTopIcons();
    this.message.setPosition(w / 2, h * 0.235);
    const availableW = w - 48;
    const availableH = h * 0.42;
    this.cell = Math.floor(Math.min(availableW / this.level.cols, availableH / this.level.rows, SHAPE.maxCellSize));
    this.cell = Math.max(SHAPE.minCellSize, this.cell);
    this.boardW = this.cell * this.level.cols;
    this.boardH = this.cell * this.level.rows;
    this.boardX = (w - this.boardW) / 2;
    this.boardY = Math.max(h * 0.13, (h - this.boardH) / 2 - 8);
     this.draw();
  }

  draw() {
    if (!this.g || !this.level) return;
    const g = this.g, w = this.scale.width, h = this.scale.height;
    g.clear();
    drawGameBackground(this);
    drawBoardBase(this);
    drawGates(this);
    for (const obstacle of (this.level.obstacles || [])) drawObstacle(this, obstacle);
    // Draw idle pieces first and the actively dragged piece last.
    for (const p of this.pieces) {
      if (p !== this.selected) drawPiece(this, p, false);
    }
    if (this.selected && this.pieces.includes(this.selected)) drawPiece(this, this.selected, true);
     this.updateTimerText();
    this.drawTopIcons();
    this.drawPowerUps();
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

  drawPowerUps() {
    if (!this.powerUpsG) return;
    const g = this.powerUpsG;
    const y = this.scale.height - 42;
    const cx = this.scale.width / 2;
    const items = [
      { type: 'freeze', x: cx - 34, count: this.powerUps.freeze, color: 0x36BDE8, active: this.freezeRemainingMs > 0 },
      { type: 'rocket', x: cx + 34, count: this.powerUps.rocket, color: 0xF08A36, active: this.rocketTargeting }
    ];
    g.clear();
    this.powerUpHitRects = [];
    for (const item of items) {
      const available = item.count > 0;
      const tint = available ? item.color : 0xAAB2BE;
      drawIcon(g, item.x, y, 17, item.type, tint, available);
      if (item.type === 'freeze' && this.freezeRemainingMs > 0) {
        const progress = Phaser.Math.Clamp(this.freezeRemainingMs / 30000, 0, 1);
        g.fillStyle(0xDCEAF3, 0.72);
        g.fillRoundedRect(item.x - 17, y + 22, 34, 4, 2);
        if (progress > 0) {
          g.fillStyle(0x36BDE8, 1);
          g.fillRoundedRect(item.x - 17, y + 22, 34 * progress, 4, 2);
        }
      }
      this.powerUpHitRects.push({ type: item.type, x: item.x, y, r: 27 });
    }
  }

  startFreezeAtmosphere() {
    if (!this.freezeFxG || !this.boardW) return;
    this.freezeSnow = Array.from({ length: 150 }, () => ({
      x: Phaser.Math.FloatBetween(0, this.scale.width),
      y: Phaser.Math.FloatBetween(0, this.scale.height),
      speed: Phaser.Math.FloatBetween(24, 78),
      drift: Phaser.Math.FloatBetween(-22, 22),
      size: Phaser.Math.FloatBetween(1.2, 3.6),
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
    })).filter(p => !this.isInsideBoard(p.x, p.y));
    this.drawFreezeAtmosphere(0);
  }

  isInsideBoard(x, y, padding = 3) {
    return x >= this.boardX - padding && x <= this.boardX + this.boardW + padding &&
      y >= this.boardY - padding && y <= this.boardY + this.boardH + padding;
  }

  drawFreezeAtmosphere(delta = 0) {
    if (!this.freezeFxG || this.freezeRemainingMs <= 0 || !this.boardW) return;
    const g = this.freezeFxG, w = this.scale.width, h = this.scale.height;
    const left = this.boardX - 9, top = this.boardY - 9;
    const right = this.boardX + this.boardW + 9, bottom = this.boardY + this.boardH + 9;
    g.clear();
    // Cover every area surrounding the board with a translucent icy veil.
    g.fillStyle(0x9DEBFF, 0.18);
    g.fillRect(0, 0, w, Math.max(0, top));
    g.fillRect(0, bottom, w, Math.max(0, h - bottom));
    g.fillRect(0, top, Math.max(0, left), Math.max(0, bottom - top));
    g.fillRect(right, top, Math.max(0, w - right), Math.max(0, bottom - top));
    // Frosted bands and snow banks make the whole outer field read as frozen.
    g.fillStyle(0xDDF8FF, 0.18);
    g.fillRect(0, 0, w, 18); g.fillRect(0, h - 24, w, 24);
    g.fillRect(0, 0, 18, h); g.fillRect(w - 18, 0, 18, h);
    g.lineStyle(2, 0xD9F7FF, 0.72);
    g.strokeRoundedRect(left, top, right - left, bottom - top, 13);
    // Ice crystals distributed around all four outside zones.
    for (let i = 0; i < 34; i++) {
      const edge = i % 4;
      const t = (i * 0.61803398875) % 1;
      const x = edge === 2 ? left * t : edge === 3 ? right + (w - right) * t : t * w;
      const y = edge === 0 ? top * t : edge === 1 ? bottom + (h - bottom) * t : top + t * (bottom - top);
      if (this.isInsideBoard(x, y, 10)) continue;
      const r = 3 + (i % 4) * 1.2;
      g.lineStyle(1.2, 0xF2FDFF, 0.62);
      g.lineBetween(x - r, y, x + r, y);
      g.lineBetween(x, y - r, x, y + r);
      g.lineBetween(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7);
      g.lineBetween(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7);
    }
    const dt = Math.max(0, delta) / 1000;
    for (const flake of this.freezeSnow) {
      flake.y += flake.speed * dt;
      flake.x += (flake.drift + Math.sin(this.time.now / 360 + flake.phase) * 18) * dt;
      if (flake.y > h + 8) { flake.y = -8; flake.x = Phaser.Math.Between(0, w); }
      if (flake.x < -8) flake.x = w + 8;
      if (flake.x > w + 8) flake.x = -8;
      if (this.isInsideBoard(flake.x, flake.y, 7)) continue;
      g.fillStyle(0xF4FDFF, 0.88);
      g.fillCircle(flake.x, flake.y, flake.size);
      g.fillStyle(0x79DFFF, 0.5);
      g.fillCircle(flake.x + flake.size * 1.4, flake.y - flake.size, flake.size * 0.48);
    }
  }

  stopFreezeAtmosphere() {
    if (this.freezeFxG) this.freezeFxG.clear();
    this.freezeSnow = [];
  }

  startBombAtmosphere() {
    if (!this.bombFxG || !this.boardW) return;
    this.bombFxActive = true;
    this.bombFxRemainingMs = 0;
    this.bombFxElapsedMs = 0;
    this.bombFxBursts = [];
    // First warn, then sweep the perimeter, then send incoming streaks before blasts begin.
    this.bombFxPreludeMs = 1750;
    this.bombFxNextBurstMs = this.bombFxPreludeMs;
    this.bombFxParticles = [];
    this.drawBombAtmosphere(0);
  }

  drawBombAtmosphere(delta = 0) {
    if (!this.bombFxG || !this.bombFxActive) return;
    const g = this.bombFxG;
    const w = this.scale.width, h = this.scale.height;
    const dt = Math.max(0, delta) / 1000;
    const l = Math.max(0, this.boardX - 10), t = Math.max(0, this.boardY - 10);
    const r = Math.min(w, this.boardX + this.boardW + 10);
    const b = Math.min(h, this.boardY + this.boardH + 10);
    this.bombFxElapsedMs += Math.max(0, delta);
    const now = this.bombFxElapsedMs;
    const time = now / 1000;
    const prelude = this.bombFxPreludeMs || 1750;

    // Repeated impacts start only after the warning / approach / incoming sequence.
    while (now >= this.bombFxNextBurstMs) {
      const side = Math.floor((this.bombFxNextBurstMs - prelude) / 300) % 4;
      let x, y;
      if (side === 0) { x = Phaser.Math.FloatBetween(20, Math.max(21, w - 20)); y = Phaser.Math.FloatBetween(0, Math.max(8, t)); }
      else if (side === 1) { x = Phaser.Math.FloatBetween(20, Math.max(21, w - 20)); y = Phaser.Math.FloatBetween(Math.min(h - 8, b), h); }
      else if (side === 2) { x = Phaser.Math.FloatBetween(0, Math.max(8, l)); y = Phaser.Math.FloatBetween(t, b); }
      else { x = Phaser.Math.FloatBetween(Math.min(w - 8, r), w); y = Phaser.Math.FloatBetween(t, b); }
      const debris = Array.from({ length: 22 }, () => {
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const speed = Phaser.Math.FloatBetween(90, 275);
        return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: Phaser.Math.FloatBetween(.4, 1), maxLife: 1, size: Phaser.Math.FloatBetween(2, 5) };
      });
      this.bombFxBursts.push({ x, y, born: now, size: Phaser.Math.FloatBetween(25, 42), debris });
      this.bombFxNextBurstMs += 300;
    }

    g.clear();

    // All warning, smoke and light effects are drawn in the margins around the board.
    const topH = Math.max(0, t), bottomY = Math.min(h, b), bottomH = Math.max(0, h - bottomY);
    const leftW = Math.max(0, l), rightX = Math.min(w, r);
    const sideH = Math.max(0, b - t);
    const alarm = now < 650;
    const approach = now >= 450 && now < 1450;
    const incoming = now >= 1150 && now < prelude + 250;
    const alarmPulse = .5 + .5 * Math.sin(now / 65);

    // 1) Red warning lamps pulse around the entire perimeter.
    const warningAlpha = alarm ? .12 + alarmPulse * .27 : now < 1050 ? .08 : .025;
    g.fillStyle(0x7F1015, warningAlpha);
    g.fillRect(0, 0, w, topH);
    g.fillRect(0, bottomY, w, bottomH);
    g.fillRect(0, t, leftW, sideH);
    g.fillRect(rightX, t, Math.max(0, w - rightX), sideH);
    if (alarm || now < 1050) {
      const lampAlpha = alarm ? .45 + alarmPulse * .45 : .16;
      g.lineStyle(alarm ? 5 : 2, 0xFF3038, lampAlpha);
      g.strokeRoundedRect(l, t, Math.max(0, r - l), Math.max(0, b - t), 12);
      for (let i = 0; i < 12; i++) {
        const phase = (i / 12 + now / 1250) % 1;
        const x = phase * w;
        const y = phase * h;
        g.fillStyle(0xFF3038, lampAlpha);
        g.fillCircle(x, t * .5, 3 + alarmPulse * 2);
        g.fillCircle(x, bottomY + bottomH * .5, 3 + alarmPulse * 2);
        g.fillCircle(l * .5, y, 3 + alarmPulse * 2);
        g.fillCircle(rightX + (w - rightX) * .5, y, 3 + alarmPulse * 2);
      }
    }

    // 2) Search beams sweep through the outer margins as the rumble approaches.
    if (approach) {
      const sweep = (now - 450) / 1000;
      const beamAlpha = .12 + .10 * Math.sin(now / 95);
      for (let i = 0; i < 3; i++) {
        const x = ((sweep * .7 + i / 3) % 1) * w;
        const y = ((sweep * .55 + i / 3) % 1) * h;
        g.fillStyle(0xF5D6A0, beamAlpha);
        if (topH > 0) g.fillTriangle(x - 15, 0, x + 15, 0, Math.max(0, Math.min(w, x + 48)), topH);
        if (bottomH > 0) g.fillTriangle(x - 15, h, x + 15, h, Math.max(0, Math.min(w, x - 48)), bottomY);
        if (leftW > 0) g.fillTriangle(0, y - 15, 0, y + 15, leftW, Math.max(t, Math.min(b, y + 42)));
        if (w - rightX > 0) g.fillTriangle(w, y - 15, w, y + 15, rightX, Math.max(t, Math.min(b, y - 42)));
      }
      // Wind-blown dust and grit travel along the perimeter, never across the tiles.
      for (let i = 0; i < 42; i++) {
        const phase = (i * .173 + time * .72) % 1;
        const edge = i % 4;
        const px = edge === 2 ? phase * leftW : edge === 3 ? rightX + phase * (w - rightX) : phase * w;
        const py = edge === 0 ? phase * topH : edge === 1 ? bottomY + phase * bottomH : t + phase * sideH;
        if (this.isInsideBoard(px, py, 5)) continue;
        const drift = Math.sin(time * 8 + i) * 7;
        g.lineStyle(i % 3 === 0 ? 2 : 1, 0xC6A18A, .18 + .18 * Math.sin(time * 5 + i) ** 2);
        g.lineBetween(px, py, px + (edge < 2 ? drift : edge === 2 ? 10 : -10), py + (edge < 2 ? (edge === 0 ? 8 : -8) : drift));
      }
    }

    // 3) Incoming glowing streaks descend toward the outside edges immediately before impact.
    if (incoming) {
      const progress = Phaser.Math.Clamp((now - 1150) / 600, 0, 1);
      for (let i = 0; i < 10; i++) {
        const phase = (i / 10 + progress * 1.35) % 1;
        const side = i % 4;
        let x, y, ex, ey;
        if (side === 0) { x = phase * w; y = -24; ex = x + 18; ey = Math.min(t, 38 + progress * Math.max(0, t - 38)); }
        else if (side === 1) { x = phase * w; y = h + 24; ex = x - 18; ey = Math.max(b, h - 38 - progress * Math.max(0, h - b - 38)); }
        else if (side === 2) { x = -24; y = t + phase * sideH; ex = Math.min(l, 38 + progress * Math.max(0, l - 38)); ey = y + 15; }
        else { x = w + 24; y = t + phase * sideH; ex = Math.max(r, w - 38 - progress * Math.max(0, w - r - 38)); ey = y - 15; }
        g.lineStyle(7, 0xFF5A24, .24);
        g.lineBetween(x, y, ex, ey);
        g.lineStyle(3, 0xFFD18A, .9);
        g.lineBetween(x, y, ex, ey);
        g.fillStyle(0xFFF0C0, .95);
        g.fillCircle(ex, ey, 3.5);
      }
    }

    // Low-contrast rolling smoke stays outside the playfield so every block remains readable.
    const smokeAlpha = now > 500 ? .12 : .04;
    g.fillStyle(0x28140F, smokeAlpha);
    g.fillRect(0, 0, w, topH);
    g.fillRect(0, bottomY, w, bottomH);
    g.fillRect(0, t, leftW, sideH);
    g.fillRect(rightX, t, Math.max(0, w - rightX), sideH);
    for (let i = 0; i < 24; i++) {
      const phase = (time * .13 + i * .137) % 1;
      const side = i % 4;
      const along = (i * .618 + time * .05) % 1;
      const x = side === 2 ? l * along : side === 3 ? rightX + (w - rightX) * along : along * w;
      const y = side === 0 ? t * along : side === 1 ? bottomY + bottomH * along : t + along * sideH;
      const radius = 12 + phase * 23;
      g.fillStyle(i % 2 ? 0x55403A : 0x876052, smokeAlpha * (.7 + phase));
      g.fillCircle(x, y, radius);
    }

    // 4) The blast wave arrives: bright fireballs, thick shock rings, sparks and soot.
    for (const blast of this.bombFxBursts) {
      const age = (now - blast.born) / 1000;
      if (age > 1.05) continue;
      const life = Math.max(0, 1 - age / .72);
      const flash = Math.max(0, 1 - age / .18);
      const radius = blast.size + age * 115;
      g.fillStyle(0xFF3B16, flash * .5);
      g.fillCircle(blast.x, blast.y, blast.size * (1 + age * 2.2));
      g.fillStyle(0xFF8A24, flash * .78);
      g.fillCircle(blast.x, blast.y, blast.size * .72 * (1 + age));
      g.fillStyle(0xFFF0B0, flash * .95);
      g.fillCircle(blast.x, blast.y, blast.size * .28);
      for (let ring = 0; ring < 3; ring++) {
        const ringAge = Math.max(0, age - ring * .075);
        const ringRadius = blast.size * .35 + ringAge * (145 + ring * 35);
        const alpha = Math.max(0, 1 - ringAge / .72);
        g.lineStyle(7 - ring * 1.7, ring === 0 ? 0xFFF0B0 : ring === 1 ? 0xFF8A24 : 0xE94320, alpha * .9);
        g.strokeCircle(blast.x, blast.y, ringRadius);
      }
      for (let ray = 0; ray < 12; ray++) {
        const angle = ray * Math.PI / 6 + age * 2.2;
        const inner = blast.size * .55 + age * 28;
        const outer = inner + (1 - Math.min(1, age)) * 27;
        g.lineStyle(3, ray % 2 ? 0xFFB13B : 0xFF5424, life * .9);
        g.lineBetween(blast.x + Math.cos(angle) * inner, blast.y + Math.sin(angle) * inner,
          blast.x + Math.cos(angle) * outer, blast.y + Math.sin(angle) * outer);
      }
      for (const p of blast.debris) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= .985; p.vy = p.vy * .985 + 95 * dt; p.life -= dt;
        if (p.life <= 0) continue;
        const alpha = p.life / p.maxLife;
        g.lineStyle(p.size, 0xFF762C, alpha);
        g.lineBetween(p.x, p.y, p.x - p.vx * .035, p.y - p.vy * .035);
        g.fillStyle(0xFFD08A, alpha);
        g.fillCircle(p.x, p.y, p.size * .55);
      }
      for (let puff = 0; puff < 7; puff++) {
        const angle = puff * Math.PI * 2 / 7 + age * .8;
        const distance = 10 + age * 48;
        g.fillStyle(0x382B27, life * .25);
        g.fillCircle(blast.x + Math.cos(angle) * distance, blast.y + Math.sin(angle) * distance, 7 + age * 17);
      }
    }
    this.bombFxBursts = this.bombFxBursts.filter(blast => now - blast.born < 1100);
  }

  stopBombAtmosphere() {
    if(this.bombFxG)this.bombFxG.clear();
    this.bombFxParticles=[];this.bombFxBursts=[];this.bombFxNextBurstMs=0;this.bombFxRemainingMs=0;this.bombFxActive=false;this.bombFxElapsedMs=0;
  }

  grantPowerUp(type) {
    if (!Object.prototype.hasOwnProperty.call(this.powerUps, type)) return;
    this.powerUps[type] = Math.min(9, this.powerUps[type] + 1);
    this.drawPowerUps();
  }

  requestPowerUpAd(type) {
    // Browser test mode simulates a completed rewarded-ad callback.
    // Production builds must grant only from the platform SDK's completion callback.
    if (this.powerUpTestMode) {
      this.grantPowerUp(type);
      return;
    }
    const toast = this.add.text(this.scale.width / 2, this.scale.height - 92,
      '当前版本暂未接入激励广告', {
        fontFamily: TYPE.family, fontSize: '14px', color: '#FFFFFF',
        backgroundColor: '#263247', padding: { x: 12, y: 8 }
      }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: toast, alpha: 0, delay: 1500, duration: 350, onComplete: () => toast.destroy() });
  }

  activatePowerUp(type) {
    if (!this.powerUps[type]) return false;
    this.powerUps[type]--;
    if (type === 'freeze') {
      this.freezeRemainingMs = 30000;
      this.rocketTargeting = false;
      this.startFreezeAtmosphere();
    } else if (type === 'rocket') {
      this.rocketTargeting = true;
      this.startBombAtmosphere();
    }
    this.drawPowerUps();
    return true;
  }

  eliminatePieceWithRocket(piece) {
    if (!piece || !this.pieces.includes(piece) || this.isConsuming) return;
    const { w, h } = this.pieceSize(piece);
    const x = this.boardX + (piece.x + w / 2) * this.cell;
    const y = this.boardY + (piece.y + h / 2) * this.cell;
    const color = Phaser.Display.Color.HexStringToColor(piece.color).color;
    this.rocketTargeting = false;
    // Let the warning sequence finish and keep the blast visible after the target is hit.\n    this.bombFxRemainingMs = Math.max(1600, (this.bombFxPreludeMs || 1750) + 1250 - this.bombFxElapsedMs);
    this.pieces = this.pieces.filter(p => p !== piece);
    this.moves++;
    playWoodBreak(1.15);
    vibrateShort();
    const burst = this.add.circle(x, y, 8, 0xFFFFFF, 0.95).setDepth(34);
    this.tweens.add({ targets: burst, radius: Math.max(30, this.cell * 0.65), alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => burst.destroy() });
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI * 2 * i / 16;
      const shard = this.add.rectangle(x, y, 5, 8, color, 1).setDepth(34).setRotation(angle);
      this.tweens.add({ targets: shard, x: x + Math.cos(angle) * this.cell * 0.7, y: y + Math.sin(angle) * this.cell * 0.7, alpha: 0, scale: 0.2, rotation: angle + 1.5, duration: 360, ease: 'Cubic.easeOut', onComplete: () => shard.destroy() });
    }
    if (this.pieces.length === 0) {
      this.completed = true;
      this.isPaused = true;
      this.message.setText('关卡完成！');
      this.showPauseOverlay();
    }
    this.draw();
  }

  drawTopIcons() {
    if (!this.topIconsG) return;
    const g = this.topIconsG;
    const x = this.scale.width - 42;
    const y = Math.max(28, this.scale.height * 0.075);
    g.clear();
    drawIcon(g, x, y, 13, 'pause', 0x536174, true);
    this.pauseIconHit = { x, y, r: 25 };
    // Small clock symbol sits beside the numeric countdown.
    drawIcon(g, 28, y, 12, 'clock', 0x536174, true);
  }


  hidePauseOverlay() {
    if (!this.pausePanelG) return;
    this.pausePanelG.clear();
    this.pauseIconsG.clear();
    this.pauseTitle.setVisible(false);
    this.pauseHint.setVisible(false);
    this.pauseActionRects = [];
    this.pausePanelBounds = null;
  }

  showPauseOverlay() {
    if (!this.pausePanelG || !this.boardX) return;
    const g = this.pausePanelG;
    const x = this.boardX - 8, y = this.boardY - 8;
    const width = this.boardW + 16, height = this.boardH + 16;
    this.pausePanelBounds = { x, y, width, height };
    g.clear();
    g.fillStyle(0x172033, 0.93);
    g.fillRoundedRect(x, y, width, height, SHAPE.boardOuterRadius);
    g.lineStyle(2, 0xFFFFFF, 0.28);
    g.strokeRoundedRect(x, y, width, height, SHAPE.boardOuterRadius);
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    if (this.timeExpired || this.completed) {
      const line = this.timeExpired ? '时间到，太遗憾了！' : '恭喜通过，下一关更难了！';
      const fontSize = Math.min(24, Math.max(15, (width - 28) / (line.length * 1.05)));
      this.pauseTitle.setText(line).setFontSize(fontSize);
      this.pauseTitle.setPosition(centerX, centerY - 28).setVisible(true);
      this.pauseHint.setVisible(false);
    } else {
      this.pauseTitle.setText('游戏暂停').setFontSize(24);
      this.pauseTitle.setPosition(centerX, centerY - 62).setVisible(true);
      this.pauseHint.setText('休息一下，准备继续');
      this.pauseHint.setPosition(centerX, centerY - 24).setVisible(true);
    }

    const g2 = this.pauseIconsG;
    g2.clear();
    this.pauseActionRects = [];
    // Failure and victory get focused two-action panels. Ordinary pause
    // keeps the sound/music toggles and the return-to-levels action.
    const actions = this.timeExpired
      ? [
          { type: 'back', action: 'back', x: centerX - 52, y: centerY + 35, active: true },
          { type: 'ad', action: 'ad', x: centerX + 52, y: centerY + 35, active: true }
        ]
      : this.completed
        ? [
            { type: 'next', action: 'next', x: centerX, y: centerY + 35, active: true }
          ]
        : [
            { type: 'sound', action: 'sound', x: centerX - 52, y: centerY + 35, active: isSoundEnabled() },
            { type: 'music', action: 'music', x: centerX, y: centerY + 35, active: isMusicEnabled() },
            { type: 'back', action: 'back', x: centerX + 52, y: centerY + 35, active: true }
          ];
    for (const item of actions) {
      g2.fillStyle(0xFFFFFF, 1);
      g2.fillCircle(item.x, item.y, 20);
      drawIcon(g2, item.x, item.y, 12, item.type, 0x344054, item.active);
      this.pauseActionRects.push({ action: item.action, x: item.x, y: item.y, r: 24 });
    }
  }


   returnToLevelSelect() {
    // Explicitly stop the gameplay scene before returning. This guarantees a
    // clean scene lifecycle so the level cards can start a fresh game again.
    // Let Phaser start the selector and shut down this scene in one transition.
    // Avoid disabling input or queuing a separate stop before the transition.
    this.scene.start('LevelSelectScene');
  }

  onDown(pointer) {
    if (this.isPaused) {
      const hit = this.pauseActionRects.find(item =>
        Math.hypot(pointer.x - item.x, pointer.y - item.y) <= item.r
      );
      if (!hit) {
        const panel = this.pausePanelBounds;
        const insidePanel = panel &&
          pointer.x >= panel.x && pointer.x <= panel.x + panel.width &&
          pointer.y >= panel.y && pointer.y <= panel.y + panel.height;
        if (!insidePanel && !this.timeExpired && !this.completed) {
          this.isPaused = false;
          this.hidePauseOverlay();
          this.draw();
        }
        return;
      }
      if (hit.action === 'back') {
        this.returnToLevelSelect();
      } else if (hit.action === 'restart') {
        this.loadLevel(this.levelIndex);
      } else if (hit.action === 'next') {
        if (this.levelIndex < LEVELS.length - 1) this.loadLevel(this.levelIndex + 1);
        else this.returnToLevelSelect();
      } else if (hit.action === 'sound') {
        setSoundEnabled(!isSoundEnabled());
        this.showPauseOverlay();
      } else if (hit.action === 'music') {
        setMusicEnabled(!isMusicEnabled());
        this.showPauseOverlay();
      } else if (hit.action === 'ad') {
        // Browser test mode simulates a completed rewarded-ad callback.
        // Production builds must resume only from the platform SDK completion callback.
        if (this.powerUpTestMode) {
          this.timeRemaining = 30;
          this.countdownAccumulator = 0;
          this.timeExpired = false;
          this.isPaused = false;
          this.updateTimerText();
          this.hidePauseOverlay();
          this.draw();
        } else {
          const toast = this.add.text(this.scale.width / 2, this.scale.height - 92,
            '当前网页版本暂未接入激励广告', {
              fontFamily: TYPE.family, fontSize: '14px', color: '#FFFFFF',
              backgroundColor: '#263247', padding: { x: 12, y: 8 }
            }).setOrigin(0.5).setDepth(60);
          this.tweens.add({ targets: toast, alpha: 0, delay: 1500, duration: 350, onComplete: () => toast.destroy() });
        }
      }
      return;
    }
    if (this.pauseIconHit && Math.hypot(pointer.x - this.pauseIconHit.x, pointer.y - this.pauseIconHit.y) <= this.pauseIconHit.r) {
      this.isPaused = true;
      this.showPauseOverlay();
      return;
    }
    if (this.isConsuming) return;
    if (this.completed) return;
    const powerHit = (this.powerUpHitRects || []).find(item => Math.hypot(pointer.x - item.x, pointer.y - item.y) <= item.r);
    if (powerHit) {
      if (this.powerUps[powerHit.type] > 0) {
        if (powerHit.type === 'freeze') {
          this.activatePowerUp('freeze');
        } else if (powerHit.type === 'rocket') {
          if (this.rocketTargeting) {
            this.rocketTargeting = false;
            this.stopBombAtmosphere();
          } else this.activatePowerUp('rocket');
          this.drawPowerUps();
        }
      } else {
        this.requestPowerUpAd(powerHit.type);
      }
      return;
    }
    const cell = this.pointToCell(pointer.x, pointer.y);
    if (!cell) return;
    const piece = this.pieces.find(p => this.contains(p, cell.x, cell.y));
    if (!piece) return;
    if (this.rocketTargeting) {
      this.eliminatePieceWithRocket(piece);
      return;
    }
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
      this.isPaused = true;
      this.message.setText('关卡完成！');
      this.showPauseOverlay();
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
    emitGateBurst(this, gatePoint[0], gatePoint[1], color, side);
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


}
