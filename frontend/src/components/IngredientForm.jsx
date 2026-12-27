import { useEffect, useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { fmtDate, fq, rpc, UNITS } from '../lib/calc.js'
import Modal from './Modal.jsx'

const TYPE = { sale: 'Terjual', restock: 'Restok', adjust: 'Koreksi', cancel: 'Dikembalikan' }

export default function IngredientForm({ id, onClose }) {
  const { ingById, menus, loadIngredients, loadMenus, toast } = useApp()
  const b = id ? ingById[id] : null
  const [f, setF] = useState(() => ({
    name: b?.name || '', unit: b?.unit || 'g', stock: b?.stock ?? '', min_stock: b?.min_stock ?? '',
    purchase_price: b?.purchase_price || '', purchase_qty: b?.purchase_qty || '',
  }))
  const [moves, setMoves] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)
  useEffect(() => { if (id) api(`/ingredients/${id}/movements`).then(setMoves).catch(() => setMoves([])) }, [id])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const used = b ? menus.filter((m) => [...m.recipe, ...(m.recipe_hot || [])].some((r) => r.ingredient_id === b.id)).map((m) => m.name) : []
  const cost = +f.purchase_price > 0 && +f.purchase_qty > 0 ? +f.purchase_price / +f.purchase_qty : 0

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const body = { ...f, stock: +f.stock || 0, min_stock: +f.min_stock || 0, purchase_price: +f.purchase_price || 0, purchase_qty: +f.purchase_qty || 0 }
      await api(b ? `/ingredients/${b.id}` : '/ingredients', { method: b ? 'PUT' : 'POST', body })
      await Promise.all([loadIngredients(), loadMenus()])
      toast(b ? 'Bahan diperbarui' : 'Bahan ditambahkan'); onClose()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const del = async () => {
    if (used.length) return setErr('Masih dipakai di resep ' + used.join(', ') + '. Hapus dari resep dulu.')
    if (!armed) return setArmed(true)
    try { await api(`/ingredients/${b.id}`, { method: 'DELETE' }); await loadIngredients(); toast(b.name + ' dihapus'); onClose() } catch (ex) { setErr(ex.message) }
  }

  return (
    <Modal title={b ? 'Ubah Bahan' : 'Tambah Bahan'} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="w">Nama bahan<input value={f.name} onChange={set('name')} required maxLength={40} placeholder="mis. Susu segar" /></label>
        <label>Satuan<select value={f.unit} onChange={set('unit')}><option value="g">gram (g)</option><option value="ml">mililiter (ml)</option><option value="pcs">buah (pcs)</option></select></label>
        <label>Stok<input type="number" min="0" step="any" inputMode="decimal" value={f.stock} onChange={set('stock')} required /></label>
        <label className="w">Batas menipis<input type="number" min="0" step="any" inputMode="decimal" value={f.min_stock} onChange={set('min_stock')} /></label>
        <label>Harga beli (Rp)<input type="number" min="0" step="500" inputMode="numeric" value={f.purchase_price} onChange={set('purchase_price')} placeholder="mis. 250000" /></label>
        <label>Untuk jumlah ({UNITS[f.unit]})<input type="number" min="0" step="any" inputMode="decimal" value={f.purchase_qty} onChange={set('purchase_qty')} placeholder="mis. 1000" /></label>
        <p className="mut w" style={{ fontSize: 12, margin: 0 }}>{cost ? `Harga pokok: ${rpc(cost)} per ${UNITS[f.unit]}. Dipakai untuk menghitung HPP menu.` : 'Isi harga beli dan jumlahnya (mis. Rp250.000 untuk 1000 g) agar HPP bisa dihitung.'}</p>
        {used.length > 0 && <p className="mut w" style={{ fontSize: 12, margin: 0 }}>Dipakai di: {used.join(', ')}</p>}
        {b && (
          <div className="w">
            <b style={{ fontSize: 12.5 }}>Riwayat stok</b>
            <div className="mv">
              {moves === null ? <div>Memuat…</div> : !moves.length ? <div>Belum ada catatan.</div> : moves.map((mv) => (
                <div key={mv.id}><span>{fmtDate(mv.created_at)} · {TYPE[mv.type] || mv.type}{mv.note ? ' · ' + mv.note : ''}{mv.user ? ' · ' + mv.user : ''}</span>
                  <b style={{ color: mv.change < 0 ? '#d23b3b' : 'var(--ok)', whiteSpace: 'nowrap' }}>{mv.change > 0 ? '+' : ''}{fq(mv.change)} → {fq(mv.stock_after)}</b></div>
              ))}
            </div>
          </div>
        )}
        {err && <p className="err">{err}</p>}
        <div className="fa">
          {b && <button type="button" className="d" onClick={del}>{armed ? 'Yakin hapus?' : 'Hapus'}</button>}
          <button type="submit" className="p" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Bahan'}</button>
        </div>
      </form>
    </Modal>
  )
}
