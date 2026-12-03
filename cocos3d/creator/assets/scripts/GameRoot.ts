import {
  _decorator, Component, Node, Vec3, Color, MeshRenderer, utils,
  primitives, Material, Camera, geometry, input, resources, JsonAsset,
  Input, EventTouch, DirectionalLight
} from 'cc';

const { ccclass } = _decorator;

type PieceData = {
  id: string; color: string; x: number; y: number;
  len?: number; axis?: 'h' | 'v'; shape?: 'square'; size?: number;
};

type GateData = { side: 'top' | 'right' | 'left' | 'bottom'; lane: number; length: number; color: string; };
type LevelData = { cols: number; rows: number; gates: GateData[]; pieces: PieceData[]; };

@ccclass('GameRoot')
export class GameRoot extends Component {
  private camera!: Camera;
  private boardRoot = new Node('Board');
  private pieces: { data: PieceData; node: Node; w: number; h: number; x: number; y: number }[] = [];
  private level!: LevelData;
  private selected: any = null;
  private dragOffset = new Vec3();
  private dragStartX = 0;
  private dragStartY = 0;
  private dragPointerStart = new Vec3();
  private dragTargetX = 0;
  private dragTargetY = 0;
  private ray = new geometry.Ray();
  private dragPlaneY = 0.18;
  private cell = 1;
  private cols = 6;
  private rows = 6;

  start() {
    this.createCameraAndLights();
    this.node.addChild(this.boardRoot);
    resources.load('data/levels', JsonAsset, (err, asset) => {
      if (err || !asset) {
        console.error('[Cocos3D] 无法加载 assets/data/levels.json', err);
        this.loadFirstLevel();
      } else {
        this.level = asset.json.levels[0] as LevelData;
        this.cols = this.level.cols;
        this.rows = this.level.rows;
      }
      this.createBoard();
      this.createGates();
      this.createPieces();
    });
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  onDestroy() {
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  private loadFirstLevel() {
    // The level data is mirrored here for the first editor preview.
    this.cols = 6; this.rows = 6;
    this.level = {
      cols: 6, rows: 6,
      gates: [
        { side: 'top', lane: 2, length: 2, color: '#F05263' },
        { side: 'right', lane: 0, length: 2, color: '#32B978' },
        { side: 'left', lane: 2, length: 2, color: '#F2B83F' },
        { side: 'bottom', lane: 2, length: 2, color: '#9367D8' }
      ],
      pieces: [
        { id:'domino-2-0',color:'#F2B83F',x:2,y:0,len:2,axis:'h' },
        { id:'domino-4-0',color:'#32B978',x:4,y:0,len:2,axis:'h' },
        { id:'domino-2-1',color:'#F2B83F',x:2,y:1,len:2,axis:'h' },
        { id:'domino-4-1',color:'#32B978',x:4,y:1,len:2,axis:'h' },
        { id:'domino-0-2',color:'#F2B83F',x:0,y:2,len:2,axis:'h' },
        { id:'square-2-2',color:'#32B978',x:2,y:2,shape:'square',size:2 },
        { id:'domino-4-2',color:'#F05263',x:4,y:2,len:2,axis:'h' },
        { id:'domino-0-3',color:'#F2B83F',x:0,y:3,len:2,axis:'h' },
        { id:'domino-4-3',color:'#F05263',x:4,y:3,len:2,axis:'h' },
        { id:'domino-0-4',color:'#32B978',x:0,y:4,len:2,axis:'h' },
        { id:'domino-2-4',color:'#F05263',x:2,y:4,len:2,axis:'h' },
        { id:'domino-4-4',color:'#F2B83F',x:4,y:4,len:2,axis:'h' },
        { id:'domino-0-5',color:'#32B978',x:0,y:5,len:2,axis:'h' },
        { id:'domino-2-5',color:'#9367D8',x:2,y:5,len:2,axis:'h' },
        { id:'domino-4-5',color:'#F2B83F',x:4,y:5,len:2,axis:'h' },
        { id:'square-0-0',color:'#F05263',x:0,y:0,shape:'square',size:2 }
      ]
    };
  }

  private createCameraAndLights() {
    const cameraNode = new Node('Main Camera');
    cameraNode.setPosition(0, 8.5, 9.5);
    cameraNode.lookAt(new Vec3(0, 0, 0));
    this.node.addChild(cameraNode);
    this.camera = cameraNode.addComponent(Camera);
    this.camera.fov = 42;
    this.camera.clearColor = new Color(248, 247, 243, 255);

    const lightNode = new Node('Directional Light');
    lightNode.setRotationFromEuler(-45, 35, 0);
    this.node.addChild(lightNode);
    const light = lightNode.addComponent(DirectionalLight);
    light.illuminance = 12000;
  }

  private makeBox(name: string, size: Vec3, color: Color, parent: Node, pos: Vec3) {
    const node = new Node(name);
    node.setPosition(pos);
    parent.addChild(node);
    const renderer = node.addComponent(MeshRenderer);
    renderer.mesh = utils.MeshUtils.createMesh(primitives.box({ width: size.x, height: size.y, length: size.z }));
    const material = new Material();
    material.initialize({ effectName: 'builtin-standard' });
    material.setProperty('mainColor', color);
    renderer.setMaterial(material, 0);
    return node;
  }

  private color(hex: string) {
    return new Color(
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16), 255
    );
  }

  private cellCenter(x: number, y: number, w: number, h: number) {
    return new Vec3(x + w / 2 - this.cols / 2, 0.32, this.rows / 2 - y - h / 2);
  }

  private createBoard() {
    this.makeBox('Board Base', new Vec3(6.45, 0.35, 6.45), new Color(224, 220, 210), this.boardRoot, new Vec3(0, -0.22, 0));
    for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++) {
      this.makeBox('Cell', new Vec3(0.96, 0.035, 0.96), new Color(246, 244, 237), this.boardRoot,
        new Vec3(x + 0.5 - 3, 0.0, 3 - y - 0.5));
    }
  }

