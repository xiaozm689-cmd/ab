# Cocos Creator 3D 工程

这是水果方块游戏的独立 Cocos Creator 3D 工程，目标版本为 **Cocos Creator 3.8.6**。

- 原版 Phaser 2D 工程不改动。
- 3D 工程入口：本目录。
- 棋盘使用 XZ 平面，方块使用有厚度的 3D 网格。
- 关卡数据沿用原版 `assets/data/levels.json`。
- 后续会将原版的拖动、碰撞、出口匹配、计时和道具逐项迁移。

## 当前状态

这是 Cocos Creator 原生工程骨架，不是 Three.js 工程，也不是已经导出的手机网页包。需要由 Cocos Creator 3.8.6 打开工程并生成 Web Mobile 构建，才能发布到 GitHub Pages 供手机测试。

## 打开方式

在 Cocos Creator 3.8.6 中选择“打开项目”，选择本目录。首次打开后等待资源导入完成。
