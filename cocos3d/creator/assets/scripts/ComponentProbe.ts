import { _decorator, Component } from 'cc';
// ComponentProbe is the verified scene bootstrap; importing GameRoot starts the 3D setup.
import './GameRoot';

const { ccclass } = _decorator;

@ccclass('ComponentProbe')
export class ComponentProbe extends Component {
  onLoad() {
    console.info('[ComponentProbe] onLoad executed');
  }

  start() {
    console.info('[ComponentProbe] start executed');
    if (typeof window !== 'undefined' && window.__setCocosBootStatus) {
      window.__setCocosBootStatus('Hello World：自定义组件注册与运行成功', 'ready');
    }
  }
}
