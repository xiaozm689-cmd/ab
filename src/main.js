import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { detectPlatform } from './platform/runtime.js';
import './style.css';

const runtime = detectPlatform();
if (typeof window !== 'undefined') window.__COLOR_BLOCK_PLATFORM__ = runtime;
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
  console.info('[ColorBlock] development runtime:', runtime);
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  transparent: true,
  backgroundColor: 'rgba(0,0,0,0)',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 390,
    height: 844
  },
  render: { antialias: true, pixelArt: false, roundPixels: true },
  input: { activePointers: 1 },
  scene: [LevelSelectScene, GameScene]
});

window.addEventListener('pagehide', () => game.destroy(true));
