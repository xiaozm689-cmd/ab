const root = typeof globalThis !== 'undefined' ? globalThis : window;

export function detectPlatform() {
  if (root.tt && typeof root.tt.getSystemInfoSync === 'function') return 'douyin';
  if (root.wx && typeof root.wx.getSystemInfoSync === 'function') return 'wechat';
  return 'web';
}

export function vibrateShort() {
  try {
    const platform = detectPlatform();
    if (platform === 'douyin' && typeof root.tt.vibrateShort === 'function') {
      root.tt.vibrateShort({ type: 'light' });
    } else if (platform === 'wechat' && typeof root.wx.vibrateShort === 'function') {
      root.wx.vibrateShort({ type: 'light' });
    } else if (root.navigator && typeof root.navigator.vibrate === 'function') {
      root.navigator.vibrate(10);
    }
  } catch (error) {
    // Haptics are optional; unsupported runtimes must not interrupt gameplay.
    if (import.meta.env.DEV) console.debug('[platform] haptics unavailable', error);
  }
}

// Audio and icon assets are centralized in src/assets/assets.js.
export { setSoundEnabled, setMusicEnabled, isSoundEnabled, isMusicEnabled, playPop, playWoodBreak } from '../assets/assets.js';
