import { useState } from 'react'
import { useApp } from '../store.js'
import { canMake, METHODS, optionsLabel, priceFor, ROLES, rp } from '../lib/calc.js'
import Art from './Art.jsx'
import { IcBell, IcCard, IcCash, IcQr } from './Icons.jsx'

const MI = { Tunai: IcCash, 'Kartu Debit': IcCard, 'E-Wallet': IcQr }

export default function BillPanel({ open, onClose }) {
  const a = useApp()
  const { bill, menuById, ingById, R, promos, promoId, setPromoId, settings, method, setMethod, cash, setCash, customer, setCustomer, updateLine, clearBill, ingredients, user } = a
  const [noteOpen, setNoteOpen] = useState(null)
  const [pop, setPop] = useState(false)
  const [busy, setBusy] = useState(false)

  const lines = bill.map((l) => ({ ...l, price: menuById[l.menu_id] ? priceFor(menuById[l.menu_id], l.size, l.mood) : 0 }))
  const sub = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const promo = promos.find((p) => p.id === promoId)
  let disc = 0
  if (promo && promo.is_active && sub >= promo.min_order) {
    disc = promo.type === 'percent' ? sub * promo.value / 100 : promo.value
    if (promo.type === 'percent' && promo.max_discount > 0) disc = Math.min(disc, promo.max_discount)
    disc = Math.round(Math.min(disc, sub))
  }
  const taxRate = +settings.tax_rate || 0
  const tax = Math.round((sub - disc) * taxRate / 100)
  const total = sub - disc + tax
  const isCash = method === 'Tunai'
  const c = +cash || 0
  const quick = [total, 50000, 100000, 200000].filter((v, i, arr) => v > 0 && (i === 0 || v > total) && arr.indexOf(v) === i)
  const low = ingredients.filter((b) => b.level !== 'ok')
  const initials = user.name.split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase()

  const go = async () => {
    setBusy(true)
    try { await a.checkout() } catch (e) { a.toast(e.message) } finally { setBusy(false) }
  }

  return (
    <aside className={'bill' + (open ? ' open' : '')} aria-label="Tagihan">
      <div className="who">
        <div className="av">{initials}</div>
        <div><small>{user.role === 'kasir' ? 'Saya Kasir' : ROLES[user.role]}</small><b>{user.name}</b></div>
        <button className="bell" onClick={() => setPop(!pop)} aria-label="Notifikasi"><IcBell />{low.length > 0 && <i />}</button>
        <button className="x" onClick={onClose} aria-label="Tutup tagihan">×</button>
        {pop && <div className="pop">{low.length ? 'Perlu restok: ' + low.map((b) => b.name).join(', ') + '.' : 'Semua stok bahan aman.'}</div>}
      </div>
      <div className="bx">
        <h2>Tagihan <button onClick={clearBill}>Kosongkan</button></h2>
        <input className="psel cust" value={customer} maxLength={60} placeholder="Nama pelanggan (opsional)" aria-label="Nama pelanggan"
          autoComplete="off" onChange={(e) => setCustomer(e.target.value)} />
        {lines.length === 0 && <div className="eb">Belum ada pesanan.<br />Pilih menu untuk mulai.</div>}
        {lines.map((l, i) => {
          const m = menuById[l.menu_id]
          const canInc = canMake(m, l.size, l.mood, ingById, R) > 0
          return (
            <div className="li" key={i}>
              <div className="pic"><Art menu={m} /></div>
              <div>
                <b>{l.name}</b><small>{optionsLabel(l)}</small>
                <div className="qr">
                  <button className="qb" onClick={() => updateLine(i, { qty: l.qty - 1 })} aria-label="Kurangi">−</button>
                  <span>{l.qty}</span>
                  <button className="qb" disabled={!canInc} style={canInc ? undefined : { opacity: 0.35 }} onClick={() => updateLine(i, { qty: l.qty + 1 })} aria-label="Tambah">+</button>
                  <button className="nt" onClick={() => setNoteOpen(noteOpen === i ? null : i)}>{l.note || 'Catatan ✎'}</button>
                </div>
                {noteOpen === i && (
                  <input className="ni" autoFocus value={l.note} maxLength={60} placeholder="mis. tanpa whipped cream"
                    onChange={(e) => updateLine(i, { note: e.target.value })}
                    onKeyDown={(e) => e.key === 'Enter' && setNoteOpen(null)} onBlur={() => setNoteOpen(null)} />
                )}
              </div>
              <span className="rp">{rp(l.price * l.qty)}</span>
            </div>
          )
        })}
      </div>
      <div className="tot">
        <select className="psel" value={promoId || ''} onChange={(e) => setPromoId(e.target.value ? +e.target.value : null)} aria-label="Promo">
          <option value="">Tanpa promo</option>
          {promos.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.code} — {p.description}</option>)}
        </select>
        <div className="row"><span>Subtotal</span><span className="rp">{rp(sub)}</span></div>
        {promo && (
          <div className="row disc"><span>Promo {promo.code}{disc === 0 && <small> (min. {rp(promo.min_order)})</small>}</span><span className="rp">−{rp(disc)}</span></div>
        )}
        <div className="row"><span>Pajak ({taxRate}%)</span><span className="rp">{rp(tax)}</span></div>
        <div className="row big"><span>Total</span><span className="rp">{rp(total)}</span></div>
      </div>
      <div className="pay">
        <h3>Metode Pembayaran</h3>
        <div className="pm">
          {METHODS.map((m) => { const Ic = MI[m]; return <button key={m} aria-pressed={method === m} onClick={() => setMethod(m)}><Ic />{m}</button> })}
        </div>
        {isCash && (
          <div className="cash">
            <input type="number" inputMode="numeric" placeholder="Uang diterima (Rp)" aria-label="Uang diterima" value={cash} onChange={(e) => setCash(e.target.value)} />
            <div className="qc">{quick.map((v, i) => <button key={v} onClick={() => setCash(String(v))}>{i === 0 ? 'Uang pas' : rp(v)}</button>)}</div>
            <div className="row"><span>Kembalian</span><b className="rp">{c >= total ? rp(c - total) : 'Kurang ' + rp(total - c)}</b></div>
          </div>
        )}
        <button className="go" disabled={busy || !lines.length || (isCash && c < total)} onClick={go}>{busy ? 'Memproses…' : 'Cetak Struk'}</button>
      </div>
    </aside>
  )
}
