# Color Block Exit Puzzle — Cocos Creator

This folder is the Cocos Creator 3.8.x source project for the new mobile puzzle game. It contains the required `package.json` project marker and `assets` folder. The original Phaser basketball project is preserved on `main`; this work is isolated on branch `cocos-color-block`.

## Open in Cocos Creator

1. Install/open Cocos Creator 3.8.x.
2. Use **Open Project** and select this `cocos` folder.
3. Create a scene named `Game.scene` (2D).
4. Keep the default Canvas and add an empty child node named `GameRoot`.
5. Wait for Cocos to import the TypeScript script, then attach `assets/scripts/BlockPuzzle.ts` to `GameRoot`.
6. Save the scene and set it as the project's start scene.
7. Build for **Web Mobile** to produce the browser-playable build.

If the editor does not recognize the project immediately, use Cocos Creator 3.8.x (not 2.x) and open the `cocos` folder itself, not the repository root.

The component creates the board, pieces, exits, HUD, timer, and touch interaction at runtime using Cocos nodes and Graphics. No external art assets are required for the first playable prototype.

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
