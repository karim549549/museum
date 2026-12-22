// Generates plain placeholder covers (title on a soft colour) for every work.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const { works } = JSON.parse(readFileSync('content/works.json', 'utf8'));
const palette = ['#c9b8a6', '#b7c4b0', '#a9b8c9', '#d4b5b0', '#c4b7d0', '#d0c8a0'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const [i, work] of works.entries()) {
  for (const width of [480, 1600]) {
    const height = Math.round((width * work.h) / work.w);
    const size = Math.round(width * 0.075);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect width="100%" height="100%" fill="${palette[i % palette.length]}"/>
      <rect x="${width * 0.06}" y="${height * 0.06}" width="${width * 0.88}" height="${height * 0.88}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="${Math.max(1, width / 400)}"/>
      <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, serif" font-size="${size}" fill="#3a3a38">${esc(work.title)}</text>
      <text x="50%" y="${height * 0.62}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${size * 0.35}" letter-spacing="3" fill="#3a3a38" fill-opacity=".6">PLACEHOLDER</text>
    </svg>`;
    const out =
      width === 1600 ? `public${work.image}` : `public${work.image.replace('.webp', '-480.webp')}`;
    await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(out);
  }
}
console.log(`wrote ${works.length * 2} images`);
