import Phaser from 'phaser';
import { VISUAL } from '../theme/visual.js';

const root = typeof globalThis !== 'undefined' ? globalThis : window;

// Central game asset module: procedural UI icons and synthesized audio.
// Keep visual asset drawing and sound generation here so scenes only consume them.

export function drawIcon(g, x, y, r, type, color = 0xFFFFFF, active = true) {
    g.lineStyle(2.2, color, 1);
    if (type === 'pause') {
      g.fillStyle(color, 1);
      g.fillRoundedRect(x - r * 0.58, y - r * 0.72, r * 0.38, r * 1.44, 2);
      g.fillRoundedRect(x + r * 0.2, y - r * 0.72, r * 0.38, r * 1.44, 2);
    } else if (type === 'clock') {
      g.strokeCircle(x, y, r * 0.82);
      g.lineBetween(x, y, x, y - r * 0.48);
      g.lineBetween(x, y, x + r * 0.38, y + r * 0.22);
    } else if (type === 'sound') {
      g.fillStyle(color, 1);
      g.fillTriangle(x - r * 0.78, y - r * 0.28, x - r * 0.3, y - r * 0.28, x - r * 0.3, y + r * 0.28);
      g.fillRect(x - r * 0.88, y - r * 0.28, r * 0.28, r * 0.56);
      g.lineStyle(2, color, 1);
      g.beginPath(); g.arc(x - r * 0.12, y, r * 0.48, -0.85, 0.85, false); g.strokePath();
      if (!active) g.lineBetween(x - r * 0.65, y - r * 0.72, x + r * 0.72, y + r * 0.72);
    } else if (type === 'music') {
      g.lineBetween(x + r * 0.25, y - r * 0.65, x + r * 0.25, y + r * 0.28);
      g.lineBetween(x + r * 0.25, y - r * 0.65, x + r * 0.78, y - r * 0.78);
      g.lineBetween(x + r * 0.78, y - r * 0.78, x + r * 0.78, y + r * 0.1);
      g.fillStyle(color, 1); g.fillEllipse(x - r * 0.02, y + r * 0.32, r * 0.55, r * 0.34);
      g.fillEllipse(x + r * 0.5, y + r * 0.12, r * 0.55, r * 0.34);
      if (!active) g.lineBetween(x - r * 0.65, y - r * 0.72, x + r * 0.72, y + r * 0.72);
    } else if (type === 'next') {
      g.lineBetween(x - r * 0.68, y, x + r * 0.55, y);
      g.lineBetween(x + r * 0.55, y, x + r * 0.02, y - r * 0.5);
      g.lineBetween(x + r * 0.55, y, x + r * 0.02, y + r * 0.5);
    } else if (type === 'back') {
      g.lineBetween(x + r * 0.7, y, x - r * 0.55, y);
      g.lineBetween(x - r * 0.55, y, x - r * 0.05, y - r * 0.5);
      g.lineBetween(x - r * 0.55, y, x - r * 0.05, y + r * 0.5);
    } else if (type === 'ad') {
      g.strokeRoundedRect(x - r * 0.78, y - r * 0.55, r * 1.56, r * 1.1, 3);
      g.fillStyle(color, 1);
      g.fillTriangle(x - r * 0.18, y - r * 0.32, x - r * 0.18, y + r * 0.32, x + r * 0.38, y);
    } else if (type === 'freeze') {
      g.lineStyle(2.4, color, 1);
      g.lineBetween(x, y - r * 0.82, x, y + r * 0.82);
      g.lineBetween(x - r * 0.72, y - r * 0.42, x + r * 0.72, y + r * 0.42);
      g.lineBetween(x - r * 0.72, y + r * 0.42, x + r * 0.72, y - r * 0.42);
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const bx = x + Math.cos(angle) * r * 0.62;
        const by = y + Math.sin(angle) * r * 0.62;
        g.lineBetween(bx, by, bx - Math.cos(angle - 0.55) * r * 0.22, by - Math.sin(angle - 0.55) * r * 0.22);
        g.lineBetween(bx, by, bx - Math.cos(angle + 0.55) * r * 0.22, by - Math.sin(angle + 0.55) * r * 0.22);
      }
    } else if (type === 'rocket') {
      // Bomb icon for the single-piece clear power-up.
      g.fillStyle(color, 1);
      g.fillCircle(x, y + r * 0.12, r * 0.62);
      g.fillRoundedRect(x - r * 0.2, y - r * 0.62, r * 0.4, r * 0.22, 2);
      g.lineStyle(2.4, color, 1);
      g.beginPath();
      g.moveTo(x + r * 0.02, y - r * 0.62);
      g.lineTo(x + r * 0.22, y - r * 0.9);
      g.lineTo(x + r * 0.48, y - r * 0.94);
      g.strokePath();
      g.lineStyle(1.8, 0xFFFFFF, 0.9);
      g.strokeCircle(x - r * 0.18, y - r * 0.02, r * 0.12);
    } else if (type === 'restart') {
      g.beginPath(); g.arc(x, y, r * 0.58, -0.8, 4.7, false); g.strokePath();
      g.lineBetween(x + r * 0.38, y - r * 0.72, x + r * 0.76, y - r * 0.68);
      g.lineBetween(x + r * 0.76, y - r * 0.68, x + r * 0.66, y - r * 0.28);
    }
  }

