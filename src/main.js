import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#F3F6FB',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 390,
    height: 844
  },
  render: { antialias: true, pixelArt: false, roundPixels: true },
  input: { activePointers: 1 },
  scene: [GameScene]
});

window.addEventListener('pagehide', () => game.destroy(true));
