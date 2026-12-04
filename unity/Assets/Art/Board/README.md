# Fixed Puzzle Board Assets

This folder contains the deterministic, reusable puzzle-board geometry and materials.
- Board footprint: 3x3 center, with one centered cell protruding at the north and south ends (11 cells total).
- One rounded perimeter frame with rounded corner caps; three color-coded exits (red west, yellow east, cyan north).
- Seven fixed blocks: 1x1 and 1x2 only, in three colors. The center cell is the one empty sliding space.
- Meshes, materials and the assembled prefab are saved in this project. The builder uses fixed coordinates and does not randomize layout.
- Source: `Assets/Editor/BoardAssetBuilder.cs`; interaction: `Assets/Scripts/GameBootstrap.cs` and `Assets/Scripts/PuzzleBlock.cs`.

Camera placement and framing configuration in `ProjectSetup.cs` is intentionally unchanged.
