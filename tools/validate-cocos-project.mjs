import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('cocos3d/creator');
const required = [
  'package.json',
  'assets/scenes/Main.scene',
  'assets/scenes/Main.scene.meta',
  'assets/scripts/GameRoot.ts',
  'assets/scripts/GameRoot.ts.meta',
  'assets/resources/data/levels.json',
  'assets/resources/data/levels.json.meta',
  'settings/v2/packages/project.json'
];
for (const file of required) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) throw new Error('Missing required project file: ' + file);
}
for (const file of [
  'package.json',
  'assets/scenes/Main.scene',
  'assets/resources/data/levels.json',
  'assets/scenes/Main.scene.meta',
  'assets/scripts/GameRoot.ts.meta',
  'assets/resources/data/levels.json.meta',
  'settings/v2/packages/project.json'
]) {
  JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (pkg.creator?.version !== '3.8.6') throw new Error('Expected Cocos Creator 3.8.6');
const levels = JSON.parse(fs.readFileSync(path.join(root, 'assets/resources/data/levels.json'), 'utf8'));
if (!Array.isArray(levels.levels) || levels.levels.length === 0) throw new Error('No levels found');
for (const [index, level] of levels.levels.entries()) {
  if (level.cols !== 6 || level.rows !== 6 || !Array.isArray(level.pieces) || !Array.isArray(level.gates)) {
    throw new Error('Invalid level data at index ' + index);
  }
}
const source = fs.readFileSync(path.join(root, 'assets/scripts/GameRoot.ts'), 'utf8');
for (const token of [
  "@ccclass('GameRoot')",
  'export class GameRoot extends Component',
  'PrimitiveType.BOX',
  'PrimitiveType.SPHERE',
  'DirectionalLight',
  'new Node(\'MainCamera\')'
]) {
  if (!source.includes(token)) throw new Error('GameRoot.ts missing native Cocos 3D component feature: ' + token);
}
if (source.includes("label.string = 'Hello World'") || source.includes("new Node('HelloWorld')")) {
  throw new Error('Temporary Hello World diagnostic overlay must not be present in the scene.');
}
const scene = JSON.parse(fs.readFileSync(path.join(root, 'assets/scenes/Main.scene'), 'utf8'));
if (!Array.isArray(scene) || !Array.isArray(scene[1]?._children) || scene[1]._children.length !== 1 ||
    !Array.isArray(scene[2]?._components) || scene[2]._components.length !== 1 ||
    scene[3]?.__type__ !== 'b8f4dLBemNOkJwVL2qLPU5x') {
  throw new Error('Main.scene must contain exactly the verified GameRoot bootstrap component.');
}
console.log('Cocos Creator 3.8.6 project structure, GameRoot component, primitive meshes and level JSON are valid. This check does not replace a runtime browser test.');
