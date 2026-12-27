import { useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'

/** Ganti kata sandi sendiri, atau (bila `target` diisi) atur ulang kata sandi pengguna lain. */
export default function PasswordForm({ target, onDone }) {
  const { user, toast } = useApp()
  const [cur, setCur] = useState('')
  const [pw, setPw] = useState('')
  const [again, setAgain] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (pw !== again) return setErr('Kedua kata sandi baru tidak sama.')
    setBusy(true)
    try {
      if (target) await api(`/users/${target.id}/password`, { method: 'PUT', body: { password: pw } })
      else await api('/me/password', { method: 'PUT', body: { current_password: cur, password: pw } })
      toast(target ? `Kata sandi ${target.name} diatur ulang` : 'Kata sandi diganti')
      onDone()
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  return (
    <form className="form" onSubmit={submit}>
      <b>{target ? `Kata sandi baru untuk ${target.name}` : 'Ganti kata sandi'}</b>
      <input type="email" value={target?.email || user.email} autoComplete="username" readOnly hidden />
      {!target && <label>Kata sandi sekarang<input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" /></label>}
      <label>Kata sandi baru (min. 8)<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} maxLength={72} autoComplete="new-password" /></label>
      <label>Ulangi kata sandi baru<input type="password" value={again} onChange={(e) => setAgain(e.target.value)} required autoComplete="new-password" /></label>
      <p className="mut" style={{ margin: 0, fontSize: 12.5 }}>{target ? 'Semua perangkat yang masuk dengan akun ini akan dikeluarkan.' : 'Perangkat lain yang masuk dengan akun Anda akan dikeluarkan.'}</p>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="add" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan kata sandi'}</button>
      <button className="btn2" type="button" onClick={onDone}>Batal</button>
    </form>
  )
}
