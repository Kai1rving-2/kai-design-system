import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { esbuild, requireTool } from './toolchain.mjs';
import { rebuildGallery } from './gallery.mjs';
import { buildThemes } from './themes.mjs';
import { packageMavericks } from './package-mavericks.mjs';
import { toPosixPath } from './path-utils.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const packageInfo = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const write = (p, value) => fs.writeFileSync(path.join(root, p), value);
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const relativeSourcePath = p => toPosixPath(path.relative(root, p));
const sources = walk(path.join(root, 'components')).filter(p => p.endsWith('.jsx')).map(relativeSourcePath).sort();
const exports = sources.map(p => `export { ${path.posix.basename(p, '.jsx')} } from './${p}';`).join('\n') + '\n';
write('index.js', exports);
write('index.d.ts', sources.map(p => `export * from './${p}';`).join('\n') + '\n');

const colors = JSON.parse(read('tokens/colors.json'));
const channels = Object.fromEntries(Object.entries(colors).map(([k,v]) => [k, v.slice(1).match(/../g).map(n => parseInt(n,16)).join(', ')]));
write('tokens/colors.css', '/* Generated from colors.json. Edit the source, then run npm run build. */\n:root {\n' +
  Object.entries(colors).map(([k,v]) => `  --${k}: ${v};\n  --${k}-rgb: ${channels[k]};`).join('\n') +
  '\n  --bg-page: var(--page);\n  --bg-surface: var(--surface);\n  --bg-sunken: var(--sunken);\n  --surface-overlay: rgba(var(--page-rgb), .94);\n}\n');
write('tokens/colors.js', `// Generated from colors.json.\nexport const colorTokens = Object.freeze(${JSON.stringify(colors,null,2)});\nexport const colorChannels = Object.freeze(${JSON.stringify(channels,null,2)});\n`);
write('tokens/colors.d.ts', `export const colorTokens: Readonly<${JSON.stringify(colors,null,2)}>;\nexport const colorChannels: Readonly<Record<keyof typeof colorTokens, string>>;\n`);

const ts = requireTool('typescript');
const typeFiles = new Set(sources.map(sourcePath => path.resolve(root, sourcePath.replace(/\.jsx$/, '.d.ts'))));
const program = ts.createProgram([...typeFiles], {
  module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
});
const checker = program.getTypeChecker();

function extractProps(iface) {
  const props = new Map();
  const visited = new Set();
  let nativeProps = false;
  function visit(declaration) {
    if (!declaration || visited.has(declaration)) return;
    visited.add(declaration);
    for (const member of declaration.members.filter(ts.isPropertySignature)) {
      const name = member.name.getText().replaceAll("'", '');
      if (!props.has(name)) props.set(name, { name, type: member.type?.getText(), optional: Boolean(member.questionToken) });
    }
    for (const clause of declaration.heritageClauses ?? []) {
      for (const base of clause.types) {
        let symbol = checker.getSymbolAtLocation(base.expression);
        if (symbol && (symbol.flags & ts.SymbolFlags.Alias)) symbol = checker.getAliasedSymbol(symbol);
        const localBases = symbol?.declarations?.filter(node =>
          ts.isInterfaceDeclaration(node) && typeFiles.has(path.resolve(node.getSourceFile().fileName))) ?? [];
        if (localBases.length) localBases.forEach(visit);
        else nativeProps = true;
      }
    }
  }
  visit(iface);
  return { nativeProps, props: [...props.values()] };
}

const components = sources.map(sourcePath => {
  const name = path.posix.basename(sourcePath, '.jsx');
  const typePath = path.resolve(root, sourcePath.replace(/\.jsx$/, '.d.ts'));
  const source = program.getSourceFile(typePath);
  const iface = source.statements.find(n => ts.isInterfaceDeclaration(n) && n.name.text === `${name}Props`);
  return { name, sourcePath, layer: /patterns\/|content\/(ReadingCard|SideCard|Blockquote|VerseDivider)|forms\/NotesArea|tasks\/TaskItem/.test(sourcePath) ? 'pattern' : 'component',
    ...extractProps(iface) };
});
const hashedSources = walk(path.join(root, 'components')).filter(p => /\.(?:jsx|js)$/.test(p)).map(relativeSourcePath).sort();
const sourceHashes = Object.fromEntries(hashedSources.map(p => [p, createHash('sha256').update(read(p)).digest('hex')]));
const namespace = 'KaiDesignSystemV4_3b9cf5';
// Keep authored cards/starting points discoverable by the single-file gallery builder.
// Both directives live in source HTML; never edit the generated manifest by hand.
const directive = (text, name) => {
  const match = text.slice(0, 800).match(new RegExp(`<!--\\s*@${name}\\b([^>]*?)-->`));
  return match ? Object.fromEntries([...match[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])) : null;
};
const cardFiles = ['guidelines', 'components', 'ui_kits']
  .flatMap(dir => walk(path.join(root, dir)).filter(p => p.endsWith('.html')))
  .map(relativeSourcePath).sort();
const cards = cardFiles.flatMap(p => {
  const data = directive(read(p), 'dsCard');
  return data ? [{ path: p, ...data }] : [];
});
const startingPoints = cardFiles.flatMap(p => {
  const data = directive(read(p), 'startingPoint');
  return data ? [{ kind: 'screen', name: path.posix.basename(path.posix.dirname(p)), path: p, previewPath: p, ...data }] : [];
});
const meta = { format: 3, version: packageInfo.version, namespace, components, sourceHashes, inlinedExternals: [], unexposedExports: [], cards, startingPoints };
write('_ds_manifest.json', JSON.stringify(meta,null,2)+'\n');
const result = await esbuild().build({ entryPoints: [path.join(root, 'index.js')], bundle: true, write: false, format: 'iife', globalName: namespace, platform: 'browser',
  plugins: [{ name: 'react-global', setup(build) {
    build.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'react-global' }));
    build.onLoad({ filter: /.*/, namespace: 'react-global' }, () => ({ contents: 'module.exports = globalThis.React;' }));
  } }],
  banner: { js: `/* @ds-bundle: ${JSON.stringify(meta)} */` },
  footer: { js: `window.${namespace} = ${namespace}; window.${namespace}.__errors = [];` },
});
const bundle = result.outputFiles[0].text;
write('_ds_bundle.js', bundle);
// Keep lint intentionally narrow. Native props and nested types are checked by TypeScript.
write('_adherence.oxlintrc.json', JSON.stringify({ rules: { 'no-restricted-syntax': ['warn', {
  selector: "JSXOpeningElement[name.name='Button'] > JSXAttribute[name.name='variant'] > Literal[value!=/^(?:primary|secondary|text)$/]",
  message: 'Button variant must be primary, secondary or text.'
}] } },null,2)+'\n');

// Rebuild authored cards, local styles and scripts from source. Keep the shell/runtime.
buildThemes(root);
let preview = await rebuildGallery({ root: root.replace(/\/$/, ''), preview: read('preview.html'), cards, startingPoints, esbuild: esbuild() });
preview = preview.replace(/<script>\s*\/\* @ds-bundle:[\s\S]*?<\/script>/, () => `<script>${bundle.replaceAll('</script', '<\\/script')}</script>`);
write('preview.html', preview.replace(/^[ \t]+$/gm, ''));
packageMavericks(root);
console.log(`Built ${components.length} components, ${cards.length} cards, typed entry, tokens, manifest and preview.`);
