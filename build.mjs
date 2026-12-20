// Builds the static site into ./docs (GitHub Pages serves that folder).
// No dependencies: node build.mjs [--base=/repo-name/] [--site=https://name.github.io/repo-name/]
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'docs');
const BASE = (process.argv.find(a => a.startsWith('--base=')) || '--base=/').slice(7);
// Full address of the live site (e.g. https://name.github.io/repo/). Social sites need an
// absolute share-image URL, so og:image / og:url are only made absolute when this is given.
const SITE = ((process.argv.find(a => a.startsWith('--site=')) || '--site=').slice(7)).replace(/\/?$/, '/');
const share = (html, page) => SITE === '/' ? html : html
  .replace(/(<meta property="og:image" content=")(?:\.\.\/)?og\.jpg(">)/, `$1${SITE}og.jpg$2`)
  .replace(/(<meta property="og:type"[^>]*>)/, `$1\n  <meta property="og:url" content="${SITE}${page}">`);

// Page order comes from tools/pages.json. Hand-built pages live in src/pages/<hand>.html;
// the rest are generated from the Figma file by tools/convert.py into src/pages/gen/<mag>/.
const ORDER = JSON.parse(readFileSync(join(ROOT, 'tools', 'pages.json'), 'utf8'));
const REPORT = JSON.parse(readFileSync(join(ROOT, 'tools', 'report.json'), 'utf8'));

// One combined magazine (Aistė, 1 Dec: one book, not split in two). Pages come from the two
// Figma magazines: graphic work first, then UI/UX, with one cover, contents and contact.
const MAGAZINES = {
  portfolio: {
    title: 'Portfolio — Bobby Keerthan',
    description: 'Bobby Keerthan, Graphic & UI/UX Designer. Brands, posters, hand-drawn films, apps and websites, by a 2026 MA graphic design graduate.',
    label: 'Portfolio',
    sources: ['graphic', 'ui-ux'],
  },
};
const pick = (mag, slugs) => slugs.map(slug => {
  const p = ORDER[mag].find(e => e.slug === slug);
  if (!p) throw new Error(`No page ${mag}/${slug}`);
  return { ...p, mag };
});
const graphicWork = ORDER.graphic.map(e => e.slug).filter(s => !['cover', 'contents', 'introduction', 'education', 'contact'].includes(s));
const uiuxWork = ORDER['ui-ux'].map(e => e.slug).filter(s => !['cover', 'contents', 'introduction', 'education', 'contact'].includes(s));
const WEB = ['web-design', 'the-culture-club', 'sound-by-sunny'];
const BRANDING = ['silvercrow', 'silvercrow-identity', 'silvercrow-work', 'prince-herbals', 'prince-herbals-identity'];
ORDER.portfolio = [
  { slug: 'cover', hand: 'portfolio/cover' },
  { slug: 'contents', hand: 'portfolio/contents' },
  // Two Reels pages sit straight after the Social Content & Posters opener (two, so every later
  // spread keeps its left/right pairing). Page folios are renumbered below.
  // UI/UX and Web come first after Education (Bobby, 20 Dec: UI/UX at the front, not page 30).
  // 12 pages, so ARRIVE starts on page 5 as in its own original magazine.
  ...pick('graphic', ['introduction', 'education']),
  // Then Branding (Bobby, 20 Dec: branding right after UI/UX), then Web Design, then the rest.
  ...pick('ui-ux', uiuxWork.filter(s => !WEB.includes(s))),
  ...pick('graphic', graphicWork.filter(s => BRANDING.includes(s))),
  ...pick('ui-ux', WEB),
  ...pick('graphic', graphicWork.filter(s => !BRANDING.includes(s))).flatMap(p => p.slug === 'posters'
    ? [p, { slug: 'reels', hand: 'portfolio/reels-1' }, { slug: 'reels-2', hand: 'portfolio/reels-2' }] : [p]),
  ...pick('graphic', ['contact']),
  { slug: 'back-cover', hand: 'portfolio/back' },
];
// Section numbers printed on the generated pages, renumbered for the combined contents
const RENUMBER = {
  'graphic/silvercrow': ['<p class="abs e1">04</p>', '<p class="abs e1">05</p>'],
  'ui-ux/web-design': ['<p class="abs e1">05</p>', '<p class="abs e1">06</p>'],
  'graphic/posters': ['<p class="abs e1">05</p>', '<p class="abs e1">07</p>'],
  'graphic/illustration': ['<p class="abs e1">06</p>', '<p class="abs e1">08</p>'],
  'graphic/photography': ['<p class="abs e2">07</p>', '<p class="abs e2">09</p>'],
  'graphic/contact': ['<p class="abs e1">08</p>', '<p class="abs e1">10</p>'],
};
// Section numbers in the index strip at the foot of each page, for the combined magazine
const SECTION_NO = { introduction: '01', arrive: '04', silvercrow: '05', 'web-design': '06', posters: '07', illustration: '08', photography: '09', contact: '10' };

