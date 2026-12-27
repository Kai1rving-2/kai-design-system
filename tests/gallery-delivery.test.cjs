const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const slots = ['/* @gallery-fonts */', '<!-- @ds-bundle -->', '<!-- @gallery-nav -->', '<!-- @gallery-main -->', '<!-- @gallery-data -->'];
const fixtureShell = slots.join('\n');

function galleryFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kai-gallery-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'cards'));
  fs.mkdirSync(path.join(dir, 'fonts'));
  fs.writeFileSync(path.join(dir, 'fonts/fonts.css'), '');
  fs.writeFileSync(path.join(dir, 'readme.md'), '# Current guide\n\nREADME-marker **current**\n\n```html\n<button>sample</button>\n```');
  return dir;
}

test('build produces an offline gallery from its source shell without a pre-existing preview.html', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kai-gallery-build-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const entry of ['package.json', 'styles.css', 'readme.md', 'components', 'tokens', 'fonts', 'guidelines', 'ui_kits', 'scripts']) {
    fs.cpSync(path.join(root, entry), path.join(dir, entry), { recursive: true });
  }
  const previewPath = path.join(dir, 'preview.html');
  assert.equal(fs.existsSync(previewPath), false);
  execFileSync(process.execPath, ['scripts/build.mjs'], {
    cwd: dir,
    env: { ...process.env, KAI_TOOLCHAIN_ROOT: process.env.KAI_TOOLCHAIN_ROOT || root },
  });
  const preview = fs.readFileSync(previewPath, 'utf8');
  assert.match(preview, /<nav class="ds-outline"/);
  assert.match(preview, /<main class="ds-content"/);
  assert.match(preview, /<script type="application\/json" id="ds-data">\{"cards":\[\{/);
  assert.match(preview, /<script>\/\* @ds-bundle:/);
  assert.match(preview, /data:font\/woff2;base64,/);
  for (const slot of slots) assert.equal(preview.includes(slot), false, slot);
});

test('gallery rebuild reflects authored markup, local CSS, JSX and card add/remove', async t => {
  const { rebuildGallery } = await import('../scripts/gallery.mjs');
  const { esbuild } = await import('../scripts/toolchain.mjs');
  const dir = galleryFixture(t);
  const cardPath = path.join(dir, 'cards/test.html');
  fs.writeFileSync(cardPath, '<body class="kai-test"><style>body{color:red}</style><button onclick="window.clicked=true">authored-v1</button><script type="text/babel">window.node=<b>new content</b>;</script></body>');
  const spec = {path:'cards/test.html',name:'Test',group:'Examples',viewport:'300x200'};
  const build = cards => rebuildGallery({ root: dir, shell: fixtureShell, bundle: '', cards, startingPoints: [], esbuild: esbuild() });
  let result = await build([spec]);
  assert.match(result, /README-marker <strong>current<\/strong>/);
  assert.match(result, /&lt;button&gt;sample&lt;\/button&gt;/);
  assert.match(result, /authored-v1/);
  assert.match(result, /data-ds-onclick=/);
  assert.match(result, /__dsroot\{color:red\}/);
  assert.match(result, /React.createElement/);
  assert.match(result, /class="__dsroot kai-test"/);

  fs.writeFileSync(cardPath, '<body>authored-v2</body>');
  result = await build([spec]);
  assert.match(result, /authored-v2/);
  assert.doesNotMatch(result, /authored-v1/);
  result = await build([]);
  assert.doesNotMatch(result, /authored-v2/);
  assert.match(result, /"cards":\[\]/);
});

test('gallery rejects missing or duplicate source shell slots', async t => {
  const { rebuildGallery } = await import('../scripts/gallery.mjs');
  const dir = galleryFixture(t);
  const build = (shell, bundle = '') => rebuildGallery({ root: dir, shell, bundle, cards: [], startingPoints: [] });
  const navSlot = '<!-- @gallery-nav -->';
  await assert.rejects(() => build(fixtureShell.replace(navSlot, '')), /exactly one nav slot.*found 0/);
  await assert.rejects(() => build(fixtureShell + navSlot), /exactly one nav slot.*found 2/);
  const bundle = `const example = "${navSlot}";`;
  await assert.rejects(() => build(fixtureShell.replace(navSlot, ''), bundle), /exactly one nav slot.*found 0/);
  assert.ok((await build(fixtureShell, bundle)).includes(`<script>${bundle}</script>`));
});

test('gallery names the source card and missing local asset', async t => {
  const { rebuildGallery } = await import('../scripts/gallery.mjs');
  const dir = galleryFixture(t);
  const spec = { path: 'cards/test.html', name: 'Test' };
  const build = () => rebuildGallery({ root: dir, shell: fixtureShell, bundle: '', cards: [spec], startingPoints: [] });
  fs.mkdirSync(path.join(dir, 'cards/css'));
  fs.writeFileSync(path.join(dir, 'cards/css/font.css'), '@font-face { src: url("../absent.woff2"); }');
  for (const [markup, missing] of [
    ['<link rel="stylesheet" href="./absent.css?v=1">', 'cards/absent.css'],
    ['<style>@import url(./absent.css);</style>', 'cards/absent.css'],
    ['<script src="./babel-helpers.js"></script>', 'cards/babel-helpers.js'],
    ['<style>@import "./css/font.css";</style>', 'cards/absent.woff2'],
  ]) {
    fs.writeFileSync(path.join(dir, spec.path), '<body>' + markup + '</body>');
    await assert.rejects(build, { message: 'Gallery ' + spec.path + ': missing local asset ' + missing });
  }
});

test('prototype export supports HTML and rejects changed managed resources', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kai-export-test-'));
  const run=(...args)=>execFileSync(process.execPath,[path.join(root,'scripts/export-prototype.mjs'),dir,...args],{encoding:'utf8',stdio:'pipe'});
  try {
    run('--mode','html');assert.ok(!fs.existsSync(path.join(dir,'_ds_bundle.js')));assert.match(fs.readFileSync(path.join(dir,'_ds_prompt.md'),'utf8'),/React and the browser bundle are not required/);
    run('--mode','html','--check');
    fs.appendFileSync(path.join(dir,'components/components.css'),'\n.local-edit{}');
    assert.throws(()=>run('--mode','html'), /Command failed/);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});


test('guide inline rendering preserves code, bold and link combinations', async () => {
  const { renderGuide } = await import('../scripts/gallery-markdown.mjs');
  const html=renderGuide('**[Open](./index.html)**\n\n[`Button`](./components/core/Button.jsx)\n\n[**`Token`**](./tokens/colors.json)\n\n[**Strong** and `code`](./index.html)');
  assert.ok(!html.includes('undefined'));
  assert.match(html, /<strong><a href="\.\/index\.html">Open<\/a><\/strong>/);
  assert.match(html, /<a href="\.\/components\/core\/Button\.jsx"><code>Button<\/code><\/a>/);
  assert.match(html, /<a href="\.\/tokens\/colors\.json"><strong><code>Token<\/code><\/strong><\/a>/);
  assert.match(html, /<strong>Strong<\/strong> and <code>code<\/code>/);
});

test('standalone gallery links directly to the sample and carries the upgrade prompt', async t => {
  const { rebuildGallery } = await import('../scripts/gallery.mjs');
  const { esbuild } = await import('../scripts/toolchain.mjs');
  const dir = galleryFixture(t);
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'docs/sync-v4.5.md'), '同步排版');
  fs.writeFileSync(path.join(dir, 'cards/note.html'), '<body>Note</body>');
  fs.writeFileSync(path.join(dir, 'readme.md'), '[Note](./cards/note.html) [Prompt](./docs/sync-v4.5.md) [Other](./other.html)');
  const html = await rebuildGallery({
    root: dir, shell: fixtureShell, bundle: '', startingPoints: [], esbuild: esbuild(),
    cards: [{ path: 'cards/note.html', name: 'Note', group: 'Type', viewport: '700x300' }],
  });
  const cardId = html.match(/<section class="ds-card" id="(card-\w+)"/)[1];
  assert.ok(html.includes('href="#' + cardId + '">Note</a>'));
  assert.ok(html.includes('href="./other.html">Other</a>'));
  const download = html.match(/download="sync-v4\.5\.md" href="data:text\/markdown;charset=utf-8;base64,([^"]+)"/);
  assert.equal(Buffer.from(download[1], 'base64').toString(), '同步排版');
});
