# Validation status

Last source validation: 2026-12-01

## Static checks completed

- Parsed all three level definitions from `assets/scripts/BlockPuzzle.ts`.
- Checked every piece is within its board bounds.
- Checked that no two pieces overlap in the initial layout.
- Checked every piece has a same-color gate on the correct edge and lane.
- Ran a breadth-first state search using the implemented movement rules; all three levels have a route to clear every piece.
- Parsed `assets/scenes/Game.scene` as JSON and checked all `__id__` references are within the serialized object array.
- Checked the scene's `BlockPuzzle` component type matches the UUID in `BlockPuzzle.ts.meta`.

| Level | Board | Pieces | Solvable |
|---|---:|---:|---|
| 1 | 5 × 5 | 5 | Yes |
| 2 | 6 × 6 | 6 | Yes |
| 3 | 7 × 7 | 7 | Yes |

## Not yet verified

- Importing the project in the Cocos Creator 3.8.5 editor.
- TypeScript compilation against the editor's actual `cc` engine declarations.
- Running the scene in the Cocos preview window.
- Building and testing the Web Mobile output on a phone.

These require the Cocos Creator editor/build environment; static source checks are not a substitute for an editor build.
