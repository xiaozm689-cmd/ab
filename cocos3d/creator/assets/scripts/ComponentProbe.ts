import { _decorator, Component } from 'cc';
import { GameRoot } from './GameRoot';

const { ccclass } = _decorator;

@ccclass('ComponentProbe')
export class ComponentProbe extends Component {
  onLoad() {
    console.info('[ComponentProbe] onLoad executed');
  }

  start() {
    console.info('[ComponentProbe] start executed');

    // Keep the known-good serialized ComponentProbe as the scene entry point.
    // GameRoot is imported before scene deserialization, then attached at runtime
    // so the scene never needs to deserialize GameRoot directly.
    if (!this.node.getComponent(GameRoot)) {
      this.node.addComponent(GameRoot);
    }

    if (typeof window !== 'undefined' && window.__setCocosBootStatus) {
      window.__setCocosBootStatus('自定义组件已启动，3D 场景正在运行', 'ready');
    }
  }
}
