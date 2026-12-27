import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { fmtDate, rp } from '../lib/calc.js'
import OrderForm from '../components/OrderForm.jsx'

export default function HistoryView() {
  const { setReceipt, toast, isSuper } = useApp()
  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState(null)
  const [todaySum, setTodaySum] = useState(null)
  const [loading, setLoading] = useState(true)
  const [edit, setEdit] = useState(null)

  const load = useCallback(async (page = 1) => {
    setLoading(true)
    try {
      const r = await api('/orders', { query: { page } })
      setOrders((o) => (page === 1 ? r.data : [...o, ...r.data]))
      setMeta(r.meta)
      if (r.today) setTodaySum(r.today)
    } catch (e) { toast(e.message) } finally { setLoading(false) }
  }, [toast])
  useEffect(() => { load(1) }, [load])

  const reload = () => load(1)

  return (
    <section>
      <h1 style={{ fontSize: 22, fontWeight: 600 }}>Riwayat Transaksi</h1>
      {todaySum && (
        <div className="stats">
          <div className="st"><small>Pendapatan hari ini</small><div className="rp">{rp(todaySum.total)}</div></div>
          <div className="st"><small>Transaksi hari ini</small><div>{todaySum.orders}</div></div>
          <div className="st"><small>Item terjual hari ini</small><div>{todaySum.items}</div></div>
        </div>
      )}
      <div className="hl">
        {orders.map((h) => (
          <div className="hi" key={h.id}>
            <b>#{h.number} · <span className="rp">{rp(h.total)}</span>{h.customer_name && <> · {h.customer_name}</>}</b>
            <div className="ha">
              <button onClick={() => setReceipt({ ...h, viewOnly: true })}>Lihat struk</button>
              {isSuper && <button onClick={() => setEdit(h)} aria-label={`Ubah transaksi #${h.number}`}>Ubah</button>}
            </div>
            <span className="mut">{fmtDate(h.created_at)} · {h.item_count} item · {h.payment_method} · {h.cashier_name}</span>
          </div>
        ))}
        {!loading && !orders.length && <div className="eb">Belum ada transaksi. Struk yang dicetak akan muncul di sini.</div>}
      </div>
      {meta && meta.current_page < meta.last_page && (
        <button className="btn2 more" disabled={loading} onClick={() => load(meta.current_page + 1)}>{loading ? 'Memuat…' : 'Muat lebih banyak'}</button>
      )}
      {edit && <OrderForm order={edit} onClose={() => setEdit(null)} onChanged={reload} />}
    </section>
  )
}
