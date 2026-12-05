// Generates the Rimazo brand files as pure vector SVG (text converted to outlines).
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const INK = '#F2EFE8';
const LIME = '#C8FF2E';
const BG = '#0B0B0D';
const out = path.join(__dirname, '..', 'rimazo', 'marca');
fs.mkdirSync(out, { recursive: true });

const fontFile = path.join(__dirname, 'node_modules/@fontsource/unbounded/files/unbounded-latin-800-normal.woff');
const buf = fs.readFileSync(fontFile);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

// Lay out text like the web: letter-spacing -0.06em, kerning on.
function layout(text, size, tracking = -0.06) {
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  let x = 0;
  const items = [];
  glyphs.forEach((g, i) => {
    // Path drawn at the origin and moved with a transform (opentype.js produced NaNs when offset directly)
    const p = g.getPath(0, 0, size);
    const b0 = p.getBoundingBox();
    const xx = x;
    items.push({
      ch: text[i], x: xx,
      bbox: { x1: b0.x1 + xx, x2: b0.x2 + xx, y1: b0.y1, y2: b0.y2 },
      svg: (fill) => `<path fill="${fill}" transform="translate(${r(xx)} 0)" d="${pathData(p)}"/>`,
    });
    x += g.advanceWidth * scale + tracking * size;
    if (glyphs[i + 1]) x += (font.getKerningValue(g, glyphs[i + 1]) || 0) * scale;
  });
  return { items, width: x };
}

const r = (n) => Math.round(n * 100) / 100;

// Own path serializer (opentype.js 2.0 toPathData emitted NaN for some points)
const pathData = (p) =>
  p.commands
    .map((c) => {
      switch (c.type) {
        case 'M': case 'L': return `${c.type}${r(c.x)} ${r(c.y)}`;
        case 'Q': return `Q${r(c.x1)} ${r(c.y1)} ${r(c.x)} ${r(c.y)}`;
        case 'C': return `C${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} ${r(c.x)} ${r(c.y)}`;
        case 'Z': return 'Z';
      }
      throw new Error('cmd ' + c.type);
    })
    .join('');

/* ---------- Wordmark ---------- */
function wordmark({ background }) {
  const size = 200;
  const { items } = layout('rimazo', size);
  const bbox = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  items.forEach((it) => {
    const b = it.bbox;
    bbox.x1 = Math.min(bbox.x1, b.x1); bbox.y1 = Math.min(bbox.y1, b.y1);
    bbox.x2 = Math.max(bbox.x2, b.x2); bbox.y2 = Math.max(bbox.y2, b.y2);
  });
  // Timer bar under "zo" (same proportions as the CSS: inset .05em left / .08em right, .085em tall)
  const z = items[4].bbox;
  const o = items[5].bbox;
  const barX = z.x1 + 0.02 * size;
  const barW = o.x2 - 0.03 * size - barX;
  const barH = 0.085 * size;
  const barY = bbox.y2 + 0.07 * size;
  bbox.y2 = barY + barH;

  const pad = background ? 0.32 * size : 0.04 * size;
  const vx = bbox.x1 - pad, vy = bbox.y1 - pad;
  const vw = bbox.x2 - bbox.x1 + pad * 2, vh = bbox.y2 - bbox.y1 + pad * 2;

  const glyphs = items.map((it, i) => '  ' + it.svg(i < 4 ? INK : LIME)).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(vx)} ${r(vy)} ${r(vw)} ${r(vh)}" width="${Math.round(vw * 4)}" height="${Math.round(vh * 4)}">
  <title>rimazo</title>${background ? `\n  <rect x="${r(vx - 20)}" y="${r(vy - 20)}" width="${r(vw + 40)}" height="${r(vh + 40)}" fill="${BG}"/>` : ''}
${glyphs}
  <rect fill="${LIME}" x="${r(barX)}" y="${r(barY)}" width="${r(barW)}" height="${r(barH)}" rx="${r(barH / 2)}"/>
</svg>
`;
}

/* ---------- App icon: white "r" + lime timer bar ---------- */
function icon() {
  const S = 512;
  const g = font.charToGlyph('r').getPath(0, 0, 340);
  const b = g.getBoundingBox();
  const gw = b.x2 - b.x1, gh = b.y2 - b.y1;
  const barW = 214, barH = 34, gap = 40;
  const total = gh + gap + barH;
  const top = (S - total) / 2;
  const dx = (S - gw) / 2 - b.x1 + 6; // tiny optical nudge to the right
  const dy = top - b.y1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">
  <title>rimazo</title>
  <rect width="${S}" height="${S}" rx="116" fill="${BG}"/>
  <path fill="${INK}" transform="translate(${r(dx)} ${r(dy)})" d="${pathData(g)}"/>
  <rect fill="${LIME}" x="${r((S - barW) / 2)}" y="${r(top + gh + gap)}" width="${barW}" height="${barH}" rx="${barH / 2}"/>
</svg>
`;
}

fs.writeFileSync(path.join(out, 'logo-rimazo.svg'), wordmark({ background: false }));
fs.writeFileSync(path.join(out, 'logo-rimazo-fondo.svg'), wordmark({ background: true }));
const ic = icon();
fs.writeFileSync(path.join(out, 'icono-rimazo.svg'), ic);
fs.writeFileSync(path.join(__dirname, '..', 'rimazo', 'favicon.svg'), ic);
console.log('ok', fs.readdirSync(out));