  private createGates() {
    for (const gate of this.level.gates) {
      let pos = new Vec3(), size = new Vec3();
      if (gate.side === 'top') { pos.set(gate.lane + gate.length/2 - 3, 0.08, 3.18); size.set(gate.length, 0.18, 0.24); }
      if (gate.side === 'bottom') { pos.set(gate.lane + gate.length/2 - 3, 0.08, -3.18); size.set(gate.length, 0.18, 0.24); }
      if (gate.side === 'left') { pos.set(-3.18, 0.08, 3 - gate.lane - gate.length/2); size.set(0.24, 0.18, gate.length); }
      if (gate.side === 'right') { pos.set(3.18, 0.08, 3 - gate.lane - gate.length/2); size.set(0.24, 0.18, gate.length); }
      this.makeBox('Gate ' + gate.side, size, this.color(gate.color), this.boardRoot, pos);
    }
  }

  private createPieces() {
    for (const data of this.level.pieces) {
      const w = data.shape === 'square' ? (data.size || 2) : (data.axis === 'v' ? 1 : (data.len || 2));
      const h = data.shape === 'square' ? (data.size || 2) : (data.axis === 'v' ? (data.len || 2) : 1);
      const node = this.makeBox(data.id, new Vec3(w * 0.91, 0.34, h * 0.91), this.color(data.color), this.boardRoot, this.cellCenter(data.x, data.y, w, h));
      this.pieces.push({ data, node, w, h, x: data.x, y: data.y });
    }
  }

  private screenToBoard(touch: EventTouch, out: Vec3) {
    this.camera.screenPointToRay(this.ray, touch.getLocationX(), touch.getLocationY());
    const dy = this.ray.d.y;
    if (Math.abs(dy) < 0.0001) return false;
    const t = (this.dragPlaneY - this.ray.o.y) / dy;
    if (t < 0) return false;
    out.set(this.ray.o.x + this.ray.d.x * t, this.dragPlaneY, this.ray.o.z + this.ray.d.z * t);
    return true;
  }

  private onTouchStart(event: EventTouch) {
    const p = new Vec3();
    if (!this.screenToBoard(event, p)) return;
    let best: any = null;
    for (const piece of this.pieces) {
      const dx = Math.abs(p.x - piece.node.position.x), dz = Math.abs(p.z - piece.node.position.z);
      if (dx <= piece.w * 0.48 && dz <= piece.h * 0.48) best = piece;
    }
    if (!best) return;
    this.selected = best;
    this.dragPointerStart.set(p);
    this.dragStartX = best.x;
    this.dragStartY = best.y;
    this.dragTargetX = best.x;
    this.dragTargetY = best.y;
    best.node.setScale(1.05, 1.05, 1.05);
    best.node.setPosition(best.node.position.x, 0.42, best.node.position.z);
  }

  private onTouchMove(event: EventTouch) {
    if (!this.selected) return;
    const p = new Vec3();
    if (!this.screenToBoard(event, p)) return;
    const piece = this.selected;
    const desiredX = this.dragStartX + (p.x - this.dragPointerStart.x);
    const desiredY = this.dragStartY - (p.z - this.dragPointerStart.z);
    const moved = this.applyFreeDrag(piece, this.dragTargetX, this.dragTargetY,
      desiredX - this.dragTargetX, desiredY - this.dragTargetY);
    if (moved.exit) {
      this.pieces = this.pieces.filter(v => v !== piece);
      piece.node.destroy();
      this.selected = null;
      return;
    }
    this.dragTargetX = moved.x;
    this.dragTargetY = moved.y;
    piece.x = moved.x;
    piece.y = moved.y;
    const center = this.cellCenter(piece.x, piece.y, piece.w, piece.h);
    piece.node.setPosition(center.x, 0.42, center.z);
  }

