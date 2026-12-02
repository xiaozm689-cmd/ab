import { _decorator, Component, Graphics, Color, UITransform, Label } from 'cc';
const { ccclass } = _decorator;

/**
 * Temporary engine-only smoke test.
 * Gameplay code is intentionally disabled until the Cocos renderer is verified.
 */
@ccclass('BlockPuzzle')
export class BlockPuzzle extends Component {
  onLoad() {
    const canvas = this.node.parent;
    if (canvas) canvas.setPosition(0, 0, 0);
    this.node.setPosition(0, 0, 0);
    this.node.layer = 33554432;

    let transform = this.node.getComponent(UITransform);
    if (!transform) transform = this.node.addComponent(UITransform);
    transform.setContentSize(720, 1280);

    const graphics = this.node.getComponent(Graphics) || this.node.addComponent(Graphics);
    graphics.clear();
    graphics.fillColor = new Color(28, 36, 48, 255);
    graphics.rect(-360, -640, 720, 1280);
    graphics.fill();

    graphics.fillColor = new Color(48, 190, 130, 255);
    graphics.roundRect(-230, -90, 460, 180, 24);
    graphics.fill();

    const labelNode = new (this.node.constructor as any)('EngineSmokeTestLabel');
    labelNode.layer = this.node.layer;
    labelNode.setParent(this.node);
    labelNode.setPosition(0, 0, 1);
    labelNode.addComponent(UITransform).setContentSize(600, 100);
    const label = labelNode.addComponent(Label);
    label.string = 'COCOS ENGINE OK';
    label.fontSize = 42;
    label.lineHeight = 52;
    label.color = new Color(255, 255, 255, 255);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    (window as any).__COLOR_BLOCK_STAGE__ = 'ENGINE SMOKE TEST READY';
    (window as any).__COLOR_BLOCK_SCENE_READY__ = true;
  }

  update() {
    (window as any).__COLOR_BLOCK_UPDATE_COUNT__ =
      ((window as any).__COLOR_BLOCK_UPDATE_COUNT__ || 0) + 1;
  }
}
