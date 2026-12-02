import Phaser from 'phaser';
import { vibrateShort } from '../platform/runtime.js';
import { VISUAL, pieceColor } from '../theme/visual.js';

function makePackedPieces(cols, rows, colors, squareOrigins = []) {
  const pieces = [];
  const occupied = new Set();
  const key = (x, y) => `${x},${y}`;

  for (const origin of squareOrigins) {
    pieces.push({
      id: `square-${origin.x}-${origin.y}`,
      color: pieceColor(colors[(Math.floor(origin.y / 2) + Math.floor(origin.x / 2)) % colors.length]),
      x: origin.x, y: origin.y, shape: 'square', size: 2
    });
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) occupied.add(key(origin.x + dx, origin.y + dy));
    }
  }

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (occupied.has(key(x, y))) continue;
      if (x + 1 >= cols || occupied.has(key(x + 1, y))) {
        throw new Error('Board layout cannot be tiled with 2x1 and 2x2 pieces');
      }
      const colorName = colors[(Math.floor(y / 2) + Math.floor(x / 2)) % colors.length];
      pieces.push({
        id: `domino-${x}-${y}`,
        color: pieceColor(colorName),
        x, y, len: 2, axis: 'h'
      });
      occupied.add(key(x, y));
      occupied.add(key(x + 1, y));
    }
  }
  return pieces.sort((a, b) => a.y - b.y || a.x - b.x);
}

const LEVELS = [
  {
    cols: 6, rows: 6,
    gates: [
      { side: 'top', lane: 0, length: 2, color: pieceColor('red') },
      { side: 'left', lane: 2, length: 2, color: pieceColor('blue') },
      { side: 'right', lane: 4, length: 2, color: pieceColor('green') }
    ],
    pieces: makePackedPieces(6, 6, ['red', 'blue', 'green'], [{ x: 2, y: 2 }])
  },
  {
    cols: 6, rows: 8,
    gates: [
      { side: 'top', lane: 0, length: 2, color: pieceColor('red') },
      { side: 'right', lane: 2, length: 2, color: pieceColor('blue') },
      { side: 'bottom', lane: 4, length: 2, color: pieceColor('green') }
    ],
    pieces: makePackedPieces(6, 8, ['red', 'blue', 'green'], [{ x: 2, y: 2 }, { x: 2, y: 6 }])
  },
  {
    cols: 8, rows: 8,
    gates: [
      { side: 'top', lane: 0, length: 2, color: pieceColor('red') },
      { side: 'left', lane: 4, length: 2, color: pieceColor('blue') },
      { side: 'right', lane: 4, length: 2, color: pieceColor('green') }
    ],
    pieces: makePackedPieces(8, 8, ['red', 'blue', 'green'], [{ x: 2, y: 2 }, { x: 4, y: 4 }, { x: 0, y: 6 }])
  }
];

