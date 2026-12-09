const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pkg = require('../package.json');

function temporaryDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'kai-delivery-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test('a separate consumer typechecks and bundles the public package entry points', async t => {
  const { requireTool, esbuild } = await import('../scripts/toolchain.mjs');
  const directory = temporaryDirectory(t);
  const nodeModules = path.join(directory, 'node_modules');
  const reactTypes = path.dirname(requireTool.resolve('@types/react/package.json'));
  for (const [name, source] of [
    [pkg.name, root],
    ['react', path.dirname(requireTool.resolve('react/package.json'))],
    ['@types/react', reactTypes],
  ]) {
    const destination = path.join(nodeModules, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.symlinkSync(source, destination, 'junction');
  }

  const entry = path.join(directory, 'consumer.tsx');
  fs.writeFileSync(entry, `
import React from 'react';
import { Button } from '${pkg.name}';
import { colorTokens } from '${pkg.name}/tokens';
import '${pkg.name}/styles.css';

export const Example = () => <Button style={{ color: colorTokens.accent }}>Save</Button>;
`);

  const ts = requireTool('typescript');
  const program = ts.createProgram([entry], {
    noEmit: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.React,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    typeRoots: [path.dirname(reactTypes)],
    types: ['react'],
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: () => directory,
    getCanonicalFileName: file => file,
    getNewLine: () => '\n',
  }));

  const { outputFiles } = await esbuild().build({
    absWorkingDir: directory,
    entryPoints: [entry],
    outdir: path.join(directory, 'dist'),
    nodePaths: [nodeModules],
    bundle: true,
    write: false,
    format: 'esm',
    loader: { '.woff2': 'file' },
  });
  const javascript = outputFiles.find(file => file.path.endsWith('.js'));
  const css = outputFiles.find(file => file.path.endsWith('.css'));
  assert.match(javascript?.text ?? '', /kai-btn/);
  assert.match(css?.text ?? '', /\.kai-btn/);
});

test('strict Dallas gates reject missing and empty sources and missing required themes', async t => {
  const { buildThemes } = await import('../scripts/themes.mjs');
  const { packageMavericks } = await import('../scripts/package-mavericks.mjs');
  const directory = temporaryDirectory(t);
  const tokens = path.join(directory, 'tokens');
  const design = path.join(directory, 'designs/mavericks-colors');
  fs.mkdirSync(tokens);
  fs.mkdirSync(design, { recursive: true });
  fs.copyFileSync(path.join(root, 'tokens/colors.json'), path.join(tokens, 'colors.json'));

  assert.deepEqual(buildThemes(directory), []);
  assert.equal(packageMavericks(directory), undefined);
  assert.throws(() => buildThemes(directory, { check: true }), /Missing Dallas theme source: .*themes\.json/);
  assert.throws(() => buildThemes(directory, { requireDallas: true }), /Missing Dallas theme source: .*themes\.json/);
  assert.throws(() => packageMavericks(directory, { check: true }), /Missing Dallas template source: .*index\.html/);

  const themes = path.join(design, 'themes.json');
  fs.writeFileSync(themes, ' \n');
  fs.writeFileSync(path.join(design, 'index.html'), ' \n');
  assert.throws(() => buildThemes(directory, { check: true }), /Empty Dallas theme source: .*themes\.json/);
  assert.throws(() => packageMavericks(directory, { check: true }), /Empty Dallas template source: .*index\.html/);

  fs.writeFileSync(themes, JSON.stringify({ themes: { A: {} } }));
  assert.throws(() => buildThemes(directory, { check: true }), /Missing required Dallas themes \(B, C\).*themes\.json/);
  assert.throws(() => buildThemes(directory, { requireDallas: true }), /Missing required Dallas themes \(B, C\).*themes\.json/);
});

function markdownFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(file);
    return file.endsWith('.md') ? [file] : [];
  });
}

for (const mode of ['static-react', 'html']) {
  test(`${mode} prototype Markdown links resolve inside the export or point upstream`, t => {
    const directory = path.join(temporaryDirectory(t), '_ds');
    execFileSync(process.execPath, [path.join(root, 'scripts/export-prototype.mjs'), directory, '--mode', mode]);
    const exportedNames = fs.readdirSync(directory);
    assert.ok(exportedNames.includes('README.md'));
    assert.ok(!exportedNames.includes('readme.md'));
    const skill = fs.readFileSync(path.join(directory, 'SKILL.md'), 'utf8');
    assert.match(skill, /\[README\.md\]\(\.\/README\.md\)/);
    assert.doesNotMatch(skill, /\breadme\.md\b/);

    const readme = fs.readFileSync(path.join(directory, 'README.md'), 'utf8');
    const upstream = pkg.repository.url.replace(/\.git$/, '');
    assert.ok(readme.includes(`${upstream}/blob/main/docs/cross-machine-mavericks.md`));
    assert.ok(readme.includes(`${upstream}/blob/main/ui_kits/studio-home/index.html`));

    for (const file of markdownFiles(directory)) {
      const markdown = fs.readFileSync(file, 'utf8');
      const links = markdown.matchAll(/(?:\]\([ \t]*|^ {0,3}\[[^\]\n]+\]:[ \t]*)(<[^>\n]+>|[^\s)]+)/gm);
      for (const [, destination] of links) {
        const href = destination.replace(/^<|>$/g, '');
        if (/^(?:[\w+.-]+:|\/\/)/.test(href)) continue;
        const pathname = href.split(/[?#]/, 1)[0];
        const resolved = pathname ? path.resolve(path.dirname(file), decodeURIComponent(pathname)) : file;
        const relative = path.relative(directory, resolved);
        const message = `${path.relative(directory, file)} links to ${href}`;
        assert.ok(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..', message);
        assert.ok(fs.statSync(resolved, { throwIfNoEntry: false })?.isFile(), message);
      }
    }
  });
}
