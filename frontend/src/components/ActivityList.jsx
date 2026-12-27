import { useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { fmtDate } from '../lib/calc.js'

/** 100 catatan aktivitas terakhir, dimuat saat diminta. */
export default function ActivityList() {
  const { toast } = useApp()
  const [list, setList] = useState(null)
  const load = () => api('/activities').then(setList).catch((e) => toast(e.message))
  return (
    <>
      <div className="rh">Catatan aktivitas</div>
      <p className="mut" style={{ margin: '4px 0 10px', fontSize: 12.5 }}>Perubahan transaksi, menu, harga, promo, setelan, dan pengguna. Tidak bisa dihapus dari aplikasi.</p>
      {list && (list.length
        ? <div className="ul">{list.map((a) => <div key={a.id}><span style={{ overflowWrap: 'anywhere' }}>{a.summary}<br /><small>{fmtDate(a.created_at)} · {a.user}</small></span></div>)}</div>
        : <div className="eb">Belum ada catatan.</div>)}
      <button className="btn2" style={{ marginTop: 10 }} onClick={load}>{list ? 'Muat ulang' : 'Lihat catatan'}</button>
    </>
  )
}
