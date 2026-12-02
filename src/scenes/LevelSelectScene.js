import Phaser from 'phaser';

const STORAGE = {
  wallet: 'colorblock_heat_wallet',
  provinces: 'colorblock_province_heat',
  fruits: 'colorblock_province_fruits',
  selected: 'colorblock_selected_province',
  inventory: 'colorblock_fruit_inventory'
};

const PROVINCES = [
  '北京市','天津市','河北省','山西省','内蒙古自治区','辽宁省','吉林省','黑龙江省',
  '上海市','江苏省','浙江省','安徽省','福建省','江西省','山东省','河南省','湖北省',
  '湖南省','广东省','广西壮族自治区','海南省','重庆市','四川省','贵州省','云南省',
  '西藏自治区','陕西省','甘肃省','青海省','宁夏回族自治区','新疆维吾尔自治区',
  '台湾省','香港特别行政区','澳门特别行政区'
];

const SHORT = {
  '北京市':'北京','天津市':'天津','河北省':'河北','山西省':'山西','内蒙古自治区':'内蒙古',
  '辽宁省':'辽宁','吉林省':'吉林','黑龙江省':'黑龙江','上海市':'上海','江苏省':'江苏',
  '浙江省':'浙江','安徽省':'安徽','福建省':'福建','江西省':'江西','山东省':'山东',
  '河南省':'河南','湖北省':'湖北','湖南省':'湖南','广东省':'广东','广西壮族自治区':'广西',
  '海南省':'海南','重庆市':'重庆','四川省':'四川','贵州省':'贵州','云南省':'云南',
  '西藏自治区':'西藏','陕西省':'陕西','甘肃省':'甘肃','青海省':'青海',
  '宁夏回族自治区':'宁夏','新疆维吾尔自治区':'新疆','台湾省':'台湾',
  '香港特别行政区':'香港','澳门特别行政区':'澳门'
};

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
    this.selectedProvince = null;
    this.contributeAmount = 10;
    this.scrollOffset = 0;
    this.dragStartY = null;
    this.dragStartOffset = 0;
    this.didDrag = false;
    this.selectedFruitIndex = null;
    this.inventoryHitRects = [];
  }

  create() {
    this.testMode = new URLSearchParams(window.location.search).get('test') === '1';
    this.wallet = this.readNumber(STORAGE.wallet, this.testMode ? 100 : 0);
    this.provinceHeat = this.readObject(STORAGE.provinces);
    this.provinceFruits = this.readObject(STORAGE.fruits);
    this.fruitInventory = this.readArray(STORAGE.inventory);
    this.selectedProvince = localStorage.getItem(STORAGE.selected) || null;
    if (this.testMode && localStorage.getItem(STORAGE.wallet) === null) {
      localStorage.setItem(STORAGE.wallet, String(this.wallet));
    }

    this.bg = this.add.graphics();
    this.startIconG = this.add.graphics().setDepth(20);
    this.inventoryG = this.add.graphics().setDepth(25);
    this.inventoryTexts = [];
    this.rewardFruitText = null;
    this.startGameHit = null;
    this.headerG = this.add.graphics().setDepth(10);
    this.listG = this.add.graphics().setDepth(2);
    this.footerG = this.add.graphics().setDepth(10);
    const textStyle = { fontFamily: 'Arial, sans-serif', color: '#26364A' };
    this.title = this.add.text(0, 0, '中国省份热度榜', {
      ...textStyle, fontSize: '25px', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(11);
    this.subtitle = this.add.text(0, 0, '完成9关获得热度，为你的省份加油', {
      ...textStyle, fontSize: '12px', color: '#77879A'
    }).setOrigin(0.5).setDepth(11);
    this.walletText = this.add.text(0, 0, '', {
      ...textStyle, fontSize: '14px', fontStyle: 'bold', color: '#3289E8'
    }).setOrigin(0.5).setDepth(11);
    this.challengeText = this.add.text(0, 0, '开始9关挑战  ›', {
      ...textStyle, fontSize: '15px', fontStyle: 'bold', color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(11);
    this.selectedText = this.add.text(0, 0, '选择你所在的省份', {
      ...textStyle, fontSize: '16px', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(11);
    this.detailText = this.add.text(0, 0, '点击一张桌子，手动贡献热度', {
      ...textStyle, fontSize: '11px', color: '#77879A'
    }).setOrigin(0.5).setDepth(11);
    this.amountText = this.add.text(0, 0, '', {
      ...textStyle, fontSize: '13px', fontStyle: 'bold', color: '#3289E8'
    }).setOrigin(0.5).setDepth(11);
    this.actionText = this.add.text(0, 0, '贡献热度', {
      ...textStyle, fontSize: '14px', fontStyle: 'bold', color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(11);
    this.minusText = this.add.text(0, 0, '−', {
      ...textStyle, fontSize: '22px', fontStyle: 'bold', color: '#3289E8'
    }).setOrigin(0.5).setDepth(11);
    this.plusText = this.add.text(0, 0, '+', {
      ...textStyle, fontSize: '22px', fontStyle: 'bold', color: '#3289E8'
    }).setOrigin(0.5).setDepth(11);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('wheel', this.onWheel, this);
    this.scale.on('resize', this.layout, this);
    this.layout();
  }

  readNumber(key, fallback = 0) {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  readObject(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; }
    catch { return {}; }
  }

  readArray(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }

  getRankedProvinces() {
    return PROVINCES.map((name, index) => ({
      name, index, heat: Math.max(0, Number(this.provinceHeat[name] || 0))
    })).sort((a, b) => b.heat - a.heat || a.index - b.index);
  }

  layout() {
    const w = this.scale.width, h = this.scale.height;
    // Full-screen province table list: no top header or bottom control bar.
    this.listTop = 0;
    this.listBottom = h;
    this.listHeight = h;
    this.rowHeight = h / 3;
    this.totalListHeight = PROVINCES.length * this.rowHeight;
    this.scrollOffset = Phaser.Math.Clamp(this.scrollOffset, 0, Math.max(0, this.totalListHeight - this.listHeight));

    this.bg.clear();
    this.bg.fillStyle(0xF2F5F9, 1);
    this.bg.fillRect(0, 0, w, h);

    this.headerG.clear();
    this.footerG.clear();
    this.title.setVisible(false);
    this.subtitle.setVisible(false);
    this.walletText.setVisible(false);
    this.challengeText.setVisible(false);
    this.selectedText.setVisible(false);
    this.detailText.setVisible(false);
    this.amountText.setVisible(false);
    this.actionText.setVisible(false);
    this.minusText.setVisible(false);
    this.plusText.setVisible(false);

    this.clearTableLabels();
    this.drawTables(w);
    this.drawFruitInventory(w);
    this.startIconG.clear();
    const sx = w - 34, sy = 34;
    this.startIconG.fillStyle(0xFFFFFF, 0.96);
    this.startIconG.fillCircle(sx, sy, 23);
    this.startIconG.lineStyle(2, 0xD9B56D, 1);
    this.startIconG.strokeCircle(sx, sy, 23);
    this.startIconG.fillStyle(0x2F9B68, 1);
    this.startIconG.fillTriangle(sx - 6, sy - 10, sx - 6, sy + 10, sx + 11, sy);
    this.startGameHit = { x: sx, y: sy, r: 27 };
  }

  drawFruitInventory(w) {
    this.inventoryG.clear();
    this.inventoryTexts.forEach(t => t.destroy());
    this.inventoryTexts = [];
    this.inventoryHitRects = [];
    const maxCols = Math.max(1, Math.floor((w - 112) / 38));
    const rows = Math.ceil(this.fruitInventory.length / maxCols);
    this.inventoryBottom = this.fruitInventory.length ? 18 + rows * 38 : 0;
    this.fruitInventory.forEach((fruit, index) => {
      const col = index % maxCols;
      const row = Math.floor(index / maxCols);
      const x = 20 + col * 38;
      const y = 30 + row * 38;
      const selected = this.selectedFruitIndex === index;
      this.inventoryG.fillStyle(selected ? 0xDCEBFF : 0xFFFFFF, 0.98);
      this.inventoryG.fillCircle(x, y, 16);
      this.inventoryG.lineStyle(selected ? 2.5 : 1, selected ? 0x3289E8 : 0xD7DEE8, 1);
      this.inventoryG.strokeCircle(x, y, 16);
      const label = this.add.text(x, y, fruit.emoji || '🍎', {
        fontFamily: 'Arial, sans-serif', fontSize: '23px'
      }).setOrigin(0.5).setDepth(27);
      this.inventoryTexts.push(label);
      this.inventoryHitRects.push({ x, y, r: 19, index });
    });
    if (this.fruitInventory.length) {
      this.inventoryHint = this.inventoryHint || this.add.text(0, 0, '选择水果，再点击桌子放入', {
        fontFamily: 'Arial, sans-serif', fontSize: '10px', color: '#536174',
        backgroundColor: '#FFFFFF', padding: { x: 5, y: 2 }
      }).setDepth(27);
      this.inventoryHint.setPosition(18, this.inventoryBottom + 2).setVisible(true);
    } else if (this.inventoryHint) {
      this.inventoryHint.setVisible(false);
    }
  }

  drawTables(w) {
    this.listG.clear();
    const ranked = this.getRankedProvinces();
    const first = Math.max(0, Math.floor(this.scrollOffset / this.rowHeight));
    const last = Math.min(ranked.length, Math.ceil((this.scrollOffset + this.listHeight) / this.rowHeight) + 1);
    for (let i = first; i < last; i++) {
      const item = ranked[i];
      const y = this.listTop + i * this.rowHeight - this.scrollOffset;
      if (y + this.rowHeight < this.listTop || y > this.listBottom) continue;
      const selected = this.selectedProvince === item.name;
      const d = Math.min(this.rowHeight - 8, w - 24);
      const cx = w / 2;
      const cy = y + this.rowHeight / 2;
      // One large round banquet table per province, stacked vertically.
      this.listG.fillStyle(0x55231F, 0.24);
      this.listG.fillCircle(cx + 2, cy + 6, d / 2);
      this.listG.fillStyle(selected ? 0xB83B34 : 0x922D2A, 1);
      this.listG.fillCircle(cx, cy, d / 2);
      this.listG.lineStyle(4, 0xE8BD70, 1);
      this.listG.strokeCircle(cx, cy, d / 2 - 2);
      this.listG.lineStyle(1, 0xF5D99B, 0.9);
      this.listG.strokeCircle(cx, cy, d / 2 - 8);
      this.listG.fillStyle(0xD8A64E, 0.28);
      this.listG.fillCircle(cx, cy, d * 0.27);
      if (selected) {
        this.listG.lineStyle(3, 0x3289E8, 1);
        this.listG.strokeCircle(cx, cy, d / 2 + 2);
      }

      const rankColor = i === 0 ? '#FFE9A8' : i === 1 ? '#E6EDF5' : i === 2 ? '#F3D0A7' : '#FFF8EC';
      const fruitList = (this.provinceFruits[item.name] || []).slice(-6);
      const fruitLines = fruitList.length > 3
        ? fruitList.slice(0, 3).map(f => f.emoji).join(' ') + '\\n' + fruitList.slice(3).map(f => f.emoji).join(' ')
        : fruitList.map(f => f.emoji).join(' ');
      const fruit = this.add.text(cx, cy, fruitLines, {
        fontFamily: 'Arial, sans-serif', fontSize: Math.max(18, Math.min(28, d * 0.17)) + 'px',
        align: 'center', color: '#FFFFFF', lineSpacing: 4
      }).setOrigin(0.5).setDepth(5);
      const infoX = cx;
      const rank = this.add.text(infoX, cy - d * 0.29, '第' + (i + 1) + '名', {
        fontFamily: 'Arial, sans-serif', fontSize: '13px', fontStyle: 'bold',
        color: rankColor
      }).setOrigin(0.5, 0.5).setDepth(5);
      const name = this.add.text(infoX, cy - d * 0.17, SHORT[item.name] || item.name, {
        fontFamily: 'Arial, sans-serif', fontSize: '22px', fontStyle: 'bold',
        color: '#26364A'
      }).setOrigin(0.5, 0.5).setDepth(5);
      const heat = this.add.text(infoX, cy + d * 0.29, item.heat.toLocaleString('zh-CN') + ' 热度', {
        fontFamily: 'Arial, sans-serif', fontSize: '12px', fontStyle: 'bold',
        color: '#77879A'
      }).setOrigin(0.5, 0.5).setDepth(5);
      this.tableLabels = this.tableLabels || [];
      this.tableLabels.push(fruit, rank, name, heat);
    }
    this.tableHitX = 12;
    this.tableHitW = w - 24;
  }

  clearTableLabels() {
    (this.tableLabels || []).forEach(t => t.destroy());
    this.tableLabels = [];
  }

  onPointerDown(pointer) {
    this.dragStartY = pointer.y;
    this.dragStartOffset = this.scrollOffset;
    this.didDrag = false;
  }

  onPointerMove(pointer) {
    if (this.dragStartY === null || !pointer.isDown) return;
    if (Math.abs(pointer.y - this.dragStartY) > 5) this.didDrag = true;
    if (this.didDrag && this.isInList(this.dragStartY)) {
      this.scrollOffset = Phaser.Math.Clamp(
        this.dragStartOffset + this.dragStartY - pointer.y,
        0, Math.max(0, this.totalListHeight - this.listHeight)
      );
      this.clearTableLabels();
      this.drawTables(this.scale.width);
    }
  }

  onPointerUp(pointer) {
    if (this.dragStartY === null) return;
    const startY = this.dragStartY;
    this.dragStartY = null;
    if (this.didDrag) return;
    const x = pointer.x, y = pointer.y, w = this.scale.width, h = this.scale.height;
    const fruitHit = this.inventoryHitRects.find(item => Math.hypot(x - item.x, y - item.y) <= item.r);
    if (fruitHit) {
      this.selectedFruitIndex = this.selectedFruitIndex === fruitHit.index ? null : fruitHit.index;
      this.layout();
      return;
    }
    if (y <= this.inventoryBottom + 18 && this.fruitInventory.length) return;
    if (this.startGameHit && Math.hypot(x - this.startGameHit.x, y - this.startGameHit.y) <= this.startGameHit.r) {
      this.scene.start('GameScene', { levelIndex: 0 });
      return;
    }
    if (y >= this.listTop && y <= this.listBottom) {
      const index = Math.floor((y - this.listTop + this.scrollOffset) / this.rowHeight);
      const item = this.getRankedProvinces()[index];
      if (item) {
        if (this.selectedFruitIndex !== null && this.fruitInventory[this.selectedFruitIndex]) {
          const fruit = this.fruitInventory.splice(this.selectedFruitIndex, 1)[0];
          this.provinceFruits[item.name] = [...(this.provinceFruits[item.name] || []), fruit];
          localStorage.setItem(STORAGE.fruits, JSON.stringify(this.provinceFruits));
          localStorage.setItem(STORAGE.inventory, JSON.stringify(this.fruitInventory));
          this.selectedFruitIndex = null;
        }
        this.selectedProvince = item.name;
        localStorage.setItem(STORAGE.selected, item.name);
        this.clearTableLabels();
        this.layout();
      }
      return;
    }
    if (y >= this.footerTop) {
      if (x < w / 2 - 70 && y > this.footerTop + 55 && y < this.footerTop + 96) {
        this.contributeAmount = Math.max(10, this.contributeAmount - 10);
        this.layout();
      } else if (x > w / 2 + 70 && y > this.footerTop + 55 && y < this.footerTop + 96) {
        this.contributeAmount = Math.min(100000, this.contributeAmount + 10);
        this.layout();
      } else if (y >= this.footerTop + 90 && this.selectedProvince) {
        this.contribute();
      }
    }
  }

  onWheel(pointer, over, dx, dy) {
    if (pointer.y < this.listTop || pointer.y > this.listBottom) return;
    this.scrollOffset = Phaser.Math.Clamp(
      this.scrollOffset + dy * 0.75,
      0, Math.max(0, this.totalListHeight - this.listHeight)
    );
    this.clearTableLabels();
    this.drawTables(this.scale.width);
  }

  isInList(y) {
    return y >= this.listTop && y <= this.listBottom;
  }

  contribute() {
    if (!this.selectedProvince || this.wallet <= 0) return;
    const amount = Math.min(this.wallet, this.contributeAmount);
    if (amount <= 0) return;
    this.wallet -= amount;
    this.provinceHeat[this.selectedProvince] = Number(this.provinceHeat[this.selectedProvince] || 0) + amount;
    localStorage.setItem(STORAGE.wallet, String(this.wallet));
    localStorage.setItem(STORAGE.provinces, JSON.stringify(this.provinceHeat));
    this.layout();
  }
}
