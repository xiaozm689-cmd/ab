import { _decorator, Component, Node, Vec3, Color, Camera, DirectionalLight, MeshRenderer, primitives, utils } from 'cc';

const { ccclass } = _decorator;

/**
 * Diagnostic 3D smoke test.
 * Only creates a camera, one light and one cube to isolate rendering/startup.
 */
@ccclass('GameRoot')
export class GameRoot extends Component {
  start() {
    try {
      const cameraNode = new Node('Smoke Test Camera');
      this.node.addChild(cameraNode);
      cameraNode.setPosition(4, 5, 7);
      cameraNode.lookAt(new Vec3(0, 0, 0));
      const camera = cameraNode.addComponent(Camera);
      camera.clearColor = new Color(238, 231, 218, 255);
      camera.clearFlags = Camera.ClearFlag.SOLID_COLOR;
      camera.fov = 45;
      camera.near = 0.1;
      camera.far = 100;

      const lightNode = new Node('Smoke Test Light');
      this.node.addChild(lightNode);
      lightNode.setPosition(-3, 6, 4);
      lightNode.lookAt(new Vec3(0, 0, 0));
      const light = lightNode.addComponent(DirectionalLight);
      light.illuminance = 65000;
      light.color = new Color(255, 248, 235, 255);

      const cube = new Node('Visible Test Cube');
      this.node.addChild(cube);
      cube.setPosition(0, 0, 0);
      const renderer = cube.addComponent(MeshRenderer);
      renderer.mesh = utils.MeshUtils.createMesh(primitives.box({
        width: 2,
        height: 2,
        length: 2
      }));

      console.info('[3D smoke test] camera, light and cube created');
      this.showStatus('3D 场景已启动');
    } catch (error) {
      console.error('[3D smoke test] startup failed:', error);
      this.showStatus('3D 启动错误：' + String(error));
    }
  }

  private showStatus(message: string) {
    if (typeof document === 'undefined' || !document.body) return;
    const panel = document.createElement('div');
    panel.id = 'cocos-debug-status';
    panel.textContent = message;
    panel.dataset.state = message.indexOf('错误') >= 0 ? 'error' : 'ready';
    panel.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;padding:8px 12px;border-radius:8px;background:#ffffffee;color:#342719;font:14px sans-serif;pointer-events:none;box-shadow:0 2px 10px #0002;';
    const existing = document.getElementById('cocos-debug-status');
    if (existing) existing.replaceWith(panel);
    else document.body.appendChild(panel);
  }
}
