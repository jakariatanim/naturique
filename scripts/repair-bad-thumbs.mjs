import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "images", "catalog");
const GENERATED_GHEE = "C:\\Users\\jakar\\.gemini\\antigravity\\brain\\889baf99-3081-4f3d-9db9-9e442555cf28\\ghee_201_studio_1798030124513.jpg";

// Targets: replace ONLY mismatched primary thumbnails with exact, clean, unbranded HD food photos
const TARGETS = [
  { file: "ghee-202-1.jpg", unsplash: ["butter jar", "clarified butter", "melted butter bowl"], wiki: ["Clarified_butter"] },
  { file: "ghee-203-1.jpg", unsplash: ["organic butter wooden bowl", "golden butter spoon"], wiki: ["Butter"] },
  { file: "ghee-204-1.jpg", unsplash: ["homemade butter jar", "yellow butter cream"], wiki: ["Ghee"] },
  { file: "oil-211-1.jpg", unsplash: ["cooking oil bottle wooden table", "yellow oil glass bottle"], wiki: ["Mustard_oil"] },
  { file: "oil-212-1.jpg", unsplash: ["coconut oil jar", "fresh coconut oil"], wiki: ["Coconut_oil"] },
  { file: "oil-213-1.jpg", unsplash: ["amber dropper bottle oil", "essential oil dark glass bottle"], wiki: ["Essential_oils"] },
  { file: "spices-232-1.jpg", unsplash: ["cinnamon sticks closeup", "cinnamon bark spice"], wiki: ["Cinnamon_sticks"] },
  { file: "herbs-1271-1.jpg", unsplash: ["black tea loose leaf", "black tea teapot cup"], wiki: ["Black_tea"] },
  { file: "wellness-239-1.jpg", unsplash: ["chia seeds bowl", "chia seeds spoon"], wiki: ["Chia_seeds"] },
  { file: "wellness-241-1.jpg", unsplash: ["oat bran bowl", "fiber cereal flakes bowl"], wiki: ["Oat_bran"] },
  { file: "wellness-245-1.jpg", unsplash: ["brown sugar blocks", "palm sugar jaggery"], wiki: ["Jaggery"] },
];

const BAD_RE = /\b(logo|icon|diagram|chart|map|poster|flyer|label|scan|ct|xray|mri|medical|wiki|cartoon|drawing|painting|illustration|field|plant|tree|flower|leaf|stalk|sugarcane)\b/i;

const usedHashes = new Set();
const usedUrls = new Set();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Install generated studio ghee photo for ghee-201-1.jpg
if (fs.existsSync(GENERATED_GHEE)) {
  const buf = await sharp(GENERATED_GHEE)
    .resize(800, 800, { fit: "cover", position: "attention" })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
  fs.writeFileSync(path.join(OUT_DIR, "ghee-201-1.jpg"), buf);
  console.log("Installed generated studio ghee-201-1.jpg");
}

// Hash all existing catalog images except the ones we are replacing
const replaceSet = new Set(TARGETS.map((t) => t.file));
for (const f of fs.readdirSync(OUT_DIR)) {
  if (replaceSet.has(f)) continue;
  const full = path.join(OUT_DIR, f);
  if (fs.statSync(full).isFile()) {
    usedHashes.add(crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex"));
  }
}

async function searchUnsplash(q) {
  try {
    await sleep(260);
    const r = await fetch(`https://unsplash.com/napi/search/photos?query=${encodeURIComponent(q)}&per_page=15`, {
      headers: { "User-Agent": "NaturiqueCatalog/1.0 (https://naturique.com.bd)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return [];
    const txt = await r.text();
    if (!txt.trim().startsWith("{")) return [];
    const d = JSON.parse(txt);
    return (d.results || [])
      .filter((x) => !x.premium && x.urls?.regular?.includes("images.unsplash.com"))
      .filter((x) => !BAD_RE.test(x.alt_description || ""))
      .map((x) => ({ url: x.urls.regular, desc: x.alt_description || "", src: "unsplash" }));
  } catch {
    return [];
  }
}

async function searchWiki(cat) {
  try {
    await sleep(200);
    const r = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Category:${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=30&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200&format=json`,
      {
        headers: { "User-Agent": "NaturiqueCatalog/1.0 (https://naturique.com.bd)" },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!r.ok) return [];
    const d = await r.json();
    return Object.values(d.query?.pages || {})
      .filter((p) => {
        const info = p.imageinfo?.[0];
        if (!info || !/^image\/(jpeg|png|webp)$/.test(info.mime || "")) return false;
        if (info.width < 500 || info.height < 500) return false;
        if (BAD_RE.test(p.title || "")) return false;
        return true;
      })
      .map((p) => ({
        url: p.imageinfo[0].thumburl || p.imageinfo[0].url,
        desc: p.title || "",
        src: "wikimedia",
      }));
  } catch {
    return [];
  }
}

async function trySave(cand, outPath) {
  if (usedUrls.has(cand.url)) return false;
  usedUrls.add(cand.url);
  try {
    const r = await fetch(cand.url, {
      headers: { "User-Agent": "NaturiqueCatalog/1.0 (https://naturique.com.bd)", Accept: "image/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(14000),
    });
    if (!r.ok) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 15000) return false;
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height || meta.width < 450 || meta.height < 450) return false;
    const ratio = Math.max(meta.width / meta.height, meta.height / meta.width);
    if (ratio > 2.2) return false;
    const outBuf = await sharp(buf)
      .rotate()
      .resize(800, 800, { fit: "cover", position: "attention" })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();
    const h = crypto.createHash("sha256").update(outBuf).digest("hex");
    if (usedHashes.has(h)) return false;
    usedHashes.add(h);
    fs.writeFileSync(outPath, outBuf);
    return true;
  } catch {
    return false;
  }
}

for (const t of TARGETS) {
  const cands = [];
  for (const q of t.unsplash) cands.push(...(await searchUnsplash(q)));
  for (const wc of t.wiki) cands.push(...(await searchWiki(wc)));
  let ok = false;
  for (const c of cands) {
    if (await trySave(c, path.join(OUT_DIR, t.file))) {
      console.log(`Replaced ${t.file} <- [${c.src}] ${c.desc.slice(0, 60)}`);
      ok = true;
      break;
    }
  }
  if (!ok) console.warn(`FAILED to replace ${t.file}`);
}
