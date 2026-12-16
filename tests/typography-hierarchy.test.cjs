// Guards the v4.4 typography hierarchy: weights must not drift back to
// "everything 400/500", CJK serif must not fall to Songti Light, and light
// backgrounds must not force antialiased rendering.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const tokenValue = (css, name) => {
  const m = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return m && m[1].trim();
};

test('weight scale has three UI tiers and semantic roles', () => {
  const css = read('tokens/typography.css');
  assert.equal(tokenValue(css, 'weight-text'), '400');
  assert.equal(tokenValue(css, 'weight-medium'), '500');
  assert.equal(tokenValue(css, 'weight-strong'), '600');
  assert.ok(Number(tokenValue(css, 'weight-display')) >= 400, 'CJK serif display must not render as Songti Light');
  assert.equal(tokenValue(css, 'weight-heading'), 'var(--weight-strong)');
  assert.equal(tokenValue(css, 'weight-emphasis'), 'var(--weight-strong)');
  assert.equal(tokenValue(css, 'weight-label'), 'var(--weight-medium)');
  assert.ok(tokenValue(css, 'text-lead'), 'Lead role exists');
});

test('light page does not force antialiased; emphasis is bold by default', () => {
  const base = read('tokens/base.css');
  const body = base.match(/\nbody\s*\{([^}]*)\}/)[1];
  assert.doesNotMatch(body, /font-smoothing:\s*antialiased/);
  assert.match(base, /b,\s*strong\s*\{\s*font-weight:\s*var\(--weight-emphasis\)/);
  const comp = read('components/components.css');
  assert.match(comp, /\.kai-title\s*\{[^}]*font-weight:\s*var\(--weight-heading\)/);
  assert.match(comp, /\.kai-heading\s*\{[^}]*font-weight:\s*var\(--weight-heading\)/);
  assert.match(comp, /\.kai-lead\s*\{/);
  assert.match(comp, /\.kai-em\s*\{[^}]*color:\s*var\(--accent\)[^}]*font-weight:\s*var\(--weight-emphasis\)/);
});

test('secondary and tertiary text stay one visible step apart', () => {
  const colors = JSON.parse(read('tokens/colors.json'));
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (fg, bg) => (lum(colors[bg]) + 0.05) / (lum(colors[fg]) + 0.05);
  assert.ok(ratio('text-2', 'page') / ratio('text-3', 'page') >= 1.3, 'text-2 must read clearly darker than text-3');
});

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['_ds', 'vendor', 'node_modules'].includes(entry.name)) continue;
      walk(rel, out);
    } else if (/\.(css|html)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test('examples, kits and cards use heading / emphasis roles', () => {
  const weak = /(?:font-weight:\s*|font:\s*)(?:500|var\(--weight-medium\)|inherit)(?![\w-])/;
  const offenders = [];
  for (const file of ['examples', 'ui_kits', 'guidelines', 'components'].flatMap((d) => walk(d))) {
    const css = read(file);
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = rule[1].trim().split('\n').pop();
      const body = rule[2];
      if (!weak.test(body)) continue;
      if (/label|eyebrow|brand|nav|chapter-number|button|\.name|\ba\b/.test(selector) || /text-caption/.test(body)) continue;
      if (/(^|[\s,>])(strong|b|em)\b/.test(selector) || /(^|[\s,>.])h[1-3]\b|title|heading/.test(selector)) {
        offenders.push(`${file}: ${selector}`);
      }
    }
    if (/(^|\s)body\s*\{[^}]*font-smoothing:\s*antialiased/.test(css)) offenders.push(`${file}: body antialiased`);
  }
  assert.deepEqual(offenders, []);
});
