import { Color, instantiate, Material, MeshRenderer, Prefab, resources, Scene } from 'cc';

/**
 * Load the FBX prefab, then explicitly assign a Cocos unlit material.
 * This avoids a black FBX surface when Blender Principled materials are not
 * translated into a usable runtime material by the web build pipeline.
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

    const material = new Material();
    material.initialize({ effectName: 'builtin-unlit' });
    material.setProperty('mainColor', new Color(248, 248, 248, 255));

    const renderers = backgroundNode.getComponentsInChildren(MeshRenderer);
    if (renderers.length === 0) {
      console.error('[FBX Background] Imported prefab contains no MeshRenderer.');
      return;
    }
    for (const renderer of renderers) {
      renderer.setMaterial(material, 0);
    }

    scene.addChild(backgroundNode);
    console.info('[FBX Background] Prefab attached with explicit warm-white unlit material. Renderers:', renderers.length);
  });
}
