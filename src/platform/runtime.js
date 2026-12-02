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

let audioContext = null;
export function playPop(pitch = 1) {
  try {
    const AudioContextClass = root.AudioContext || root.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(520 * Math.max(0.8, Math.min(1.8, pitch)), now);
    oscillator.frequency.exponentialRampToValueAtTime(260 * Math.max(0.8, Math.min(1.8, pitch)), now + 0.075);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.11);
  } catch {
    // Audio is optional in embedded mini-program browsers.
  }
}
