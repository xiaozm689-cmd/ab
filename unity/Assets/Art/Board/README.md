# Puzzle Board Art Assets

This folder contains the reusable board art source and generated Unity assets.

## Generated assets
- `Assets/Art/Board/Models/RoundedCube.asset`: shared rounded/beveled mesh used by board tiles, base pieces, and rails.
- `Assets/Art/Board/Materials/Tile_Slate.mat`: cool slate tile surface.
- `Assets/Art/Board/Materials/Base_DeepSlate.mat`: dark structural base.
- `Assets/Art/Board/Materials/Wall_DeepBlue.mat`: deep blue perimeter rails.
- `Assets/Art/Board/Materials/Exit_IceBlue.mat`: cyan exit markers.
- `Assets/Prefabs/Board/PuzzleBoard.prefab`: assembled reusable empty board prefab.

## Source
`Assets/Editor/BoardAssetBuilder.cs` generates and saves the mesh, materials, and prefab. `Assets/Editor/ProjectSetup.cs` places the prefab in the scene and configures a fixed portrait camera.

The board is based on the approved reference: a six-by-six central field, two-cell-wide upper and lower necks, rounded slate cells, dark rounded perimeter rails, and cyan exit segments. No movable colored blocks or ground plane are included.
