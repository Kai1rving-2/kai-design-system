import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { getRepository, toPosixPath } from './path-utils.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))
  .flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);

/** Build a self-contained skill: no symlinks or paths outside its own directory. */
export function packageMavericks(root = fileURLToPath(new URL('..', import.meta.url)), { check = false } = {}) {
  const design = path.join(root, 'designs/mavericks-colors');
  if (!check && !fs.existsSync(path.join(design, 'index.html'))) return;
  const skill = path.join(root, 'skills/kai-mavericks');
  const assets = path.join(skill, 'assets/template');
  const outputs = new Map();
  function readSource(name) {
    const source = path.join(design, name);
    if (check && !fs.existsSync(source)) throw new Error(`Missing Dallas template source: ${source}`);
    const bytes = fs.readFileSync(source);
    if (check && !bytes.toString('utf8').trim()) throw new Error(`Empty Dallas template source: ${source}`);
    return bytes;
  }
  for (const name of ['index.html','preview.jsx','preview.css','design-canvas.jsx','themes.css','themes.json']) {
    outputs.set(name, readSource(name));
  }
  for (const name of ['vendor/react.js','vendor/react-dom.js','vendor/babel.js']) outputs.set(name, readSource(name));
  if (check && outputs.size === 0) throw new Error(`Dallas template produced no outputs from ${design}`);
  outputs.set('.design-canvas.state.json', Buffer.from('{"sections":{}}\n'));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const repository = getRepository(pkg);
  if (!repository) throw new Error('Set package.json repository.url to package the Dallas skill');
  const managedFolder = `_ds/${pkg.name}`;
  // Use the current system source rather than an author-machine vendored path.
  const systemFiles = ['styles.css','components/components.css','_ds_bundle.js','LICENSE','THIRD_PARTY_NOTICES.md',
    ...['tokens','fonts'].flatMap(dir => walk(path.join(root, dir)).filter(file => /\.(css|woff2|txt)$/.test(file)).map(file => path.relative(root, file)))]
    .map(toPosixPath).sort();
  for (const name of systemFiles) outputs.set(`${managedFolder}/${name}`, fs.readFileSync(path.join(root, name)));
  const manifest = JSON.stringify({ package: pkg.name, version: pkg.version, defaultPalette: 'B',
    repository,
    files: Object.fromEntries([...outputs.keys()].sort().map(name => [name, hash(outputs.get(name))])) }, null, 2) + '\n';
  const contract = Buffer.from(fs.readFileSync(path.join(root, 'docs/html-consumption.md'), 'utf8')
    .replace(/\]\(\.\.\/([^\)]+)\)/g, `](${repository}/blob/main/$1)`));
  const generated = new Map([...outputs].map(([name, bytes]) => [`assets/template/${name}`, bytes]));
  generated.set('template-manifest.json', Buffer.from(manifest));
  generated.set('references/design-contract.md', contract);
  for (const [name, bytes] of generated) {
    const destination = path.join(skill, name);
    if (check) {
      if (!fs.existsSync(destination) || !fs.readFileSync(destination).equals(bytes)) throw new Error(`Portable skill is stale: ${name}. Run npm run build.`);
    } else {
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, bytes);
    }
  }
  // Remove retired generated assets while preserving authored SKILL.md/scripts.
  function pruneRetiredAssets(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const asset = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        pruneRetiredAssets(asset);
        if (fs.readdirSync(asset).length) continue;
      } else if (outputs.has(toPosixPath(path.relative(assets, asset)))) {
        continue;
      }
      if (check) throw new Error(`Retired portable asset remains: ${asset}`);
      if (entry.isDirectory()) fs.rmdirSync(asset);
      else fs.unlinkSync(asset);
    }
  }
  if (fs.existsSync(assets)) pruneRetiredAssets(assets);
  return outputs.size;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const count = packageMavericks(undefined, { check: process.argv.includes('--check') });
  console.log(`Portable kai-mavericks: ${count ?? 0} local assets ${process.argv.includes('--check') ? 'verified' : 'packaged'}.`);
}