// Audio assets are synthesized with Web Audio so no external audio downloads are needed.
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


// Board, pieces, gates, obstacles and backgrounds are procedural visual assets.
const COLORS = VISUAL.colors;
const SHAPE = VISUAL.geometry;

export function drawLevelSelectBackground(scene) {
 const g=scene.g,w=scene.scale.width,h=scene.scale.height;
 g.fillStyle(COLORS.background,1);g.fillRect(0,0,w,h);
 g.fillStyle(COLORS.backdrop,0.35);g.fillCircle(w*0.08,h*0.34,34);g.fillCircle(w*0.92,h*0.72,46);
}

export function drawGameBackground(scene) {
 const g=scene.g, w=scene.scale.width, h=scene.scale.height;
 if (scene.gameBgImage) return;
 g.fillStyle(COLORS.background,1); g.fillRect(0,0,w,h);
 g.fillStyle(COLORS.backdrop,0.35); g.fillCircle(w*0.08,h*0.37,34); g.fillCircle(w*0.91,h*0.68,48);
}
export function drawBoardBase(scene) {
 const g=scene.g;
 g.fillStyle(COLORS.boardShadow,0.18); g.fillRoundedRect(scene.boardX-8,scene.boardY-8,scene.boardW+16,scene.boardH+16,SHAPE.boardOuterRadius);
 g.fillStyle(COLORS.boardFrame,1); g.fillRoundedRect(scene.boardX-6,scene.boardY-6,scene.boardW+12,scene.boardH+12,SHAPE.boardFrameRadius);
 g.fillStyle(COLORS.boardCell,1); g.fillRoundedRect(scene.boardX,scene.boardY,scene.boardW,scene.boardH,SHAPE.boardInnerRadius);
 g.lineStyle(1,COLORS.gridLine,0.85);
 for(let c=1;c<scene.level.cols;c++){const x=scene.boardX+c*scene.cell;g.lineBetween(x,scene.boardY+5,x,scene.boardY+scene.boardH-5);}
 for(let r=1;r<scene.level.rows;r++){const y=scene.boardY+r*scene.cell;g.lineBetween(scene.boardX+5,y,scene.boardX+scene.boardW-5,y);}
}
export function drawGates(scene) {
    const g = scene.g;
    const gates = scene.level.gates;
    for (let gateIndex = 0; gateIndex < gates.length; gateIndex++) {
      const gate = gates[gateIndex];
      const isActive = !scene.level.sequentialGates || gateIndex === scene.gateStage;
      // Locked gates remain visible as neutral grey outlines, without revealing their color.
      const color = isActive
        ? Phaser.Display.Color.HexStringToColor(gate.color).color
        : 0xAEB8C6;
      const glowAlpha = isActive ? 0.16 : 0;
      const bodyAlpha = isActive ? 1 : 0.32;
      const lineAlpha = isActive ? 0.95 : 0.45;
      const span = 2 * scene.cell; // Render every gate at the fixed two-cell length.

      if (gate.side === 'left' || gate.side === 'right') {
        const x = gate.side === 'left' ? scene.boardX - 4 : scene.boardX + scene.boardW - 4;
        const y = scene.boardY + gate.lane * scene.cell + scene.cell * 0.08;
        if (isActive) {
          g.fillStyle(color, glowAlpha);
          g.fillRoundedRect(x - 6, y, 12, span - scene.cell * 0.16, 6);
        }
        g.fillStyle(color, bodyAlpha);
        g.fillRoundedRect(x - 3, y + 4, 6, span - scene.cell * 0.16 - 8, 3);
        g.lineStyle(2, color, lineAlpha);
        const midY = y + span / 2 - scene.cell * 0.08;
        g.lineBetween(gate.side === 'left' ? x - 11 : x + 5, midY,
          gate.side === 'left' ? x - 5 : x + 11, midY);
      } else {
        const x = scene.boardX + gate.lane * scene.cell + scene.cell * 0.08;
        const y = gate.side === 'top' ? scene.boardY - 4 : scene.boardY + scene.boardH - 4;
        if (isActive) {
          g.fillStyle(color, glowAlpha);
          g.fillRoundedRect(x, y - 6, span - scene.cell * 0.16, 12, 6);
        }
        g.fillStyle(color, bodyAlpha);
        g.fillRoundedRect(x + 4, y - 3, span - scene.cell * 0.16 - 8, 6, 3);
        g.lineStyle(2, color, lineAlpha);
        const midX = x + span / 2 - scene.cell * 0.08;
        g.lineBetween(midX, y - 11, midX, y - 5);
      }
    }
  }

