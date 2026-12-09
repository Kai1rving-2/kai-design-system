const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const snapshotName = '.kai-source.json';
const repository = 'https://example.com/kai/design-system';
const migration = /snapshot metadata\/format migration needed; run sync to upgrade/i;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function tempDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kai-sync-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function write(directory, name, value) {
  const file = path.join(directory, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
}

const read = (directory, name) => fs.readFileSync(path.join(directory, name), 'utf8');
const readSnapshot = directory => JSON.parse(read(directory, snapshotName));
const writeSnapshot = (directory, snapshot) => write(directory, snapshotName, JSON.stringify(snapshot, null, 2) + '\n');

function createSource(directory) {
  const source = path.join(directory, 'design system');
  fs.cpSync(path.join(root, 'scripts'), path.join(source, 'scripts'), { recursive: true });
  const files = {
    'package.json': JSON.stringify({ name: 'kai-test-system', version: '1.0.0', repository: { url: repository + '.git' } }),
    'index.js': 'export {};\n',
    'index.d.ts': 'export {};\n',
    'styles.css': ':root {}\n',
    'components/components.css': '.button {}\n',
    'components/core/Button.jsx': 'export const Button = () => null;\n',
    'tokens/colors.json': '{}\n',
    'fonts/LICENSE.txt': 'Font license\n',
    '_ds_manifest.json': JSON.stringify({ namespace: 'KaiTestSystem' }),
    '_adherence.oxlintrc.json': '{}\n',
    '_ds_bundle.js': 'window.KaiTestSystem = {};\n',
    'SKILL.md': '# Skill\n',
    'LICENSE': 'License\n',
    'THIRD_PARTY_NOTICES.md': '# Third-party notices\n',
    'readme.md': '# Design system\n',
  };
  for (const [file, bytes] of Object.entries(files)) write(source, file, bytes);
  return source;
}

const runNode = (...args) => spawnSync(process.execPath, args, { encoding: 'utf8' });
const scriptPath = (source, script) => path.join(source, 'scripts', script + '.mjs');
const runCli = (source, script, destination, ...args) => runNode(scriptPath(source, script), destination, ...args);

function assertSuccess(result) {
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

function assertFailure(result, pattern) {
  assert.ifError(result.error);
  assert.equal(result.status, 1, result.stderr || result.stdout);
  assert.match(result.stderr, pattern);
  return result.stderr;
}

function assertPortableSnapshot(directory, source, script) {
  const raw = read(directory, snapshotName);
  const snapshot = JSON.parse(raw);
  assert.equal(snapshot.format, 2);
  assert.equal(snapshot.package, 'kai-test-system');
  assert.equal(snapshot.version, '1.0.0');
  assert.equal(snapshot.repository, repository);
  assert.equal(snapshot.consumptionMode, script === 'vendor' ? 'module-or-html' : 'static-react');
  if (script === 'export-prototype') assert.equal(snapshot.namespace, 'KaiTestSystem');
  assert.ok(!Object.hasOwn(snapshot, 'source'));
  assert.ok(!raw.includes(JSON.stringify(source).slice(1, -1)));
  assert.doesNotMatch(raw, /\/Users\/|\/other\/machine\/path/);
  const files = Object.keys(snapshot.files);
  assert.deepEqual(files, [...files].sort());
  assert.ok(files.every(file => !file.includes('\\')));
  assert.equal(snapshot.sourceHash, hash(JSON.stringify(Object.entries(snapshot.files))));
}

test('toPosixPath normalizes Windows separators and a leading dot segment', async () => {
  const { toPosixPath } = await import('../scripts/path-utils.mjs');
  const windowsPath = path.win32.join('components', 'core', 'Button.jsx');
  assert.equal(toPosixPath(windowsPath), 'components/core/Button.jsx');
  assert.equal(toPosixPath('.\\' + windowsPath), 'components/core/Button.jsx');
  assert.equal(toPosixPath('./components/core/Button.jsx'), 'components/core/Button.jsx');
});

test('vendor refuses every first-sync collision before writing any files', t => {
  const temp = tempDirectory(t);
  const source = createSource(temp);
  const target = path.join(temp, 'product');
  const files = { 'index.js': 'Product entry', 'components/core/Button.jsx': 'Product button' };
  for (const [file, bytes] of Object.entries(files)) write(target, file, bytes);

  const error = assertFailure(runCli(source, 'vendor', target), /unmanaged/i);
  assert.match(error, /index\.js/);
  assert.match(error, /components\/core\/Button\.jsx/);
  for (const [file, bytes] of Object.entries(files)) assert.equal(read(target, file), bytes);
  assert.deepEqual(fs.readdirSync(target).sort(), ['components', 'index.js']);
});

test('vendor refuses an upgrade that collides with a product file', t => {
  const temp = tempDirectory(t);
  const source = createSource(temp);
  const target = path.join(temp, 'product');
  assertSuccess(runCli(source, 'vendor', target));
  const originalSnapshot = read(target, snapshotName);
  const originalStyle = read(target, 'styles.css');
  write(source, 'styles.css', ':root { color: red; }\n');
  const added = 'components/core/NewWidget.jsx';
  write(source, added, 'export const NewWidget = () => null;\n');
  write(target, added, 'Product widget');

  const error = assertFailure(runCli(source, 'vendor', target), /unmanaged/i);
  assert.match(error, /components\/core\/NewWidget\.jsx/);
  assert.equal(read(target, added), 'Product widget');
  assert.equal(read(target, 'styles.css'), originalStyle);
  assert.equal(read(target, snapshotName), originalSnapshot);
});

test('vendor reports locally modified and missing files before source drift or migration', t => {
  const temp = tempDirectory(t);
  const source = createSource(temp);
  const target = path.join(temp, 'product');
  assertSuccess(runCli(source, 'vendor', target));
  const snapshot = readSnapshot(target);

  writeSnapshot(target, { ...snapshot, version: '0.0.0' });
  assertFailure(runCli(source, 'vendor', target, '--check'), migration);
  write(source, 'styles.css', ':root { color: red; }\n');
  assertFailure(runCli(source, 'vendor', target, '--check'), /content differs from source/);

  write(target, 'styles.css', 'Product styles');
  fs.unlinkSync(path.join(target, 'index.js'));
  const error = assertFailure(runCli(source, 'vendor', target, '--check'), /local/i);
  assert.match(error, /styles\.css/);
  assert.match(error, /index\.js/);
  assert.doesNotMatch(error, /content differs from source|migration needed/);
});

test('vendor rejects case aliases of protected directories and managed files', t => {
  const temp = tempDirectory(t);
  const source = createSource(temp);
  const rootAlias = path.join(temp, 'Design System');
  if (!fs.existsSync(rootAlias)) return t.skip('Case-sensitive filesystem');
  assertFailure(runCli(source, 'vendor', rootAlias), /destination/i);
  assertFailure(runCli(source, 'vendor', path.join(source, 'Components', 'copy')), /destination/i);

  const target = path.join(temp, 'product');
  assertSuccess(runCli(source, 'vendor', target));
  const snapshot = readSnapshot(target);
  const files = { ...snapshot.files, 'INDEX.js': snapshot.files['index.js'] };
  delete files['index.js'];
  writeSnapshot(target, { ...snapshot, format: 1, files });
  const previous = read(target, snapshotName);
  const error = assertFailure(runCli(source, 'vendor', target), /managed path collision/i);
  assert.match(error, /INDEX\.js, index\.js/);
  assert.equal(read(target, 'index.js'), read(source, 'index.js'));
  assert.equal(read(target, snapshotName), previous);
});

for (const script of ['vendor', 'export-prototype']) {
  test(`${script} reads Windows-style legacy snapshots and upgrades to portable provenance`, t => {
    const temp = tempDirectory(t);
    const source = createSource(temp);
    const target = path.join(temp, 'product');
    assertSuccess(runCli(source, script, target));
    assertPortableSnapshot(target, source, script);
    const snapshot = readSnapshot(target);
    const { files } = snapshot;
    const entries = Object.entries(files).reverse().map(([file, digest]) => [file.replaceAll('/', '\\'), digest]);
    const legacyFiles = Object.fromEntries(entries);
    delete snapshot.repository;
    writeSnapshot(target, {
      ...snapshot,
      format: 1,
      source: '/other/machine/path',
      sourceHash: hash(JSON.stringify(script === 'vendor' ? legacyFiles : entries)),
      files: legacyFiles,
    });

    const legacy = read(target, snapshotName);
    assertFailure(runCli(source, script, target, '--check'), migration);
    assert.equal(read(target, snapshotName), legacy);
    assertSuccess(runCli(source, script, target));
    assertPortableSnapshot(target, source, script);
    assert.deepEqual(readSnapshot(target).files, files);
    write(target, '.kai-sync-staging-interrupted/partial', 'Incomplete stage');
    assertSuccess(runCli(source, script, target, '--check'));
  });

  test(`${script} refuses targets that overlap the source and managed paths that escape the target`, t => {
    const temp = tempDirectory(t);
    const source = createSource(temp);
    for (const target of [source, temp, path.join(source, 'components', 'copy')]) {
      assertFailure(runCli(source, script, target), /destination|target|source/i);
    }
    const target = path.join(temp, 'product');
    assertSuccess(runCli(source, script, target));
    const snapshot = readSnapshot(target);
    const outside = 'Unmanaged sibling';
    write(temp, 'sibling.txt', outside);
    writeSnapshot(target, { ...snapshot, files: { ...snapshot.files, '..\\sibling.txt': hash(outside) } });
    assertFailure(runCli(source, script, target), /path|relative|traversal/i);
    assert.equal(read(temp, 'sibling.txt'), outside);
  });

  test(`${script} refuses to sync through a linked destination path`, t => {
    const temp = tempDirectory(t);
    const source = createSource(temp);
    const target = path.join(temp, 'product');
    const outside = path.join(temp, 'user files');
    const styles = read(source, 'components/components.css');
    const button = read(source, 'components/core/Button.jsx');
    write(outside, 'components.css', styles);
    write(outside, 'core/Button.jsx', button);
    fs.mkdirSync(target);
    try {
      fs.symlinkSync(outside, path.join(target, 'components'), 'junction');
    } catch (error) {
      if (['EPERM', 'ENOSYS'].includes(error.code)) return t.skip(error.code);
      throw error;
    }

    assertFailure(runCli(source, script, target), /link|path|unmanaged|untracked/i);
    assert.equal(read(outside, 'components.css'), styles);
    assert.equal(read(outside, 'core/Button.jsx'), button);
    assert.ok(!fs.existsSync(path.join(target, snapshotName)));
  });

  test(`${script} completes an interrupted sync on retry`, t => {
    const temp = tempDirectory(t);
    const source = createSource(temp);
    const target = path.join(temp, 'product');
    assertSuccess(runCli(source, script, target));
    const previous = read(target, snapshotName);
    const newStyle = ':root { color: red; }\n';
    write(source, 'styles.css', newStyle);
    write(source, 'tokens/new.css', ':root { --spacing: 4px; }\n');
    fs.unlinkSync(path.join(source, 'fonts/LICENSE.txt'));
    write(target, 'product.txt', 'Unmanaged product file');

    // Exit after the replacement reaches the destination, while provenance still describes the old files.
    const preload = path.join(temp, 'interrupt.cjs');
    const destinationStyle = fs.realpathSync(path.join(target, 'styles.css'));
    write(temp, 'interrupt.cjs', `
      const fs = require('node:fs');
      const { syncBuiltinESMExports } = require('node:module');
      const rename = fs.renameSync;
      fs.renameSync = function (from, to) {
        rename(from, to);
        if (fs.realpathSync(to) === ${JSON.stringify(destinationStyle)}) process.exit(86);
      };
      syncBuiltinESMExports();
    `);
    const interrupted = runNode('--require', preload, scriptPath(source, script), target);
    assert.ifError(interrupted.error);
    assert.equal(interrupted.status, 86, interrupted.stderr);
    assert.equal(read(target, 'styles.css'), newStyle);
    assert.equal(read(target, snapshotName), previous);

    assertSuccess(runCli(source, script, target));
    assertSuccess(runCli(source, script, target, '--check'));
    assert.equal(read(target, 'styles.css'), newStyle);
    assert.equal(read(target, 'tokens/new.css'), read(source, 'tokens/new.css'));
    assert.ok(!fs.existsSync(path.join(target, 'fonts/LICENSE.txt')));
    assert.equal(read(target, 'product.txt'), 'Unmanaged product file');
  });
}

test('export refuses mode upgrades that collide with a product bundle', t => {
  const temp = tempDirectory(t);
  const source = createSource(temp);
  const target = path.join(source, 'designs', 'product', '_ds');
  assertSuccess(runCli(source, 'export-prototype', target, '--mode', 'html'));
  const snapshot = read(target, snapshotName);
  const prompt = read(target, '_ds_prompt.md');
  write(target, '_ds_bundle.js', 'Product bundle');

  const error = assertFailure(runCli(source, 'export-prototype', target, '--mode', 'static-react'), /unmanaged|untracked/i);
  assert.match(error, /_ds_bundle\.js/);
  assert.equal(read(target, '_ds_bundle.js'), 'Product bundle');
  assert.equal(read(target, '_ds_prompt.md'), prompt);
  assert.equal(read(target, snapshotName), snapshot);
});

test('export adopts files from an explicitly verified baseline', t => {
  const temp = tempDirectory(t);
  const source = createSource(temp);
  const target = path.join(temp, 'product');
  const baseline = path.join(temp, 'verified source');
  write(baseline, 'styles.css', ':root { color: blue; }\n');
  write(target, 'styles.css', read(baseline, 'styles.css'));
  write(target, 'README.md', '# Imported README\n');

  const error = assertFailure(runCli(source, 'export-prototype', target), /unmanaged|untracked/i);
  assert.match(error, /styles\.css/);
  assert.match(error, /README\.md/);
  assert.equal(read(target, 'README.md'), '# Imported README\n');

  const assets = { 'components/components.css': '.old-button {}\n', 'tokens/colors.json': '{"old": true}\n' };
  for (const [file, bytes] of Object.entries(assets)) write(target, file, bytes);
  const invalidBaseline = path.join(baseline, 'components/components.css');
  fs.mkdirSync(invalidBaseline, { recursive: true });
  const refused = assertFailure(runCli(source, 'export-prototype', target, '--adopt-from', baseline), /unmanaged/i);
  assert.match(refused, /components\/components\.css/);
  assert.match(refused, /tokens\/colors\.json/);
  fs.rmdirSync(invalidBaseline);
  for (const [file, bytes] of Object.entries(assets)) write(baseline, file, bytes);

  assertSuccess(runCli(source, 'export-prototype', target, '--adopt-from', baseline));
  assert.equal(read(target, 'styles.css'), read(source, 'styles.css'));
  assert.equal(read(target, 'README.md'), read(source, 'readme.md'));
  assertSuccess(runCli(source, 'export-prototype', target, '--check'));
});

test('two npm builds produce identical logical paths and generated manifests', t => {
  const directory = tempDirectory(t);
  for (const name of [
    'package.json', 'styles.css', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'preview.html', 'readme.md',
    'components', 'tokens', 'fonts', 'guidelines', 'ui_kits', 'scripts', 'docs',
    ...['index.html', 'preview.jsx', 'preview.css', 'design-canvas.jsx', 'themes.json',
      'vendor/react.js', 'vendor/react-dom.js', 'vendor/babel.js'].map(file => 'designs/mavericks-colors/' + file),
  ]) {
    const destination = path.join(directory, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.cpSync(path.join(root, name), destination, { recursive: true });
  }
  const [command, args] = process.platform === 'win32'
    ? [process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'npm run build']]
    : ['npm', ['run', 'build']];
  const build = () => assertSuccess(spawnSync(command, args, {
    cwd: directory,
    env: { ...process.env, KAI_TOOLCHAIN_ROOT: process.env.KAI_TOOLCHAIN_ROOT || root },
    encoding: 'utf8',
  }));
  const skillManifest = 'skills/kai-mavericks/template-manifest.json';
  const files = ['_ds_manifest.json', 'index.js', 'index.d.ts', skillManifest];

  build();
  const first = files.map(file => read(directory, file));
  build();
  assert.deepEqual(files.map(file => read(directory, file)), first);

  const [design, imports, declarations, skill] = first;
  assert.doesNotMatch(imports, /\\/);
  assert.doesNotMatch(declarations, /\\/);
  const parsed = JSON.parse(design);
  for (const keys of [
    parsed.components.map(component => component.sourcePath),
    Object.keys(parsed.sourceHashes),
    Object.keys(JSON.parse(skill).files),
  ]) {
    assert.deepEqual(keys, [...keys].sort());
    assert.ok(keys.every(file => !file.includes('\\')));
  }
});
