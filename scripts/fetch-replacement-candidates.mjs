import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const UA = 'NaturiqueCatalog/1.0 (https://naturique.com.bd; dev@naturique.com.bd)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Existing hashes in public/images/catalog so candidates don't duplicate existing photos
const existingHashes = new Set();
for (const f of fs.readdirSync('public/images/catalog')) {
  const buf = fs.readFileSync(path.join('public/images/catalog', f));
  existingHashes.add(crypto.createHash('sha256').update(buf).digest('hex'));
}

const TARGETS = [
  { slot: 'ghee-203-1', unsplash: ['ghee jar', 'clarified butter'], wiki: ['Ghee'] },
  { slot: 'ghee-203-2', unsplash: ['clarified butter bowl', 'melted butter jar'], wiki: ['Ghee', 'Clarified_butter'] },
  { slot: 'ghee-204-2', unsplash: ['golden butter jar', 'ghee spoon'], wiki: ['Ghee'] },
  { slot: 'honey-38-2', unsplash: ['honey jar wooden dipper', 'raw honey glass jar'], wiki: ['Honey_in_jars'] },
  { slot: 'oil-211-2', unsplash: ['mustard oil bottle', 'yellow cooking oil glass bottle'], wiki: ['Mustard_oil'] },
  { slot: 'oil-212-2', unsplash: ['coconut oil jar coconut', 'white coconut oil bowl'], wiki: ['Coconut_oil'] },
  { slot: 'oil-213-2', unsplash: ['essential oil amber bottle dropper', 'dark herbal oil glass bottle'], wiki: ['Essential_oils'] },
  { slot: 'oil-215-2', unsplash: ['sesame oil bottle seeds', 'sesame seeds oil bowl'], wiki: ['Sesame_oil'] },
  { slot: 'dates-217-2', unsplash: ['dates fruit bowl dark', 'dried dates closeup'], wiki: ['Dried_dates'] },
  { slot: 'nuts-224-2', unsplash: ['pistachios bowl green', 'roasted pistachio nuts'], wiki: ['Pistachios'] },
  { slot: 'nuts-226-1', unsplash: ['golden raisins bowl', 'yellow raisins dried grapes'], wiki: ['Raisins', 'Sultanas'] },
  { slot: 'nuts-226-2', unsplash: ['raisins closeup wooden bowl', 'sultana raisins'], wiki: ['Raisins'] },
  { slot: 'spices-228-2', unsplash: ['turmeric powder spoon bowl', 'yellow turmeric spice'], wiki: ['Turmeric_powder'] },
  { slot: 'spices-233-1', unsplash: ['cumin powder bowl', 'ground spice brown powder spoon'], wiki: ['Cumin'] },
  { slot: 'herbs-1271-2', unsplash: ['black tea cup glass loose leaf', 'steaming black tea cup wooden table'], wiki: ['Black_tea'] },
  { slot: 'wellness-241-2', unsplash: ['oat bran bowl spoon', 'healthy fiber husk bowl'], wiki: ['Oat_bran'] },
  { slot: 'wellness-242-2', unsplash: ['black sesame nigella seeds spoon', 'black seeds white bowl'], wiki: ['Nigella_sativa'] },
  { slot: 'wellness-245-2', unsplash: ['brown sugar jaggery blocks', 'raw palm sugar chunks'], wiki: ['Jaggery', 'Palm_sugar'] },
];

async function searchUnsplash(query) {
  const out = [];
  try {
    await sleep(350);
    const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=15`;
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) {
      console.warn('Unsplash status', res.status, query);
      return out;
    }
    const data = await res.json();
    for (const item of data.results || []) {
      const u = item?.urls?.regular;
      if (!u) continue;
      if (item.premium || item.plus) continue;
      out.push({ url: u, title: item.alt_description || item.description || query, src: 'unsplash' });
    }
  } catch (e) {
    console.warn('Unsplash err', query, e.message);
  }
  return out;
}

const outRoot = '.tmp-verify/candidates2';
fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });

const seenUrls = new Set();
const manifest = {};

for (const t of TARGETS) {
  const slotDir = path.join(outRoot, t.slot);
  fs.mkdirSync(slotDir, { recursive: true });
  const cands = [];
  for (const q of t.unsplash) {
    const found = await searchUnsplash(q);
    for (const f of found) {
      if (seenUrls.has(f.url)) continue;
      seenUrls.add(f.url);
      cands.push(f);
      if (cands.length >= 6) break;
    }
    if (cands.length >= 6) break;
  }

  const saved = [];
  for (let i = 0; i < cands.length && saved.length < 4; i++) {
    const c = cands[i];
    try {
      const res = await fetch(c.url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 10000) continue;
      const outBuf = await sharp(buf).resize(800, 800, { fit: 'cover', position: 'attention' }).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
      const h = crypto.createHash('sha256').update(outBuf).digest('hex');
      if (existingHashes.has(h)) continue;
      existingHashes.add(h);
      const fname = `${saved.length + 1}.jpg`;
      const fpath = path.join(slotDir, fname);
      fs.writeFileSync(fpath, outBuf);
      saved.push({ idx: saved.length + 1, file: fpath, title: c.title, url: c.url });
    } catch (e) {
      // skip
    }
  }
  manifest[t.slot] = saved;
  console.log(`${t.slot}: saved ${saved.length} candidates`);
}

fs.writeFileSync('.tmp-verify/candidates2-manifest.json', JSON.stringify(manifest, null, 2));

const slots = TARGETS.map(t => t.slot);
const cell = 180;
const labelW = 140;
const labelH = 22;
const cols = 4;
const W = labelW + cols * cell;
const H = slots.length * (cell + labelH);
const composites = [];

for (let r = 0; r < slots.length; r++) {
  const slot = slots[r];
  const y = r * (cell + labelH);
  const rowSvg = Buffer.from(
    `<svg width="${labelW}" height="${cell + labelH}">
      <rect width="${labelW}" height="${cell + labelH}" fill="#181818"/>
      <text x="8" y="${Math.floor(cell / 2)}" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#ffd166">${slot}</text>
    </svg>`
  );
  composites.push({ input: rowSvg, left: 0, top: y });

  const items = manifest[slot] || [];
  for (let c = 0; c < items.length; c++) {
    const x = labelW + c * cell;
    const thumb = await sharp(items[c].file).resize(cell, cell, { fit: 'cover' }).toBuffer();
    const lsvg = Buffer.from(
      `<svg width="${cell}" height="${labelH}">
        <rect width="${cell}" height="${labelH}" fill="#111"/>
        <text x="6" y="15" font-family="Arial, sans-serif" font-size="11" fill="#fff">${slot} #${items[c].idx}</text>
      </svg>`
    );
    composites.push({ input: thumb, left: x, top: y });
    composites.push({ input: lsvg, left: x, top: y + cell });
  }
}

await sharp({
  create: { width: W, height: H, channels: 3, background: { r: 28, g: 28, b: 28 } }
}).composite(composites).jpeg({ quality: 86 }).toFile('.tmp-verify/candidates2-sheet.jpg');

console.log('Saved .tmp-verify/candidates2-sheet.jpg', `${W}x${H}`);
