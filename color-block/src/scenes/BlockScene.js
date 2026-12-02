import Phaser from 'phaser';

const PALETTE = {
  red:    { fill: 0xE98278, dark: 0xB95D56 },
  blue:   { fill: 0x78A9D8, dark: 0x4F7DAA },
  green:  { fill: 0x83B99A, dark: 0x56876B },
  yellow: { fill: 0xE7C36E, dark: 0xAE8C43 },
  purple: { fill: 0xA995CC, dark: 0x77649E },
  cyan:   { fill: 0x78BFC0, dark: 0x4C8F91 },
  orange: { fill: 0xE7A16C, dark: 0xB97647 }
};

const LEVELS = [
  {
    size: 5,
    blocks: [
      { id: 'red', color: 'red', axis: 'h', x: 1, y: 2, len: 2, exit: 'left' },
      { id: 'blue', color: 'blue', axis: 'v', x: 0, y: 1, len: 2, exit: 'top' },
      { id: 'green', color: 'green', axis: 'v', x: 4, y: 1, len: 2, exit: 'bottom' },
      { id: 'yellow', color: 'yellow', axis: 'h', x: 2, y: 0, len: 2, exit: 'right' },
      { id: 'purple', color: 'purple', axis: 'v', x: 2, y: 3, len: 2, exit: 'bottom' }
    ]
  },
  {
    size: 6,
    blocks: [
      { id: 'red', color: 'red', axis: 'h', x: 1, y: 2, len: 2, exit: 'left' },
      { id: 'blue', color: 'blue', axis: 'v', x: 0, y: 1, len: 2, exit: 'top' },
      { id: 'green', color: 'green', axis: 'v', x: 5, y: 2, len: 2, exit: 'bottom' },
      { id: 'yellow', color: 'yellow', axis: 'h', x: 3, y: 0, len: 2, exit: 'right' },
      { id: 'purple', color: 'purple', axis: 'v', x: 3, y: 3, len: 2, exit: 'bottom' },
      { id: 'cyan', color: 'cyan', axis: 'h', x: 1, y: 5, len: 2, exit: 'right' }
    ]
  },
  {
    size: 7,
    blocks: [
      { id: 'red', color: 'red', axis: 'h', x: 1, y: 3, len: 2, exit: 'left' },
      { id: 'blue', color: 'blue', axis: 'v', x: 0, y: 2, len: 2, exit: 'top' },
      { id: 'green', color: 'green', axis: 'v', x: 6, y: 2, len: 2, exit: 'bottom' },
      { id: 'yellow', color: 'yellow', axis: 'h', x: 4, y: 0, len: 2, exit: 'right' },
      { id: 'purple', color: 'purple', axis: 'v', x: 3, y: 4, len: 2, exit: 'bottom' },
      { id: 'cyan', color: 'cyan', axis: 'h', x: 1, y: 6, len: 2, exit: 'right' },
      { id: 'orange', color: 'orange', axis: 'v', x: 5, y: 3, len: 2, exit: 'bottom' }
    ]
  }
];

const EXIT_VECTOR = {
  left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1]
};

export class BlockScene extends Phaser.Scene {
  constructor() {
    super('BlockScene');
    this.levelIndex = 0;
    this.moves = 0;
    this.blocks = [];
    this.drag = null;
    this.completed = false;
  }

