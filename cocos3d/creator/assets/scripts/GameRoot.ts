import {
  Camera,
  Canvas,
  Color,
  Director,
  instantiate,
  Label,
  Layers,
  Node,
  Prefab,
  UITransform,
  director,
} from 'cc';
import './ComponentProbe';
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

  // Explicit 3D camera: orthographic framing keeps the flat FBX background
  // filling a portrait mobile viewport without introducing perspective distortion.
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
  scene.addChild(cameraNode);

  // Configure the actual SceneGlobals ambient-light settings, not a fake light node.
  const ambient = scene.globals.ambient;
  ambient.skyIllum = 1.0;
  ambient.skyLightingColor = new Color(255, 255, 255, 255);
  ambient.groundLightingColor = new Color(225, 220, 210, 255);

  // The build workflow injects window.__setCocosBootStatus into index.html and
  // signals readiness only after cc.game.run() has been invoked.
  // Keep the existing UI label as a simple runtime diagnostic.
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

  console.info('[3D Scene] Camera created; ambient lighting configured; loading FBX background.');
}

if (director.getScene()) {
  createMainScene();
} else {
  director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createMainScene);
}
