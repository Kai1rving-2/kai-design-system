import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { renderGuide } from './gallery-markdown.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash = value => createHash('sha256').update(value).digest('hex').slice(0,16);
const external = value => /^(?:[a-z][\w+.-]*:|\/\/|#|\?)/i.test(value);
const attrs = source => Object.fromEntries([...source.matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g)].map(([,k,v]) => [k,v]));
const assetTypes = {
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp',
};
const sharedLocalScripts = new Set([
  '_ds_bundle.js',
  'designs/mavericks-colors/vendor/react.js',
  'designs/mavericks-colors/vendor/react-dom.js',
  'designs/mavericks-colors/vendor/babel.js',
]);
const sharedCdnScript = /^(?:https?:)?\/\/(?:unpkg\.com|cdn\.jsdelivr\.net\/npm)\/(?:react(?:-dom)?@[^/]+\/umd\/react(?:-dom)?\.(?:development|production\.min)\.js|@babel\/standalone@[^/]+\/babel(?:\.min)?\.js)(?:[?#].*)?$/i;
const cssReferences = /@import\s+(?:url\(\s*("[^"]+"|'[^']+'|[^)'"\s]+)\s*\)|("[^"]+"|'[^']+'))\s*;|url\(\s*("[^"]+"|'[^']+'|[^)'"\s]+)\s*\)/gi;
const unquote = value => value.replace(/^(['"])([\s\S]*)\1$/, '$2');

function replaceOnce(text, pattern, replacement, label) {
  const count = text.split(pattern).length - 1;
  if (count !== 1) throw new Error(`Gallery shell must contain exactly one ${label} slot (${pattern}); found ${count}`);
  return text.replace(pattern, () => replacement);
}

function requireAsset({ file, relative }, card) {
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Gallery ${card}: missing local asset ${relative}`);
  }
  return file;
}

/** Rebuild generated card markup/data while keeping the authored gallery shell/runtime. */
export async function rebuildGallery({ root, shell, bundle, cards, startingPoints, esbuild }) {
  const pool = {}, dataCards = [], entries = [], assetCache = new Map();
  const resolveAsset = (url, base, card) => {
    const [, pathname, suffix] = /^([^?#]*)(.*)$/.exec(url);
    const file = pathname.startsWith('/') ? path.resolve(root, '.' + pathname) : path.resolve(base, pathname);
    const relative = path.relative(root, file);
    if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      throw new Error(`Gallery ${card}: local asset outside system: ${url}`);
    }
    return { file, relative: relative.split(path.sep).join('/'), suffix };
  };
  const relativeAsset = (url, base, card, required = false) => {
    if (external(url) || (url.startsWith('/') && !required)) return url;
    const asset = resolveAsset(url, base, card);
    const type = assetTypes[path.extname(asset.file).toLowerCase()];
    if (type) {
      if (!assetCache.has(asset.file)) {
        const data = fs.readFileSync(requireAsset(asset, card)).toString('base64');
        assetCache.set(asset.file, `data:${type};base64,${data}`);
      }
      return assetCache.get(asset.file) + asset.suffix;
    }
    if (required) requireAsset(asset, card);
    return asset.relative + asset.suffix;
  };
  const inlineCss = (css, base, card, stack = []) => css.replace(cssReferences, (_, urlImport, stringImport, resource) => {
    const imported = urlImport || stringImport;
    if (!imported) return `url("${relativeAsset(unquote(resource), base, card, true)}")`;
    const url = unquote(imported);
    if (external(url)) throw new Error(`Gallery ${card}: stylesheet must be local: ${url}`);
    return readCss(resolveAsset(url, base, card), card, stack);
  });
  const readCss = (asset, card, stack = []) => {
    const file = requireAsset(asset, card);
    if (stack.includes(file)) throw new Error(`Gallery ${card}: circular CSS import: ${asset.relative}`);
    return inlineCss(fs.readFileSync(file, 'utf8'), path.dirname(file), card, [...stack, file]);
  };
  const scopedCss = css => css.replace(/:root\b/g,':host').replace(/\bhtml\b(?=[\s,.:#{>])/g,':host').replace(/\bbody\b(?=[\s,.:#{>])/g,'.__dsroot');
  const addCss = css => { const value=scopedCss(css), id=hash(value);pool[id]=value;return id; };
  const starts = new Map(startingPoints.map(c=>[c.path,c]));
  const all = new Map(cards.map(c=>[c.path,c]));
  for (const c of startingPoints) if (!all.has(c.path)) all.set(c.path,c);
  for (const spec of all.values()) {
    const start = starts.get(spec.path), sourcePath=path.join(root,spec.path), base=path.dirname(sourcePath), html=fs.readFileSync(sourcePath,'utf8');
    const dimensions = (start?.viewport || spec.viewport || '700x400').split('x').map(Number);
    if (dimensions.length!==2 || dimensions.some(n=>!Number.isFinite(n)||n<=0)) throw new Error(`Invalid gallery viewport: ${spec.path}`);
    const id=`card-${hash(spec.path)}`, group=start ? 'Screens' : spec.group || 'Components', title=spec.name || start?.name || path.basename(base), subtitle=start?.subtitle || spec.subtitle || '';
    const styles=[];
    for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
      const a=attrs(match[1]);if(a.rel!=='stylesheet'||!a.href)continue;
      if (external(a.href)) throw new Error(`Gallery ${spec.path}: stylesheet must be local: ${a.href}`);
      styles.push(addCss(readCss(resolveAsset(a.href, base, spec.path), spec.path)));
    }
    for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      styles.push(addCss(inlineCss(match[1], base, spec.path)));
    }
    const scripts=[];
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const a=attrs(match[1]);let code=match[2];
      if(a.type && !['text/babel','text/jsx','text/javascript','application/javascript','module'].includes(a.type))continue;
      if(a.src){
        // Shared React and the system bundle are provided by the shell. JSX is compiled here.
        if (sharedCdnScript.test(a.src)) continue;
        if (external(a.src)) throw new Error(`Gallery ${spec.path}: unsupported external card script: ${a.src}`);
        const asset = resolveAsset(a.src, base, spec.path);
        if (sharedLocalScripts.has(asset.relative)) continue;
        code = fs.readFileSync(requireAsset(asset, spec.path), 'utf8');
      }
      const result=await esbuild.transform(code,{loader:/babel|jsx/.test(a.type||'')||/\.jsx$/.test(a.src||'')?'jsx':'js',target:'es2022',charset:'utf8'});
      scripts.push({code:result.code,babel:false,name:a.src||null});
    }
    const bodyMatch=/<body\b([^>]*)>([\s\S]*?)<\/body>/i.exec(html);
    if(!bodyMatch)throw new Error(`Card is missing body: ${spec.path}`);
    const bodyAttrs=attrs(bodyMatch[1]);
    let body=bodyMatch[2].replace(/[ \t]+$/gm,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'');
    body=body.replace(/\b(src|href|poster)\s*=\s*(["'])([^"']+)\2/gi,(_,name,q,url)=>`${name}=${q}${escape(relativeAsset(url,base,spec.path))}${q}`)
      .replace(/\son([a-z]+)\s*=/gi,' data-ds-on$1=');
    const [w,h]=dimensions, groupId=`g-${hash(group)}`;
    const markup=`<section class="ds-card" id="${id}" data-card data-anchor data-anchor-key="${id}"><header class="ds-card-head"><div><h3 class="ds-card-title">${escape(title)}</h3>${subtitle?`<p class="ds-card-sub">${escape(subtitle)}</p>`:''}</div></header><div class="ds-prevwrap" data-fit style="box-sizing:content-box;width:${w}px;height:${h}px"><div class="ds-stage" data-stage style="width:${w}px;height:${h}px"><template shadowrootmode="open"><div class="__dsroot ${escape(bodyAttrs.class||'')}" style="margin:0;width:100%;height:100%;overflow:auto;box-sizing:border-box;${escape(bodyAttrs.style||'')}">${body}</div></template></div></div></section>`;
    dataCards.push({id,w,h,base:path.relative(root,base).split(path.sep).join('/'),css:[...new Set(styles)],js:scripts,sourcePath:spec.path});
    entries.push({id,group,groupId,title,markup});
  }
  const groups=new Map();for(const entry of entries){if(!groups.has(entry.group))groups.set(entry.group,[]);groups.get(entry.group).push(entry);}
  const content=[...groups.entries()].map(([group,rows])=>`<div class="ds-group" id="${rows[0].groupId}" data-anchor data-anchor-key="${rows[0].groupId}"><h2 class="ds-group-label">${escape(group)}</h2>${rows.map(r=>r.markup).join('')}</div>`).join('');
  const caret='<svg class="ds-caret" viewBox="0 0 10 10" fill="none"><path d="M1.5 3.25 5 6.75l3.5-3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const nav=`<nav class="ds-outline" aria-label="Design system outline"><div class="ds-outline-head"><h1>Design system</h1></div><div class="ds-outline-scroll"><div class="ds-pinned"><button class="ds-item" data-target="ds-readme"><span>Readme</span></button></div>${[...groups.entries()].map(([group,rows])=>`<div class="ds-outline-group"><button class="ds-group-btn" data-group-toggle>${caret}<span>${escape(group)}</span></button><div class="ds-group-items">${rows.map(r=>`<button class="ds-item" data-target="${r.id}"><span>${escape(r.title)}</span></button>`).join('')}</div></div>`).join('')}</div></nav>`;
  // The single-file preview can be downloaded separately from the source tree.
  // Keep example links in the gallery and ship the migration prompt with it.
  const cardLinks = new Map(dataCards.map(card => ['./' + card.sourcePath, '#' + card.id]));
  const guide = renderGuide(fs.readFileSync(path.join(root, 'readme.md'), 'utf8'))
    .replace(/href="(\.\/[^"]+\.html)"/g, (match, href) =>
      cardLinks.has(href) ? 'href="' + cardLinks.get(href) + '"' : match)
    .replace(/href="\.\/docs\/(sync-v\d+\.\d+\.md)"/g, (match, name) => {
      const file = path.join(root, 'docs', name);
      if (!fs.existsSync(file)) return match;
      const payload = fs.readFileSync(file).toString('base64');
      return 'download="' + name + '" href="data:text/markdown;charset=utf-8;base64,' + payload + '"';
    });
  const readme=`<section class="ds-card" id="ds-readme" data-anchor data-anchor-key="ds-readme"><header class="ds-card-head"><h3 class="ds-card-title">Readme</h3></header><div class="ds-readme-body ds-prose collapsed" data-readme>${guide}</div><button class="ds-readme-toggle" data-readme-toggle type="button">Show more</button></section>`;
  const fonts = readCss(resolveAsset('fonts/fonts.css', root, 'shell'), 'shell')
    .replace(/^\/\*[\s\S]*?\*\/\s*/, '').replaceAll('@font-face {', '@font-face{').trimEnd();
  const main = `<main class="ds-content" data-scroll><div class="ds-content-inner">${readme}${content}</div></main>`;
  const data = JSON.stringify({cards:dataCards,css:pool}).replaceAll('</script', '<\\/script');
  const slots = [
    ['/* @gallery-fonts */', fonts, 'fonts'],
    ['<!-- @ds-bundle -->', `<script>${bundle.replaceAll('</script', '<\\/script')}</script>`, 'bundle'],
    ['<!-- @gallery-nav -->', nav, 'nav'],
    ['<!-- @gallery-main -->', main, 'main'],
    ['<!-- @gallery-data -->', `<script type="application/json" id="ds-data">${data}</script>`, 'data'],
  ].map(([marker, value, label]) => ({ marker, value, label, start: shell.indexOf(marker) }));
  // Check slots against the source shell so inserted content cannot supply or duplicate a slot.
  let offset = 0;
  const parts = slots.sort((a, b) => a.start - b.start).map(({ marker, value, label, start }) => {
    const part = replaceOnce(shell, marker, value, label).slice(offset, start + value.length);
    offset = start + marker.length;
    return part;
  });
  const preview = parts.join('') + shell.slice(offset);
  return preview.replace(/^[ \t]+$/gm, '');
}
