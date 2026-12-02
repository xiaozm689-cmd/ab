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


export function playWoodBreak(intensity = 1) {
  try {
    const AudioContextClass = root.AudioContext || root.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume();

    const ctx = audioContext;
    const now = ctx.currentTime;
    const strength = Math.max(0.75, Math.min(1.4, intensity));

    // Short low wooden knock underneath a dry, noisy splintering crack.
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(145, now);
    thump.frequency.exponentialRampToValueAtTime(58, now + 0.16);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.22 * strength, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.2);

    const makeCrack = (delay, duration, volume, frequency) => {
      const length = Math.ceil(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const fade = Math.pow(1 - i / length, 2.4);
        data[i] = (Math.random() * 2 - 1) * fade;
      }
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(frequency, now + delay);
      filter.Q.value = 0.75;
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(volume * strength, now + delay + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now + delay);
      source.stop(now + delay + duration);
    };

    makeCrack(0, 0.22, 0.2, 1050);
    makeCrack(0.035, 0.16, 0.12, 2450);
    makeCrack(0.11, 0.2, 0.1, 1650);
    makeCrack(0.2, 0.15, 0.075, 3100);
  } catch {
    // Audio is optional in embedded mini-program browsers.
  }
}
