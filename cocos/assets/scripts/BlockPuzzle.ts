import { _decorator, Component, Node, Graphics, Color, UITransform, Label, Vec2, view, input, Input } from 'cc';
const { ccclass } = _decorator;

type Axis = 'h' | 'v';
type ExitSide = 'left' | 'right' | 'top' | 'bottom';
type Piece = { id: string; color: string; x: number; y: number; len: number; axis: Axis; };
type Gate = { side: ExitSide; lane: number; color: string; };
type Level = { cols: number; rows: number; seconds: number; pieces: Piece[]; gates: Gate[]; };

const LEVELS: Level[] = [
  {
    cols: 5, rows: 5, seconds: 100,
    gates: [
      { side: 'left', lane: 0, color: '#F04E58' }, { side: 'top', lane: 0, color: '#258DEB' },
      { side: 'right', lane: 3, color: '#36B96D' }, { side: 'bottom', lane: 2, color: '#F5B83D' },
      { side: 'left', lane: 4, color: '#9662D8' },
    ],
    pieces: [
      { id: 'red', color: '#F04E58', x: 1, y: 0, len: 2, axis: 'h' },
      { id: 'blue', color: '#258DEB', x: 0, y: 1, len: 2, axis: 'v' },
      { id: 'green', color: '#36B96D', x: 3, y: 3, len: 2, axis: 'h' },
      { id: 'yellow', color: '#F5B83D', x: 2, y: 2, len: 2, axis: 'v' },
      { id: 'purple', color: '#9662D8', x: 0, y: 4, len: 2, axis: 'h' },
    ],
  },
  {
    cols: 6, rows: 6, seconds: 115,
    gates: [
      { side: 'left', lane: 1, color: '#F04E58' }, { side: 'top', lane: 1, color: '#258DEB' },
      { side: 'bottom', lane: 3, color: '#36B96D' }, { side: 'right', lane: 4, color: '#F5B83D' },
      { side: 'left', lane: 5, color: '#9662D8' }, { side: 'top', lane: 5, color: '#F18A35' },
    ],
    pieces: [
      { id: 'red', color: '#F04E58', x: 2, y: 1, len: 2, axis: 'h' },
      { id: 'blue', color: '#258DEB', x: 1, y: 0, len: 2, axis: 'v' },
      { id: 'green', color: '#36B96D', x: 3, y: 2, len: 3, axis: 'v' },
      { id: 'yellow', color: '#F5B83D', x: 1, y: 4, len: 2, axis: 'h' },
      { id: 'purple', color: '#9662D8', x: 0, y: 5, len: 2, axis: 'h' },
      { id: 'orange', color: '#F18A35', x: 5, y: 0, len: 2, axis: 'v' },
    ],
  },
  {
    cols: 7, rows: 7, seconds: 135,
    gates: [
      { side: 'left', lane: 2, color: '#F04E58' }, { side: 'top', lane: 1, color: '#258DEB' },
      { side: 'top', lane: 4, color: '#9662D8' }, { side: 'right', lane: 4, color: '#F5B83D' },
      { side: 'bottom', lane: 5, color: '#36B96D' }, { side: 'left', lane: 6, color: '#32C7D5' },
      { side: 'right', lane: 0, color: '#F18A35' },
    ],
    pieces: [
      { id: 'red', color: '#F04E58', x: 2, y: 2, len: 2, axis: 'h' },
      { id: 'blue', color: '#258DEB', x: 1, y: 0, len: 3, axis: 'v' },
      { id: 'purple', color: '#9662D8', x: 4, y: 1, len: 2, axis: 'v' },
      { id: 'yellow', color: '#F5B83D', x: 3, y: 4, len: 2, axis: 'h' },
      { id: 'green', color: '#36B96D', x: 5, y: 4, len: 2, axis: 'v' },
      { id: 'cyan', color: '#32C7D5', x: 0, y: 6, len: 2, axis: 'h' },
      { id: 'orange', color: '#F18A35', x: 4, y: 0, len: 2, axis: 'h' },
    ],
  },
];

