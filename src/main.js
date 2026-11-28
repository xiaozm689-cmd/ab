import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#f4f0e7',
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, width: innerWidth, height: innerHeight },
  render: { antialias: true, pixelArt: false, roundPixels: false },
  input: { activePointers: 1 },
  scene: [GameScene]
});
window.addEventListener('pagehide', () => game.destroy(true));
