import {
  Camera,
  Canvas,
  Color,
  Director,
  Input,
  EventTouch,
  input,
  Label,
  Layers,
  Node,
  UITransform,
  Vec2,
  Vec3,
  director,
} from 'cc';
import { loadBackground } from './Background';

let helloCreated = false;

function createMainScene() {
  if (helloCreated) return;
  const scene = director.getScene();
  if (!scene) {
    director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createMainScene);
    return;
  }
  helloCreated = true;
  // window.__setCocosBootStatus is installed by the HTML bootstrap.
  const bootStatus = (window as any).__setCocosBootStatus;
  if (typeof bootStatus === 'function') bootStatus('3D场景已创建，可拖动旋转视角', 'ready');

  // Orbit pivot stays at the scene origin. The camera is placed on its local
  // Z axis; rotating the pivot orbits the camera around the 3D scene.
  const orbitPivot = new Node('CameraOrbitPivot');
  orbitPivot.setPosition(0, 0, 0);
  scene.addChild(orbitPivot);

  const cameraNode = new Node('MainCamera3D');
  cameraNode.layer = Layers.Enum.DEFAULT;
  cameraNode.setPosition(0, 0, 100);
  const camera = cameraNode.addComponent(Camera);
  camera.projection = Camera.ProjectionType.ORTHO;
  camera.orthoHeight = 60;
  camera.near = 0.1;
  camera.far = 500;
  camera.priority = 0;
  camera.visibility = Layers.Enum.ALL;
  camera.clearColor = new Color(246, 240, 229, 255);
  orbitPivot.addChild(cameraNode);

  // One-finger drag rotates the 3D camera around the scene.
  let dragging = false;
  let lastTouch = new Vec2();
  let yaw = 0;
  let pitch = 0;
  const onTouchStart = (event: EventTouch) => {
    dragging = true;
    const point = event.getLocation();
    lastTouch.set(point.x, point.y);
  };
  const onTouchMove = (event: EventTouch) => {
    if (!dragging) return;
    const point = event.getLocation();
    const dx = point.x - lastTouch.x;
    const dy = point.y - lastTouch.y;
    lastTouch.set(point.x, point.y);
    yaw += dx * 0.35;
    pitch = Math.max(-80, Math.min(80, pitch - dy * 0.35));
    orbitPivot.eulerAngles = new Vec3(pitch, yaw, 0);
  };
  const onTouchEnd = () => { dragging = false; };
  input.on(Input.EventType.TOUCH_START, onTouchStart);
  input.on(Input.EventType.TOUCH_MOVE, onTouchMove);
  input.on(Input.EventType.TOUCH_END, onTouchEnd);
  input.on(Input.EventType.TOUCH_CANCEL, onTouchEnd);

  // Configure the actual SceneGlobals ambient-light settings.
  const ambient = scene.globals.ambient;
  ambient.skyIllum = 1.0;
  ambient.skyLightingColor = new Color(255, 255, 255, 255);
  ambient.groundLightingColor = new Color(225, 220, 210, 255);

  const canvasNode = new Node('Canvas');
  canvasNode.layer = Layers.Enum.UI_2D;
  canvasNode.addComponent(UITransform);
  canvasNode.addComponent(Canvas);
  scene.addChild(canvasNode);

  const labelNode = new Node('HelloWorld');
  labelNode.layer = Layers.Enum.UI_2D;
  const transform = labelNode.addComponent(UITransform);
  transform.setContentSize(600, 120);
  const label = labelNode.addComponent(Label);
  label.string = 'Hello World';
  label.fontSize = 48;
  label.lineHeight = 58;
  label.color = new Color(41, 37, 31, 255);
  label.horizontalAlign = Label.HorizontalAlign.CENTER;
  label.verticalAlign = Label.VerticalAlign.CENTER;
  canvasNode.addChild(labelNode);

  loadBackground(scene);

  console.info('[3D Scene] Orbit camera enabled: drag to rotate; ambient lighting configured; loading FBX background.');
}

if (director.getScene()) {
  createMainScene();
} else {
  director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createMainScene);
}
