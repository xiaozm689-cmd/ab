import Phaser from 'phaser';

const STORAGE = {
  wallet: 'colorblock_heat_wallet',
  provinces: 'colorblock_province_heat',
  fruits: 'colorblock_province_fruits',
  selected: 'colorblock_selected_province',
  inventory: 'colorblock_fruit_inventory',
  playerId: 'colorblock_player_id',
  homeProvince: 'colorblock_home_province'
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
    this.popup = null;
    this.provincePicker = null;
    this.locatedProvince = null;
  }

  create() {
    this.testMode = new URLSearchParams(window.location.search).get('test') === '1';
    this.wallet = this.readNumber(STORAGE.wallet, this.testMode ? 100 : 0);
    this.provinceHeat = this.readObject(STORAGE.provinces);
    this.provinceFruits = this.readObject(STORAGE.fruits);
    this.fruitInventory = this.readArray(STORAGE.inventory);
    this.selectedProvince = localStorage.getItem(STORAGE.selected) || null;
    this.playerId = this.ensurePlayerId();
    this.homeProvince = localStorage.getItem(STORAGE.homeProvince) || null;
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

    this.popupG = this.add.graphics().setDepth(100);
    this.popupTexts = [];
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('wheel', this.onWheel, this);
    this.scale.on('resize', this.layout, this);
    this.cloudProvinceFruits = null;
    this.cloudProvinceTotals = null;
    this.cloudDataLoaded = false;
    this.layout();
    this.loadCloudFruitData();
    // Province is selected manually; no browser geolocation permission is needed.
    if (this.homeProvince) this.locatedProvince = this.homeProvince;
  }

  ensurePlayerId() {
    let id = localStorage.getItem(STORAGE.playerId);
    if (!id) {
      id = window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : 'player-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
      localStorage.setItem(STORAGE.playerId, id);
    }
    return id;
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
      name, index,
      heat: Math.max(0, Number(
        this.cloudProvinceTotals
          ? (this.cloudProvinceTotals[name] || 0)
          : (this.provinceHeat[name] || 0)
      ))
    })).sort((a, b) => b.heat - a.heat || a.index - b.index);
  }

  async loadCloudFruitData() {
    const base = 'https://hezhitlssspovurwwnia.supabase.co';
    const headers = {
      apikey: 'sb_publishable_zGA8ZCyT-rtTp7JeeLzirQ_AXInqvcL',
      Authorization: 'Bearer sb_publishable_zGA8ZCyT-rtTp7JeeLzirQ_AXInqvcL'
    };
    try {
      const [totalsResponse, rankResponse] = await Promise.all([
        fetch(base + '/rest/v1/province_fruit_totals?select=province,fruit_name,fruit_emoji,quantity', { headers }),
        fetch(base + '/rest/v1/province_leaderboard?select=province,total_fruits,ranking&order=ranking.asc', { headers })
      ]);
      if (!totalsResponse.ok) throw new Error('读取水果数据失败：' + totalsResponse.status);
      if (!rankResponse.ok) throw new Error('读取排行榜失败：' + rankResponse.status);
      const totals = await totalsResponse.json();
      const ranks = await rankResponse.json();
      this.cloudProvinceFruits = {};
      this.cloudProvinceTotals = {};
      totals.forEach(row => {
        if (!this.cloudProvinceFruits[row.province]) this.cloudProvinceFruits[row.province] = [];
        this.cloudProvinceFruits[row.province].push({
          name: row.fruit_name,
          emoji: row.fruit_emoji,
          quantity: Number(row.quantity) || 0
        });
      });
      ranks.forEach(row => {
        this.cloudProvinceTotals[row.province] = Number(row.total_fruits) || 0;
      });
      this.cloudDataLoaded = true;
      this.clearTableLabels();
      this.drawTables(this.scale.width);
    } catch (error) {
      console.warn('云端排行榜读取失败，暂时显示本地数据：', error);
    }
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
      this.inventoryG.fillStyle(0xFFFFFF, 0.98);
      this.inventoryG.fillCircle(x, y, 16);
      this.inventoryG.lineStyle(1, 0xD7DEE8, 1);
      this.inventoryG.strokeCircle(x, y, 16);
      const label = this.add.text(x, y, fruit.emoji || '🍎', {
        fontFamily: 'Arial, sans-serif', fontSize: '23px'
      }).setOrigin(0.5).setDepth(27);
      this.inventoryTexts.push(label);
      this.inventoryHitRects.push({ x, y, r: 19, index });
    });
    if (this.fruitInventory.length) {
      this.inventoryHint = this.inventoryHint || this.add.text(0, 0, '点击桌子，为所在省份加油', {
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
      const fruitList = this.cloudDataLoaded
        ? (this.cloudProvinceFruits[item.name] || [])
        : (this.provinceFruits[item.name] || []).reduce((list, f) => {
            const found = list.find(entry => entry.emoji === (f.emoji || '🍎'));
            if (found) found.quantity += 1;
            else list.push({ emoji: f.emoji || '🍎', quantity: 1 });
            return list;
          }, []);
      const fruitLines = fruitList.map(f => (f.emoji || '🍎') + '×' + (f.quantity || 1)).join('  ');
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
      const heat = this.add.text(infoX, cy + d * 0.29, item.heat.toLocaleString('zh-CN') + (this.cloudDataLoaded ? ' 个水果' : ' 热度'), {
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
    if (this.provincePicker) {
      this.handleProvincePickerPointer(x, y);
      return;
    }
    if (this.popup) {
      const action = this.popup.actions.find(a => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h);
      if (action) action.run();
      return;
    }
    if (this.startGameHit && Math.hypot(x - this.startGameHit.x, y - this.startGameHit.y) <= this.startGameHit.r) {
      this.scene.start('GameScene', { levelIndex: 0 });
      return;
    }
    if (y <= this.inventoryBottom + 18 && this.fruitInventory.length) return;
    if (y >= this.listTop && y <= this.listBottom) {
      const index = Math.floor((y - this.listTop + this.scrollOffset) / this.rowHeight);
      const item = this.getRankedProvinces()[index];
      if (item) this.beginProvinceEncouragement();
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


  async beginProvinceEncouragement() {
    if (!this.fruitInventory.length) {
      this.showPopup(
        '还没有获得水果',
        '快去通关获取水果，再来给所在省份打气吧！',
        [{ label: '开始游戏', run: () => { this.closePopup(); this.scene.start('GameScene', { levelIndex: 0 }); } },
         { label: '取消', run: () => this.closePopup(), secondary: true }]
      );
      return;
    }
    if (this.homeProvince) {
      this.locatedProvince = this.homeProvince;
      this.showFruitContributionPrompt();
      return;
    }
    this.showProvincePicker();
  }

  showFruitContributionPrompt() {
    const fruitNames = this.fruitInventory.map(f => f.name).join('、');
    this.showPopup(
      '给所在省份打气吗？',
      `你有${fruitNames}，是否把这些水果送给${this.homeProvince}？`,
      [{ label: '是，全部放上桌', run: () => this.contributeAllFruits() },
       { label: '更换省份', run: () => { this.closePopup(); this.showProvincePicker(); }, secondary: true }]
    );
  }

  showProvincePicker(page = 0) {
    this.closePopup();
    this.closeProvincePicker();
    const w = this.scale.width, h = this.scale.height;
    const panelW = Math.min(w - 24, 340);
    const panelH = Math.min(h - 24, 326);
    const x = (w - panelW) / 2, y = (h - panelH) / 2;
    const pageSize = 12;
    const pageCount = Math.ceil(PROVINCES.length / pageSize);
    const currentPage = Phaser.Math.Clamp(page, 0, pageCount - 1);
    const items = PROVINCES.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
    this.pickerG = this.add.graphics().setDepth(110);
    this.pickerTexts = [];
    this.pickerG.fillStyle(0x101827, 0.62);
    this.pickerG.fillRect(0, 0, w, h);
    this.pickerG.fillStyle(0xFFFFFF, 1);
    this.pickerG.fillRoundedRect(x, y, panelW, panelH, 16);
    this.pickerG.lineStyle(2, 0xE8BD70, 1);
    this.pickerG.strokeRoundedRect(x, y, panelW, panelH, 16);
    const heading = this.add.text(w / 2, y + 24, '选择你所在的省份', {
      fontFamily: 'Arial, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#26364A'
    }).setOrigin(0.5).setDepth(112);
    const pageLabel = this.add.text(w / 2, y + 48, (currentPage + 1) + ' / ' + pageCount, {
      fontFamily: 'Arial, sans-serif', fontSize: '11px', color: '#77879A'
    }).setOrigin(0.5).setDepth(112);
    this.pickerTexts.push(heading, pageLabel);
    this.provincePicker = { x, y, panelW, panelH, page: currentPage, pageCount, options: [] };
    const cols = 2, gap = 8, side = 16;
    const cellW = (panelW - side * 2 - gap) / 2;
    const rowH = 31;
    const listTop = y + 68;
    items.forEach((province, index) => {
      const col = index % cols, row = Math.floor(index / cols);
      const bx = x + side + col * (cellW + gap);
      const by = listTop + row * (rowH + 3);
      const isCurrent = province === this.homeProvince;
      this.pickerG.fillStyle(isCurrent ? 0xE4F1FF : 0xF1F4F8, 1);
      this.pickerG.fillRoundedRect(bx, by, cellW, rowH, 7);
      const label = this.add.text(bx + cellW / 2, by + rowH / 2, SHORT[province] || province, {
        fontFamily: 'Arial, sans-serif', fontSize: '13px', fontStyle: isCurrent ? 'bold' : 'normal',
        color: isCurrent ? '#2477C9' : '#35465B'
      }).setOrigin(0.5).setDepth(112);
      this.pickerTexts.push(label);
      this.provincePicker.options.push({ x: bx, y: by, w: cellW, h: rowH, province });
    });
    const footerY = y + panelH - 34;
    const navW = 76;
    const prevX = x + 18, nextX = x + panelW - 18 - navW;
    this.pickerG.fillStyle(currentPage > 0 ? 0xEEF1F5 : 0xF7F8FA, 1);
    this.pickerG.fillRoundedRect(prevX, footerY - 12, navW, 26, 7);
    this.pickerG.fillStyle(currentPage < pageCount - 1 ? 0xEEF1F5 : 0xF7F8FA, 1);
    this.pickerG.fillRoundedRect(nextX, footerY - 12, navW, 26, 7);
    const prev = this.add.text(prevX + navW / 2, footerY + 1, '上一页', {
      fontFamily: 'Arial, sans-serif', fontSize: '11px', color: currentPage > 0 ? '#536174' : '#B8C0CA'
    }).setOrigin(0.5).setDepth(112);
    const next = this.add.text(nextX + navW / 2, footerY + 1, '下一页', {
      fontFamily: 'Arial, sans-serif', fontSize: '11px', color: currentPage < pageCount - 1 ? '#536174' : '#B8C0CA'
    }).setOrigin(0.5).setDepth(112);
    this.pickerTexts.push(prev, next);
    this.provincePicker.prev = { x: prevX, y: footerY - 12, w: navW, h: 26 };
    this.provincePicker.next = { x: nextX, y: footerY - 12, w: navW, h: 26 };
    this.pickerG.setDepth(110);
  }

  handleProvincePickerPointer(x, y) {
    const picker = this.provincePicker;
    if (!picker) return;
    const option = picker.options.find(a => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h);
    if (option) {
      this.homeProvince = option.province;
      this.locatedProvince = option.province;
      localStorage.setItem(STORAGE.homeProvince, option.province);
      this.closeProvincePicker();
      this.showFruitContributionPrompt();
      return;
    }
    const inside = x >= picker.x && x <= picker.x + picker.panelW && y >= picker.y && y <= picker.y + picker.panelH;
    if (!inside) {
      this.closeProvincePicker();
      return;
    }
    if (x >= picker.prev.x && x <= picker.prev.x + picker.prev.w && y >= picker.prev.y && y <= picker.prev.y + picker.prev.h && picker.page > 0) {
      this.showProvincePicker(picker.page - 1);
    } else if (x >= picker.next.x && x <= picker.next.x + picker.next.w && y >= picker.next.y && y <= picker.next.y + picker.next.h && picker.page < picker.pageCount - 1) {
      this.showProvincePicker(picker.page + 1);
    }
  }

  closeProvincePicker() {
    if (this.pickerG) this.pickerG.destroy();
    (this.pickerTexts || []).forEach(t => t.destroy());
    this.pickerG = null;
    this.pickerTexts = [];
    this.provincePicker = null;
  }

  async contributeAllFruits() {
    if (!this.locatedProvince || !this.fruitInventory.length) {
      this.closePopup();
      return;
    }
    const province = this.locatedProvince;
    const pendingKey = 'colorblock_pending_fruit_contribution';
    let pending;
    try {
      pending = JSON.parse(localStorage.getItem(pendingKey) || 'null');
    } catch { pending = null; }
    if (!pending || pending.province !== province) {
      pending = {
        eventId: window.crypto?.randomUUID
          ? window.crypto.randomUUID()
          : 'event-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
        province,
        fruits: this.fruitInventory.map(f => ({ name: f.name, emoji: f.emoji || '🍎' }))
      };
      localStorage.setItem(pendingKey, JSON.stringify(pending));
    }
    this.showPopup('正在贡献水果', '正在把水果放到省份桌子上，请稍候…', []);
    try {
      const response = await fetch(
        'https://hezhitlssspovurwwnia.supabase.co/rest/v1/rpc/contribute_fruits',
        {
          method: 'POST',
          headers: {
            apikey: 'sb_publishable_zGA8ZCyT-rtTp7JeeLzirQ_AXInqvcL',
            Authorization: 'Bearer sb_publishable_zGA8ZCyT-rtTp7JeeLzirQ_AXInqvcL',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            p_event_id: pending.eventId,
            p_player_id: this.playerId,
            p_province: pending.province,
            p_fruits: pending.fruits
          })
        }
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || result.details || ('服务器错误 ' + response.status));
      this.provinceFruits[province] = [
        ...(this.provinceFruits[province] || []),
        ...this.fruitInventory
      ];
      this.fruitInventory = [];
      localStorage.setItem(STORAGE.fruits, JSON.stringify(this.provinceFruits));
      localStorage.setItem(STORAGE.inventory, JSON.stringify(this.fruitInventory));
      localStorage.removeItem(pendingKey);
      this.locatedProvince = null;
      this.closePopup();
      await this.loadCloudFruitData();
      this.layout();
      this.showPopup('贡献成功', '水果已经放到' + province + '的桌子上！', [
        { label: '好的', run: () => this.closePopup() }
      ]);
    } catch (error) {
      console.error('水果贡献失败：', error);
      this.showPopup('贡献失败', '水果还在你的背包里，没有丢失。请检查网络后重试。', [
        { label: '重试', run: () => this.contributeAllFruits() },
        { label: '稍后再试', run: () => this.closePopup(), secondary: true }
      ]);
    }
  }

  showPopup(title, message, actions) {
    this.closePopup();
    const w = this.scale.width, h = this.scale.height;
    const panelW = Math.min(w - 36, 340), panelH = actions.length ? 206 : 150;
    const x = (w - panelW) / 2, y = (h - panelH) / 2;
    this.popupG.clear();
    this.popupG.fillStyle(0x101827, 0.55);
    this.popupG.fillRect(0, 0, w, h);
    this.popupG.fillStyle(0xFFFFFF, 1);
    this.popupG.fillRoundedRect(x, y, panelW, panelH, 18);
    this.popupG.lineStyle(2, 0xE8BD70, 1);
    this.popupG.strokeRoundedRect(x, y, panelW, panelH, 18);
    const heading = this.add.text(w / 2, y + 34, title, {
      fontFamily: 'Arial, sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#26364A'
    }).setOrigin(0.5).setDepth(102);
    const body = this.add.text(w / 2, y + 86, message, {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#536174',
      align: 'center', wordWrap: { width: panelW - 40 }, lineSpacing: 7
    }).setOrigin(0.5).setDepth(102);
    this.popupTexts = [heading, body];
    const buttonY = y + panelH - 43;
    const buttonW = actions.length === 2 ? (panelW - 54) / 2 : panelW - 48;
    const buttonGap = 12;
    const totalW = actions.length * buttonW + Math.max(0, actions.length - 1) * buttonGap;
    const startX = w / 2 - totalW / 2;
    this.popup = { actions: [] };
    actions.forEach((action, index) => {
      const bx = startX + index * (buttonW + buttonGap);
      this.popupG.fillStyle(action.secondary ? 0xEEF1F5 : 0x3289E8, 1);
      this.popupG.fillRoundedRect(bx, buttonY - 17, buttonW, 36, 10);
      const label = this.add.text(bx + buttonW / 2, buttonY + 1, action.label, {
        fontFamily: 'Arial, sans-serif', fontSize: '13px', fontStyle: 'bold',
        color: action.secondary ? '#536174' : '#FFFFFF'
      }).setOrigin(0.5).setDepth(102);
      this.popupTexts.push(label);
      this.popup.actions.push({ x: bx, y: buttonY - 19, w: buttonW, h: 40, run: action.run });
    });
    this.popupG.setDepth(100);
  }

  closePopup() {
    if (!this.popupG) return;
    this.popupG.clear();
    (this.popupTexts || []).forEach(t => t.destroy());
    this.popupTexts = [];
    this.popup = null;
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
