import {
  Camera,
  Color,
  Director,
  Input,
  EventTouch,
  input,
  Layers,
  Material,
  MeshRenderer,
  Node,
  Vec2,
  Vec3,
  director,
} from 'cc';
import { loadBackground } from './Background';

let sceneInitialized = false;

function createMainScene() {
  if (sceneInitialized) return;
  const scene = director.getScene();
  if (!scene) {
    director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createMainScene);
    return;
  }
  sceneInitialized = true;

  // Remove the temporary Hello World diagnostic UI. The scene should show
  // only the 3D content, never a debug label or a 2D overlay.
  const bootStatus = (window as any).__setCocosBootStatus;
  if (typeof bootStatus === 'function') bootStatus('3D场景已启动', 'ready');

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

  let dragging = false;
  const lastTouch = new Vec2();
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

  const ambient = scene.globals.ambient;
  ambient.skyIllum = 1.0;
  ambient.skyLightingColor = new Color(255, 255, 255, 255);
  ambient.groundLightingColor = new Color(225, 220, 210, 255);

  loadBackground(scene);

  console.info('[3D Scene] Debug label removed; orbit camera and ambient lighting enabled.');
}

if (director.getScene()) {
  createMainScene();
} else {
  director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createMainScene);
}
