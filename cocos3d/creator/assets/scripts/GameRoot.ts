import {
  _decorator,
  Component,
  Node,
  Vec3,
  Color,
  Camera,
  DirectionalLight,
  MeshRenderer,
  StandardMaterial,
  primitives,
  utils,
  geometry
} from 'cc';

const { ccclass } = _decorator;

/**
 * Minimal 3D board prototype:
 * - 3 columns x 4 rows of matte brown tiles
 * - warm solid background
 * - perimeter walls with four vertically sliding gates
 */
@ccclass('GameRoot')
export class GameRoot extends Component {
  private doors: Array<{ node: Node; phase: number }> = [];

  start() {
    this.createCamera();
    this.createLight();
    this.createBoard();
    this.createWallsAndGates();
  }

  update(dt: number) {
    const t = performance.now() / 1000;
    for (const door of this.doors) {
      const lift = 0.15 + (Math.sin(t * 1.35 + door.phase) + 1) * 0.82;
      door.node.setPosition(door.node.position.x, lift, door.node.position.z);
    }
  }

  private material(hex: string, roughness = 0.92): StandardMaterial {
    const c = new Color();
    Color.fromHEX(c, hex);
    const mat = new StandardMaterial();
    mat.initialize({ effectName: 'builtin-standard' });
    mat.setProperty('albedo', c);
    mat.setProperty('roughness', roughness);
    mat.setProperty('metallic', 0.02);
    return mat;
  }

  private box(
    parent: Node,
    name: string,
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    mat: StandardMaterial
  ): Node {
    const node = new Node(name);
    node.setPosition(x, y, z);
    parent.addChild(node);
    const renderer = node.addComponent(MeshRenderer);
    renderer.mesh = utils.MeshUtils.createMesh(primitives.box({
      width: w, height: h, length: d
    }));
    renderer.setMaterial(mat, 0);
    return node;
  }

  private createCamera() {
    const cameraNode = new Node('Main Camera');
    this.node.addChild(cameraNode);
    cameraNode.setPosition(8.8, 10.8, 12.5);
    cameraNode.lookAt(new Vec3(0, 0, 0));
    const camera = cameraNode.addComponent(Camera);
    camera.clearColor = new Color(238, 231, 218, 255);
    camera.clearFlags = Camera.ClearFlag.SOLID_COLOR;
    camera.fov = 42;
    camera.near = 0.1;
    camera.far = 100;
  }

  private createLight() {
    const lightNode = new Node('Soft Directional Light');
    this.node.addChild(lightNode);
    lightNode.setPosition(-4, 9, 5);
    lightNode.lookAt(new Vec3(0, 0, 0));
    const light = lightNode.addComponent(DirectionalLight);
    light.illuminance = 65000;
    light.color = new Color(255, 244, 224, 255);
  }

  private createBoard() {
    const floor = this.material('#D8C8B2');
    const tileA = this.material('#A97850');
    const tileB = this.material('#B98760');
    const grout = this.material('#6D4935');

    this.box(this.node, 'Board Base', 0, -0.22, 0, 6.35, 0.28, 8.35, floor);

    const cols = 3;
    const rows = 4;
    const tileW = 1.94;
    const tileD = 1.94;
    const gap = 0.08;
    const startX = -((cols - 1) * (tileW + gap)) / 2;
    const startZ = -((rows - 1) * (tileD + gap)) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (tileW + gap);
        const z = startZ + r * (tileD + gap);
        this.box(this.node, `Tile ${r + 1}-${c + 1}`, x, 0, z,
          tileW, 0.16, tileD, (r + c) % 2 === 0 ? tileA : tileB);
      }
    }

    // Thin dark seams make the 3 x 4 layout legible without visual clutter.
    for (let c = 1; c < cols; c++) {
      const x = startX + c * (tileW + gap) - gap / 2;
      this.box(this.node, 'Vertical Grout', x, -0.005, 0, 0.025, 0.17, 7.98, grout);
    }
    for (let r = 1; r < rows; r++) {
      const z = startZ + r * (tileD + gap) - gap / 2;
      this.box(this.node, 'Horizontal Grout', 0, -0.005, z, 5.98, 0.17, 0.025, grout);
    }
  }

  private createWallsAndGates() {
    const wall = this.material('#806047');
    const trim = this.material('#553A2B');
    const gateMat = this.material('#C49A72', 0.78);
    const wallH = 1.55;
    const wallY = 0.68;
    const halfW = 3.18;
    const halfD = 4.18;
    const thick = 0.24;
    const gateW = 1.18;

    // Left and right walls, each split around a sliding gate.
    for (const x of [-halfW, halfW]) {
      const sideLength = 2 * halfD;
      const segment = (sideLength - gateW) / 2;
      this.box(this.node, 'Side Wall A', x, wallY, -(gateW / 2 + segment / 2), thick, wallH, segment, wall);
      this.box(this.node, 'Side Wall B', x, wallY, gateW / 2 + segment / 2, thick, wallH, segment, wall);
      this.addGate(x, 0, gateMat, trim, true, this.doors.length * 1.2);
    }

    // Front and back walls, each split around a sliding gate.
    for (const z of [-halfD, halfD]) {
      const sideLength = 2 * halfW;
      const segment = (sideLength - gateW) / 2;
      this.box(this.node, 'End Wall A', -(gateW / 2 + segment / 2), wallY, z, segment, wallH, thick, wall);
      this.box(this.node, 'End Wall B', gateW / 2 + segment / 2, wallY, z, segment, wallH, thick, wall);
      this.addGate(0, z, gateMat, trim, false, this.doors.length * 1.2);
    }
  }

  private addGate(
    x: number, z: number,
    gateMat: StandardMaterial,
    trim: StandardMaterial,
    alongX: boolean,
    phase: number
  ) {
    const frameH = 1.75;
    const gateW = 1.18;
    const postW = 0.16;
    const depth = 0.3;
    const leftX = x - (alongX ? 0 : gateW / 2);
    const rightX = x + (alongX ? 0 : gateW / 2);
    const leftZ = z - (alongX ? gateW / 2 : 0);
    const rightZ = z + (alongX ? gateW / 2 : 0);

    if (alongX) {
      this.box(this.node, 'Gate Post', x - depth, frameH / 2 - 0.08, z, depth, frameH, postW, trim);
      this.box(this.node, 'Gate Post', x + depth, frameH / 2 - 0.08, z, depth, frameH, postW, trim);
      this.box(this.node, 'Gate Header', x, frameH - 0.08, z, depth * 2 + postW, 0.16, postW, trim);
    } else {
      this.box(this.node, 'Gate Post', x, frameH / 2 - 0.08, z - depth, postW, frameH, depth, trim);
      this.box(this.node, 'Gate Post', x, frameH / 2 - 0.08, z + depth, postW, frameH, depth, trim);
      this.box(this.node, 'Gate Header', x, frameH - 0.08, z, postW, 0.16, depth * 2 + postW, trim);
    }

    const door = new Node('Sliding Gate');
    this.node.addChild(door);
    door.setPosition(x, 0.15, z);
    const renderer = door.addComponent(MeshRenderer);
    renderer.mesh = utils.MeshUtils.createMesh(primitives.box({
      width: alongX ? 0.22 : gateW,
      height: 1.15,
      length: alongX ? gateW : 0.22
    }));
    renderer.setMaterial(gateMat, 0);
    this.doors.push({ node: door, phase });
  }
}