  create() {
    this.g = this.add.graphics();
    this.levelLabel = document.getElementById('level');
    this.movesLabel = document.getElementById('moves');
    this.remainingLabel = document.getElementById('remaining');
    this.tip = document.getElementById('tip');
    document.getElementById('restart').addEventListener('click', () => this.loadLevel(this.levelIndex));
    document.getElementById('next').addEventListener('click', () => {
      if (this.completed && this.levelIndex < LEVELS.length - 1) this.loadLevel(this.levelIndex + 1);
    });
    this.input.on('pointerdown', p => this.beginDrag(p));
    this.input.on('pointerup', p => this.endDrag(p));
    this.input.on('pointerupoutside', p => this.endDrag(p));
    this.scale.on('resize', () => this.draw());
    this.loadLevel(0);
    this.debug = new URLSearchParams(location.search).has('debug');
    if (this.debug) console.info('[ColorBlock] Phaser scene ready', Phaser.VERSION);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.moves = 0;
    this.blocks = LEVELS[index].blocks.map(b => ({ ...b, alive: true }));
    this.drag = null;
    this.completed = false;
    document.getElementById('next').disabled = true;
    this.tip.textContent = '按住方块，沿它的方向滑动';
    this.syncHud();
    this.draw();
    if (this.debug) console.info('[ColorBlock] level loaded', index + 1, this.blocks.length);
  }

  getBoard() {
    const size = LEVELS[this.levelIndex].size;
    const maxW = this.scale.width - 34;
    const maxH = this.scale.height - 34;
    const cell = Math.floor(Math.min(maxW / size, maxH / size));
    const boardSize = cell * size;
    return {
      size, cell, boardSize,
      x: Math.round((this.scale.width - boardSize) / 2),
      y: Math.round((this.scale.height - boardSize) / 2)
    };
  }

  blockRect(block, board) {
    const length = block.len * board.cell;
    const gap = 5;
    return {
      x: board.x + block.x * board.cell + gap,
      y: board.y + block.y * board.cell + gap,
      w: (block.axis === 'h' ? length : board.cell) - gap * 2,
      h: (block.axis === 'v' ? length : board.cell) - gap * 2
    };
  }

