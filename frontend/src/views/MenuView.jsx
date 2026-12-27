import { useState } from 'react'
import { useApp } from '../store.js'
import { CatIcon } from '../components/Art.jsx'
import { IcPen, IcSearch } from '../components/Icons.jsx'
import MenuCard from '../components/MenuCard.jsx'

export default function MenuView() {
  const { categories, menus, isAdmin, openForm } = useApp()
  const [cat, setCat] = useState(null) // null = semua
  const [q, setQ] = useState('')
  const active = categories.find((c) => c.id === cat) // kategori yang dihapus kembali ke "semua"
  const s = q.trim().toLowerCase()
  const list = menus.filter((m) => m.is_active || isAdmin)
    .filter((m) => (!active || m.category_id === active.id) && (!s || m.name.toLowerCase().includes(s) || m.category_name.toLowerCase().includes(s)))

  return (
    <section>
      <div className="top">
        <h1>Pilih Kategori</h1>
        <div className="tr">
          <label className="search"><input type="search" placeholder="Cari kategori atau menu..." aria-label="Cari menu" value={q} onChange={(e) => setQ(e.target.value)} /><IcSearch /></label>
          {isAdmin && <button className="addm" onClick={() => openForm('menu')}>+ Tambah Menu</button>}
        </div>
      </div>
      <div className="cats">
        <button className="cat" aria-pressed={!active} onClick={() => setCat(null)}><CatIcon />Semua</button>
        {categories.map((c) => <button key={c.id} className="cat" aria-pressed={active?.id === c.id} onClick={() => setCat(c.id)}><CatIcon category={c} />{c.name}</button>)}
      </div>
      <div className="sub"><h2>{active ? 'Menu ' + active.name : 'Semua Menu'}{active && isAdmin && <button className="rb ce" onClick={() => openForm('cat', active.id)}><IcPen /> Ubah kategori</button>}{isAdmin && <button className="rb ce" onClick={() => openForm('cat')}>+ Tambah kategori</button>}</h2><span className="mut">{list.length} item</span></div>
      <div className="grid">
        {list.map((m) => <MenuCard key={m.id} menu={m} />)}
        {!list.length && <div className="empty">{menus.length ? 'Menu tidak ditemukan. Coba kata lain.' : 'Belum ada menu.'}</div>}
      </div>
    </section>
  )
}