export function drawObstacle(scene, obstacle) {
    const g = scene.g;
    const x = scene.boardX + obstacle.x * scene.cell + SHAPE.pieceInset;
    const y = scene.boardY + obstacle.y * scene.cell + SHAPE.pieceInset;
    const size = (obstacle.size || 2) * scene.cell - SHAPE.pieceInset * 2;
    g.fillStyle(0x596273, 1);
    g.fillRoundedRect(x + 2, y + 4, size, size, SHAPE.pieceRadius);
    g.fillStyle(0x8792A2, 1);
    g.fillRoundedRect(x, y, size, size, SHAPE.pieceRadius);
    g.lineStyle(2, 0x4B5563, 1);
    g.strokeRoundedRect(x, y, size, size, SHAPE.pieceRadius);
    g.lineStyle(2, 0xD5DAE1, 0.75);
    g.lineBetween(x + 8, y + 8, x + size - 8, y + size - 8);
    g.lineBetween(x + size - 8, y + 8, x + 8, y + size - 8);
  }


export function createFruitTextures(scene) {
  const source = scene.textures.get('fruit-sheet')?.getSourceImage();
  if (!source) return;
  // Each crop is an individual fruit from the uploaded six-fruit reference.
  const crops = {
    'fruit-watermelon': [54, 280, 350, 360],
    'fruit-dragonfruit': [390, 292, 360, 350],
    'fruit-apple': [735, 290, 365, 370],
    'fruit-sugarcane': [48, 710, 380, 390],
    'fruit-banana': [390, 700, 370, 405],
    'fruit-mango': [735, 710, 370, 390]
  };
  for (const [key, [sx, sy, sw, sh]] of Object.entries(crops)) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texture = scene.textures.createCanvas(key, sw, sh);
    const ctx = texture.getContext();
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
    const pixels = ctx.getImageData(0, 0, sw, sh);
    const data = pixels.data;
    const visited = new Uint8Array(sw * sh);
    const stack = [];
    const isBackground = (i) => {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      return r > 178 && g > 178 && b > 178 &&
        Math.max(r, g, b) - Math.min(r, g, b) < 38;
    };
    const push = (x, y) => {
      const n = y * sw + x;
      if (n < 0 || n >= visited.length || visited[n] || !isBackground(n)) return;
      visited[n] = 1;
      stack.push(n);
    };
    for (let x = 0; x < sw; x++) { push(x, 0); push(x, sh - 1); }
    for (let y = 0; y < sh; y++) { push(0, y); push(sw - 1, y); }
    while (stack.length) {
      const n = stack.pop();
      data[n * 4 + 3] = 0;
      const x = n % sw, y = (n / sw) | 0;
      if (x > 0) push(x - 1, y);
      if (x + 1 < sw) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y + 1 < sh) push(x, y + 1);
    }
    ctx.putImageData(pixels, 0, 0);
    texture.refresh();
  }
}

