import { useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { fmtDate, ROLES } from '../lib/calc.js'

/** 100 catatan aktivitas terakhir, dimuat saat diminta. Bisa disaring menurut peran. */
export default function ActivityList() {
  const { toast } = useApp()
  const [list, setList] = useState(null)
  const [role, setRole] = useState('')
  const load = (r) => { setRole(r); return api('/activities', { query: { role: r } }).then(setList).catch((e) => toast(e.message)) }
  return (
    <>
      <div className="rh">Catatan aktivitas</div>
      <p className="mut" style={{ margin: '4px 0 10px', fontSize: 12.5 }}>Perubahan transaksi, menu, harga, stok, promo, setelan, dan pengguna. Tidak bisa dihapus dari aplikasi.</p>
      {list && (
        <div className="fl">
          {[['', 'Semua'], ...Object.entries(ROLES).reverse()].map(([k, l]) => <button key={k} aria-pressed={role === k} onClick={() => load(k)}>{l}</button>)}
        </div>
      )}
      {list && (list.length
        ? <div className="ul">{list.map((a) => <div key={a.id}><span style={{ overflowWrap: 'anywhere' }}>{a.summary}<br /><small>{fmtDate(a.created_at)} · {a.user}{a.role && ` (${ROLES[a.role]})`}</small></span></div>)}</div>
        : <div className="eb">Belum ada catatan.</div>)}
      <button className="btn2" style={{ marginTop: 10 }} onClick={() => load(role)}>{list ? 'Muat ulang' : 'Lihat catatan'}</button>
    </>
  )
}
