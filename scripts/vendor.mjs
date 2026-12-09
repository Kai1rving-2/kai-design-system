import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertTargetOutsideSource, getRepository, syncManagedFiles } from './path-utils.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const [destination] = process.argv.slice(2);
if (!destination) throw new Error('Usage: node scripts/vendor.mjs <destination> [--check]');
const check = process.argv.includes('--check');
const target = assertTargetOutsideSource(root, destination);
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const file = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(file) : [file];
});
const files = ['index.js', 'index.d.ts', 'styles.css', ...['components', 'tokens', 'fonts'].flatMap(dir =>
  walk(path.join(root, dir)).filter(file => /\.(jsx|js|ts|css|json|woff2|txt)$/.test(file))
    .map(file => path.relative(root, file)))];
const outputs = new Map(files.map(file => [file, fs.readFileSync(path.join(root, file))]));

syncManagedFiles({
  target,
  outputs,
  identity: {
    package: pkg.name,
    version: pkg.version,
    consumptionMode: 'module-or-html',
    repository: getRepository(pkg),
  },
  check,
});
console.log(`KAI ${pkg.version}: ${outputs.size} files ${check ? 'verified' : 'synced'}.`);
