import { Node, Label, Canvas, UITransform, Layers, Color, director, Director } from 'cc';
import { ComponentProbe } from './ComponentProbe';

let helloCreated = false;

function createHelloWorld() {
  if (helloCreated) return;
  const scene = director.getScene();
  if (!scene) {
    director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createHelloWorld);
    return;
  }
  helloCreated = true;

  const probeNode = new Node('ComponentProbeRuntime');
  probeNode.addComponent(ComponentProbe);
  scene.addChild(probeNode);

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

  console.info('Main scene Hello World created; ComponentProbe attached at runtime');
}

if (director.getScene()) {
  createHelloWorld();
} else {
  director.once(Director.EVENT_AFTER_SCENE_LAUNCH, createHelloWorld);
}
