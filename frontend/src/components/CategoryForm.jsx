import { useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { TYPES } from '../lib/calc.js'
import { ArtSvg } from './Art.jsx'
import Modal from './Modal.jsx'

export default function CategoryForm({ id, onClose }) {
  const { categories, loadCategories, loadMenus, toast } = useApp()
  const c = id ? categories.find((x) => x.id === id) : null
  const [f, setF] = useState(() => ({ name: c?.name || '', art_type: c?.art_type || 'cup', color: c?.color || '#c98a4b' }))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      await api(c ? `/categories/${c.id}` : '/categories', { method: c ? 'PUT' : 'POST', body: f })
      await Promise.all([loadCategories(), loadMenus()])
      toast(c ? 'Kategori diperbarui' : 'Kategori ditambahkan'); onClose()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const del = async () => {
    if (c.menu_count > 0) return setErr(`Kategori ${c.name} masih berisi ${c.menu_count} menu. Pindahkan atau hapus menunya dulu.`)
    if (!armed) return setArmed(true)
    try { await api(`/categories/${c.id}`, { method: 'DELETE' }); onClose(); toast(`Kategori ${c.name} dihapus`); await loadCategories() } catch (ex) { setErr(ex.message) }
  }

  return (
    <Modal title={c ? 'Ubah Kategori' : 'Tambah Kategori'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="prev w"><ArtSvg type={f.art_type} color={f.color} /><b>{f.name.trim() || 'Kategori baru'}</b></div>
        <label className="w">Nama kategori<input value={f.name} onChange={set('name')} required maxLength={20} placeholder="mis. Teh" autoFocus /></label>
        <label>Gambar<select value={f.art_type} onChange={set('art_type')}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Warna<input type="color" value={f.color} onChange={set('color')} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="fa">
          {c && <button type="button" className="d" onClick={del}>{armed ? 'Yakin hapus?' : 'Hapus'}</button>}
          <button type="submit" className="p" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan Kategori'}</button>
        </div>
      </form>
    </Modal>
  )
}