const hex = (s: string) => {
  const n = parseInt(s.replace('#', ''), 16);
  return new Color((n >> 16) & 255, (n >> 8) & 255, n & 255, 255);
};

@ccclass('BlockPuzzle')
export class BlockPuzzle extends Component {
  private levelIndex = 0;
  private level!: Level;
  private pieces: Piece[] = [];
  private cell = 52;
  private boardLeft = 0;
  private boardTop = 0;
  private boardWidth = 0;
  private boardHeight = 0;
  private graphics!: Graphics;
  private hud!: Label;
  private status!: Label;
  private timer = 0;
  private paused = false;
  private selected: Piece | null = null;
  private startPointer = new Vec2();
  private startX = 0;
  private startY = 0;
  private moving = false;
  private completed = false;
  private controlLabels: Label[] = [];

  onLoad() {
    // TEMP: independent UI render probe, added last under Canvas so it draws above GameRoot.
    const canvasNode = this.node.parent;
    if (canvasNode) {
      const probeNode = new Node('RenderProbe');
      probeNode.layer = this.node.layer;
      probeNode.setParent(canvasNode);
      probeNode.setPosition(0, 0, 1);
      probeNode.addComponent(UITransform).setContentSize(280, 180);
      const probeGraphics = probeNode.addComponent(Graphics);
      probeGraphics.fillColor = new Color(235, 35, 180, 255);
      probeGraphics.strokeColor = new Color(255, 255, 255, 255);
      probeGraphics.lineWidth = 6;
      probeGraphics.rect(-140, -90, 280, 180);
      probeGraphics.fill();
      probeGraphics.stroke();
      const probeLabelNode = new Node('RenderProbeLabel');
      probeLabelNode.layer = this.node.layer;
      probeLabelNode.setParent(probeNode);
      probeLabelNode.setPosition(0, 0, 0);
      probeLabelNode.addComponent(UITransform).setContentSize(260, 70);
      const probeLabel = probeLabelNode.addComponent(Label);
      probeLabel.string = 'RENDER TEST';
      probeLabel.fontSize = 30;
      probeLabel.lineHeight = 36;
      probeLabel.color = new Color(255, 255, 255, 255);
      probeLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
      probeLabel.verticalAlign = Label.VerticalAlign.CENTER;
      (window as any).__COLOR_BLOCK_RENDER_PROBE__ = 'Canvas child created';
    } else {
      (window as any).__COLOR_BLOCK_RENDER_PROBE__ = 'Canvas parent missing';
    }
    (window as any).__COLOR_BLOCK_STAGE__ = 'onLoad entered';
    (window as any).__COLOR_BLOCK_UPDATE_COUNT__ = 0;
    (window as any).__COLOR_BLOCK_DRAW_COUNT__ = 0;
    (window as any).__COLOR_BLOCK_SCENE_READY__ = true;
    console.info('[ColorBlock] BlockPuzzle onLoad reached');
    if (!this.node.getComponent(UITransform)) this.node.addComponent(UITransform);
    this.graphics = this.node.addComponent(Graphics);
    (window as any).__COLOR_BLOCK_STAGE__ = 'Graphics component added';
    this.hud = this.makeLabel('Level 1', 25, new Color(30, 75, 130), 0, 0);
    this.status = this.makeLabel('', 18, new Color(50, 80, 115), 0, -38);
    this.controlLabels = [
      this.makeLabel('RESET', 14, new Color(255, 255, 255), 0, 0),
      this.makeLabel('PAUSE', 14, new Color(255, 255, 255), 0, 0),
      this.makeLabel('NEXT', 14, new Color(255, 255, 255), 0, 0),
    ];
    input.on(Input.EventType.MOUSE_DOWN, this.onTouchStart, this);
    input.on(Input.EventType.MOUSE_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.MOUSE_UP, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    this.loadLevel(0);
    (window as any).__COLOR_BLOCK_STAGE__ = 'loadLevel(0) completed';
  }

  onDestroy() {
    input.off(Input.EventType.MOUSE_DOWN, this.onTouchStart, this);
    input.off(Input.EventType.MOUSE_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.MOUSE_UP, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  update(dt: number) {
    (window as any).__COLOR_BLOCK_UPDATE_COUNT__ = ((window as any).__COLOR_BLOCK_UPDATE_COUNT__ || 0) + 1;
    if (this.paused || this.pieces.length === 0) return;
    this.timer = Math.max(0, this.timer - dt);
    this.status.string = this.paused ? 'PAUSED' : 'Time  ' + this.formatTime(this.timer);
    if (this.timer <= 0) {
      this.paused = true;
      this.controlLabels[1].string = 'PAUSE';
      this.status.string = 'TIME UP — TAP RESET';
    }
  }

  private makeLabel(text: string, size: number, color: Color, x: number, y: number) {
    const n = new Node('Label');
    n.setParent(this.node);
    n.setPosition(x, y, 0);
    const ui = n.addComponent(UITransform);
    ui.setContentSize(420, 42);
    const label = n.addComponent(Label);
    label.string = text;
    label.fontSize = size;
    label.lineHeight = size + 6;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    return label;
  }

  private loadLevel(index: number) {
    this.levelIndex = index;
    const source = LEVELS[index];
    this.level = { ...source, pieces: source.pieces.map(p => ({ ...p })), gates: source.gates.map(g => ({ ...g })) };
    this.validateLevel(this.level);
    this.pieces = this.level.pieces;
    this.timer = this.level.seconds;
    this.paused = false;
    this.completed = false;
    this.selected = null;
    this.layout();
    this.hud.string = 'LEVEL  ' + (index + 1) + '   •   ' + this.pieces.length + ' BLOCKS';
    this.status.string = 'Time  ' + this.formatTime(this.timer);
    this.controlLabels[1].string = 'PAUSE';
    this.controlLabels[2].string = this.levelIndex < LEVELS.length - 1 ? 'NEXT' : 'DONE';
    this.draw();
  }

  private validateLevel(level: Level) {
    const occupied = new Set<string>();
    for (const p of level.pieces) {
      if (p.len < 1 || (p.axis === 'h' && (p.x < 0 || p.x + p.len > level.cols || p.y < 0 || p.y >= level.rows)) ||
          (p.axis === 'v' && (p.y < 0 || p.y + p.len > level.rows || p.x < 0 || p.x >= level.cols))) {
        throw new Error('Invalid piece bounds: ' + p.id);
      }
      for (let i = 0; i < p.len; i++) {
        const x = p.x + (p.axis === 'h' ? i : 0);
        const y = p.y + (p.axis === 'v' ? i : 0);
        const key = x + ',' + y;
        if (occupied.has(key)) throw new Error('Overlapping piece cell: ' + key);
        occupied.add(key);
      }
      const hasMatchingGate = level.gates.some(g =>
        g.color.toLowerCase() === p.color.toLowerCase() &&
        ((p.axis === 'h' && (g.side === 'left' || g.side === 'right') && g.lane === p.y) ||
         (p.axis === 'v' && (g.side === 'top' || g.side === 'bottom') && g.lane === p.x))
      );
      if (!hasMatchingGate) throw new Error('No matching exit gate for piece: ' + p.id);
    }
  }

  private layout() {
    const size = view.getVisibleSize();
    this.node.getComponent(UITransform)!.setContentSize(size.width, size.height);
    const maxBoardW = size.width - 36;
    const maxBoardH = size.height * 0.60;
    this.cell = Math.floor(Math.min(maxBoardW / this.level.cols, maxBoardH / this.level.rows));
    this.cell = Math.max(30, Math.min(68, this.cell));
    this.boardWidth = this.cell * this.level.cols;
    this.boardHeight = this.cell * this.level.rows;
    this.boardLeft = -this.boardWidth / 2;
    this.boardTop = this.boardHeight / 2 - 12;
    this.hud.node.setPosition(0, size.height * 0.39, 0);
    this.status.node.setPosition(0, size.height * 0.39 - 38, 0);
    for (let i = 0; i < this.controlLabels.length; i++) {
      this.controlLabels[i].node.setPosition((i - 1) * 96, -size.height * 0.40, 0);
    }
  }

  private draw() {
    const g = this.graphics;
    g.clear();
    const visible = view.getVisibleSize();
    g.fillColor = new Color(219, 237, 253, 255);
    g.rect(-visible.width / 2, -visible.height / 2, visible.width, visible.height);
    g.fill();
    const left = this.boardLeft;
    const top = this.boardTop;
    const w = this.boardWidth;
    const h = this.boardHeight;

    g.fillColor = new Color(225, 237, 250, 255);
    g.strokeColor = new Color(91, 121, 158, 255);
    g.lineWidth = 4;
    g.roundRect(left - 9, top - h - 9, w + 18, h + 18, 18);
    g.fill(); g.stroke();

    g.fillColor = new Color(244, 248, 253, 255);
    g.roundRect(left, top - h, w, h, 10);
    g.fill();

    g.strokeColor = new Color(210, 222, 237, 255);
    g.lineWidth = 1;
    for (let c = 1; c < this.level.cols; c++) {
      const x = left + c * this.cell;
      g.moveTo(x, top); g.lineTo(x, top - h);
    }
    for (let r = 1; r < this.level.rows; r++) {
      const y = top - r * this.cell;
      g.moveTo(left, y); g.lineTo(left + w, y);
    }
    g.stroke();

    for (const p of this.pieces) this.drawPiece(p, p === this.selected);
    this.drawGates();
    this.drawControls();
    (window as any).__COLOR_BLOCK_DRAW_COUNT__ = ((window as any).__COLOR_BLOCK_DRAW_COUNT__ || 0) + 1;
    (window as any).__COLOR_BLOCK_STAGE__ = 'draw completed';
  }

  private drawPiece(p: Piece, selected: boolean) {
    const g = this.graphics;
    const x = this.boardLeft + p.x * this.cell + 3;
    const yTop = this.boardTop - p.y * this.cell - 3;
    const w = (p.axis === 'h' ? p.len : 1) * this.cell - 6;
    const h = (p.axis === 'v' ? p.len : 1) * this.cell - 6;
    const base = hex(p.color);
    const dark = new Color(Math.floor(base.r * 0.68), Math.floor(base.g * 0.68), Math.floor(base.b * 0.68), 255);
    const light = new Color(Math.min(255, base.r + 50), Math.min(255, base.g + 50), Math.min(255, base.b + 50), 255);
    g.fillColor = new Color(35, 58, 86, 60);
    g.roundRect(x + 2, yTop - h - 3, w, h, 9); g.fill();
    g.fillColor = base;
    g.strokeColor = selected ? new Color(255, 255, 255, 255) : dark;
    g.lineWidth = selected ? 4 : 2;
    g.roundRect(x, yTop - h, w, h, 9); g.fill(); g.stroke();
    g.strokeColor = new Color(255, 255, 255, 95);
    g.lineWidth = 1.5;
    g.moveTo(x + 8, yTop - 5); g.lineTo(x + w - 8, yTop - 5);
    g.stroke();

    const across = p.axis === 'h' ? p.len : 1;
    const along = p.axis === 'v' ? p.len : 1;
    for (let a = 0; a < across; a++) {
      for (let b = 0; b < along; b++) {
        const cx = x + (a + 0.5) * this.cell;
        const cy = yTop - (b + 0.5) * this.cell;
        const radius = Math.max(4, this.cell * 0.12);
        g.fillColor = dark;
        g.circle(cx + 1, cy - 2, radius + 1); g.fill();
        g.fillColor = light;
        g.circle(cx - 1, cy + 1, radius); g.fill();
        g.fillColor = new Color(255, 255, 255, 70);
        g.circle(cx - 2, cy + 3, Math.max(2, radius * 0.35)); g.fill();
        g.strokeColor = new Color(255, 255, 255, 85);
        g.lineWidth = 1;
        g.arc(cx - 1, cy + 1, radius - 1, 0.35, 2.55, false);
        g.stroke();
      }
    }
  }

  private drawGates() {
    const g = this.graphics;
    for (const gate of this.level.gates) {
      const color = hex(gate.color);
      const x = gate.side === 'left' ? this.boardLeft - 8 :
        gate.side === 'right' ? this.boardLeft + this.boardWidth + 8 :
        this.boardLeft + (gate.lane + 0.5) * this.cell;
      const y = gate.side === 'top' ? this.boardTop + 8 :
        gate.side === 'bottom' ? this.boardTop - this.boardHeight - 8 :
        this.boardTop - (gate.lane + 0.5) * this.cell;
      g.fillColor = color;
      g.strokeColor = new Color(255, 255, 255, 230);
      g.lineWidth = 2;
      if (gate.side === 'left' || gate.side === 'right') {
        g.roundRect(x - 5, y - this.cell * 0.28, 10, this.cell * 0.56, 5);
      } else {
        g.roundRect(x - this.cell * 0.28, y - 5, this.cell * 0.56, 10, 5);
      }
      g.fill(); g.stroke();
    }
  }

  private drawControls() {
    const g = this.graphics;
    const size = view.getVisibleSize();
    const y = -size.height * 0.40;
    const buttonW = 82;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * (buttonW + 14);
      const nextAvailable = this.completed && this.levelIndex < LEVELS.length - 1;
      g.fillColor = i === 2 && !nextAvailable ? new Color(154, 174, 194, 255) : new Color(36, 139, 218, 255);
      g.strokeColor = new Color(255, 255, 255, 255);
      g.lineWidth = 2;
      g.roundRect(x - buttonW / 2, y - 18, buttonW, 36, 12);
      g.fill(); g.stroke();
    }
    // Button captions are separate Cocos Label nodes.
  }

  private onTouchStart(event: any) {
    if (this.paused) {
      const p = this.toLocal(event);
      const size = view.getVisibleSize();
      if (p.y < -size.height * 0.34) this.handleControl(p.x, p.y);
      return;
    }
    const point = this.toLocal(event);
    if (point.y < -view.getVisibleSize().height * 0.34) {
      this.handleControl(point.x, point.y);
      return;
    }
    const cell = this.pointToCell(point);
    if (!cell) return;
    const piece = this.pieces.find(p => this.containsCell(p, cell.x, cell.y));
    if (!piece) return;
    this.selected = piece;
    this.startPointer.set(point.x, point.y);
    this.startX = piece.x; this.startY = piece.y;
    this.moving = true;
    this.draw();
  }

  private onTouchMove(event: any) {
    if (!this.moving || !this.selected) return;
    const point = this.toLocal(event);
    const delta = this.selected.axis === 'h' ? point.x - this.startPointer.x : this.startPointer.y - point.y;
    const cells = Math.round(delta / this.cell);
    const targetX = this.startX + (this.selected.axis === 'h' ? cells : 0);
    const targetY = this.startY + (this.selected.axis === 'v' ? cells : 0);
    const valid = this.findFurthestValid(this.selected, targetX, targetY);
    this.selected.x = valid.x; this.selected.y = valid.y;
    this.draw();
  }

  private onTouchEnd() {
    if (!this.moving || !this.selected) return;
    const p = this.selected;
    this.moving = false;
    if (this.isAtExit(p)) {
      this.pieces = this.pieces.filter(item => item.id !== p.id);
      this.hud.string = 'LEVEL  ' + (this.levelIndex + 1) + '   •   ' + this.pieces.length + ' BLOCKS';
      this.selected = null;
      if (this.pieces.length === 0) {
        this.status.string = this.levelIndex === LEVELS.length - 1 ? 'ALL LEVELS CLEARED!' : 'LEVEL COMPLETE!';
        this.paused = true;
        this.completed = true;
        this.controlLabels[2].string = this.levelIndex < LEVELS.length - 1 ? 'NEXT' : 'DONE';
        this.draw();
        return;
      }
      this.status.string = 'Nice!  ' + this.pieces.length + ' left';
    } else {
      this.selected = null;
    }
    this.draw();
  }

  private toLocal(event: any) {
    const ui = event.getUILocation();
    const size = view.getVisibleSize();
    return new Vec2(ui.x - size.width / 2, ui.y - size.height / 2);
  }

  private pointToCell(point: Vec2): { x: number; y: number } | null {
    const x = Math.floor((point.x - this.boardLeft) / this.cell);
    const y = Math.floor((this.boardTop - point.y) / this.cell);
    if (x < 0 || y < 0 || x >= this.level.cols || y >= this.level.rows) return null;
    return { x, y };
  }

  private containsCell(p: Piece, x: number, y: number) {
    if (p.axis === 'h') return y === p.y && x >= p.x && x < p.x + p.len;
    return x === p.x && y >= p.y && y < p.y + p.len;
  }

  private findFurthestValid(p: Piece, tx: number, ty: number) {
    let x = this.startX, y = this.startY;
    const dx = p.axis === 'h' ? Math.sign(tx - x) : 0;
    const dy = p.axis === 'v' ? Math.sign(ty - y) : 0;
    const steps = Math.abs((p.axis === 'h' ? tx - x : ty - y));
    for (let i = 0; i < steps; i++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx + (p.axis === 'h' ? p.len : 1) > this.level.cols ||
          ny + (p.axis === 'v' ? p.len : 1) > this.level.rows) {
        // Permit one final step outside only when it is the matching exit.
        if (this.wouldExit(p, nx, ny)) return { x: nx, y: ny };
        break;
      }
      if (this.collides(p, nx, ny)) break;
      x = nx; y = ny;
    }
    return { x, y };
  }

  private wouldExit(p: Piece, x: number, y: number) {
    let side: ExitSide | null = null;
    let lane = 0;
    if (p.axis === 'h' && x < 0) { side = 'left'; lane = y; }
    else if (p.axis === 'h' && x + p.len > this.level.cols) { side = 'right'; lane = y; }
    else if (p.axis === 'v' && y < 0) { side = 'top'; lane = x; }
    else if (p.axis === 'v' && y + p.len > this.level.rows) { side = 'bottom'; lane = x; }
    return !!side && this.level.gates.some(g =>
      g.side === side && g.lane === lane && g.color.toLowerCase() === p.color.toLowerCase()
    );
  }

  private collides(p: Piece, x: number, y: number) {
    for (const other of this.pieces) {
      if (other.id === p.id) continue;
      const a = this.cellsFor(p, x, y);
      const b = this.cellsFor(other, other.x, other.y);
      for (const ca of a) for (const cb of b) if (ca.x === cb.x && ca.y === cb.y) return true;
    }
    return false;
  }

  private cellsFor(p: Piece, x: number, y: number) {
    const cells: { x: number; y: number }[] = [];
    for (let i = 0; i < p.len; i++) cells.push({ x: x + (p.axis === 'h' ? i : 0), y: y + (p.axis === 'v' ? i : 0) });
    return cells;
  }

  private isAtExit(p: Piece) { return this.wouldExit(p, p.x, p.y); }

  private handleControl(x: number, y: number) {
    const size = view.getVisibleSize();
    const buttonY = -size.height * 0.40;
    if (Math.abs(y - buttonY) > 28) return;
    const centers = [-96, 0, 96];
    const index = centers.findIndex(center => Math.abs(x - center) <= 41);
    if (index === 0) {
      this.loadLevel(this.levelIndex);
      return;
    }
    if (index === 1 && !this.completed && this.timer > 0) {
      this.paused = !this.paused;
      this.status.string = this.paused ? 'PAUSED' : 'Time  ' + this.formatTime(this.timer);
      this.controlLabels[1].string = this.paused ? 'RESUME' : 'PAUSE';
    } else if (index === 2 && this.completed && this.levelIndex < LEVELS.length - 1) {
      this.loadLevel(this.levelIndex + 1);
      return;
    }
    this.draw();
  }

  private formatTime(value: number) {
    const total = Math.ceil(value);
    return Math.floor(total / 60).toString().padStart(2, '0') + ':' + (total % 60).toString().padStart(2, '0');
  }
}
