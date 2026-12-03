import {
  Camera, Color, DirectionalLight, Input, EventTouch, input, Layers,
  Material, MeshRenderer, Node, PrimitiveType, utils, Vec2, Vec3, director,
} from 'cc';

let sceneInitialized = false;

function makeBox(parent: Node, name: string, size: Vec3, position: Vec3, color: Color) {
  const node = new Node(name);
  node.setPosition(position);
  const renderer = node.addComponent(MeshRenderer);
  renderer.mesh = utils.createMesh(PrimitiveType.BOX, {
    width: size.x, height: size.y, length: size.z,
  });
  const mat = new Material();
  mat.initialize({ effectName: 'builtin-standard' });
  mat.setProperty('mainColor', color);
  renderer.setMaterial(mat, 0);
  parent.addChild(node);
  return node;
}

function createMainScene() {
  if (sceneInitialized) return;
  const scene = director.getScene();
  if (!scene) return;
  sceneInitialized = true;

  // Clear the old FBX test object and any leftover probe nodes.
  for (const child of [...scene.children]) {
    if (child.name.includes('Background') || child.name.includes('Probe') || child.name.includes('Hello')) {
      child.destroy();
    }
  }

  scene.globals.ambient.skyIllum = 1.2;
  scene.globals.ambient.skyLightingColor = new Color(255, 255, 255, 255);
  scene.globals.ambient.groundLightingColor = new Color(190, 195, 205, 255);

  const root = new Node('Actual3DEnvironment');
  scene.addChild(root);

  // A real 3D room: floor, rear wall, side walls and raised architectural blocks.
  makeBox(root, 'Floor', new Vec3(32, 0.5, 28), new Vec3(0, -3, 0), new Color(218, 220, 222, 255));
  makeBox(root, 'RearWall', new Vec3(32, 14, 0.6), new Vec3(0, 4, -13), new Color(238, 239, 240, 255));
  makeBox(root, 'LeftWall', new Vec3(0.6, 14, 28), new Vec3(-16, 4, 0), new Color(230, 232, 234, 255));
  makeBox(root, 'RightWall', new Vec3(0.6, 14, 28), new Vec3(16, 4, 0), new Color(230, 232, 234, 255));
  makeBox(root, 'CenterPlatform', new Vec3(7, 1.2, 6), new Vec3(0, -2.15, -2), new Color(195, 199, 203, 255));
  makeBox(root, 'LeftBlock', new Vec3(3, 4, 3), new Vec3(-7, -0.75, -6), new Color(180, 187, 194, 255));
  makeBox(root, 'RightBlock', new Vec3(3, 6, 3), new Vec3(7, 0.25, -7), new Color(165, 175, 184, 255));
  makeBox(root, 'BackColumn', new Vec3(2, 8, 2), new Vec3(0, 1.25, -10), new Color(205, 209, 213, 255));

  const lightNode = new Node('MainDirectionalLight');
  const light = lightNode.addComponent(DirectionalLight);
  light.illuminance = 12000;
  light.color = new Color(255, 250, 240, 255);
  lightNode.setRotationFromEuler(-35, 25, 0);
  scene.addChild(lightNode);

  const pivot = new Node('CameraOrbitPivot');
  scene.addChild(pivot);
  const cameraNode = new Node('MainCamera3D');
  cameraNode.setPosition(0, 7, 24);
  const camera = cameraNode.addComponent(Camera);
  camera.projection = Camera.ProjectionType.PERSPECTIVE;
  camera.fov = 55;
  camera.near = 0.1;
  camera.far = 200;
  camera.priority = 0;
  camera.visibility = Layers.Enum.ALL;
  camera.clearColor = new Color(235, 238, 241, 255);
  cameraNode.lookAt(new Vec3(0, 0, -2));
  pivot.addChild(cameraNode);

  let dragging = false;
  const last = new Vec2();
  let yaw = 0, pitch = 0;
  input.on(Input.EventType.TOUCH_START, (e: EventTouch) => {
    dragging = true; const p = e.getLocation(); last.set(p.x, p.y);
  });
  input.on(Input.EventType.TOUCH_MOVE, (e: EventTouch) => {
    if (!dragging) return;
    const p = e.getLocation();
    yaw += (p.x - last.x) * 0.25;
    pitch = Math.max(-35, Math.min(35, pitch - (p.y - last.y) * 0.2));
    last.set(p.x, p.y);
    pivot.setRotationFromEuler(pitch, yaw, 0);
  });
  const end = () => { dragging = false; };
  input.on(Input.EventType.TOUCH_END, end);
  input.on(Input.EventType.TOUCH_CANCEL, end);

  console.info('[3D] Native Cocos geometry room created.');
}

createMainScene();
