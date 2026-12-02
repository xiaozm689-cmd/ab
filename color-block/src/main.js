import Phaser from 'phaser';
import { BlockScene } from './scenes/BlockScene.js';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#f6f5f0',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 420,
    height: 680
  },
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: true
  },
  input: { activePointers: 1 },
  scene: [BlockScene]
});

window.__COLOR_BLOCK_GAME__ = game;
window.addEventListener('pagehide', () => game.destroy(true));
