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
  'new Node(\'Smoke Test Camera\')',
  'new Node(\'Smoke Test Light\')',
  'new Node(\'Visible Test Cube\')',
  'primitives.box(',
  'renderer.mesh = utils.MeshUtils.createMesh',
  'this.showStatus('
]) {
  if (!source.includes(token)) throw new Error('GameRoot.ts missing smoke-test feature: ' + token);
}
console.log('Cocos 3D smoke-test project structure and level JSON are valid. This check does not replace a runtime browser test.');
