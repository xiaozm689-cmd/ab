import { _decorator, Component } from 'cc';

const { ccclass } = _decorator;

/** Minimal boot test: display one centered text line, with no 3D objects. */
@ccclass('GameRoot')
export class GameRoot extends Component {
  start() {
    if (typeof document === 'undefined' || !document.body) return;

    const label = document.createElement('div');
    label.textContent = 'Hello World';
    label.style.cssText = [
      'position:fixed',
      'inset:0',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'z-index:999999',
      'background:#f5f1e8',
      'color:#29251f',
      'font: bold 28px Arial, sans-serif',
      'pointer-events:none'
    ].join(';');

    document.body.appendChild(label);
    console.info('Hello World engine smoke test started');
  }
}