const COLORS = VISUAL.colors;
const TYPE = VISUAL.typography;
const SHAPE = VISUAL.geometry;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
    this.levelIndex = 0;
    this.moves = 0;
    this.pieces = [];
    this.selected = null;
    this.dragStart = null;
    this.completed = false;
    this.g = null;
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

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);
    this.scale.on('resize', this.layout, this);

    this.loadLevel(0);
    this.layout();
  }

  loadLevel(index) {
    this.levelIndex = index;
    const source = LEVELS[index];
    this.level = source;
    this.pieces = source.pieces.map(p => ({ ...p }));
    this.moves = 0;
    this.selected = null;
    this.dragStart = null;
    this.completed = false;
    this.message.setText('上下左右拖动方块，让它从同色出口离开');
    this.layout();
    this.draw();
  }

  layout() {
    if (!this.g || !this.level) return;
    const w = this.scale.width, h = this.scale.height;
    this.title.setPosition(w / 2, Math.max(36, h * 0.065));
    this.subtitle.setPosition(w / 2, h * 0.125);
    this.levelText.setPosition(w / 2, h * 0.19);
    this.message.setPosition(w / 2, h * 0.235);
    const availableW = w - 48;
    const availableH = h * 0.48;
    this.cell = Math.floor(Math.min(availableW / this.level.cols, availableH / this.level.rows, SHAPE.maxCellSize));
    this.cell = Math.max(SHAPE.minCellSize, this.cell);
    this.boardW = this.cell * this.level.cols;
    this.boardH = this.cell * this.level.rows;
    this.boardX = (w - this.boardW) / 2;
    this.boardY = Math.max(h * 0.29, (h - this.boardH) / 2 + 6);
    this.footer.setPosition(w / 2, h - 34);
    this.buttonY = h - 88;
    this.buttons = [
      { x: w / 2 - 82, label: '重置', action: 'reset' },
      { x: w / 2 + 82, label: this.levelIndex < LEVELS.length - 1 ? '下一关' : '再来一轮', action: 'next' }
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
    for (const p of this.pieces) this.drawPiece(p, p === this.selected);
    this.drawButtons();
    this.levelText.setText('关卡 ' + (this.levelIndex + 1) + ' / 3     剩余 ' + this.pieces.length + ' 块     移动 ' + this.moves + ' 次');
  }

  drawGates() {
    const g = this.g;
    for (const gate of this.level.gates) {
      const color = Phaser.Display.Color.HexStringToColor(gate.color).color;
      const span = (gate.length || 2) * this.cell;
      if (gate.side === 'left' || gate.side === 'right') {
        const x = gate.side === 'left' ? this.boardX - 4 : this.boardX + this.boardW - 4;
        const y = this.boardY + gate.lane * this.cell + this.cell * 0.08;
        g.fillStyle(color, 0.16);
        g.fillRoundedRect(x - 6, y, 12, span - this.cell * 0.16, 6);
        g.fillStyle(color, 1);
        g.fillRoundedRect(x - 3, y + 4, 6, span - this.cell * 0.16 - 8, 3);
        g.lineStyle(2, color, 0.95);
        const midY = y + span / 2 - this.cell * 0.08;
        g.lineBetween(gate.side === 'left' ? x - 11 : x + 5, midY,
          gate.side === 'left' ? x - 5 : x + 11, midY);
      } else {
        const x = this.boardX + gate.lane * this.cell + this.cell * 0.08;
        const y = gate.side === 'top' ? this.boardY - 4 : this.boardY + this.boardH - 4;
        g.fillStyle(color, 0.16);
        g.fillRoundedRect(x, y - 6, span - this.cell * 0.16, 12, 6);
        g.fillStyle(color, 1);
        g.fillRoundedRect(x + 4, y - 3, span - this.cell * 0.16 - 8, 6, 3);
      }
    }
  }

  drawPiece(p, selected) {
    const g = this.g;
    const x = this.boardX + p.x * this.cell + SHAPE.pieceInset;
    const y = this.boardY + p.y * this.cell + SHAPE.pieceInset;
    const { w: pieceW, h: pieceH } = this.pieceSize(p);
    const pw = pieceW * this.cell - SHAPE.pieceInset * 2;
    const ph = pieceH * this.cell - SHAPE.pieceInset * 2;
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
      const active = button.action === 'reset' || this.completed;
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

  onDown(pointer) {
    if (this.isConsuming) return;
    if (pointer.y > this.buttonY - 28 && pointer.y < this.buttonY + 28) {
      const button = this.buttons.find(b => Math.abs(pointer.x - b.x) < 60);
      if (button?.action === 'reset') this.loadLevel(0);
      else if (button?.action === 'next' && this.completed) this.loadLevel((this.levelIndex + 1) % LEVELS.length);
      return;
    }
    if (this.completed) return;
    const cell = this.pointToCell(pointer.x, pointer.y);
    if (!cell) return;
    const piece = this.pieces.find(p => this.contains(p, cell.x, cell.y));
    if (!piece) return;
    this.selected = piece;
    this.dragStart = { x: pointer.x, y: pointer.y, px: piece.x, py: piece.y };
    this.draw();
  }

  onMove(pointer) {
    if (this.isConsuming || !this.selected || !this.dragStart || !pointer.isDown) return;
    this.selected.x = this.dragStart.px;
    this.selected.y = this.dragStart.py;
    const dx = pointer.x - this.dragStart.x;
    const dy = pointer.y - this.dragStart.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.moveSelected(this.dragStart.px + Math.round(dx / this.cell), this.dragStart.py);
    } else {
      this.moveSelected(this.dragStart.px, this.dragStart.py + Math.round(dy / this.cell));
    }
    this.draw();
  }

  onUp() {
    if (this.isConsuming || !this.selected) return;
    const piece = this.selected;
    this.selected = null;
    this.dragStart = null;
    if (this.isAtExit(piece)) {
      vibrateShort();
      this.pieces = this.pieces.filter(p => p.id !== piece.id);
      this.moves++;
      if (this.pieces.length === 0) {
        this.completed = true;
        this.message.setText(this.levelIndex === LEVELS.length - 1 ? '本轮完成！点击「再来一轮」从第一关开始' : '关卡完成！点击「下一关」继续');
      } else {
        this.message.setText('漂亮！继续清除其他积木');
      }
    } else {
      this.moves++;
      this.message.setText('上下左右移动，寻找同色出口');
    }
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
    return this.level.gates.some(g =>
      g.side === side &&
      g.color.toLowerCase() === color &&
      laneStart >= g.lane &&
      laneEnd <= g.lane + (g.length || 2) - 1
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
    if (this.pieces.length === 0) {
      this.completed = true;
      this.message.setText(this.levelIndex === LEVELS.length - 1
        ? '本轮完成！点击「再来一轮」从第一关开始'
        : '关卡完成！点击「下一关」继续');
    } else {
      this.message.setText('漂亮！方块被出口吸入了');
    }
    vibrateShort();
    this.draw();

    this.tweens.add({
      targets: visual,
      x: startX + direction[0],
      y: startY + direction[1],
      scaleX: 0.08,
      scaleY: 0.08,
      alpha: 0,
      duration: 190,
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

  moveSelected(targetX, targetY) {
    const p = this.selected;
    const others = this.pieces.filter(other => other !== p);
    let dx = targetX - p.x, dy = targetY - p.y;
    if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
    else dx = 0;
    const steps = Math.abs(dx || dy);
    const sx = Math.sign(dx), sy = Math.sign(dy);
    const { w, h } = this.pieceSize(p);
    for (let step = 0; step < steps; step++) {
      const nx = p.x + sx, ny = p.y + sy;
      let side = null;
      if (nx < 0) side = 'left';
      else if (nx + w > this.level.cols) side = 'right';
      else if (ny < 0) side = 'top';
      else if (ny + h > this.level.rows) side = 'bottom';
      if (side) {
        const laneStart = side === 'left' || side === 'right' ? ny : nx;
        const laneEnd = side === 'left' || side === 'right' ? ny + h - 1 : nx + w - 1;
        if (!this.gateFor(p, side, laneStart, laneEnd)) break;
      }
      let blocked = false;
      for (const other of others) {
        const size = this.pieceSize(other);
        if (nx < other.x + size.w && nx + w > other.x && ny < other.y + size.h && ny + h > other.y) {
          blocked = true;
          break;
        }
      }
      if (blocked) break;
      p.x = nx;
      p.y = ny;
      if (side) {
        this.consumePieceAtGate(p, side);
        return;
      }
    }
  }}
