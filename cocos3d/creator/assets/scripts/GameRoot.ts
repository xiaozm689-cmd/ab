import { _decorator, Component, Node, Label, Canvas, UITransform, Layers, Color, director } from 'cc';

const { ccclass } = _decorator;

@ccclass('GameRoot')
export class GameRoot extends Component {
  start() {
    const scene = director.getScene();
    if (!scene) {
      console.error('Main scene is not available');
      return;
    }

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

    if (typeof window !== 'undefined' && window.__setCocosBootStatus) {
      window.__setCocosBootStatus('主场景已启动：Hello World', 'ready');
    }
    console.info('Main scene Hello World created by GameRoot');
  }
}
