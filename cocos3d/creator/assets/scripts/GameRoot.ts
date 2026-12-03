import { _decorator, Component } from 'cc';

const { ccclass } = _decorator;

/** Minimal boot test: gameplay and 3D resource creation are disabled. */
@ccclass('GameRoot')
export class GameRoot extends Component {
  start() {
    console.log('[Cocos3D] Hello test scene started');
  }
}
