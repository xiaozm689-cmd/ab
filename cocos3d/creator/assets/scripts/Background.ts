import { Layers, Node, resources, Sprite, SpriteFrame, Texture2D, UITransform, view } from 'cc';

/** Loads the standalone image texture and places it behind the scene UI. */
export function loadBackground(parent: Node): void {
  // The build manifest registers bg.png as ImageAsset + Texture2D, not SpriteFrame.
  resources.load('background/bg/texture', Texture2D, (error, texture) => {
    if (error) {
      console.error('[Background] Failed to load background/bg/texture:', error);
      return;
    }
    if (!texture || !parent.isValid) {
      console.error('[Background] Background texture or parent is unavailable.');
      return;
    }

    const backgroundNode = new Node('Background');
    backgroundNode.layer = Layers.Enum.UI_2D;

    const transform = backgroundNode.addComponent(UITransform);
    const visibleSize = view.getVisibleSize();
    transform.setContentSize(visibleSize.width, visibleSize.height);

    const sprite = backgroundNode.addComponent(Sprite);
    const frame = new SpriteFrame();
    frame.texture = texture;
    sprite.spriteFrame = frame;
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;

    parent.addChild(backgroundNode);
    backgroundNode.setSiblingIndex(0);
  });
}
