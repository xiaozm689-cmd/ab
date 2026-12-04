import {
  _decorator,
  Camera,
  Color,
  Component,
  DirectionalLight,
  EventTouch,
  Input,
  input,
  Layers,
  Material,
  MeshRenderer,
  Node,
  PrimitiveType,
  utils,
  Vec2,
  Vec3,
} from 'cc';

const { ccclass } = _decorator;

function createPrimitive(
  parent: Node,
  name: string,
  type: PrimitiveType,
  position: Vec3,
  scale: Vec3,
  color: Color,
): Node {
  const node = new Node(name);
  node.setPosition(position);
  node.setScale(scale);

  const renderer = node.addComponent(MeshRenderer);
  renderer.mesh = utils.createMesh(type);

  const material = new Material();
  material.initialize({ effectName: 'builtin-standard' });
  material.setProperty('mainColor', color);
  renderer.setMaterial(material, 0);

  parent.addChild(node);
  return node;
}

@ccclass('GameRoot')
export class GameRoot extends Component {
  private cameraPivot: Node | null = null;
  private lastTouch = new Vec2();
  private dragging = false;
  private yaw = 0;
  private pitch = 0;

  start(): void {
    try {
      this.createEmergencyCamera();
      this.createDemoScene();
      const boot = (window as any).__setCocosBootStatus;
      if (boot) boot('Cocos 3D 场景已创建', 'ready');
    } catch (error) {
      console.error('[Cocos3D] GameRoot startup failed:', error);
      const boot = (window as any).__setCocosBootStatus;
      if (boot) boot('GameRoot 启动失败：' + String(error), 'error');
    }
  }

  private createEmergencyCamera(): void {
    if (this.cameraPivot) return;
    const pivot = new Node('CameraPivot');
    this.node.addChild(pivot);
    this.cameraPivot = pivot;
    const cameraNode = new Node('MainCamera');
    cameraNode.setPosition(0, 2.4, 9);
    cameraNode.lookAt(new Vec3(0, 0, 0));
    const camera = cameraNode.addComponent(Camera);
    camera.projection = Camera.ProjectionType.PERSPECTIVE;
    camera.fov = 50;
    camera.near = 0.1;
    camera.far = 100;
    camera.priority = 0;
    camera.visibility = Layers.Enum.ALL;
    camera.clearColor = new Color(238, 241, 245, 255);
    pivot.addChild(cameraNode);
  }

  onEnable(): void {
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  onDisable(): void {
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  private createDemoScene(): void {
    // All objects are native Cocos nodes and built-in primitive meshes.
    const world = new Node('Cocos3D_Demo');
    this.node.addChild(world);

    createPrimitive(
      world, 'Ground', PrimitiveType.BOX,
      new Vec3(0, -1.15, 0), new Vec3(8, 0.2, 8),
      new Color(218, 222, 228, 255),
    );

    createPrimitive(
      world, 'Cube', PrimitiveType.BOX,
      new Vec3(-1.35, 0, 0), new Vec3(1.7, 1.7, 1.7),
      new Color(65, 145, 235, 255),
    );

    createPrimitive(
      world, 'Sphere', PrimitiveType.SPHERE,
      new Vec3(1.35, 0, 0), new Vec3(1.65, 1.65, 1.65),
      new Color(245, 145, 65, 255),
    );

    const lightNode = new Node('DirectionalLight');
    const light = lightNode.addComponent(DirectionalLight);
    light.illuminance = 12000;
    light.color = new Color(255, 250, 240, 255);
    lightNode.setRotationFromEuler(-35, 25, 0);
    this.node.addChild(lightNode);


    const scene = this.node.scene;
    if (scene) {
      scene.globals.ambient.skyIllum = 0.8;
      scene.globals.ambient.skyLightingColor = new Color(255, 255, 255, 255);
      scene.globals.ambient.groundLightingColor = new Color(150, 155, 165, 255);
    }

    console.info('[Cocos3D] Built-in cube, sphere, camera and directional light are ready.');
  }

  private onTouchStart(event: EventTouch): void {
    this.dragging = true;
    const point = event.getLocation();
    this.lastTouch.set(point.x, point.y);
  }

  private onTouchMove(event: EventTouch): void {
    if (!this.dragging || !this.cameraPivot) return;
    const point = event.getLocation();
    this.yaw += (point.x - this.lastTouch.x) * 0.25;
    this.pitch = Math.max(
      -35,
      Math.min(35, this.pitch - (point.y - this.lastTouch.y) * 0.2),
    );
    this.lastTouch.set(point.x, point.y);
    this.cameraPivot.setRotationFromEuler(this.pitch, this.yaw, 0);
  }

  private onTouchEnd(): void {
    this.dragging = false;
  }
}
