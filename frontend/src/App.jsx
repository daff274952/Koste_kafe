import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from './lib/api.js'
import { reserved } from './lib/calc.js'
import { AppCtx } from './store.js'
import mark from './assets/mark.webp'
import Login from './views/Login.jsx'
import Sidebar from './components/Sidebar.jsx'
import BillPanel from './components/BillPanel.jsx'
import Receipt from './components/Receipt.jsx'
import MenuForm from './components/MenuForm.jsx'
import IngredientForm from './components/IngredientForm.jsx'
import PromoForm from './components/PromoForm.jsx'
import CategoryForm from './components/CategoryForm.jsx'
import MenuView from './views/MenuView.jsx'
import StockView from './views/StockView.jsx'
import ReportView from './views/ReportView.jsx'
import HistoryView from './views/HistoryView.jsx'
import PromoView from './views/PromoView.jsx'
import SettingsView from './views/SettingsView.jsx'

const lineKey = (l) => [l.menu_id, l.mood, l.size, l.sugar, l.ice].join('|')

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export default function App() {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(!!getToken())
  const [offline, setOffline] = useState(false)
  const [categories, setCategories] = useState([])
  const [menus, setMenus] = useState([])
  const [ingredients, setIngredients] = useState([])
  const [promos, setPromos] = useState([])
  const [settings, setSettings] = useState({ cafe_name: 'Koste Cafe', tax_rate: 10 })
  const [view, setView] = useState('menu')
  const [bill, setBill] = useState([])
  const [promoId, setPromoId] = useState(null)
  const [method, setMethod] = useState('Kartu Debit')
  const [cash, setCash] = useState('')
  const [customer, setCustomer] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [billOpen, setBillOpen] = useState(false)
  const [form, setForm] = useState(null) // {type:'menu'|'cat'|'ing'|'promo', id}
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef()
  const payRequest = useRef(null)

  const toast = useCallback((m) => {
    setToastMsg(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2200)
  }, [])

  const logoutLocal = useCallback(() => {
    setToken(null); setUser(null); setBill([]); setCustomer(''); setView('menu')
  }, [])
  useEffect(() => setUnauthorizedHandler(() => { logoutLocal() }), [logoutLocal])

  const loadCategories = useCallback(() => api('/categories').then(setCategories), [])
  const loadMenus = useCallback(() => api('/menus').then(setMenus), [])
  const loadIngredients = useCallback(() => api('/ingredients').then(setIngredients), [])
  const loadPromos = useCallback(() => api('/promos').then(setPromos), [])
  const loadSettings = useCallback(() => api('/settings').then(setSettings), [])
  const loadAll = useCallback(
    () => Promise.all([loadCategories(), loadMenus(), loadIngredients(), loadPromos(), loadSettings()]),
    [loadCategories, loadMenus, loadIngredients, loadPromos, loadSettings],
  )

  const boot = useCallback(() => {
    if (!getToken()) return
    setBooting(true); setOffline(false)
    api('/me').then((u) => { setUser(u); return loadAll() })
      // Sesi yang habis (401) sudah dihapus oleh api.js. Gangguan lain jangan sampai membuat kasir keluar.
      .catch((e) => { if (e.status !== 401) { setUser(null); setOffline(true) } })
      .finally(() => setBooting(false))
  }, [loadAll])
  useEffect(boot, [boot])
  useEffect(() => {
    if (!offline) return
    addEventListener('online', boot)
    return () => removeEventListener('online', boot)
  }, [offline, boot])

  const onLogin = async (u) => { setUser(u); await loadAll().catch((e) => toast(e.message)) }
  const logout = async () => { try { await api('/logout', { method: 'POST' }) } catch { /* token mungkin sudah kedaluwarsa */ } logoutLocal() }

  const menuById = useMemo(() => Object.fromEntries(menus.map((m) => [m.id, m])), [menus])
  const ingById = useMemo(() => Object.fromEntries(ingredients.map((b) => [b.id, b])), [ingredients])
  const R = useMemo(() => reserved(bill, menuById), [bill, menuById])

  // Buang dari tagihan menu yang sudah dihapus / promo yang tidak aktif lagi.
  useEffect(() => { setBill((b) => b.filter((l) => menuById[l.menu_id])) }, [menuById])
  useEffect(() => { if (promoId && !promos.find((p) => p.id === promoId && p.is_active)) setPromoId(null) }, [promos, promoId])

  const addToBill = (menu, opts) => {
    const line = { menu_id: menu.id, name: menu.name, ...opts, qty: 1, note: '' }
    setBill((b) => {
      const k = lineKey(line)
      const i = b.findIndex((x) => !x.note && lineKey(x) === k)
      if (i >= 0) return b.map((x, j) => (j === i ? { ...x, qty: x.qty + 1 } : x))
      return [...b, line]
    })
    toast(menu.name + ' ditambahkan')
  }
  const updateLine = (i, patch) => setBill((b) => b.map((x, j) => (j === i ? { ...x, ...patch } : x)).filter((x) => x.qty > 0))
  const clearBill = () => { setBill([]); setPromoId(null); setCash(''); setCustomer('') }

  const checkout = async () => {
    const body = {
      items: bill.map(({ menu_id, qty, mood, size, sugar, ice, note }) => ({ menu_id, qty, mood, size, sugar, ice, note })),
      promo_id: promoId,
      payment_method: method,
      cash_received: method === 'Tunai' ? Math.round(+cash || 0) : null,
      customer_name: customer.trim() || null,
    }
    // Tagihan sama yang dikirim ulang (mis. setelah internet putus) memakai kode yang sama, jadi server tidak membuat struk kedua.
    const key = JSON.stringify(body)
    if (payRequest.current?.key !== key) payRequest.current = { key, id: randomId() }
    const order = await api('/orders', { method: 'POST', body: { ...body, request_id: payRequest.current.id } })
    payRequest.current = null
    clearBill(); setBillOpen(false); setReceipt(order)
    const [ings] = await Promise.all([api('/ingredients'), loadMenus()])
    setIngredients(ings)
    const low = ings.filter((b) => b.level !== 'ok')
    if (low.length) setTimeout(() => toast('Perlu restok: ' + low.map((b) => b.name).join(', ')), 600)
  }

  if (booting) return <div className="spin">Memuat…</div>
  if (offline && getToken()) {
    return (
      <div className="offline">
        <img src={mark} alt="" />
        <h2>Kasir belum tersambung</h2>
        <p>Server tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi. Anda tidak perlu masuk ulang.</p>
        <button className="add" onClick={boot}>Coba lagi</button>
      </div>
    )
  }
  if (!user) return <Login onLogin={onLogin} />

  const isSuper = user.role === 'superadmin' // semua fitur
  const isAdmin = isSuper || user.role === 'admin' // kelola menu dan tambah stok
  const ctx = {
    user, isSuper, isAdmin, settings, setSettings, menus, ingredients, promos, menuById, ingById, R,
    categories, loadCategories, loadMenus, loadIngredients, loadPromos, setIngredients, setMenus,
    bill, addToBill, updateLine, clearBill, promoId, setPromoId, method, setMethod, cash, setCash, customer, setCustomer, checkout,
    toast, setReceipt, openForm: (type, id = null) => setForm({ type, id }), logout, setView,
  }

  const views = { menu: MenuView, stock: StockView, rep: ReportView, hist: HistoryView, promo: PromoView, set: SettingsView }
  const View = views[view] || MenuView

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        <Sidebar view={view} setView={(v) => { setView(v); window.scrollTo(0, 0) }} />
        <main className="main"><View /></main>
        <BillPanel open={billOpen} onClose={() => setBillOpen(false)} />
      </div>
      <button className="fab" onClick={() => setBillOpen(true)}>Tagihan <span>{bill.reduce((a, l) => a + l.qty, 0)}</span></button>
      {receipt && <Receipt order={receipt} fresh={!receipt.viewOnly} onClose={() => setReceipt(null)} />}
      {form?.type === 'menu' && <MenuForm id={form.id} onClose={() => setForm(null)} />}
      {form?.type === 'ing' && <IngredientForm id={form.id} onClose={() => setForm(null)} />}
      {form?.type === 'cat' && <CategoryForm id={form.id} onClose={() => setForm(null)} />}
      {form?.type === 'promo' && <PromoForm id={form.id} onClose={() => setForm(null)} />}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </AppCtx.Provider>
  )
}
