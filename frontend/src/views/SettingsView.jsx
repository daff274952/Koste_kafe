import { useEffect, useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { ROLES } from '../lib/calc.js'

export default function SettingsView() {
  const { isSuper, settings, setSettings, user, logout, toast } = useApp()
  const [f, setF] = useState(settings)
  const [users, setUsers] = useState([])
  const [nu, setNu] = useState({ name: '', email: '', password: '', role: 'kasir' })
  const [err, setErr] = useState('')
  const [armed, setArmed] = useState(null)

  useEffect(() => { if (isSuper) api('/users').then(setUsers).catch((e) => toast(e.message)) }, [isSuper, toast])

  const save = async (e) => {
    e.preventDefault(); setErr('')
    try { setSettings(await api('/settings', { method: 'PUT', body: f })); toast('Setelan disimpan') } catch (ex) { setErr(ex.message) }
  }
  const addUser = async (e) => {
    e.preventDefault()
    try { const u = await api('/users', { method: 'POST', body: nu }); setUsers((x) => [...x, u]); setNu({ name: '', email: '', password: '', role: 'kasir' }); toast('Pengguna ditambahkan') } catch (ex) { toast(ex.message) }
  }
  const delUser = async (id) => {
    if (armed !== id) { setArmed(id); setTimeout(() => setArmed(null), 3000); return }
    try { await api('/users/' + id, { method: 'DELETE' }); setUsers((x) => x.filter((u) => u.id !== id)); toast('Pengguna dihapus') } catch (ex) { toast(ex.message) }
  }
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <section>
      <h1 style={{ fontSize: 22, fontWeight: 600 }}>Setelan</h1>
      <div className="ul"><div><span><b>{user.name}</b><br /><small>{user.email} · {ROLES[user.role]}</small></span><button className="btn2" onClick={logout}>Keluar</button></div></div>
      {isSuper ? (
        <>
          <form className="form" onSubmit={save}>
            <label>Nama kafe<input value={f.cafe_name || ''} onChange={ch('cafe_name')} maxLength={40} required /></label>
            <label>Alamat<input value={f.address || ''} onChange={ch('address')} maxLength={100} /></label>
            <label>Pajak (%)<input type="number" min="0" max="30" step="0.5" inputMode="decimal" value={f.tax_rate ?? ''} onChange={ch('tax_rate')} required /></label>
            <label>Catatan kaki struk<input value={f.receipt_footer || ''} onChange={ch('receipt_footer')} maxLength={100} /></label>
            <div className="form-sep">Halaman profil (dilihat pengunjung)</div>
            <p className="mut" style={{ margin: 0, fontSize: 12.5 }}>Nama, alamat, dan menu aktif juga tampil di sana. Kolom yang kosong tidak ditampilkan.</p>
            <label>Tentang kafe<textarea value={f.about || ''} onChange={ch('about')} maxLength={600} /></label>
            <label>Jam buka<input value={f.hours || ''} onChange={ch('hours')} maxLength={100} placeholder="Setiap hari, 10.00–22.00" /></label>
            <label>WhatsApp<input type="tel" value={f.whatsapp || ''} onChange={ch('whatsapp')} maxLength={20} placeholder="0812xxxxxxxx" /></label>
            <label>Instagram<input value={f.instagram || ''} onChange={ch('instagram')} maxLength={31} placeholder="@nama_akun" /></label>
            {err && <p className="err">{err}</p>}
            <button className="add" type="submit">Simpan</button>
          </form>
          <div className="rh">Pengguna</div>
          <div className="ul">
            {users.map((u) => (
              <div key={u.id}><span><b>{u.name}</b><br /><small>{u.email} · {ROLES[u.role]}</small></span>
                {u.id !== user.id && <button className="btn2" onClick={() => delUser(u.id)}>{armed === u.id ? 'Yakin hapus?' : 'Hapus'}</button>}
              </div>
            ))}
          </div>
          <form className="form" onSubmit={addUser}>
            <b>Tambah pengguna</b>
            <label>Nama<input value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} required maxLength={40} /></label>
            <label>Email<input type="email" value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} required /></label>
            <label>Kata sandi (min. 6)<input type="password" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} required minLength={6} autoComplete="new-password" /></label>
            <label>Peran<select className="psel" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>{Object.entries(ROLES).reverse().map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <button className="btn2" type="submit">Tambah</button>
          </form>
        </>
      ) : <p className="ro" style={{ marginTop: 14 }}>Setelan kafe dan pengguna hanya bisa diubah oleh super admin.</p>}
    </section>
  )
}
