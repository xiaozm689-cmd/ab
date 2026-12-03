# Unity 3D Prototype

独立 Unity 3D 工程，和根目录的 Phaser 2D、Cocos Creator 工程分开。

- Unity Editor: **2022.3.62f1 LTS**
- 目标平台：WebGL（手机浏览器测试）
- 入口脚本：`Assets/Scripts/GameBootstrap.cs`
- 场景由 `Assets/Editor/ProjectSetup.cs` 在构建前自动生成。

## 当前开发版目标

- 6×6 立体棋盘
- 彩色立体方块
- 鼠标/手指拖动方块
- 空白区域拖动旋转视角
- 基础格子碰撞

这是工程初始骨架，尚未经过 Unity Editor 编译或 WebGL 构建验证。不要把它当作已部署的可玩版本。

## 本地打开

使用 Unity Hub 安装 Unity 2022.3.62f1，选择本目录打开。

## GitHub Actions

WebGL 构建需要在仓库 Actions Secrets 配置 `UNITY_LICENSE`（Unity Personal 许可证文件内容）。未配置许可证时，自动构建不能完成。工作流先生成场景，再构建 WebGL 并上传 artifact。
