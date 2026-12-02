import Phaser from 'phaser';
import { VISUAL } from '../theme/visual.js';
import CHINA from '../data/china-provinces.json';

const STORAGE = {
  wallet: 'colorblock_heat_wallet',
  provinces: 'colorblock_province_heat'
};

const SHORT_NAMES = {
  '新疆维吾尔自治区':'新疆','西藏自治区':'西藏','内蒙古自治区':'内蒙古','青海省':'青海',
  '四川省':'四川','黑龙江省':'黑龙江','甘肃省':'甘肃','云南省':'云南',
  '广西壮族自治区':'广西','湖南省':'湖南','陕西省':'陕西','广东省':'广东',
  '吉林省':'吉林','河北省':'河北','湖北省':'湖北','贵州省':'贵州',
  '山东省':'山东','江西省':'江西','河南省':'河南','辽宁省':'辽宁',
  '山西省':'山西','安徽省':'安徽','福建省':'福建','浙江省':'浙江',
  '江苏省':'江苏','重庆市':'重庆','宁夏回族自治区':'宁夏','海南省':'海南',
  '台湾省':'台湾','北京市':'北京','天津市':'天津','上海市':'上海',
  '香港特别行政区':'香港','澳门特别行政区':'澳门'
};

const COLORS = {
  background: 0xF3F6FB,
  ink: 0x26364A,
  muted: 0x7D8CA0,
  border: 0xFFFFFF,
  low: 0xAFC3D4,
  mid: 0x62C7B4,
  high: 0xF4C15C,
  accent: 0x3289E8,
  panel: 0xFFFFFF
};

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
    this.selectedProvince = null;
    this.contributeAmount = 10;
    this.regionShapes = [];
    this.hitAreas = [];
    this.uiZones = [];
  }

  create() {
    this.testMode = new URLSearchParams(window.location.search).get('test') === '1';
    this.wallet = this.readNumber(STORAGE.wallet, this.testMode ? 100 : 0);
    this.provinceHeat = this.readObject(STORAGE.provinces);
    if (this.testMode && localStorage.getItem(STORAGE.wallet) === null) {
      localStorage.setItem(STORAGE.wallet, String(this.wallet));
    }

    this.g = this.add.graphics();
    this.ui = this.add.graphics().setDepth(20);
    this.title = this.add.text(0, 0, '点亮中国', {
      fontFamily: 'Arial, sans-serif', fontSize: '29px', fontStyle: 'bold',
      color: '#26364A'
    }).setOrigin(0.5).setDepth(21);
    this.subtitle = this.add.text(0, 0, '把通关热度，贡献给你的家乡', {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#7D8CA0'
    }).setOrigin(0.5).setDepth(21);
    this.walletText = this.add.text(0, 0, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#3289E8'
    }).setOrigin(0.5).setDepth(21);
    this.challengeText = this.add.text(0, 0, '开始9关挑战  ›', {
      fontFamily: 'Arial, sans-serif', fontSize: '16px', fontStyle: 'bold',
      color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(22);
    this.selectedText = this.add.text(0, 0, '点击地图上的省份', {
      fontFamily: 'Arial, sans-serif', fontSize: '18px', fontStyle: 'bold',
      color: '#26364A'
    }).setOrigin(0.5).setDepth(22);
    this.detailText = this.add.text(0, 0, '选择你的省份，查看并贡献热度', {
      fontFamily: 'Arial, sans-serif', fontSize: '12px', color: '#7D8CA0',
      align: 'center'
    }).setOrigin(0.5).setDepth(22);
    this.amountText = this.add.text(0, 0, '贡献数量：10', {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', fontStyle: 'bold',
      color: '#3289E8'
    }).setOrigin(0.5).setDepth(22);
    this.actionText = this.add.text(0, 0, '贡献热度', {
      fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(22);

    this.input.on('pointerup', this.handlePointerUp, this);
    this.scale.on('resize', this.layout, this);
    this.layout();
  }

  readNumber(key, fallback = 0) {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }

  readObject(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; }
    catch { return {}; }
  }

  layout() {
    if (!this.g) return;
    const w = this.scale.width, h = this.scale.height;
    this.g.clear();
    this.ui.clear();
    this.uiZones.forEach(z => z.destroy());
    this.uiZones = [];
    this.hitAreas = [];
    this.regionShapes = [];

    this.g.fillStyle(COLORS.background, 1);
    this.g.fillRect(0, 0, w, h);
    this.g.fillStyle(0xFFFFFF, 0.72);
    this.g.fillRoundedRect(12, 12, w - 24, h - 24, 26);

    this.title.setPosition(w / 2, 48);
    this.subtitle.setPosition(w / 2, 78);
    this.walletText.setText('我的热度  ' + this.wallet.toLocaleString('zh-CN'));
    this.walletText.setPosition(w / 2, 112);

    const buttonW = Math.min(230, w - 64);
    const buttonY = 151;
    this.ui.fillStyle(COLORS.accent, 1);
    this.ui.fillRoundedRect((w - buttonW) / 2, buttonY - 21, buttonW, 42, 21);
    this.challengeText.setPosition(w / 2, buttonY);
    this.addZone(w / 2, buttonY, buttonW, 46, () => this.scene.start('GameScene', { levelIndex: 0 }));

    const mapW = Math.min(w - 26, 390);
    const mapH = mapW / 1.69;
    const mapX = (w - mapW) / 2;
    const mapY = Math.max(184, Math.min(206, h * 0.235));
    this.mapRect = { x: mapX, y: mapY, w: mapW, h: mapH };
    this.drawChinaMap(mapX, mapY, mapW, mapH);

    const panelH = 150;
    const panelY = h - panelH - 20;
    this.ui.fillStyle(0xFFFFFF, 0.98);
    this.ui.fillRoundedRect(18, panelY, w - 36, panelH, 20);
    this.ui.lineStyle(1, 0xDCE5EE, 1);
    this.ui.strokeRoundedRect(18, panelY, w - 36, panelH, 20);

    this.selectedText.setPosition(w / 2, panelY + 27);
    this.detailText.setPosition(w / 2, panelY + 53);
    this.amountText.setText('贡献数量：' + this.contributeAmount);
    this.amountText.setPosition(w / 2, panelY + 84);
    this.actionText.setPosition(w / 2, panelY + 124);

    this.ui.fillStyle(0xEAF2FA, 1);
    this.ui.fillRoundedRect(w / 2 - 112, panelY + 68, 46, 32, 10);
    this.ui.fillRoundedRect(w / 2 + 66, panelY + 68, 46, 32, 10);
    this.addTextButton(w / 2 - 89, panelY + 84, '−', () => {
      this.contributeAmount = Math.max(10, this.contributeAmount - 10);
      this.layout();
    }, '#3289E8');
    this.addTextButton(w / 2 + 89, panelY + 84, '+', () => {
      this.contributeAmount = Math.min(100000, this.contributeAmount + 10);
      this.layout();
    }, '#3289E8');

    const canContribute = !!this.selectedProvince && this.wallet > 0;
    this.ui.fillStyle(canContribute ? COLORS.accent : 0xAAB6C3, 1);
    this.ui.fillRoundedRect(w / 2 - 92, panelY + 105, 184, 38, 19);
    this.actionText.setText(canContribute ? '贡献热度' : this.selectedProvince ? '热度不足' : '先选择一个省份');
    this.addZone(w / 2, panelY + 124, 184, 42, () => this.contribute());
    if (this.selectedProvince) {
      const feature = this.selectedProvince;
      this.selectedText.setText(feature.properties.name);
      const total = Number(this.provinceHeat[feature.properties.name] || 0);
      this.detailText.setText('本机记录累计贡献  ' + total.toLocaleString('zh-CN') + ' 热度');
    } else {
      this.selectedText.setText('点击地图上的省份');
      this.detailText.setText('选择你的省份，查看并贡献热度');
    }
  }

  addZone(x, y, width, height, callback) {
    const zone = this.add.zone(x, y, width, height).setInteractive({ useHandCursor: true }).setDepth(30);
    zone.on('pointerup', callback);
    this.uiZones.push(zone);
  }

  addTextButton(x, y, label, callback, color) {
    const text = this.add.text(x, y, label, {
      fontFamily: 'Arial, sans-serif', fontSize: '23px', fontStyle: 'bold', color
    }).setOrigin(0.5).setDepth(23);
    this.addZone(x, y, 46, 34, callback);
    this.uiZones.push({ destroy: () => text.destroy() });
  }

  project(lon, lat) {
    const m = this.mapRect;
    const x = m.x + (lon - 73) / (135 - 73) * m.w;
    const y = m.y + (54 - lat) / (54 - 18) * m.h;
    return { x, y };
  }

  drawChinaMap(x, y, width, height) {
    const features = CHINA.features || [];
    const allPoints = [];
    for (const feature of features) {
      const polygons = feature.geometry.type === 'Polygon'
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;
      const paths = [];
      for (const polygon of polygons) {
        const ring = polygon[0] || [];
        const points = ring.map(([lon, lat]) => this.project(lon, lat));
        if (points.length < 3) continue;
        paths.push(points);
        allPoints.push(...points);
      }
      this.regionShapes.push({ feature, paths });
    }

    // Soft shadow and raised side faces create a small 3D relief-map effect.
    for (const region of this.regionShapes) {
      for (const points of region.paths) {
        this.drawPolygon(points, 0x8FA4B7, 0.26, 5, 0, 0);
      }
    }
    for (const region of this.regionShapes) {
      const name = region.feature.properties.name;
      const heat = Math.max(0, Number(this.provinceHeat[name] || 0));
      const level = heat >= 1000 ? 2 : heat >= 100 ? 1 : 0;
      const fill = level === 2 ? COLORS.high : level === 1 ? COLORS.mid : COLORS.low;
      const edge = this.selectedProvince?.properties.name === name ? 0xFFFFFF : 0xF7FBFF;
      for (const points of region.paths) {
        this.drawPolygon(points, fill, 1, 0, edge, 1.35);
      }
      this.hitAreas.push({ feature: region.feature, paths: region.paths });
    }

    // Province marks are deliberately compact to keep the national silhouette clean.
    for (const region of this.regionShapes) {
      const cp = region.feature.properties.cp;
      if (!cp) continue;
      const p = this.project(cp[0], cp[1]);
      const name = region.feature.properties.name;
      const short = SHORT_NAMES[name] || name.slice(0, 2);
      const size = ['北京市','天津市','上海市','香港特别行政区','澳门特别行政区'].includes(name) ? '7px' : '9px';
      this.g.fillStyle(0xFFFFFF, 0.82);
      this.g.fillCircle(p.x, p.y, 2.2);
      const label = this.add.text(p.x, p.y + 7, short, {
        fontFamily: 'Arial, sans-serif', fontSize: size, fontStyle: 'bold',
        color: '#34495E', stroke: '#FFFFFF', strokeThickness: 2
      }).setOrigin(0.5).setDepth(3);
      this.regionLabels = this.regionLabels || [];
      this.regionLabels.push(label);
    }
  }

  drawPolygon(points, color, alpha, offsetY = 0, strokeColor = null, strokeWidth = 0) {
    const g = this.g;
    g.fillStyle(color, alpha);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y + offsetY);
    for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y + offsetY);
    g.closePath();
    g.fillPath();
    if (strokeColor !== null && strokeWidth > 0) {
      g.lineStyle(strokeWidth, strokeColor, 0.95);
      g.strokePath();
    }
  }

  pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i], b = polygon[j];
      const intersects = ((a.y > point.y) !== (b.y > point.y)) &&
        (point.x < (b.x - a.x) * (point.y - a.y) / ((b.y - a.y) || 0.000001) + a.x);
      if (intersects) inside = !inside;
    }
    return inside;
  }

  handlePointerUp(pointer) {
    const button = this.uiZones.find(z => {
      if (!z.getBounds) return false;
      const b = z.getBounds();
      return b.contains(pointer.x, pointer.y);
    });
    if (button) return;
    for (const region of this.hitAreas) {
      if (region.paths.some(path => this.pointInPolygon(pointer, path))) {
        this.selectedProvince = region.feature;
        this.layout();
        return;
      }
    }
  }

  contribute() {
    if (!this.selectedProvince || this.wallet <= 0) return;
    const amount = Math.min(this.wallet, this.contributeAmount);
    if (amount <= 0) return;
    const name = this.selectedProvince.properties.name;
    this.wallet -= amount;
    this.provinceHeat[name] = Number(this.provinceHeat[name] || 0) + amount;
    localStorage.setItem(STORAGE.wallet, String(this.wallet));
    localStorage.setItem(STORAGE.provinces, JSON.stringify(this.provinceHeat));
    this.layout();
  }
}
