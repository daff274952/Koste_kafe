import { useRef, useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { canMake, fq, LV, menuLevel, recipeFor, rp, rpc, UNITS } from '../lib/calc.js'
import Art from '../components/Art.jsx'
import { IcPen } from '../components/Icons.jsx'

/** Isi resep dengan stok tiap bahan; bahan yang paling membatasi ditebalkan. */
function RecipeInfo({ recipe, label, ingById }) {
  const lim = recipe.reduce((best, r) => {
    const b = ingById[r.ingredient_id]; if (!b) return best
    const n = Math.floor(b.stock / r.qty + 1e-9)
    return !best || n < best.n ? { b, n } : best
  }, null)
  return (
    <>
      <span className="rinfo">{label && <strong>{label}: </strong>}{recipe.map((r, i) => {
        const b = ingById[r.ingredient_id]; if (!b) return null
        return <span key={b.id} style={lim?.b.id === b.id ? { color: '#d9761f', fontWeight: 600 } : undefined}>{i ? ' · ' : ''}{b.name} {fq(r.qty)}{b.unit} (stok {fq(b.stock)})</span>
      })}</span>
      {lim && <span className="rinfo">Dibatasi oleh: {lim.b.name}</span>}
    </>
  )
}

/** Isian "tambah stok" untuk admin: hanya bisa menambah, tidak bisa mengurangi atau menetapkan. */
function AddStock({ b, onAdd }) {
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    if (await onAdd(+v)) setV('')
    setBusy(false)
  }
  return (
    <form className="as" onSubmit={submit}>
      <input type="number" min="0.01" step="any" inputMode="decimal" required value={v} onChange={(e) => setV(e.target.value)} placeholder={'Jumlah ' + b.unit} aria-label={`Tambah stok ${b.name} (${b.unit})`} />
      <button disabled={busy}>+ Tambah</button>
    </form>
  )
}

