export const TYPES = [['frappe', 'Frappe / es blend'], ['latte', 'Latte berlapis'], ['cup', 'Minuman panas'], ['juice', 'Jus'], ['fries', 'Gorengan'], ['crois', 'Roti / pastry'], ['bowl', 'Nasi / mangkuk'], ['cake', 'Kue']]
export const DRINK = new Set(['frappe', 'latte', 'cup', 'juice'])
export const SZM = { S: 0.75, M: 1, L: 1.25 }
export const UNITS = { g: 'g', ml: 'ml', pcs: 'pcs' }
export const LV = { ok: 'Aman', low: 'Menipis', out: 'Habis' }
export const ROLES = { superadmin: 'Super Admin', admin: 'Admin', kasir: 'Kasir' }
export const METHODS = ['Tunai', 'Kartu Debit', 'E-Wallet']

export const rp = (n) => 'Rp' + Math.round(+n || 0).toLocaleString('id-ID')
export const rpc = (n) => (n > 0 && n < 10 ? 'Rp' + n.toLocaleString('id-ID', { maximumFractionDigits: 2 }) : rp(n))
export const fq = (n) => (Math.round((+n || 0) * 100) / 100).toLocaleString('id-ID')
export const pct = (n) => (n == null ? '–' : (+n).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%')

/** Pilihan bawaan menurut jenis tampilan (untuk menu baru). */
export const defaultOptions = (t) => DRINK.has(t)
  ? { temp: t === 'cup' ? 'both' : 'both', size: true, sugar: true, ice: true, size_s: -3000, size_l: 5000 }
  : { temp: 'none', size: false, sugar: false, ice: false, size_s: -3000, size_l: 5000 }

export const hasOptions = (m) => { const o = m.options; return o.temp !== 'none' || o.size || o.sugar || o.ice }
export const sizeAdd = (m, size) => !m.options.size ? 0 : size === 'S' ? m.options.size_s : size === 'L' ? m.options.size_l : 0
/** Harga sesuai ukuran dan suhu. price_hot kosong = harga panas sama dengan harga utama. */
export const priceFor = (m, size, mood) => Math.max(0, (mood === 'hot' ? m.options.price_hot ?? m.price : m.price) + sizeAdd(m, size))
export const mult = (m, size) => (m.options.size ? SZM[size] || 1 : 1)

/** Menu panas & dingin punya dua resep: recipe (dingin) dan recipe_hot. Menu lain hanya recipe. */
export const recipeFor = (m, mood) => (mood === 'hot' && m.recipe_hot?.length ? m.recipe_hot : m.recipe)

/** Bahan yang sedang "dipesan" di tagihan (belum dipotong). */
export function reserved(bill, menuById) {
  const R = {}
  for (const l of bill) {
    const m = menuById[l.menu_id]
    if (!m) continue
    for (const r of recipeFor(m, l.mood)) R[r.ingredient_id] = (R[r.ingredient_id] || 0) + l.qty * r.qty * mult(m, l.size)
  }
  return R
}

/** Porsi yang masih bisa dibuat untuk ukuran dan suhu tertentu, setelah dikurangi isi tagihan. */
export function canMake(m, size, mood, ingById, R = {}) {
  if (!m || !m.recipe.length) return 0
  let n = Infinity
  for (const r of recipeFor(m, mood)) {
    const b = ingById[r.ingredient_id]
    if (!b) return 0
    n = Math.min(n, Math.floor((b.stock - (R[r.ingredient_id] || 0)) / (r.qty * mult(m, size)) + 1e-9))
  }
  return Math.max(0, n === Infinity ? 0 : n)
}

export const menuLevel = (m, n = m.portions) => (n <= 0 ? 'out' : n <= m.min_portions ? 'low' : 'ok')

export const optionsLabel = (o = {}) => [
  o.mood ? (o.mood === 'hot' ? 'Panas' : 'Dingin') : '',
  o.size || '',
  o.sugar != null ? `Gula ${o.sugar}%` : '',
  o.ice != null ? `Es ${o.ice}%` : '',
].filter(Boolean).join(' · ')

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const fmtDate = (iso, opts) => new Date(iso).toLocaleString('id-ID', opts || { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
