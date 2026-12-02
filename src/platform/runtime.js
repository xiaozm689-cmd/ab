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
let soundEnabled = true;
let musicEnabled = false;
let musicTimer = null;
let musicStep = 0;
let musicGain = null;

function getAudioContext() {
  const AudioContextClass = root.AudioContext || root.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext ||= new AudioContextClass();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
}

export function setMusicEnabled(enabled) {
  musicEnabled = Boolean(enabled);
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (musicEnabled) {
      if (musicTimer) return;
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.075;
      musicGain.connect(ctx.destination);
      // Bright, bouncy bubble-pop loop: major pentatonic melody with a soft bass pulse.
      const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.00, 698.46,
        523.25, 659.25, 783.99, 1046.5, 880.00, 783.99, 659.25, 587.33];
      const bass = [130.81, 146.83, 164.81, 146.83];
      const playStep = () => {
        if (!musicEnabled || !audioContext || !musicGain) return;
        const at = audioContext.currentTime;
        const note = melody[musicStep % melody.length];
        const makeTone = (frequency, type, volume, duration, detune = 0) => {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(frequency, at);
          osc.detune.setValueAtTime(detune, at);
          env.gain.setValueAtTime(0.0001, at);
          env.gain.exponentialRampToValueAtTime(volume, at + 0.012);
          env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
          osc.connect(env);
          env.connect(musicGain);
          osc.start(at);
          osc.stop(at + duration + 0.02);
        };
        makeTone(note, 'triangle', 0.32, 0.19, musicStep % 2 ? 5 : -5);
        if (musicStep % 4 === 0) makeTone(bass[Math.floor(musicStep / 4) % bass.length], 'sine', 0.42, 0.34);
        musicStep++;
      };
      playStep();
      musicTimer = root.setInterval(playStep, 220);
    } else {
      if (musicTimer) root.clearInterval(musicTimer);
      musicTimer = null;
      if (musicGain) {
        const gain = musicGain;
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
        root.setTimeout(() => { try { gain.disconnect(); } catch {} }, 160);
        musicGain = null;
      }
    }
  } catch {
    // Background music is optional in embedded mini-program browsers.
  }
}

export function isSoundEnabled() { return soundEnabled; }
export function isMusicEnabled() { return musicEnabled; }

export function playPop(pitch = 1) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.8, Math.min(1.8, pitch));
    // A soft elastic "boing-pop": quick upward chirp, rounded body, tiny bubble click.
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310 * p, now);
    osc.frequency.exponentialRampToValueAtTime(690 * p, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(390 * p, now + 0.16);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.16, now + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'sine';
    click.frequency.setValueAtTime(1150 * p, now + 0.018);
    clickGain.gain.setValueAtTime(0.0001, now + 0.018);
    clickGain.gain.exponentialRampToValueAtTime(0.045, now + 0.024);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    click.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now + 0.018);
    click.stop(now + 0.07);
  } catch {
    // Audio is optional in embedded mini-program browsers.
  }
}

export function playWoodBreak(intensity = 1) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const strength = Math.max(0.75, Math.min(1.4, intensity));
    // Several staggered, rounded bubble pops create a playful candy-crush burst.
    [0, 0.045, 0.095, 0.155].forEach((delay, index) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const base = [520, 760, 640, 920][index] * strength;
      osc.type = index % 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(base * 0.72, now + delay);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + delay + 0.035);
      osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + delay + 0.13);
      env.gain.setValueAtTime(0.0001, now + delay);
      env.gain.exponentialRampToValueAtTime([0.13, 0.095, 0.075, 0.055][index], now + delay + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.15);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.16);
    });
  } catch {
    // Audio is optional in embedded mini-program browsers.
  }
}