export function drawPiece(scene, p, selected) {
    const g = scene.g;
    const drawX = Number.isFinite(p.renderX) ? p.renderX : p.x;
    const drawY = Number.isFinite(p.renderY) ? p.renderY : p.y;
    const { w: pieceW, h: pieceH } = scene.pieceSize(p);
    const x = scene.boardX + drawX * scene.cell + SHAPE.pieceInset;
    const y = scene.boardY + drawY * scene.cell + SHAPE.pieceInset;
    const pw = pieceW * scene.cell - SHAPE.pieceInset * 2;
    const ph = pieceH * scene.cell - SHAPE.pieceInset * 2;
    const squashX = p.squashX ?? 1;
    const squashY = p.squashY ?? 1;
    const color = Phaser.Display.Color.HexStringToColor(p.color).color;
    const colorKey = String(p.color || '').toLowerCase();
    const variant = (Math.abs((p.x || 0) + (p.y || 0)) % 2) === 0;
    const key = colorKey === '#f05263' ? (variant ? 'fruit-watermelon' : 'fruit-apple')
      : colorKey === '#f2b83f' ? (variant ? 'fruit-banana' : 'fruit-mango')
      : colorKey === '#32b978' ? 'fruit-sugarcane'
      : colorKey === '#9367d8' ? 'fruit-dragonfruit'
      : null;

    // Keep a colored tile visible as a safe fallback, then place the fruit
    // image as a normal Phaser Image (Graphics.fillTexture alone does not draw).
    const selectionScale = p.selectionScale ?? 1;
    const shadowLift = p.shadowLift ?? 0;
    // A lifted piece gets a slightly wider, darker, lower soft shadow.
    g.fillStyle(COLORS.pieceShadow, selected ? 0.32 : 0.16);
    g.fillRoundedRect(
      x + 2 - shadowLift * 0.18,
      y + 4 + shadowLift,
      pw + shadowLift * 0.36,
      ph + shadowLift * 0.36,
      SHAPE.pieceRadius + shadowLift * 0.25
    );
    g.fillStyle(color, 1);
    g.fillRoundedRect(x, y, pw, ph, SHAPE.pieceRadius);

    if (key && scene.textures.exists(key)) {
      if (!p.fruitSprite || !p.fruitSprite.active) {
        p.fruitSprite = scene.add.image(0, 0, key).setOrigin(0.5);
      }
      p.fruitSprite.setTexture(key);
      p.fruitSprite
        .setPosition(x + pw / 2, y + ph / 2)
        .setDisplaySize(
          Math.min(pw, ph) * (p.fruitScale || 0.9) * selectionScale * squashX,
          Math.min(pw, ph) * (p.fruitScale || 0.9) * selectionScale * squashY
        )
        .setDepth(selected ? 12 : 2)
        .setVisible(true);
    }

    if (selected) {
      g.lineStyle(3, 0xFFFFFF, 1);
      g.strokeRoundedRect(x, y, pw, ph, SHAPE.pieceRadius);
    }
  }

// Particle asset used when a matching piece exits through a gate.
export function emitGateBurst(scene, x, y, color, side) {
    // Break into small shards at the gate mouth; the burst is biased outward
    // so the pieces visibly smash through the exit instead of exploding in place.
    const baseAngle = {
      left: Math.PI,
      right: 0,
      top: -Math.PI / 2,
      bottom: Math.PI / 2
    }[side];

    const flash = scene.add.circle(x, y, 7, 0xFFFFFF, 0.9).setDepth(31);
    scene.tweens.add({
      targets: flash,
      radius: 38,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy()
    });

    for (let i = 0; i < 30; i++) {
      const angle = baseAngle + Phaser.Math.FloatBetween(-0.9, 0.9);
      const distance = Phaser.Math.Between(42, 92);
      const size = Phaser.Math.Between(4, 10);
      const shard = scene.add.rectangle(
        x, y, size, size * Phaser.Math.FloatBetween(0.55, 1.4), color, 1
      ).setDepth(32).setRotation(Phaser.Math.FloatBetween(-Math.PI, Math.PI));
      scene.tweens.add({
        targets: shard,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        rotation: shard.rotation + Phaser.Math.FloatBetween(-2.8, 2.8),
        alpha: 0,
        scale: 0.18,
        duration: Phaser.Math.Between(520, 760),
        ease: 'Cubic.easeOut',
        onComplete: () => shard.destroy()
      });
    }

    // A few tiny white splinters add a crisp impact highlight.
    for (let i = 0; i < 12; i++) {
      const angle = baseAngle + Phaser.Math.FloatBetween(-0.75, 0.75);
      const distance = Phaser.Math.Between(30, 68);
      const spark = scene.add.circle(x, y, Phaser.Math.FloatBetween(1.2, 2.2), 0xFFFFFF, 0.95)
        .setDepth(33);
      scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(360, 560),
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }
