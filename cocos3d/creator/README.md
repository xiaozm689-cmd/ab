# Cocos Creator 3D 工程

这是水果方块游戏的独立 **Cocos Creator 3.8.6** 原生 3D 工程，和原版 Phaser 2D 游戏分开维护。

## 工程内容

- `project.json`：Cocos Creator 3D 项目配置。
- `assets/scripts/GameRoot.ts`：3D 棋盘、立体方块、出口、触摸拖动和基础碰撞原型。
- `assets/data/levels.json`：从原版复制的关卡数据。
- 棋盘位于 XZ 平面，方块有真实高度和侧面，不是 Three.js 的倾斜 2D 画面。

## 当前进度

目前已建立 Cocos Creator 工程骨架和第一版运行脚本；**还没有完成场景文件、脚本挂载、Creator 编译和 Web Mobile 导出**，所以现在不能把它当成可玩的手机测试包。

## 在 Creator 中启动原型

1. 用 Cocos Creator 3.8.6 打开本目录。
2. 在 `assets` 下创建场景目录 `scenes`，新建场景 `Main.scene`。
3. 在场景根节点创建空节点 `GameRoot`，把 `assets/scripts/GameRoot.ts` 拖到该节点作为组件。
4. 将 Main 场景设为启动场景，点击预览检查 3D 棋盘和触摸拖动。
5. 完成验证后再构建 Web Mobile，发布到 GitHub Pages。

后续继续迁移原版的精确拖动/吸附、出口判定、倒计时、暂停、道具和奖励水果规则。原版 2D 工程不做破坏性修改。