// One Google Fonts request per magazine, with only the families and weights its pages use
const WEIGHT = [['ExtraLight', 200], ['Thin', 100], ['Light', 300], ['SemiBold', 600], ['Semi Bold', 600],
  ['ExtraBold', 800], ['Extra Bold', 800], ['Medium', 500], ['Bold', 700], ['Black', 900]];
function fontsUrl(pairs) {
  const fams = {};
  for (const [family, style] of [['Fraunces', 'Light'], ['Fraunces', 'Regular'], ['Archivo', 'Regular'],
    ['Archivo', 'Medium'], ['Archivo', 'SemiBold'], ...pairs]) {
    const w = (WEIGHT.find(([n]) => style.includes(n)) || [0, 400])[1];
    (fams[family] = fams[family] || new Set()).add(`${style.includes('Italic') ? 1 : 0},${w}`);
  }
  const single = new Set(['Anton', 'Bebas Neue', 'Archivo Black']);
  const q = Object.entries(fams).sort().map(([f, set]) => {
    const name = f.replace(/ /g, '+');
    if (single.has(f)) return `family=${name}`;
    const list = [...set].sort();
    if (f === 'Fraunces') return `family=Fraunces:ital,opsz,wght@${list.map(v => v.replace(',', ',9..144,')).join(';')}`;
    return `family=${name}:ital,wght@${list.join(';')}`;
  });
  return `https://fonts.googleapis.com/css2?${q.join('&amp;')}&amp;display=swap`;
}

const read = p => readFileSync(join(SRC, p), 'utf8');
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (!(k in vars)) throw new Error(`Missing template value ${k}`);
  return vars[k];
});

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const dir of ['css', 'js', 'img', 'vendor', 'apps', 'video', 'social']) {
  cpSync(join(SRC, dir), join(OUT, dir), { recursive: true });
}
writeFileSync(join(OUT, 'index.html'), share(read('index.html'), ''));
for (const file of ['favicon.svg', 'apple-touch-icon.png', 'og.jpg', '.nojekyll', 'Bobby-Keerthan-CV.pdf']) {
  if (existsSync(join(SRC, file))) cpSync(join(SRC, file), join(OUT, file));
}
writeFileSync(join(OUT, '404.html'), fill(read('404.html'), { BASE }));

