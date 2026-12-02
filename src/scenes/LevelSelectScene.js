import Phaser from 'phaser';

const STORAGE = {
  wallet: 'colorblock_heat_wallet',
  provinces: 'colorblock_province_heat',
  fruits: 'colorblock_province_fruits',
  selected: 'colorblock_selected_province'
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
  }

  create() {
    this.testMode = new URLSearchParams(window.location.search).get('test') === '1';
    this.wallet = this.readNumber(STORAGE.wallet, this.testMode ? 100 : 0);
    this.provinceHeat = this.readObject(STORAGE.provinces);
    this.provinceFruits = this.readObject(STORAGE.fruits);
    this.selectedProvince = localStorage.getItem(STORAGE.selected) || null;
    if (this.testMode && localStorage.getItem(STORAGE.wallet) === null) {
      localStorage.setItem(STORAGE.wallet, String(this.wallet));
    }

    this.bg = this.add.graphics();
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

  getRankedProvinces() {
    return PROVINCES.map((name, index) => ({
      name, index, heat: Math.max(0, Number(this.provinceHeat[name] || 0))
    })).sort((a, b) => b.heat - a.heat || a.index - b.index);
  }

  layout() {
    const w = this.scale.width, h = this.scale.height;
    this.headerBottom = 154;
    this.listTop = 164;
    this.footerTop = h - 144;
    this.listBottom = this.footerTop - 8;
    this.listHeight = Math.max(120, this.listBottom - this.listTop);
    this.rowHeight = this.listHeight / 3;
    this.totalListHeight = PROVINCES.length * this.rowHeight;
    this.scrollOffset = Phaser.Math.Clamp(this.scrollOffset, 0, Math.max(0, this.totalListHeight - this.listHeight));

    this.bg.clear();
    this.bg.fillStyle(0xF2F5F9, 1);
    this.bg.fillRect(0, 0, w, h);
    this.bg.fillStyle(0xFFFFFF, 0.88);
    this.bg.fillRoundedRect(10, 10, w - 20, h - 20, 22);

    this.headerG.clear();
    this.headerG.fillStyle(0xFFFFFF, 1);
    this.headerG.fillRoundedRect(18, 18, w - 36, 130, 18);
    this.title.setPosition(w / 2, 43);
    this.subtitle.setPosition(w / 2, 70);
    this.walletText.setText('我的热度：' + this.wallet.toLocaleString('zh-CN'));
    this.walletText.setPosition(w / 2, 96);
    const bw = Math.min(210, w - 80);
    this.headerG.fillStyle(0x3289E8, 1);
    this.headerG.fillRoundedRect((w - bw) / 2, 111, bw, 30, 15);
    this.challengeText.setPosition(w / 2, 126);

    this.clearTableLabels();
    this.drawTables(w);

    this.footerG.clear();
    this.footerG.fillStyle(0xFFFFFF, 1);
    this.footerG.fillRoundedRect(14, this.footerTop, w - 28, h - this.footerTop - 14, 18);
    this.footerG.lineStyle(1, 0xDCE5EE, 1);
    this.footerG.strokeRoundedRect(14, this.footerTop, w - 28, h - this.footerTop - 14, 18);
    this.selectedText.setPosition(w / 2, this.footerTop + 23);
    this.detailText.setPosition(w / 2, this.footerTop + 45);
    this.amountText.setText('贡献数量：' + this.contributeAmount);
    this.amountText.setPosition(w / 2, this.footerTop + 76);
    this.minusText.setPosition(w / 2 - 105, this.footerTop + 76);
    this.plusText.setPosition(w / 2 + 105, this.footerTop + 76);
    const ready = !!this.selectedProvince && this.wallet > 0;
    this.footerG.fillStyle(ready ? 0x3289E8 : 0xAAB6C3, 1);
    this.footerG.fillRoundedRect(w / 2 - 84, this.footerTop + 91, 168, 36, 18);
    this.actionText.setText(ready ? '贡献热度' : this.selectedProvince ? '热度不足' : '先选择一张桌子');
    this.actionText.setPosition(w / 2, this.footerTop + 109);

    if (this.selectedProvince) {
      const heat = Number(this.provinceHeat[this.selectedProvince] || 0);
      const rank = this.getRankedProvinces().findIndex(p => p.name === this.selectedProvince) + 1;
      this.selectedText.setText(SHORT[this.selectedProvince] + ' · 第' + rank + '名');
      this.detailText.setText('累计热度：' + heat.toLocaleString('zh-CN'));
    } else {
      this.selectedText.setText('选择你所在的省份');
      this.detailText.setText('点击一张桌子，手动贡献热度');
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
      const d = Math.min(138, w * 0.38, this.rowHeight - 12);
      const cx = Math.max(d / 2 + 14, w * 0.25);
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
      const fruit = this.add.text(cx, cy, fruitLines || '🍎  🍊', {
        fontFamily: 'Arial, sans-serif', fontSize: Math.max(15, Math.min(22, d * 0.19)) + 'px',
        align: 'center', color: '#FFFFFF', lineSpacing: 4
      }).setOrigin(0.5).setDepth(5);
      const infoX = cx + d / 2 + 16;
      const rank = this.add.text(infoX, cy - 23, '第' + (i + 1) + '名', {
        fontFamily: 'Arial, sans-serif', fontSize: '13px', fontStyle: 'bold',
        color: rankColor
      }).setOrigin(0, 0.5).setDepth(5);
      const name = this.add.text(infoX, cy, SHORT[item.name] || item.name, {
        fontFamily: 'Arial, sans-serif', fontSize: '19px', fontStyle: 'bold',
        color: '#26364A'
      }).setOrigin(0, 0.5).setDepth(5);
      const heat = this.add.text(infoX, cy + 25, item.heat.toLocaleString('zh-CN') + ' 热度', {
        fontFamily: 'Arial, sans-serif', fontSize: '12px', fontStyle: 'bold',
        color: '#77879A'
      }).setOrigin(0, 0.5).setDepth(5);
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
    if (y >= 111 && y <= 143 && x >= 30 && x <= w - 30) {
      this.scene.start('GameScene', { levelIndex: 0 });
      return;
    }
    if (y >= this.listTop && y <= this.listBottom) {
      const index = Math.floor((y - this.listTop + this.scrollOffset) / this.rowHeight);
      const item = this.getRankedProvinces()[index];
      if (item) {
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
