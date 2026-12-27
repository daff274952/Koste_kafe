import { useState } from 'react'
import { useApp } from '../store.js'
import { canMake, hasOptions, menuLevel, priceFor, rp } from '../lib/calc.js'
import Art from './Art.jsx'
import { IcFire, IcPen, IcSnow } from './Icons.jsx'

function Chip({ on, onClick, disabled, cls = '', children, label }) {
  return <button className={'ch ' + cls} aria-pressed={on} disabled={disabled} onClick={onClick} aria-label={label}>{children}</button>
}

export default function MenuCard({ menu: m }) {
  const { addToBill, ingById, R, isAdmin, openForm } = useApp()
  const P = m.options
  const [o, setO] = useState(() => ({
    mood: P.temp === 'hot' || (P.temp === 'both' && m.art_type === 'cup') ? 'hot' : 'cold',
    size: 'M', sugar: 50, ice: 50,
  }))
  const mood = P.temp === 'hot' ? 'hot' : P.temp === 'cold' ? 'cold' : o.mood
  const hot = P.temp !== 'none' && mood === 'hot'
  const portions = canMake(m, 'M', mood, ingById) // sesuai suhu yang dipilih
  const lvl = menuLevel(m, portions)
  const noRecipe = !m.recipe.length
  const avail = canMake(m, o.size, mood, ingById, R)
  const set = (k, v) => setO((x) => ({ ...x, [k]: v }))

  const add = () => {
    const opts = {}
    if (P.temp !== 'none') opts.mood = mood
    if (P.size) opts.size = o.size
    if (P.sugar) opts.sugar = o.sugar
    if (P.ice && !hot) opts.ice = o.ice
    addToBill(m, opts)
  }

  return (
    <article className="card">
      {isAdmin && <button className="ed" onClick={() => openForm('menu', m.id)} aria-label={'Ubah ' + m.name}><IcPen /></button>}
      <div className="ph">
        <div className="pic"><Art menu={m} /></div>
        <div>
          <h3>{m.name}{!m.is_active && <span className="sb out">Nonaktif</span>}</h3>
          <p>{m.description}</p>
          <div className="pr rp">{rp(priceFor(m, o.size, mood))}
            <span className={'sb ' + (noRecipe ? 'out' : lvl)}>{noRecipe ? 'Belum ada resep' : lvl === 'out' ? 'Habis' : 'Sisa ' + portions}</span>
          </div>
        </div>
      </div>
      {hasOptions(m) ? (
        <div className="opts">
          {P.temp !== 'none' && (
            <div><b>Suhu</b><div className="chips">
              {P.temp !== 'cold' && <Chip on={mood === 'hot'} onClick={() => set('mood', 'hot')} label="Panas"><IcFire /></Chip>}
              {P.temp !== 'hot' && <Chip on={mood === 'cold'} onClick={() => set('mood', 'cold')} label="Dingin"><IcSnow /></Chip>}
            </div></div>
          )}
          {P.size && <div><b>Ukuran</b><div className="chips">{['S', 'M', 'L'].map((s) => <Chip key={s} on={o.size === s} onClick={() => set('size', s)}>{s}</Chip>)}</div></div>}
          {P.sugar && <div><b>Gula</b><div className="chips">{[30, 50, 70].map((s) => <Chip key={s} cls="pct" on={o.sugar === s} onClick={() => set('sugar', s)}>{s}%</Chip>)}</div></div>}
          {P.ice && <div><b>Es</b><div className="chips">{[30, 50, 70].map((s) => <Chip key={s} cls="pct" on={o.ice === s} disabled={hot} onClick={() => set('ice', s)}>{s}%</Chip>)}</div></div>}
        </div>
      ) : <div style={{ height: 14 }} />}
      <button className="add" disabled={avail <= 0 || !m.is_active} onClick={add}>
        {!m.is_active ? 'Nonaktif' : noRecipe ? 'Atur resep dulu' : lvl === 'out' ? 'Bahan habis' : avail <= 0 ? 'Bahan tidak cukup' : 'Tambah ke Tagihan'}
      </button>
    </article>
  )
}