// Minify the copied CSS (comments and whitespace only; a space before ':' is kept because
// it is meaningful in selectors such as `.menu :focus-visible`).
const minCss = css => css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,>])\s*/g, '$1')
  .replace(/:\s+/g, ':')
  .replace(/;}/g, '}')
  .trim();
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]);
for (const f of walk(OUT).filter(f => f.endsWith('.css'))) writeFileSync(f, minCss(readFileSync(f, 'utf8')));
// One stylesheet per magazine (fewer round trips before the first paint on phones)
for (const [slug, mag] of Object.entries(MAGAZINES)) {
  const parts = ['base.css', 'magazine.css', 'pages.css', ...mag.sources.map(m => `pages-gen-${m}.css`)].map(f => readFileSync(join(OUT, 'css', f), 'utf8'));
  writeFileSync(join(OUT, 'css', `bundle-${slug}.css`), parts.join('\n'));
}
for (const f of ['magazine.css', 'pages.css', 'pages-gen-graphic.css', 'pages-gen-ui-ux.css']) rmSync(join(OUT, 'css', f));

const template = read('magazine.html');
for (const [slug, mag] of Object.entries(MAGAZINES)) {
  const pages = ORDER[slug]
    .map((p, i) => {
      let html = read(p.hand ? `pages/${p.hand}.html` : `pages/gen/${p.mag}/${p.slug}.html`).trim();
      const fix = RENUMBER[`${p.mag}/${p.slug}`];
      if (fix) {
        if (!html.includes(fix[0])) throw new Error(`Section number not found on ${p.mag}/${p.slug}`);
        html = html.replace(fix[0], fix[1]);
      }
      html = html.replace(/(<a class="strip-link" href="#([a-z-]+)">)\d\d/g, (m, a, id) => SECTION_NO[id] ? a + SECTION_NO[id] : m);
      // Printed page number (bottom corner) = real position in this magazine
      const folios = [...html.matchAll(/<p class="abs e\d+ desk-only">\d{1,2}<\/p>/g)];
      if (folios.length) {
        const f = folios[folios.length - 1];
        html = html.slice(0, f.index) + f[0].replace(/>\d{1,2}</, '>' + String(i + 1).padStart(2, '0') + '<') + html.slice(f.index + f[0].length);
      }
      return html;
    })
    .join('\n\n');
  const html = fill(template, {
    TITLE: mag.title,
    DESCRIPTION: mag.description,
    SLUG: slug,
    LABEL: mag.label,
    FONTS: fontsUrl(mag.sources.flatMap(m => REPORT.fonts[m] || [])),
    PAGES: pages,
  });
  mkdirSync(join(OUT, slug), { recursive: true });
  writeFileSync(join(OUT, slug, 'index.html'), share(html, `${slug}/`));
}

// The old addresses (/graphic/, /ui-ux/, /magazines/) forward to the combined magazine, keeping
// any #page link (e.g. /ui-ux/#cashsplit). Plain redirect pages, no styling needed.
const redirect = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Portfolio — Bobby Keerthan</title>
<meta name="robots" content="noindex"><link rel="canonical" href="../portfolio/">
<meta http-equiv="refresh" content="0; url=../portfolio/"><script src="../js/redirect.js"></script></head>
<body><p><a href="../portfolio/">Open the portfolio</a></p></body></html>`;
for (const old of ['graphic', 'ui-ux', 'magazines']) {
  mkdirSync(join(OUT, old), { recursive: true });
  writeFileSync(join(OUT, old, 'index.html'), redirect);
}

// Cache-busting: GitHub Pages lets browsers keep files for 10 minutes, so every link to our own
// CSS/JS carries a short content hash (?v=...). A changed file gets a new address and loads at once.
const stamp = (htmlFile) => {
  const html = readFileSync(htmlFile, 'utf8').replace(/((?:href|src)=")([^"?#:]+\.(?:css|js))(")/g, (m, a, path, b) => {
    const file = resolve(dirname(htmlFile), path);
    if (!existsSync(file)) return m;
    return a + path + '?v=' + createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 8) + b;
  });
  writeFileSync(htmlFile, html);
};
for (const f of walk(OUT).filter(f => f.endsWith('.html'))) stamp(f);

console.log(`Built ${Object.keys(MAGAZINES).length} magazine(s), ${ORDER.portfolio.length} pages, into docs/ (base ${BASE})`);
