import { useState } from 'react'
import { api, setToken } from '../lib/api.js'
import { useInstall } from '../lib/pwa.js'
import logo from '../assets/logo.webp'

const EMAIL_KEY = 'kasir.lastEmail'
const readEmail = () => { try { return localStorage.getItem(EMAIL_KEY) || '' } catch { return '' } }
const saveEmail = (v) => { try { localStorage.setItem(EMAIL_KEY, v) } catch { /* abaikan */ } }

// Akun contoh dari seeder; hanya ditampilkan saat "npm run dev", tidak ikut di build produksi.
const DEMO = import.meta.env.DEV
  ? [['Super Admin', 'superadmin@kafe.test', 'super123'], ['Admin', 'admin@kafe.test', 'admin123'], ['Kasir', 'kasir@kafe.test', 'kasir123']]
  : []

const Eye = ({ off }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
)

export default function Login({ onLogin }) {
  const [email, setEmail] = useState(readEmail)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [caps, setCaps] = useState(false)
  const [err, setErr] = useState('')
  const [fieldErr, setFieldErr] = useState({})
  const [busy, setBusy] = useState(false)
  const install = useInstall()

  const submit = async (e) => {
    e.preventDefault()
    const em = email.trim()
    const fe = {}
    if (!em) fe.email = 'Email wajib diisi.'
    else if (!/^\S+@\S+\.\S+$/.test(em)) fe.email = 'Format email tidak valid.'
    if (!password) fe.password = 'Kata sandi wajib diisi.'
    setFieldErr(fe); setErr('')
    if (Object.keys(fe).length) return

    setBusy(true)
    try {
      const r = await api('/login', { method: 'POST', body: { email: em, password } })
      saveEmail(em)
      setToken(r.token)
      await onLogin(r.user)
    } catch (ex) {
      if (ex.status === 429) setErr('Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi.')
      else setErr(ex.message)
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  const onKey = (e) => setCaps(e.getModifierState?.('CapsLock') || false)
  const fill = (em, pw) => { setEmail(em); setPassword(pw); setFieldErr({}); setErr('') }

  return (
    <div className="login">
      <div className="login-box">
        <aside className="login-brand" aria-hidden="true">
          <img src={logo} alt="" />
          <div>
            <p>Kasir, stok bahan, promo, dan laporan dalam satu layar.</p>
          </div>
        </aside>

        <form onSubmit={submit} noValidate>
          <div className="login-mlogo"><img src={logo} alt="Koste Cafe" /></div>
          <div>
            <h1>Masuk ke kasir</h1>
            <p className="login-sub">Gunakan akun yang diberikan admin.</p>
          </div>

          <label>
            Email
            <input
              type="email" inputMode="email" value={email} autoFocus={!email} autoComplete="username"
              placeholder="nama@kafe.test"
              onChange={(e) => { setEmail(e.target.value); setFieldErr((f) => ({ ...f, email: '' })) }}
              aria-invalid={!!fieldErr.email} aria-describedby={fieldErr.email ? 'em-err' : undefined}
            />
            {fieldErr.email && <span id="em-err" className="ferr">{fieldErr.email}</span>}
          </label>

          <label>
            Kata sandi
            <span className="pw">
              <input
                type={show ? 'text' : 'password'} value={password} autoFocus={!!email} autoComplete="current-password"
                onChange={(e) => { setPassword(e.target.value); setFieldErr((f) => ({ ...f, password: '' })) }}
                onKeyUp={onKey} onKeyDown={onKey} onBlur={() => setCaps(false)}
                aria-invalid={!!fieldErr.password} aria-describedby={fieldErr.password ? 'pw-err' : undefined}
              />
              <button type="button" className="pw-eye" onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={show}>
                <Eye off={show} />
              </button>
            </span>
            {fieldErr.password && <span id="pw-err" className="ferr">{fieldErr.password}</span>}
            {caps && <span className="capsw">Caps Lock aktif</span>}
          </label>

          {err && <p className="err" role="alert">{err}</p>}

          <button className="add" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>

          <div className="login-links">
            <a href="#beranda">Kembali ke halaman utama</a>
            {install && <button type="button" onClick={install}>Pasang aplikasi</button>}
          </div>

          {DEMO.length > 0 && (
            <div className="hint">
              Akun contoh (mode pengembangan) — klik untuk mengisi:
              <div className="demo">
                {DEMO.map(([role, em, pw]) => (
                  <button key={role} type="button" onClick={() => fill(em, pw)}>
                    <b>{role}</b><span>{em}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
