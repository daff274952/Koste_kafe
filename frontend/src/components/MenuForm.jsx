import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { defaultOptions, rp, TYPES } from '../lib/calc.js'
import Art from './Art.jsx'
import { IcFire, IcSnow } from './Icons.jsx'
import Modal from './Modal.jsx'

const emptyRow = (ingredients) => (ingredients.length ? [{ ingredient_id: ingredients[0].id, qty: '' }] : [])
const copy = (list) => list.map((r) => ({ ...r }))

/** Daftar bahan satu resep yang bisa diubah. */
function RecipeRows({ list, onChange, onEmpty, label }) {
  const { ingredients, ingById } = useApp()
  const setR = (i, k, v) => onChange(list.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  return (
    <>
      {list.map((r, i) => (
        <div className="rr" key={i}>
          <select aria-label={'Bahan' + label} value={r.ingredient_id} onChange={(e) => setR(i, 'ingredient_id', +e.target.value)}>
            {ingredients.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <input type="number" min="0" step="any" inputMode="decimal" placeholder="jumlah" aria-label={'Jumlah per porsi' + label} value={r.qty} onChange={(e) => setR(i, 'qty', e.target.value)} />
          <span>{ingById[r.ingredient_id]?.unit}</span>
          <button type="button" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label={'Hapus bahan' + label}>×</button>
        </div>
      ))}
      <button type="button" className="rb" onClick={() => (ingredients.length ? onChange([...list, ...emptyRow(ingredients)]) : onEmpty())}>+ Tambah bahan</button>
    </>
  )
}

export default function MenuForm({ id, onClose }) {
  const { isSuper, categories, menuById, ingredients, ingById, loadMenus, toast } = useApp()
  const m = id ? menuById[id] : null
  const [f, setF] = useState(() => m ? {
    name: m.name, category_id: m.category_id, price: m.price, description: m.description || '', art_type: m.art_type, color: m.color,
    options: { ...m.options }, 
    // Resep dingin dan panas disimpan terpisah; yang dipakai tergantung pilihan suhu.
    cold: m.options.temp === 'hot' ? [] : copy(m.recipe),
    hot: m.options.temp === 'hot' || (m.options.temp === 'both' && !m.recipe_hot.length) ? copy(m.recipe) : copy(m.recipe_hot),
    min_portions: m.min_portions, is_active: m.is_active,
  } : {
    name: '', category_id: categories[0]?.id ?? '', price: '', description: '', art_type: categories[0]?.art_type || 'cup', color: categories[0]?.color || '#c98a4b',
    options: defaultOptions(categories[0]?.art_type || 'cup'), cold: emptyRow(ingredients), hot: emptyRow(ingredients), min_portions: 5, is_active: true,
  })
  const [file, setFile] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)

  const fileUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => fileUrl && URL.revokeObjectURL(fileUrl), [fileUrl])
  const photo = fileUrl || (!removePhoto && m?.image_url) || null

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const setO = (k, v) => setF((x) => ({ ...x, options: { ...x.options, [k]: v } }))
  // Resep yang baru dipakai dan masih kosong diawali dengan salinan resep suhu lainnya.
  const setTemp = (t) => setF((x) => ({
    ...x,
    // Menjadi "hanya panas": harga panas menjadi satu-satunya harga.
    ...(t === 'hot' && x.options.temp === 'both' && +x.options.price_hot > 0 ? { price: x.options.price_hot } : {}),
    options: { ...x.options, temp: t, ...(t === 'both' ? {} : { price_hot: '' }), ...(t === 'hot' ? { ice: false } : {}) },
    cold: t !== 'hot' && !x.cold.length ? copy(x.hot) : x.cold,
    hot: (t === 'hot' || t === 'both') && !x.hot.length ? copy(x.cold) : x.hot,
  }))

  // Menu baru mengikuti gambar dan warna kategorinya.
  const onCat = (id) => {
    const c = categories.find((x) => x.id === id)
    setF((x) => (m || !c ? { ...x, category_id: id } : { ...x, category_id: id, art_type: c.art_type, color: c.color, options: defaultOptions(c.art_type) }))
  }
  const onType = (t) => setF((x) => (m ? { ...x, art_type: t } : { ...x, art_type: t, options: defaultOptions(t) }))

  const both = f.options.temp === 'both'
  const main = f.options.temp === 'hot' ? 'hot' : 'cold'
  const validRows = (list) => list.filter((r) => ingById[r.ingredient_id] && +r.qty > 0)
  const info = (key) => {
    const price = both && key === 'hot' && +f.options.price_hot > 0 ? +f.options.price_hot : +f.price
    const rows = validRows(f[key])
    if (!rows.length) return 'isi resep untuk menghitung stok'
    const portions = Math.max(0, Math.min(...rows.map((r) => Math.floor(ingById[r.ingredient_id].stock / +r.qty + 1e-9))))
    if (!isSuper) return `bisa dibuat ${portions} porsi`
    const hpp = rows.reduce((s, r) => s + +r.qty * (ingById[r.ingredient_id].unit_cost || 0), 0)
    const missing = rows.some((r) => !ingById[r.ingredient_id].unit_cost)
    return `bisa dibuat ${portions} porsi · HPP ${rp(hpp)}${price > 0 ? ` · margin ${Math.round((1 - hpp / price) * 100)}%` : ''}${missing ? ' (ada bahan tanpa harga beli)' : ''}`
  }
  const O = f.options
  const optText = [O.temp === 'both' ? 'panas/dingin' : O.temp === 'hot' ? 'panas' : O.temp === 'cold' ? 'dingin' : '', O.size && 'ukuran', O.sugar && 'gula', O.ice && O.temp !== 'hot' && 'es'].filter(Boolean).join(', ')

  const noIngredients = () => setErr('Belum ada bahan. Tambahkan dulu di Stok → Stok Bahan.')

  const pickFile = (e) => {
    const fl = e.target.files?.[0]; e.target.value = ''
    if (!fl) return
    if (!/^image\/(jpeg|png|webp)$/.test(fl.type)) return toast('Pilih foto JPG, PNG, atau WebP')
    if (fl.size > 4 * 1024 * 1024) return toast('Ukuran foto maksimal 4 MB')
    setFile(fl); setRemovePhoto(false)
  }

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (!validRows(f[main]).length) return setErr(`Isi minimal 1 bahan beserta jumlahnya pada ${both ? 'resep dingin' : 'resep'}.`)
    if (both && !validRows(f.hot).length) return setErr('Isi minimal 1 bahan beserta jumlahnya pada resep panas.')
    setBusy(true)
    try {
      const { cold, hot, ...rest } = f
      const toRecipe = (list) => validRows(list).map((r) => ({ ingredient_id: +r.ingredient_id, qty: +r.qty }))
      const body = { ...rest, price: Math.round(+f.price), min_portions: Math.round(+f.min_portions || 0), recipe: toRecipe(main === 'hot' ? hot : cold), ...(both ? { recipe_hot: toRecipe(hot) } : {}),
        options: { ...O, size_s: Math.round(+O.size_s || 0), size_l: Math.round(+O.size_l || 0), price_hot: both && +O.price_hot > 0 ? Math.round(+O.price_hot) : null, ice: O.ice && O.temp !== 'hot' } }
      const saved = await api(m ? `/menus/${m.id}` : '/menus', { method: m ? 'PUT' : 'POST', body })
      if (file) {
        const fd = new FormData(); fd.append('image', file)
        await api(`/menus/${saved.id}/image`, { method: 'POST', body: fd })
      } else if (removePhoto && m?.image_url) {
        await api(`/menus/${saved.id}/image`, { method: 'DELETE' })
      }
      await loadMenus()
      toast(m ? 'Menu diperbarui' : 'Menu ditambahkan')
      onClose()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  const del = async () => {
    if (!armed) return setArmed(true)
    try { await api(`/menus/${m.id}`, { method: 'DELETE' }); await loadMenus(); toast(m.name + ' dihapus'); onClose() } catch (ex) { setErr(ex.message) }
  }

  return (
    <Modal title={m ? 'Ubah Menu' : 'Tambah Menu'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="prev w">
          <span className="fph"><Art menu={{ art_type: f.art_type, color: f.color }} src={photo} /></span>
          <div style={{ flex: 1 }}>
            <b>{f.name.trim() || 'Menu baru'}</b>
            <div className="mut" style={{ fontSize: 12 }}>
              {both ? <>Dingin {rp(+f.price || 0)}: {info('cold')}<br />Panas {rp(+O.price_hot || +f.price || 0)}: {info('hot')}<br /></> : <>{rp(+f.price || 0)} · {info(main)}</>}
              {optText && `${both ? 'Pilihan' : ' · pilihan'}: ${optText}`}
            </div>
            <div className="fpa">
              <label className="rb fpl"><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickFile} /><span>{photo ? 'Ganti foto' : 'Pilih foto'}</span></label>
              {photo && <button type="button" className="rb" onClick={() => { setFile(null); setRemovePhoto(true) }}>Hapus foto</button>}
            </div>
          </div>
        </div>
        <label className="w">Nama menu<input value={f.name} onChange={(e) => set('name', e.target.value)} required maxLength={60} placeholder="mis. Es Kopi Pandan" /></label>
        <label>Kategori<select value={f.category_id} onChange={(e) => onCat(+e.target.value)} required>{!categories.length && <option value="">Belum ada kategori</option>}{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>{both ? 'Harga dingin (Rp)' : 'Harga (Rp)'}<input type="number" min="0" step="100" inputMode="numeric" value={f.price} onChange={(e) => set('price', e.target.value)} required /></label>
        {both && <label className="w">Harga panas (Rp)<input type="number" min="0" step="100" inputMode="numeric" value={O.price_hot ?? ''} onChange={(e) => setO('price_hot', e.target.value)} placeholder="kosong = sama dengan harga dingin" /></label>}
        <label className="w">Deskripsi<textarea value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={120} placeholder="Bahan atau ciri khas menu" /></label>
        <label>Ilustrasi (bila tanpa foto)<select value={f.art_type} onChange={(e) => onType(e.target.value)}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Warna<input type="color" value={f.color} onChange={(e) => set('color', e.target.value)} /></label>

        <div className="w rs og">
          <b>Pilihan untuk pembeli</b>
          <span className="mut" style={{ fontSize: 11.5 }}>Atur pilihan yang muncul di kartu menu saat memesan.</span>
          <label style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>Suhu
            <select style={{ width: '58%' }} value={O.temp} onChange={(e) => setTemp(e.target.value)}>
              <option value="both">Panas &amp; dingin</option><option value="hot">Hanya panas</option><option value="cold">Hanya dingin</option><option value="none">Tidak ada</option>
            </select>
          </label>
          <label className="ck"><input type="checkbox" checked={O.size} onChange={(e) => setO('size', e.target.checked)} /> Ukuran S / M / L</label>
          {O.size && (
            <div className="oz">
              <label>Selisih harga S (Rp)<input type="number" step="500" inputMode="numeric" value={O.size_s} onChange={(e) => setO('size_s', e.target.value)} /></label>
              <label>Selisih harga L (Rp)<input type="number" step="500" inputMode="numeric" value={O.size_l} onChange={(e) => setO('size_l', e.target.value)} /></label>
            </div>
          )}
          <label className="ck"><input type="checkbox" checked={O.sugar} onChange={(e) => setO('sugar', e.target.checked)} /> Kadar gula (30 / 50 / 70%)</label>
          <label className="ck"><input type="checkbox" checked={O.ice && O.temp !== 'hot'} disabled={O.temp === 'hot'} onChange={(e) => setO('ice', e.target.checked)} /> Kadar es (30 / 50 / 70%), khusus minuman dingin</label>
        </div>

        <div className="w rs">
          <b>Resep per porsi</b>
          <span className="mut" style={{ fontSize: 11.5, display: 'block', marginBottom: 8 }}>Bahan per 1 porsi (ukuran M). Stok menu dihitung dari bahan ini dan bahan dipotong otomatis saat struk dicetak. Bila ada pilihan ukuran, S memakai 75% bahan dan L 125%.</span>
          {both && (
            <>
              <div className="rh2"><b><IcSnow /> Resep dingin</b></div>
              <RecipeRows list={f.cold} label=" (dingin)" onChange={(v) => set('cold', v)} onEmpty={noIngredients} />
              <div className="rh2"><b><IcFire /> Resep panas</b><button type="button" className="rb" onClick={() => set('hot', copy(f.cold))}>Salin dari resep dingin</button></div>
              <RecipeRows list={f.hot} label=" (panas)" onChange={(v) => set('hot', v)} onEmpty={noIngredients} />
            </>
          )}
          {!both && <RecipeRows key={main} list={f[main]} label="" onChange={(v) => set(main, v)} onEmpty={noIngredients} />}
        </div>
        <label>Batas menipis (porsi)<input type="number" min="0" step="1" inputMode="numeric" value={f.min_portions} onChange={(e) => set('min_portions', e.target.value)} /></label>
        <label className="ck" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'end', minHeight: 44 }}><input type="checkbox" style={{ width: 22, height: 22 }} checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Dijual (aktif)</label>
        {err && <p className="err">{err}</p>}
        <div className="fa">
          {m && <button type="button" className="d" onClick={del}>{armed ? 'Yakin hapus?' : 'Hapus'}</button>}
          <button type="submit" className="p" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Menu'}</button>
        </div>
      </form>
    </Modal>
  )
}

