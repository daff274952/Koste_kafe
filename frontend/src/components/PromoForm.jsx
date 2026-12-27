import { useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { rp } from '../lib/calc.js'
import Modal from './Modal.jsx'

export default function PromoForm({ id, onClose }) {
  const { promos, loadPromos, toast } = useApp()
  const p = id ? promos.find((x) => x.id === id) : null
  const [f, setF] = useState(() => ({
    code: p?.code || '', type: p?.type || 'percent', value: p?.value ?? '', max_discount: p?.max_discount || '', min_order: p?.min_order || '', is_active: p ? p.is_active : true,
  }))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const pct = f.type === 'percent'
  const desc = (pct ? `Diskon ${+f.value || 0}%${+f.max_discount ? `, maks. ${rp(f.max_discount)}` : ''}` : `Potongan ${rp(f.value)}`) + (+f.min_order ? ` untuk belanja min. ${rp(f.min_order)}` : ' untuk semua pesanan')

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      const body = { ...f, code: f.code.trim().toUpperCase().replace(/\s+/g, ''), value: +f.value, max_discount: Math.round(+f.max_discount || 0), min_order: Math.round(+f.min_order || 0) }
      await api(p ? `/promos/${p.id}` : '/promos', { method: p ? 'PUT' : 'POST', body })
      await loadPromos(); toast(p ? 'Promo diperbarui' : 'Promo ditambahkan'); onClose()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const del = async () => {
    if (!armed) return setArmed(true)
    try { await api(`/promos/${p.id}`, { method: 'DELETE' }); await loadPromos(); toast('Promo ' + p.code + ' dihapus'); onClose() } catch (ex) { setErr(ex.message) }
  }

  return (
    <Modal title={p ? 'Ubah Promo' : 'Tambah Promo'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="prev w" style={{ display: 'block' }}>
          <code style={{ font: '600 16px Poppins,sans-serif', color: 'var(--acc)' }}>{f.code.toUpperCase() || 'KODE'}</code>
          <div className="mut" style={{ fontSize: 12.5, marginTop: 4 }}>{desc}{f.is_active ? '' : ' · nonaktif'}</div>
        </div>
        <label className="w">Kode promo<input value={f.code} onChange={set('code')} required maxLength={16} placeholder="mis. HEMAT10" style={{ textTransform: 'uppercase' }} /></label>
        <label>Jenis<select value={f.type} onChange={set('type')}><option value="percent">Diskon persen (%)</option><option value="amount">Potongan rupiah</option></select></label>
        <label>{pct ? 'Besar diskon (%)' : 'Potongan (Rp)'}<input type="number" min="0" max={pct ? 100 : undefined} step={pct ? 1 : 500} inputMode="numeric" value={f.value} onChange={set('value')} required /></label>
        {pct && <label>Maks. potongan (Rp)<input type="number" min="0" step="1000" inputMode="numeric" value={f.max_discount} onChange={set('max_discount')} placeholder="kosong = tanpa batas" /></label>}
        <label>Min. belanja (Rp)<input type="number" min="0" step="1000" inputMode="numeric" value={f.min_order} onChange={set('min_order')} placeholder="0" /></label>
        <label className="w" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><input type="checkbox" style={{ width: 22, height: 22 }} checked={f.is_active} onChange={set('is_active')} /> Promo aktif</label>
        {err && <p className="err">{err}</p>}
        <div className="fa">
          {p && <button type="button" className="d" onClick={del}>{armed ? 'Yakin hapus?' : 'Hapus'}</button>}
          <button type="submit" className="p" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Promo'}</button>
        </div>
      </form>
    </Modal>
  )
}
