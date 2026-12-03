import { ImageAsset, Layers, Node, resources, Sprite, SpriteFrame, UITransform, view } from 'cc';

/** Loads the standalone background image and places it behind the scene UI. */
export function loadBackground(parent: Node): void {
  // Load the imported ImageAsset directly, then let Cocos create a correctly-sized SpriteFrame.
  resources.load('background/bg', ImageAsset, (error, imageAsset) => {
    if (error) {
      console.error('[Background] Failed to load background/bg:', error);
      return;
    }
    if (!imageAsset || !parent.isValid) {
      console.error('[Background] Background image or parent is unavailable.');
      return;
    }

    const backgroundNode = new Node('Background');
    backgroundNode.layer = Layers.Enum.UI_2D;

    const transform = backgroundNode.addComponent(UITransform);
    const visibleSize = view.getVisibleSize();
    transform.setContentSize(visibleSize.width, visibleSize.height);

    const sprite = backgroundNode.addComponent(Sprite);
    sprite.spriteFrame = SpriteFrame.createWithImage(imageAsset);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;

    parent.addChild(backgroundNode);
    backgroundNode.setSiblingIndex(0);

    console.info(
      '[Background] Displayed background/bg:',
      imageAsset.width,
      'x',
      imageAsset.height,
      'on',
      visibleSize.width,
      'x',
      visibleSize.height
    );
  });
}
