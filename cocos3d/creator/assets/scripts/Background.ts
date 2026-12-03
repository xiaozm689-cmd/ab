import { Layers, Node, resources, Sprite, SpriteFrame, UITransform, view } from 'cc';

/** Loads the standalone solid-color image and places it behind the scene UI. */
export function loadBackground(parent: Node): void {
  resources.load('background/bg/spriteFrame', SpriteFrame, (error, frame) => {
    if (error) {
      console.error('[Background] Failed to load background/bg.png:', error);
      return;
    }
    if (!frame || !parent.isValid) {
      console.error('[Background] Background frame or parent is unavailable.');
      return;
    }

    const backgroundNode = new Node('Background');
    backgroundNode.layer = Layers.Enum.UI_2D;

    const transform = backgroundNode.addComponent(UITransform);
    const visibleSize = view.getVisibleSize();
    transform.setContentSize(visibleSize.width, visibleSize.height);

    const sprite = backgroundNode.addComponent(Sprite);
    sprite.spriteFrame = frame;
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;

    parent.addChild(backgroundNode);
    backgroundNode.setSiblingIndex(0);
  });
}
