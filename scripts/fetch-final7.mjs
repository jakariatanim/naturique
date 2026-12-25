import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const UA = 'NaturiqueCatalog/1.0 (https://naturique.com.bd; dev@naturique.com.bd)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const existingHashes = new Set();
for (const f of fs.readdirSync('public/images/catalog')) {
  const buf = fs.readFileSync(path.join('public/images/catalog', f));
  existingHashes.add(crypto.createHash('sha256').update(buf).digest('hex'));
}

const BAD_TITLE_RE = /\b(logo|icon|diagram|chart|map|poster|flyer|infographic|label|nutrition|wikipedia|flag|stamp|menu|brochure|screenshot|illustration|drawing|painting|cartoon|vector|svg|watermark|ad|banner|badge|graph|table|plan|blueprint|patent|book|cover|magazine|newspaper|coin|bill|coat_of_arms|signature|scan|page|pdf|amul|patanjali|gowardhan|brand|tin|can|packet|packaging|thali|roti|curry|fish|fry|offering|puja|flower|plant|tree|weed)\b/i;

const TARGETS = [
  { slot: 'ghee-203-1', wiki: ['Ghee', 'Clarified_butter'], unsplash: ['melted butter glass bowl', 'golden butter bowl'] },
  { slot: 'ghee-204-2', wiki: ['Clarified_butter', 'Ghee'], unsplash: ['golden ghee butter', 'whipped butter bowl'] },
  { slot: 'oil-215-2', wiki: ['Sesame_oil', 'Sesame_seeds'], unsplash: ['sesame oil glass bottle', 'white sesame seeds bowl'] },
  { slot: 'dates-217-2', wiki: ['Medjool_dates', 'Dried_dates'], unsplash: ['dates fruit plate', 'dark dates wooden table'] },
  { slot: 'spices-233-2', wiki: ['Cumin', 'Cumin_seeds'], unsplash: ['cumin seeds spice bowl', 'indian spice powder'] },
  { slot: 'wellness-241-2', wiki: ['Psyllium', 'Plantago_ovata', 'Oat_bran'], unsplash: ['wheat bran bowl', 'psyllium fiber'] },
  { slot: 'wellness-242-2', wiki: ['Nigella_sativa', 'Black_sesame_seeds'], unsplash: ['black sesame seeds', 'black cumin seeds'] },
];

async function fetchWikiCat(catName) {
  const out = [];
  try {
    await sleep(350);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Category:${encodeURIComponent(catName)}&gcmtype=file&gcmlimit=40&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1000&format=json`;
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) return out;
    const data = await res.json();
    for (const p of Object.values(data.query?.pages || {})) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      if (!/^image\/(jpeg|png|webp)$/.test(info.mime || '')) continue;
      if (info.width < 500 || info.height < 500) continue;
      if (p.title && BAD_TITLE_RE.test(p.title)) continue;
      out.push({ url: info.thumburl || info.url, title: p.title || '', src: 'wiki' });
    }
  } catch {}
  return out;
}

async function fetchUnsplash(query) {
  const out = [];
  try {
    await sleep(350);
    const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=15`;
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) return out;
    const data = await res.json();
    for (const item of data.results || []) {
      const u = item?.urls?.regular;
      if (!u || item.premium || item.plus) continue;
      out.push({ url: u, title: item.alt_description || query, src: 'unsplash' });
    }
  } catch {}
  return out;
}

const outRoot = '.tmp-verify/candidates3';
fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });
const seenUrls = new Set();
const manifest = {};

for (const t of TARGETS) {
  const slotDir = path.join(outRoot, t.slot);
  fs.mkdirSync(slotDir, { recursive: true });
  const cands = [];
  for (const w of t.wiki) {
    for (const f of await fetchWikiCat(w)) {
      if (!seenUrls.has(f.url)) { seenUrls.add(f.url); cands.push(f); }
    }
  }
  for (const q of t.unsplash) {
    for (const f of await fetchUnsplash(q)) {
      if (!seenUrls.has(f.url)) { seenUrls.add(f.url); cands.push(f); }
    }
  }

  const saved = [];
  for (let i = 0; i < cands.length && saved.length < 5; i++) {
    const c = cands[i];
    try {
      const res = await fetch(c.url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 10000) continue;
      const outBuf = await sharp(buf).resize(800, 800, { fit: 'cover', position: 'attention' }).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
      const h = crypto.createHash('sha256').update(outBuf).digest('hex');
      if (existingHashes.has(h)) continue;
      existingHashes.add(h);
      const fpath = path.join(slotDir, `${saved.length + 1}.jpg`);
      fs.writeFileSync(fpath, outBuf);
      saved.push({ idx: saved.length + 1, file: fpath, title: c.title, src: c.src });
    } catch {}
  }
  manifest[t.slot] = saved;
  console.log(`${t.slot}: saved ${saved.length} (${saved.map(s => s.src).join(',')})`);
}

const slots = TARGETS.map(t => t.slot);
const cell = 180, labelW = 140, labelH = 22, cols = 5;
const W = labelW + cols * cell;
const H = slots.length * (cell + labelH);
const composites = [];
for (let r = 0; r < slots.length; r++) {
  const slot = slots[r];
  const y = r * (cell + labelH);
  composites.push({
    input: Buffer.from(`<svg width="${labelW}" height="${cell + labelH}"><rect width="${labelW}" height="${cell + labelH}" fill="#181818"/><text x="8" y="${Math.floor(cell/2)}" font-family="Arial" font-size="13" font-weight="bold" fill="#ffd166">${slot}</text></svg>`),
    left: 0, top: y
  });
  for (let c = 0; c < (manifest[slot] || []).length; c++) {
    const it = manifest[slot][c];
    const x = labelW + c * cell;
    composites.push({ input: await sharp(it.file).resize(cell, cell, { fit: 'cover' }).toBuffer(), left: x, top: y });
    composites.push({
      input: Buffer.from(`<svg width="${cell}" height="${labelH}"><rect width="${cell}" height="${labelH}" fill="#111"/><text x="6" y="15" font-family="Arial" font-size="11" fill="#fff">${slot} #${it.idx} (${it.src})</text></svg>`),
      left: x, top: y + cell
    });
  }
}
await sharp({ create: { width: W, height: H, channels: 3, background: { r: 28, g: 28, b: 28 } } })
  .composite(composites).jpeg({ quality: 88 }).toFile('.tmp-verify/candidates3-sheet.jpg');
console.log('Saved .tmp-verify/candidates3-sheet.jpg', `${W}x${H}`);
