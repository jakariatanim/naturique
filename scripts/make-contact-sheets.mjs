import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const prods = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
fs.mkdirSync('.tmp-verify', { recursive: true });

async function makeSheet(slotIndex, outFile) {
  const cols = 7;
  const rows = Math.ceil(prods.length / cols);
  const cell = 240;
  const labelH = 30;
  const W = cols * cell;
  const H = rows * (cell + labelH);
  const composites = [];

  for (let i = 0; i < prods.length; i++) {
    const p = prods[i];
    const imgs = Array.isArray(p.images) ? p.images : JSON.parse(p.images || '[]');
    const rel = imgs[slotIndex];
    const fp = path.join('public', rel.replace(/^\//, ''));
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = c * cell;
    const y = r * (cell + labelH);

    const thumb = await sharp(fp).resize(cell, cell, { fit: 'cover' }).toBuffer();
    const labelText = `${path.basename(rel, '.jpg')}`;
    const svg = Buffer.from(
      `<svg width="${cell}" height="${labelH}">
        <rect width="${cell}" height="${labelH}" fill="#111"/>
        <text x="8" y="20" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#fff">${labelText}</text>
      </svg>`
    );

    composites.push({ input: thumb, left: x, top: y });
    composites.push({ input: svg, left: x, top: y + cell });
  }

  await sharp({
    create: { width: W, height: H, channels: 3, background: { r: 30, g: 30, b: 30 } }
  })
    .composite(composites)
    .jpeg({ quality: 88 })
    .toFile(outFile);

  console.log('Saved', outFile, `${W}x${H}`);
}

await makeSheet(0, '.tmp-verify/primary.jpg');
await makeSheet(1, '.tmp-verify/secondary.jpg');
