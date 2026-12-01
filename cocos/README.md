# Color Block Exit Puzzle — Cocos Creator

This folder is the Cocos Creator 3.8.x source project for the new mobile puzzle game. It contains the required `package.json` project marker and `assets` folder. The original Phaser basketball project is preserved on `main`; this work is isolated on branch `cocos-color-block`.

## Open in Cocos Creator

1. Install/open Cocos Creator 3.8.x.
2. Use **Open Project** and select this `cocos` folder.
3. In the Assets panel, create `assets/scenes/Game.scene` (2D).
4. Ensure the scene has a **Canvas** node. All 2D UI content must be a child of Canvas.
5. Add an empty child node under Canvas named `GameRoot` and keep its position at `(0, 0)`.
6. Wait for Cocos to import `assets/scripts/BlockPuzzle.ts`, then attach the `BlockPuzzle` component to `GameRoot`.
7. Save the scene and set `Game.scene` as the project's start scene in Build settings.
8. Set the design resolution to portrait (720 × 1280) and build for **Web Mobile** to produce the browser-playable build.

If the editor does not recognize the project immediately, use Cocos Creator 3.8.x (not 2.x) and open the `cocos` folder itself, not the repository root.

The component creates the board, pieces, exits, HUD, timer, and touch/mouse interaction at runtime using Cocos nodes and Graphics. No external art assets are required for the first playable prototype. The current visuals are a lightweight 2D approximation of rounded, studded toy blocks; dedicated 3D models/materials and sound effects are a later polish pass.

## Controls and test checklist

- Drag a horizontal block left/right; drag a vertical block up/down.
- The block can stop at any empty cell in its lane; it cannot pass through another block.
- Drag it beyond the board edge to use a same-color gate in that lane.
- RESET restores the current level; PAUSE/RESUME controls the timer; NEXT becomes active after clearing a level.
- Level 1 teaches direct exits; Level 2 introduces two blocking dependencies; Level 3 introduces interlocking exit lanes.

See [`LEVEL_DESIGN.md`](LEVEL_DESIGN.md) for the three layouts and their solvability checks.

## Rules implemented

- Drag a piece along its fixed row or column.
- It may stop at any unoccupied grid cell along that lane (the user's A rule).
- Pieces cannot pass through other pieces.
- A piece exits only through its matching-color gate at the edge.
- An exited piece is removed; the resulting empty cells can open routes for other pieces.
- Clear every piece to complete the level.
- Three hand-authored levels are included.

## Important build note

This is Cocos Creator source, not a precompiled Cocos Web build. The Cocos Creator editor must import the project and produce the Web Mobile build before it can replace the existing GitHub Pages site. The current published Phaser site is intentionally left untouched until that build is available and verified.
