import { instantiate, Node, Prefab, resources, Scene } from 'cc';

/**
 * Loads the FBX-imported prefab from resources/background and adds its 3D
 * model node directly to the active scene. Cocos generates the prefab when
 * it imports Background.fbx in the Editor/build pipeline.
 */
export function loadBackground(scene: Scene): void {
  resources.loadDir('background', Prefab, (error, prefabs) => {
    if (error) {
      console.error('[FBX Background] Failed to load imported FBX prefab:', error);
      return;
    }
    if (!scene.isValid || !prefabs || prefabs.length === 0) {
      console.error('[FBX Background] No imported Prefab found under resources/background.');
      return;
    }

    const backgroundNode = instantiate(prefabs[0]);
    backgroundNode.name = 'FBX_WarmWhiteBackground';
    backgroundNode.setPosition(0, 0, 0);
    backgroundNode.setScale(1, 1, 1);
    scene.addChild(backgroundNode);

    console.info(
      '[FBX Background] Imported prefab attached:',
      prefabs[0].name,
      'prefab count:',
      prefabs.length
    );
  });
}
