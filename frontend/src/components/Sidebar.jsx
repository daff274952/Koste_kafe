import { useApp } from '../store.js'
import mark from '../assets/mark.webp'
import { IcHist, IcMenu, IcOut, IcPromo, IcReport, IcSet, IcStock } from './Icons.jsx'

export default function Sidebar({ view, setView }) {
  const { isSuper, logout } = useApp()
  const items = [
    ['menu', 'Menu', IcMenu],
    ['stock', 'Stok', IcStock],
    isSuper && ['rep', 'Laporan', IcReport],
    ['hist', 'Riwayat', IcHist],
    ['promo', 'Promo', IcPromo],
    ['set', 'Setelan', IcSet],
  ].filter(Boolean)
  return (
    <aside className="rail">
      <div className="logo"><img src={mark} alt="Koste Cafe" /></div>
      <nav className="nav">
        {items.map(([k, l, Ic]) => (
          <button key={k} className="nb" aria-current={view === k ? 'page' : 'false'} onClick={() => setView(k)}><Ic />{l}</button>
        ))}
      </nav>
      <button className="nb" id="logout" onClick={logout}><IcOut />Keluar</button>
    </aside>
  )
}
