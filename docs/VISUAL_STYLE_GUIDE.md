# Color Block 视觉规范

当前游戏视觉已固定为一套共享样式，代码源头是 `src/theme/visual.js`。

## 固定原则
- 新关卡复用现有方块色板，不临时挑选相近颜色。
- 棋盘、格线、背景、按钮、文字和阴影统一从 `VISUAL` 读取。
- 方块和出口继续由 Phaser 程序绘制；不为同一种元素重复制作不同版本的图片。
- 新增视觉元素前，先扩展 `VISUAL.colors`、`VISUAL.geometry` 或 `VISUAL.typography`，再在场景中引用。
- 除非明确提出整体改版，不随意改变现有圆角、间距、颜色、字号、阴影强度和高光方式。

## 当前风格
- 浅灰蓝背景、暖白棋盘、低对比网格。
- 彩色圆角积木，统一深色描边、柔和投影和顶部高光。
- 白色/浅灰圆角操作按钮。
- 深蓝灰标题与低饱和辅助文字。

## 修改入口
- 颜色与色板：`src/theme/visual.js` 的 `colors`、`piecePalette`
- 圆角与尺寸：`geometry`
- 字体与字号：`typography`
- Phaser 场景绘制：`src/scenes/GameScene.js`

不要在关卡数据或新场景中直接写新的视觉色值；优先使用共享主题。
