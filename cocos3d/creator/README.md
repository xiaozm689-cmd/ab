# Cocos Creator 3D 工程

这是水果方块游戏的独立 **Cocos Creator 3.8.6** 原生 3D 工程，和原版 Phaser 2D 游戏分开维护。

## 已建立的工程内容

- `package.json`：Cocos Creator 项目清单。
- `assets/scenes/Main.scene`：启动场景，挂载 `GameRoot` 组件。
- `assets/scripts/GameRoot.ts`：3D 棋盘、立体方块、出口、触摸拖动和基础碰撞原型。
- `assets/resources/data/levels.json`：原版关卡数据，运行时从 Cocos resources 加载。
- 棋盘位于 XZ 平面，方块有真实高度和侧面。

## 当前进度

已提交原生 Cocos Creator 工程、主场景、脚本和原版关卡数据。**尚未在 Cocos Creator 3.8.6 编辑器中实际导入、编译和导出 Web Mobile**，因此暂时没有可供手机试玩的 3D 地址。

## 自动构建

已添加 GitHub Actions 工作流 `.github/workflows/cocos3d-web.yml`，目标为从 Release 获取 Cocos Creator 3.8.6，在 Windows runner 上构建 Web Mobile，并部署到 GitHub Pages。首次构建结果仍需以 Actions 日志为准。

## 下一步

用 Cocos Creator 3.8.6 打开本目录，等待资源导入，检查 `Main.scene` 是否正常识别 `GameRoot`，然后构建 Web Mobile。运行验证后再继续迁移原版的精确拖动/吸附、出口判定、倒计时、暂停、道具和奖励水果规则。

原版 2D 游戏不做破坏性修改。
