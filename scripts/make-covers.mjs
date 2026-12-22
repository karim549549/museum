// Builds the cover images for every work in content/works.json.
//
// Real covers: put the client's image for a work in content/covers/ named after its slug
// (for example content/covers/alc.jpg). jpg, jpeg, png, webp and avif are read.
// Each one is turned the right way up, saved as public/works/<slug>.webp (1600 px on the long side)
// and <slug>-480.webp (480 px), and its real width and height are written back to works.json so
// the painting on the wall has the right shape.
//
// Works without an image keep a plain placeholder (title on a soft colour).
//
// Run: npm run covers
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const FILE = 'content/works.json';
const DIR = 'content/covers';
const TYPES = ['jpg', 'jpeg', 'png', 'webp', 'avif'];
const LONG = 1600;
const SMALL = 480;

const content = JSON.parse(readFileSync(FILE, 'utf8'));
const palette = ['#c9b8a6', '#b7c4b0', '#a9b8c9', '#d4b5b0', '#c4b7d0', '#d0c8a0'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const source = (slug) =>
  TYPES.flatMap((t) => [t, t.toUpperCase()])
    .map((t) => `${DIR}/${slug}.${t}`)
    .find((p) => existsSync(p));

const fit = (w, h, long) => (w >= h ? { width: long } : { height: long });

async function placeholder(work, i) {
  for (const width of [SMALL, LONG]) {
    const height = Math.round((width * work.h) / work.w);
    const size = Math.round(width * 0.075);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect width="100%" height="100%" fill="${palette[i % palette.length]}"/>
      <rect x="${width * 0.06}" y="${height * 0.06}" width="${width * 0.88}" height="${height * 0.88}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="${Math.max(1, width / 400)}"/>
      <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, serif" font-size="${size}" fill="#3a3a38">${esc(work.title)}</text>
      <text x="50%" y="${height * 0.62}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${size * 0.35}" letter-spacing="3" fill="#3a3a38" fill-opacity=".6">PLACEHOLDER</text>
    </svg>`;
    const out =
      width === LONG ? `public${work.image}` : `public${work.image.replace('.webp', '-480.webp')}`;
    await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(out);
  }
}

const report = [];
let changed = false;
for (const [i, work] of content.works.entries()) {
  const src = source(work.slug);
  if (!src) {
    await placeholder(work, i);
    report.push(`  placeholder  ${work.slug}`);
    continue;
  }
  // .rotate() with no angle applies the photo's EXIF orientation
  const img = sharp(src).rotate();
  const { width, height } = await img
    .clone()
    .toBuffer({ resolveWithObject: true })
    .then((r) => r.info);
  const image = `/works/${work.slug}.webp`;
  await img
    .clone()
    .resize(fit(width, height, LONG))
    .webp({ quality: 84 })
    .toFile(`public${image}`);
  await img
    .clone()
    .resize(fit(width, height, SMALL))
    .webp({ quality: 80 })
    .toFile(`public/works/${work.slug}-480.webp`);
  if (work.w !== width || work.h !== height || work.image !== image) {
    Object.assign(work, { image, w: width, h: height });
    changed = true;
  }
  const small =
    Math.max(width, height) < 1200 ? '   (small: under 1200 px, may look soft up close)' : '';
  report.push(`  real cover   ${work.slug}  ${width}x${height}  from ${src}${small}`);
}

if (changed) writeFileSync(FILE, JSON.stringify(content, null, 2) + '\n');
console.log(report.join('\n'));
console.log(changed ? `updated sizes in ${FILE}` : 'works.json unchanged');
