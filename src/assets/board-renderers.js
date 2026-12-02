// Reusable procedural renderers for board, gates, obstacles and colored pieces.
import Phaser from 'phaser';
import { VISUAL } from '../theme/visual.js';
const COLORS = VISUAL.colors;
const SHAPE = VISUAL.geometry;

export function drawLevelSelectBackground(scene) {
 const g=scene.g,w=scene.scale.width,h=scene.scale.height;
 g.fillStyle(COLORS.background,1);g.fillRect(0,0,w,h);
 g.fillStyle(COLORS.backdrop,0.35);g.fillCircle(w*0.08,h*0.34,34);g.fillCircle(w*0.92,h*0.72,46);
}

export function drawGameBackground(scene) {
 const g=scene.g, w=scene.scale.width, h=scene.scale.height;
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

export function drawPiece(scene, p, selected) {
    const g = scene.g;
    const drawX = Number.isFinite(p.renderX) ? p.renderX : p.x;
    const drawY = Number.isFinite(p.renderY) ? p.renderY : p.y;
    let x = scene.boardX + drawX * scene.cell + SHAPE.pieceInset;
    let y = scene.boardY + drawY * scene.cell + SHAPE.pieceInset;
    const { w: pieceW, h: pieceH } = scene.pieceSize(p);
    let pw = pieceW * scene.cell - SHAPE.pieceInset * 2;
    let ph = pieceH * scene.cell - SHAPE.pieceInset * 2;
    const scaleX = p.squashX ?? 1;
    const scaleY = p.squashY ?? 1;
    x += (pw - pw * scaleX) / 2;
    y += (ph - ph * scaleY) / 2;
    pw *= scaleX;
    ph *= scaleY;
    const color = Phaser.Display.Color.HexStringToColor(p.color).color;
    const base = Phaser.Display.Color.IntegerToColor(color);
    const dark = Phaser.Display.Color.GetColor(
      Math.round(base.red * 0.72), Math.round(base.green * 0.72), Math.round(base.blue * 0.72)
    );
    const light = Phaser.Display.Color.GetColor(
      Math.min(255, base.red + 45), Math.min(255, base.green + 45), Math.min(255, base.blue + 45)
    );
    g.fillStyle(COLORS.pieceShadow, selected ? 0.24 : 0.14);
    g.fillRoundedRect(x + 2, y + 4, pw, ph, 11);
    g.fillStyle(color, 1);
    g.fillRoundedRect(x, y, pw, ph, SHAPE.pieceRadius);
    g.lineStyle(selected ? 3 : 1.5, selected ? 0xFFFFFF : dark, 1);
    g.strokeRoundedRect(x, y, pw, ph, SHAPE.pieceRadius);
    g.fillStyle(light, 0.62);
    g.fillRoundedRect(x + 5, y + 5, Math.max(8, pw - 10), 5, 3);

    const across = pieceW;
    const along = pieceH;
    for (let a = 0; a < across; a++) {
      for (let b = 0; b < along; b++) {
        const cx = x + (a + 0.5) * scene.cell;
        const cy = y + (b + 0.5) * scene.cell;
        const r = scene.cell * 0.105;
        g.fillStyle(dark, 0.65); g.fillCircle(cx + 1.5, cy + 2, r + 1);
        g.fillStyle(light, 1); g.fillCircle(cx - 1, cy - 1, r);
        g.fillStyle(0xFFFFFF, 0.52); g.fillCircle(cx - 3, cy - 4, Math.max(2, r * 0.28));
      }
    }
  }
