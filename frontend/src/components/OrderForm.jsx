import { useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { fmtDate, METHODS, rp } from '../lib/calc.js'
import Modal from './Modal.jsx'

/** Ubah transaksi (semua peran) atau hapus (admin ke atas). Total dan stok dihitung ulang di server. */
export default function OrderForm({ order: o, onClose, onChanged }) {
  const { isAdmin, promos, loadMenus, loadIngredients, toast } = useApp()
  const [customer, setCustomer] = useState(o.customer_name || '')
  const [method, setMethod] = useState(o.payment_method)
  const [cash, setCash] = useState(o.cash_received ?? '')
  const [items, setItems] = useState(o.items)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)

  // Perkiraan total untuk ditampilkan; aturannya sama dengan order_discount() di backend.
  const sub = items.reduce((s, l) => s + l.unit_price * l.qty, 0)
  const discount = () => {
    if (sub === o.subtotal || !o.promo_code) return o.discount
    const p = promos.find((x) => x.code === o.promo_code)
    if (!p) return Math.round(o.discount * sub / o.subtotal) || 0
    if (sub < p.min_order) return 0
    let d = p.type === 'percent' ? sub * p.value / 100 : p.value
    if (p.type === 'percent' && p.max_discount > 0) d = Math.min(d, p.max_discount)
    return Math.round(Math.min(d, sub))
  }
  const disc = discount()
  const total = sub - disc + Math.round((sub - disc) * o.tax_rate / 100)
  const isCash = method === 'Tunai'

  const setLine = (id, patch) => { setErr(''); setItems((x) => x.map((l) => (l.id === id ? { ...l, ...patch } : l))) }
  const refreshStock = () => Promise.all([loadMenus(), loadIngredients()]).catch((e) => toast(e.message))

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      await api(`/orders/${o.id}`, {
        method: 'PUT',
        body: {
          customer_name: customer.trim() || null,
          payment_method: method,
          cash_received: isCash ? Math.round(+cash || 0) : null,
          items: items.map(({ id, qty, note }) => ({ id, qty, note })),
        },
      })
      toast(`Transaksi #${o.number} diperbarui`); onChanged(); onClose(); refreshStock()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const del = async () => {
    if (!armed) return setArmed(true)
    setErr(''); setBusy(true)
    try {
      await api(`/orders/${o.id}`, { method: 'DELETE' })
      toast(`Transaksi #${o.number} dihapus`); onChanged(); onClose(); refreshStock()
    } catch (ex) { setErr(ex.message); setArmed(false) } finally { setBusy(false) }
  }

  return (
    <Modal title={`Ubah Transaksi #${o.number}`} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="w mut" style={{ fontSize: 12.5 }}>{fmtDate(o.created_at)} · Kasir: {o.cashier_name}</div>
        <label className="w">Nama pelanggan<input value={customer} onChange={(e) => setCustomer(e.target.value)} maxLength={60} placeholder="opsional" autoComplete="off" /></label>
        <div className="w oi">
          {items.map((l) => (
            <div key={l.id}>
              <div className="oh">
                <span><b>{l.menu_name}</b><small>{[l.options_label, rp(l.unit_price)].filter(Boolean).join(' · ')}</small></span>
                {l.menu_id ? (
                  <span className="qr">
                    <button type="button" className="qb" disabled={l.qty <= 1} onClick={() => setLine(l.id, { qty: l.qty - 1 })} aria-label={`Kurangi ${l.menu_name}`}>−</button>
                    <span>{l.qty}</span>
                    <button type="button" className="qb" disabled={l.qty >= 999} onClick={() => setLine(l.id, { qty: l.qty + 1 })} aria-label={`Tambah ${l.menu_name}`}>+</button>
                    <button type="button" className="qb rm" disabled={items.length === 1} onClick={() => setItems(items.filter((x) => x.id !== l.id))} aria-label={`Hapus ${l.menu_name} dari transaksi`}>×</button>
                  </span>
                ) : <small>{l.qty}× · menu sudah dihapus</small>}
              </div>
              <input value={l.note || ''} maxLength={100} placeholder="Catatan" aria-label={`Catatan ${l.menu_name}`} onChange={(e) => setLine(l.id, { note: e.target.value })} />
            </div>
          ))}
        </div>
        <label>Metode pembayaran<select value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
        {isCash && <label>Uang diterima (Rp)<input type="number" min="0" inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value)} required /></label>}
        <div className="w">
          {o.promo_code && <div className="row disc"><span>Promo {o.promo_code}</span><span className="rp">−{rp(disc)}</span></div>}
          <div className="row big"><span>Total + pajak</span><span className="rp">{rp(total)}</span></div>
          {isCash && <div className="row"><span>Kembalian</span><span className="rp">{+cash >= total ? rp(cash - total) : 'Kurang ' + rp(total - cash)}</span></div>}
        </div>
        {armed && <p className="err w">Transaksi dihapus permanen dan stok bahannya dikembalikan. Tekan sekali lagi untuk menghapus.</p>}
        {err && <p className="err" role="alert">{err}</p>}
        <div className="fa">
          {isAdmin && <button type="button" className="d" disabled={busy} onClick={del}>{armed ? 'Yakin hapus?' : 'Hapus'}</button>}
          <button type="submit" className="p" disabled={busy}>{busy ? 'Memproses…' : 'Simpan Transaksi'}</button>
        </div>
      </form>
    </Modal>
  )
}
