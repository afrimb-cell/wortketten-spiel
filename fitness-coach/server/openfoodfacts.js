// Open Food Facts – Barcode-Abfrage & Online-Suche (Ergebnisse werden lokal zwischengespeichert)
const UA = 'FitnessCoachApp/1.0 (self-hosted)';
const BASE = process.env.OFF_BASE_URL || 'https://world.openfoodfacts.org';

async function fetchJson(url, ms = 6000) {
  if (process.env.OFF_DISABLED === '1') return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function fromProduct(p) {
  const n = p?.nutriments || {};
  const kcal = n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : null);
  const name = p?.product_name_de || p?.product_name || p?.product_name_fr || p?.product_name_it;
  if (!name || kcal == null) return null;
  return {
    name: String(name).slice(0, 120), brand: (p.brands || '').split(',')[0].trim().slice(0, 80) || null,
    kcal: Math.round(Number(kcal)), protein: Number(n.proteins_100g) || 0, carbs: Number(n.carbohydrates_100g) || 0, fat: Number(n.fat_100g) || 0,
  };
}

export async function lookupBarcode(db, code, userId) {
  const cached = db.prepare('SELECT * FROM custom_foods WHERE barcode = ? AND (user_id IS NULL OR user_id = ?) ORDER BY id DESC LIMIT 1').get(code, userId);
  if (cached) return cached;
  const j = await fetchJson(`${BASE}/api/v2/product/${code}.json?fields=product_name,product_name_de,product_name_fr,product_name_it,brands,nutriments`);
  const f = j && j.status === 1 ? fromProduct(j.product) : null;
  if (!f) return null;
  const info = db.prepare('INSERT INTO custom_foods (user_id, barcode, name, brand, kcal, protein, carbs, fat, source) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(code, f.name, f.brand, f.kcal, f.protein, f.carbs, f.fat, 'openfoodfacts');
  return { id: Number(info.lastInsertRowid), ...f };
}

export async function searchOnline(db, q) {
  const url = `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=10&countries_tags_en=switzerland&fields=code,product_name,product_name_de,brands,nutriments`;
  const j = await fetchJson(url, 8000);
  if (!j?.products) return [];
  const out = [];
  for (const p of j.products) {
    const f = fromProduct(p);
    if (!f) continue;
    let row = p.code ? db.prepare('SELECT * FROM custom_foods WHERE barcode = ? AND user_id IS NULL').get(p.code) : null;
    if (!row) {
      const info = db.prepare('INSERT INTO custom_foods (user_id, barcode, name, brand, kcal, protein, carbs, fat, source) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(p.code || null, f.name, f.brand, f.kcal, f.protein, f.carbs, f.fat, 'openfoodfacts');
      row = { id: Number(info.lastInsertRowid), ...f };
    }
    out.push({ ref: `custom:${row.id}`, name: row.brand ? `${row.name} (${row.brand})` : row.name, kcal: row.kcal, protein: row.protein, carbs: row.carbs, fat: row.fat, online: true });
  }
  return out;
}