  private applyFreeDrag(piece: any, fromX: number, fromY: number, dx: number, dy: number) {
    if (Math.abs(dx) + Math.abs(dy) < 0.000001) return { x: fromX, y: fromY, exit: false };
    const distance = Math.hypot(dx, dy);
    const count = Math.max(1, Math.ceil(distance / 0.025));
    const stepX = dx / count, stepY = dy / count;
    const edgeBleed = 0.18;
    const blockers = this.pieces.filter(other => other !== piece);
    const clearOfBlocks = (x: number, y: number, minOverlap = edgeBleed) => !blockers.some(other => {
      const overlapX = Math.min(x + piece.w, other.x + other.w) - Math.max(x, other.x);
      const overlapY = Math.min(y + piece.h, other.y + other.h) - Math.max(y, other.y);
      return overlapX > minOverlap && overlapY > minOverlap;
    });
    const canOccupy = (x: number, y: number) =>
      x >= -edgeBleed && y >= -edgeBleed &&
      x + piece.w <= this.cols + edgeBleed &&
      y + piece.h <= this.rows + edgeBleed &&
      clearOfBlocks(x, y);

    let x = fromX, y = fromY;
    for (let i = 0; i < count; i++) {
      const nx = x + stepX, ny = y + stepY;
      let exit: GateData['side'] | null = null;
      if (nx < 0) exit = 'left';
      else if (nx + piece.w > this.cols) exit = 'right';
      else if (ny < 0) exit = 'top';
      else if (ny + piece.h > this.rows) exit = 'bottom';

      if (exit) {
        const laneStart = exit === 'left' || exit === 'right' ? ny : nx;
        const laneEnd = exit === 'left' || exit === 'right' ? ny + piece.h : nx + piece.w;
        const span = exit === 'left' || exit === 'right' ? piece.h : piece.w;
        const fits = this.level.gates.some(g => {
          if (g.side !== exit || g.color.toLowerCase() !== piece.data.color.toLowerCase()) return false;
          const overlap = Math.max(0, Math.min(laneEnd, g.lane + g.length) - Math.max(laneStart, g.lane));
          return overlap >= span * 0.9;
        });
        if (fits && clearOfBlocks(nx, ny, 0.22)) {
          const depth = exit === 'left' ? -nx : exit === 'right' ? nx + piece.w - this.cols
            : exit === 'top' ? -ny : ny + piece.h - this.rows;
          if (depth >= 0.12) return { x: nx, y: ny, exit: true };
          x = nx; y = ny;
          continue;
        }
        // A wall blocks only the outward component; the perpendicular component remains responsive.
        if (canOccupy(x + stepX, y)) x += stepX;
        if (canOccupy(x, y + stepY)) y += stepY;
        continue;
      }

      if (canOccupy(nx, ny)) {
        x = nx; y = ny;
      } else {
        if (canOccupy(x + stepX, y)) x += stepX;
        if (canOccupy(x, y + stepY)) y += stepY;
      }
    }
    return { x, y, exit: false };
  }

  private collides(moving: any, x: number, y: number) {
    for (const other of this.pieces) {
      if (other === moving) continue;
      if (x < other.x + other.w - 0.001 && x + moving.w > other.x + 0.001 &&
          y < other.y + other.h - 0.001 && y + moving.h > other.y + 0.001) return true;
    }
    return false;
  }

  private onTouchEnd() {
    if (!this.selected) return;
    const piece = this.selected;
    const freeX = piece.x;
    const freeY = piece.y;
    const clearAt = (x: number, y: number) => {
      if (x < 0 || y < 0 || x + piece.w > this.cols || y + piece.h > this.rows) return false;
      return this.pieces.every(other => other === piece ||
        !(x < other.x + other.w && x + piece.w > other.x &&
          y < other.y + other.h && y + piece.h > other.y));
    };
    const nearest = (value: number, max: number) => {
      const low = Math.max(0, Math.min(max, Math.floor(value)));
      const high = Math.max(0, Math.min(max, Math.ceil(value)));
      return [...new Set([low, high])].sort((a, b) => Math.abs(a - value) - Math.abs(b - value));
    };
    const xs = nearest(freeX, this.cols - piece.w);
    const ys = nearest(freeY, this.rows - piece.h);
    let snappedX = xs.find(x => this.pieces.every(other => {
      if (other === piece) return true;
      const ox = Math.min(x + piece.w, other.x + other.w) - Math.max(x, other.x);
      const oy = Math.min(freeY + piece.h, other.y + other.h) - Math.max(freeY, other.y);
      return !(ox > 0 && oy > 0);
    }));
    if (snappedX === undefined) snappedX = xs[0];
    let snappedY = ys.find(y => clearAt(snappedX!, y));
    if (snappedY === undefined) snappedY = ys[0];
    if (!clearAt(snappedX, snappedY)) {
      const alternatives = xs.flatMap(x => ys.filter(y => clearAt(x, y)).map(y => ({ x, y })));
      alternatives.sort((a, b) =>
        (a.x - freeX) ** 2 + (a.y - freeY) ** 2 -
        ((b.x - freeX) ** 2 + (b.y - freeY) ** 2));
      if (alternatives.length) {
        snappedX = alternatives[0].x;
        snappedY = alternatives[0].y;
      }
    }
    piece.x = snappedX;
    piece.y = snappedY;
    piece.node.setScale(1, 1, 1);
    piece.node.setPosition(this.cellCenter(piece.x, piece.y, piece.w, piece.h));
    this.selected = null;
  }
}
