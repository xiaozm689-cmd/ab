import Phaser from 'phaser';
import { vibrateShort } from '../platform/runtime.js';
import { VISUAL, pieceColor } from '../theme/visual.js';

const LEVELS = [
  {
    cols: 5, rows: 5,
    gates: [
      { side: 'left', lane: 0, color: pieceColor('red') },
      { side: 'top', lane: 0, color: pieceColor('blue') },
      { side: 'right', lane: 3, color: pieceColor('green') },
      { side: 'bottom', lane: 2, color: pieceColor('yellow') },
      { side: 'left', lane: 4, color: pieceColor('purple') }
    ],
    pieces: [
      { id: 'red', color: pieceColor('red'), x: 1, y: 0, len: 2, axis: 'h' },
      { id: 'blue', color: pieceColor('blue'), x: 0, y: 1, len: 2, axis: 'v' },
      { id: 'green', color: pieceColor('green'), x: 3, y: 3, len: 2, axis: 'h' },
      { id: 'yellow', color: pieceColor('yellow'), x: 2, y: 2, len: 2, axis: 'v' },
      { id: 'purple', color: pieceColor('purple'), x: 0, y: 4, len: 2, axis: 'h' }
    ]
  },
  {
    cols: 6, rows: 6,
    gates: [
      { side: 'left', lane: 1, color: pieceColor('red') },
      { side: 'top', lane: 1, color: pieceColor('blue') },
      { side: 'bottom', lane: 3, color: pieceColor('green') },
      { side: 'right', lane: 4, color: pieceColor('yellow') },
      { side: 'left', lane: 5, color: pieceColor('purple') },
      { side: 'top', lane: 5, color: pieceColor('orange') }
    ],
    pieces: [
      { id: 'red', color: pieceColor('red'), x: 2, y: 1, len: 2, axis: 'h' },
      { id: 'blue', color: pieceColor('blue'), x: 1, y: 0, len: 2, axis: 'v' },
      { id: 'green', color: pieceColor('green'), x: 3, y: 2, len: 3, axis: 'v' },
      { id: 'yellow', color: pieceColor('yellow'), x: 1, y: 4, len: 2, axis: 'h' },
      { id: 'purple', color: pieceColor('purple'), x: 0, y: 5, len: 2, axis: 'h' },
      { id: 'orange', color: pieceColor('orange'), x: 5, y: 0, len: 2, axis: 'v' }
    ]
  },
  {
    cols: 7, rows: 7,
    gates: [
      { side: 'left', lane: 2, color: pieceColor('red') },
      { side: 'top', lane: 1, color: pieceColor('blue') },
      { side: 'top', lane: 4, color: pieceColor('purple') },
      { side: 'right', lane: 4, color: pieceColor('yellow') },
      { side: 'bottom', lane: 5, color: pieceColor('green') },
      { side: 'left', lane: 6, color: pieceColor('cyan') },
      { side: 'right', lane: 0, color: pieceColor('orange') }
    ],
    pieces: [
      { id: 'red', color: pieceColor('red'), x: 2, y: 2, len: 2, axis: 'h' },
      { id: 'blue', color: pieceColor('blue'), x: 1, y: 0, len: 3, axis: 'v' },
      { id: 'purple', color: pieceColor('purple'), x: 4, y: 1, len: 2, axis: 'v' },
      { id: 'yellow', color: pieceColor('yellow'), x: 3, y: 4, len: 2, axis: 'h' },
      { id: 'green', color: pieceColor('green'), x: 5, y: 4, len: 2, axis: 'v' },
      { id: 'cyan', color: pieceColor('cyan'), x: 0, y: 6, len: 2, axis: 'h' },
      { id: 'orange', color: pieceColor('orange'), x: 4, y: 0, len: 2, axis: 'h' }
    ]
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
    this.message = this.add.text(0, 0, '沿积木方向滑动，让它从同色出口离开', {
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
    this.message.setText('沿积木方向滑动，让它从同色出口离开');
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
      { x: w / 2 + 82, label: this.levelIndex < LEVELS.length - 1 ? '下一关' : '完成', action: 'next' }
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
      if (gate.side === 'left' || gate.side === 'right') {
        const x = gate.side === 'left' ? this.boardX - 4 : this.boardX + this.boardW - 4;
        const y = this.boardY + gate.lane * this.cell + this.cell * 0.29;
        g.fillStyle(color, 0.18);
        g.fillRoundedRect(x - 5, y, 10, this.cell * 0.42, 5);
        g.fillStyle(color, 1);
        g.fillRoundedRect(x - 3, y + 3, 6, this.cell * 0.34, 3);
        const ax = gate.side === 'left' ? x - 10 : x + 10;
        const bx = gate.side === 'left' ? x - 3 : x + 3;
        g.lineStyle(2, color, 0.9);
        g.lineBetween(ax, y + this.cell * 0.21, bx, y + this.cell * 0.21);
      } else {
        const x = this.boardX + gate.lane * this.cell + this.cell * 0.29;
        const y = gate.side === 'top' ? this.boardY - 4 : this.boardY + this.boardH - 4;
        g.fillStyle(color, 0.18);
        g.fillRoundedRect(x, y - 5, this.cell * 0.42, 10, 5);
        g.fillStyle(color, 1);
        g.fillRoundedRect(x + 3, y - 3, this.cell * 0.34, 6, 3);
      }
    }
  }

  drawPiece(p, selected) {
    const g = this.g;
    const x = this.boardX + p.x * this.cell + SHAPE.pieceInset;
    const y = this.boardY + p.y * this.cell + SHAPE.pieceInset;
    const pw = (p.axis === 'h' ? p.len : 1) * this.cell - SHAPE.pieceInset * 2;
    const ph = (p.axis === 'v' ? p.len : 1) * this.cell - SHAPE.pieceInset * 2;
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

    const across = p.axis === 'h' ? p.len : 1;
    const along = p.axis === 'v' ? p.len : 1;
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
    if (pointer.y > this.buttonY - 28 && pointer.y < this.buttonY + 28) {
      const button = this.buttons.find(b => Math.abs(pointer.x - b.x) < 60);
      if (button?.action === 'reset') this.loadLevel(this.levelIndex);
      else if (button?.action === 'next' && this.completed && this.levelIndex < LEVELS.length - 1) this.loadLevel(this.levelIndex + 1);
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
    if (!this.selected || !this.dragStart || !pointer.isDown) return;
    const delta = this.selected.axis === 'h'
      ? pointer.x - this.dragStart.x : pointer.y - this.dragStart.y;
    const steps = Math.round(delta / this.cell);
    this.moveSelected(this.dragStart.px + (this.selected.axis === 'h' ? steps : 0),
      this.dragStart.py + (this.selected.axis === 'v' ? steps : 0));
    this.draw();
  }

  onUp() {
    if (!this.selected) return;
    const piece = this.selected;
    this.selected = null;
    this.dragStart = null;
    if (this.isAtExit(piece)) {
      vibrateShort();
      this.pieces = this.pieces.filter(p => p.id !== piece.id);
      this.moves++;
      if (this.pieces.length === 0) {
        this.completed = true;
        this.message.setText(this.levelIndex === LEVELS.length - 1 ? '全部通关！' : '关卡完成！点击「下一关」继续');
      } else {
        this.message.setText('漂亮！继续清除其他积木');
      }
    } else {
      this.moves++;
      this.message.setText('继续寻找同色出口');
    }
    this.draw();
  }

  pointToCell(x, y) {
    const col = Math.floor((x - this.boardX) / this.cell);
    const row = Math.floor((y - this.boardY) / this.cell);
    if (col < 0 || row < 0 || col >= this.level.cols || row >= this.level.rows) return null;
    return { x: col, y: row };
  }

  contains(p, x, y) {
    return p.axis === 'h'
      ? y === p.y && x >= p.x && x < p.x + p.len
      : x === p.x && y >= p.y && y < p.y + p.len;
  }

  gateFor(p, side, lane) {
    return this.level.gates.some(g => g.side === side && g.lane === lane && g.color.toLowerCase() === p.color.toLowerCase());
  }

  isAtExit(p) {
    if (p.axis === 'h') {
      if (p.x < 0) return this.gateFor(p, 'left', p.y);
      if (p.x + p.len > this.level.cols) return this.gateFor(p, 'right', p.y);
    } else {
      if (p.y < 0) return this.gateFor(p, 'top', p.x);
      if (p.y + p.len > this.level.rows) return this.gateFor(p, 'bottom', p.x);
    }
    return false;
  }

  moveSelected(targetX, targetY) {
    const p = this.selected;
    const others = this.pieces.filter(other => other !== p);
    const horizontal = p.axis === 'h';
    const target = horizontal ? targetX : targetY;
    let current = horizontal ? p.x : p.y;
    const direction = Math.sign(target - current);
    if (!direction) return;
    let guard = 0;
    while (current !== target && guard++ < 30) {
      const next = current + direction;
      let side = null, lane = horizontal ? p.y : p.x;
      if (horizontal && next < 0) side = 'left';
      else if (horizontal && next + p.len > this.level.cols) side = 'right';
      else if (!horizontal && next < 0) side = 'top';
      else if (!horizontal && next + p.len > this.level.rows) side = 'bottom';

      if (side) {
        if (!this.gateFor(p, side, lane)) break;
        current = next;
        if (horizontal) p.x = current; else p.y = current;
        // Once the matching piece has crossed the gate, allow it to leave the board.
        continue;
      }

      const nx = horizontal ? next : p.x;
      const ny = horizontal ? p.y : next;
      let blocked = false;
      for (const other of others) {
        for (let k = 0; k < other.len; k++) {
          const ox = other.x + (other.axis === 'h' ? k : 0);
          const oy = other.y + (other.axis === 'v' ? k : 0);
          for (let j = 0; j < p.len; j++) {
            const px = nx + (horizontal ? j : 0);
            const py = ny + (horizontal ? 0 : j);
            if (px === ox && py === oy) blocked = true;
          }
        }
      }
      if (blocked) break;
      current = next;
      if (horizontal) p.x = current; else p.y = current;
    }
  }
}