export default function StockView() {
  const { menus, ingredients, ingById, isSuper, isAdmin, openForm, setIngredients, loadMenus, toast } = useApp()
  const [tab, setTab] = useState('menu')
  const [q, setQ] = useState('')
  const [f, setF] = useState('all')
  const pend = useRef({})

  const isB = tab === 'bahan'
  const lvlOf = isB ? (b) => b.level : (m) => (m.recipe.length ? menuLevel(m) : 'out')
  const arr = isB ? ingredients : menus
  const s = q.trim().toLowerCase()
  const list = arr.filter((x) => (f === 'all' || lvlOf(x) === f) && (!s || x.name.toLowerCase().includes(s)))

  // Restok cepat: ubah tampilan dulu, kirim ke server setelah jeda (gabungkan klik beruntun).
  const bump = (b, dir) => {
    const step = b.unit === 'pcs' ? 1 : 100
    const next = Math.max(0, b.stock + dir * step)
    setIngredients((all) => all.map((x) => (x.id === b.id ? { ...x, stock: next, level: next <= 0 ? 'out' : next <= x.min_stock ? 'low' : 'ok' } : x)))
    const p = pend.current[b.id] || (pend.current[b.id] = { change: 0 })
    p.change += next - b.stock
    clearTimeout(p.t)
    p.t = setTimeout(() => send(b.id), 600)
  }
  const send = async (id, body) => {
    const p = pend.current[id]
    const payload = body || { change: p?.change || 0 }
    delete pend.current[id]
    if (!body && !payload.change) return
    try {
      const fresh = await api(`/ingredients/${id}/adjust`, { method: 'POST', body: { ...payload, note: 'Restok dari halaman Stok' } })
      setIngredients((all) => all.map((x) => (x.id === id ? fresh : x)))
      loadMenus()
      if (body?.change) toast(`Stok ${fresh.name} ditambah ${fq(body.change)} ${fresh.unit}`)
      return true
    } catch (e) { toast(e.message) }
  }

  const lowN = arr.filter((x) => lvlOf(x) === 'low').length
  const outN = arr.filter((x) => lvlOf(x) === 'out').length

  return (
    <section>
      <div className="top"><h1>Stok</h1>
        <div className="tr">
          <label className="search"><input type="search" placeholder="Cari..." aria-label="Cari stok" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {(isB ? isSuper : isAdmin) && <button className="addm" onClick={() => openForm(isB ? 'ing' : 'menu')}>{isB ? '+ Tambah Bahan' : '+ Tambah Menu'}</button>}
        </div>
      </div>
      <div className="stab" role="tablist">
        <button aria-pressed={tab === 'menu'} onClick={() => { setTab('menu'); setF('all') }}>Stok Menu</button>
        <button aria-pressed={tab === 'bahan'} onClick={() => { setTab('bahan'); setF('all') }}>Stok Bahan</button>
      </div>
      {!isAdmin && <p className="ro">Hanya admin yang bisa mengubah stok.</p>}
      <div className="stats">
        <div className="st"><small>Jumlah {isB ? 'bahan' : 'menu'}</small><div>{arr.length}</div></div>
        <div className="st warn"><small>Menipis</small><div>{lowN}</div></div>
        <div className="st bad"><small>Habis</small><div>{outN}</div></div>
      </div>
      <div className="fl">
        {[['all', 'Semua'], ['low', 'Menipis'], ['out', 'Habis']].map(([k, l]) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}
      </div>
      <div className="sl">
        {!list.length && <div className="eb">{arr.length ? 'Tidak ada yang cocok di filter ini.' : isB ? 'Belum ada bahan.' : 'Belum ada menu.'}</div>}
        {isB ? list.map((b) => (
          <div className="sr" key={b.id}>
            <div className="pic" style={{ fontWeight: 600, color: 'var(--br)' }}>{UNITS[b.unit]}</div>
            <div>
              <b>{b.name}<span className={'sb ' + b.level}>{LV[b.level]}</span></b>
              <small>batas {fq(b.min_stock)} {b.unit} · dipakai di {b.used_in ?? 0} menu{isSuper && <> · {b.unit_cost ? rpc(b.unit_cost) + '/' + b.unit : <span style={{ color: '#d9761f' }}>harga beli belum diisi</span>}</>}</small>
            </div>
            {isSuper ? (
              <div className="sq">
                <button onClick={() => bump(b, -1)} aria-label="Kurangi stok">−</button>
                <input type="number" min="0" step="any" key={b.stock} defaultValue={b.stock} aria-label={'Stok ' + b.name}
                  onBlur={(e) => { const v = +e.target.value; if (e.target.value !== '' && v !== b.stock) send(b.id, { stock: Math.max(0, v) }) }}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
                <button onClick={() => bump(b, 1)} aria-label="Tambah stok">+</button>
              </div>
            ) : <div className="pp"><b>{fq(b.stock)}</b><small className="mut">{b.unit}</small></div>}
            {isAdmin && !isSuper && <AddStock b={b} onAdd={(change) => send(b.id, { change })} />}
            {isSuper && <button className="ed" onClick={() => openForm('ing', b.id)} aria-label={'Ubah ' + b.name}><IcPen /></button>}
          </div>
        )) : list.map((m) => {
          // Menu panas & dingin: porsi dan bahan pembatas ditampilkan per suhu.
          const variants = m.recipe_hot?.length ? [['cold', 'Dingin'], ['hot', 'Panas']] : [[null, '']]
          const l = lvlOf(m)
          return (
            <div className="sr" key={m.id}>
              <div className="pic"><Art menu={m} /></div>
              <div>
                <b>{m.name}<span className={'sb ' + l}>{m.recipe.length ? LV[l] : 'Tanpa resep'}</span></b>
                <small>{m.category_name} · {m.options.price_hot != null ? `dingin ${rp(m.price)}, panas ${rp(m.options.price_hot)}` : rp(m.price)} · batas {m.min_portions} porsi</small>
                {m.recipe.length ? (
                  variants.map(([mood, label]) => <RecipeInfo key={label} recipe={recipeFor(m, mood)} label={label} ingById={ingById} />)
                ) : <span className="rinfo" style={{ color: '#d23b3b' }}>Belum ada resep, menu belum bisa dijual.</span>}
              </div>
              <div className="pp">{variants.map(([mood, label]) => <div key={label}><b>{canMake(m, 'M', mood, ingById)}</b><small className="mut">{label ? 'porsi ' + label.toLowerCase() : 'porsi bisa dibuat'}</small></div>)}</div>
              {isAdmin && <button className="ed" onClick={() => openForm('menu', m.id)} aria-label={'Ubah ' + m.name}><IcPen /></button>}
            </div>
          )
        })}
      </div>
      <p className="note">{isB ? 'Stok bahan berkurang otomatis sesuai resep setiap struk dicetak. Semua perubahan tercatat di riwayat stok' + (isSuper ? ' (buka pensil).' : '.') : 'Stok menu dihitung otomatis dari stok bahan dan resepnya (porsi ukuran M). Untuk menambah stok menu, restok bahannya.'}</p>
    </section>
  )
}