  beginDrag(pointer) {
    if (this.completed) return;
    const board = this.getBoard();
    const ordered = [...this.blocks].filter(b => b.alive).reverse();
    const block = ordered.find(b => {
      const r = this.blockRect(b, board);
      return Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(r.x, r.y, r.w, r.h), pointer.x, pointer.y);
    });
    if (!block) return;
    this.drag = { block, x: pointer.x, y: pointer.y, moved: false };
    this.draw();
  }

  endDrag(pointer) {
    if (!this.drag) return;
    const { block, x, y } = this.drag;
    this.drag = null;
    const dx = pointer.x - x;
    const dy = pointer.y - y;
    const board = this.getBoard();
    const delta = block.axis === 'h' ? dx : dy;
    if (Math.abs(delta) < board.cell * 0.16) {
      this.draw();
      return;
    }
    const direction = Math.sign(delta);
    const moved = this.slideBlock(block, direction);
    if (moved) {
      this.moves++;
      this.syncHud();
    }
    this.draw();
  }

  occupied(x, y, ignore) {
    return this.blocks.some(b => b.alive && b !== ignore && Array.from({ length: b.len }, (_, i) => ({
      x: b.x + (b.axis === 'h' ? i : 0),
      y: b.y + (b.axis === 'v' ? i : 0)
    })).some(c => c.x === x && c.y === y));
  }

  slideBlock(block, direction) {
    const boardSize = LEVELS[this.levelIndex].size;
    const [dx, dy] = block.axis === 'h' ? [direction, 0] : [0, direction];
    let moved = false;
    for (let step = 0; step < boardSize + 1; step++) {
      const nx = block.x + dx;
      const ny = block.y + dy;
      let outside = false;
      for (let i = 0; i < block.len; i++) {
        const cx = nx + (block.axis === 'h' ? i : 0);
        const cy = ny + (block.axis === 'v' ? i : 0);
        if (cx < 0 || cy < 0 || cx >= boardSize || cy >= boardSize) {
          outside = true;
          break;
        }
        if (this.occupied(cx, cy, block)) return moved;
      }
      if (outside) {
        const exitVector = EXIT_VECTOR[block.exit];
        if (dx === exitVector[0] && dy === exitVector[1]) {
          block.alive = false;
          this.tip.textContent = '颜色匹配，成功出界！';
          this.syncHud();
          if (this.blocks.every(b => !b.alive)) this.winLevel();
          return true;
        }
        return moved;
      }
      block.x = nx;
      block.y = ny;
      moved = true;
    }
    return moved;
  }

  winLevel() {
    this.completed = true;
    this.tip.textContent = this.levelIndex === LEVELS.length - 1 ? '全部关卡完成！' : '关卡完成，继续挑战下一关';
    document.getElementById('next').disabled = this.levelIndex === LEVELS.length - 1;
    if (this.debug) console.info('[ColorBlock] level complete', this.levelIndex + 1);
  }

  syncHud() {
    this.levelLabel.textContent = `${this.levelIndex + 1} / ${LEVELS.length}`;
    this.movesLabel.textContent = String(this.moves);
    this.remainingLabel.textContent = String(this.blocks.filter(b => b.alive).length);
  }

  draw() {
    if (!this.g || !this.blocks) return;
    const g = this.g;
    const board = this.getBoard();
    const { x, y, cell, boardSize, size } = board;
    g.clear();
    g.fillStyle(0xffffff, 0.72);
    g.fillRoundedRect(x - 5, y - 5, boardSize + 10, boardSize + 10, 18);
    g.lineStyle(1, 0xe5e5dd, 1);
    g.strokeRoundedRect(x - 5, y - 5, boardSize + 10, boardSize + 10, 18);

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        g.fillStyle(0xf2f1eb, 1);
        g.fillRoundedRect(x + col * cell + 2, y + row * cell + 2, cell - 4, cell - 4, 7);
      }
    }

    for (const b of this.blocks) {
      if (!b.alive) continue;
      const color = PALETTE[b.color];
      const r = this.blockRect(b, board);
      const selected = this.drag?.block === b;
      g.fillStyle(color.dark, 0.12);
      g.fillRoundedRect(r.x + 1, r.y + 3, r.w, r.h, 10);
      g.fillStyle(color.fill, 1);
      g.fillRoundedRect(r.x, r.y, r.w, r.h, 10);
      g.lineStyle(selected ? 3 : 1.5, color.dark, selected ? 0.85 : 0.35);
      g.strokeRoundedRect(r.x, r.y, r.w, r.h, 10);
      g.fillStyle(0xffffff, 0.24);
      if (b.axis === 'h') g.fillRoundedRect(r.x + 9, r.y + 7, Math.max(8, r.w - 18), 3, 2);
      else g.fillRoundedRect(r.x + 7, r.y + 9, 3, Math.max(8, r.h - 18), 2);
    }

    this.drawExits(g, board);
  }

  drawExits(g, board) {
    const { x, y, cell, boardSize } = board;
    for (const b of this.blocks) {
      if (!b.alive) continue;
      const color = PALETTE[b.color].fill;
      let ex, ey, angle;
      if (b.exit === 'left') { ex = x - 7; ey = y + (b.y + 0.5) * cell; angle = Math.PI; }
      if (b.exit === 'right') { ex = x + boardSize + 7; ey = y + (b.y + 0.5) * cell; angle = 0; }
      if (b.exit === 'top') { ex = x + (b.x + 0.5) * cell; ey = y - 7; angle = -Math.PI / 2; }
      if (b.exit === 'bottom') { ex = x + (b.x + 0.5) * cell; ey = y + boardSize + 7; angle = Math.PI / 2; }
      g.lineStyle(4, color, 0.95);
      g.beginPath();
      g.moveTo(ex - Math.cos(angle) * 7 + Math.cos(angle + Math.PI / 2) * 4, ey - Math.sin(angle) * 7 + Math.sin(angle + Math.PI / 2) * 4);
      g.lineTo(ex + Math.cos(angle) * 7, ey + Math.sin(angle) * 7);
      g.lineTo(ex - Math.cos(angle) * 7 - Math.cos(angle + Math.PI / 2) * 4, ey - Math.sin(angle) * 7 - Math.sin(angle + Math.PI / 2) * 4);
      g.strokePath();
    }
  }

  update() {
    // The puzzle is input-driven; all rendering is deterministic for stable mobile performance.
  }
}
