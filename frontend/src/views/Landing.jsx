import { useEffect, useState } from 'react'
import { api, getToken } from '../lib/api.js'
import { rp } from '../lib/calc.js'
import logo from '../assets/logo.webp'
import mark from '../assets/mark.webp'

/** 0812… -> 62812… untuk tautan wa.me */
const waNumber = (s) => (s || '').replace(/\D/g, '').replace(/^0/, '62')
const igName = (s) => (s || '').trim().replace(/^@/, '')

function MenuItem({ m }) {
  return (
    <li className={m.image_url ? 'lp-item has-pic' : 'lp-item'}>
      {m.image_url && <img src={m.image_url} alt="" loading="lazy" />}
      <div>
        <h4>{m.name}</h4>
        {m.description && <p>{m.description}</p>}
      </div>
      <div className="lp-price">
        {m.price_hot ? (
          <><span><small>Dingin</small> {rp(m.price)}</span><span><small>Panas</small> {rp(m.price_hot)}</span></>
        ) : <span>{rp(m.price)}</span>}
      </div>
    </li>
  )
}

/** Halaman profil kafe untuk pengunjung. Isinya diatur super admin di Setelan. */
export default function Landing() {
  const [p, setP] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { api('/profile').then(setP).catch(() => setFailed(true)) }, [])

  const masuk = getToken() ? 'Buka kasir' : 'Masuk'
  const name = p?.cafe_name || 'Koste Cafe'
  const groups = []
  for (const m of p?.menus || []) {
    const g = groups.find((x) => x.name === m.category_name)
    g ? g.items.push(m) : groups.push({ name: m.category_name, items: [m] })
  }
  const wa = waNumber(p?.whatsapp)
  const ig = igName(p?.instagram)
  const hasContact = !!(p && (p.address || p.hours || wa || ig))

  return (
    <div className="lp">
      <header className="lp-top">
        <a className="lp-brand" href="#beranda"><img src={mark} alt="" />{name}</a>
        <nav aria-label="Navigasi utama">
          <a href="#tentang">Tentang</a>
          <a href="#menu">Menu</a>
          {hasContact && <a href="#kontak">Kontak</a>}
          <a className="lp-login" href="#kasir">{masuk}</a>
        </nav>
      </header>

      <main id="beranda">
        <section className="lp-hero">
          <img className="lp-logo" src={logo} width="880" height="693" alt="Logo Koste Cafe: Ngopi Santai, Serasa di Rumah" />
          <div>
            <h1>Mampir, duduk, ngopi.</h1>
            <p>Kopi susu, kopi hitam, dan minuman non-kopi, disajikan di tempat yang terasa seperti rumah sendiri.</p>
            <div className="lp-cta">
              <a className="lp-btn" href="#menu">Lihat menu</a>
              {wa && <a className="lp-btn ghost" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">Chat WhatsApp</a>}
            </div>
          </div>
        </section>

        <section className="lp-about" id="tentang">
          <div>
            <h2>Tentang {name}</h2>
            <p>{p?.about || 'Ngopi santai, serasa di rumah.'}</p>
          </div>
        </section>

        <section className="lp-menu" id="menu">
          <h2>Menu</h2>
          {!p && !failed && <p className="lp-note">Memuat menu…</p>}
          {failed && <p className="lp-note">Menu belum bisa dimuat. Periksa koneksi internet, lalu muat ulang halaman.</p>}
          {p && !groups.length && <p className="lp-note">Daftar menu segera hadir.</p>}
          {groups.map((g) => (
            <div className="lp-group" key={g.name}>
              <h3>{g.name}</h3>
              <ul>{g.items.map((m) => <MenuItem key={m.id} m={m} />)}</ul>
            </div>
          ))}
        </section>

        {hasContact && (
          <section className="lp-contact" id="kontak">
            <h2>Kunjungi kami</h2>
            <dl>
              {p.address && <div><dt>Alamat</dt><dd>{p.address}<br /><a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ', ' + p.address)} target="_blank" rel="noreferrer">Buka di Google Maps</a></dd></div>}
              {p.hours && <div><dt>Jam buka</dt><dd>{p.hours}</dd></div>}
              {wa && <div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">{p.whatsapp}</a></dd></div>}
              {ig && <div><dt>Instagram</dt><dd><a href={`https://www.instagram.com/${encodeURIComponent(ig)}/`} target="_blank" rel="noreferrer">@{ig}</a></dd></div>}
            </dl>
          </section>
        )}
      </main>

      <footer className="lp-foot"><span>© {new Date().getFullYear()} {name}</span><a href="#kasir">{masuk} untuk staf</a></footer>
    </div>
  )
}
