import { useEffect, useState } from 'react'
import { useApp } from '../store.js'
import { api } from '../lib/api.js'
import { daysAgo, pct, rp, today } from '../lib/calc.js'

const RANGES = [
  ['today', 'Hari ini', () => [today(), today()]],
  ['7', '7 hari', () => [daysAgo(6), today()]],
  ['30', '30 hari', () => [daysAgo(29), today()]],
  ['month', 'Bulan ini', () => { const d = new Date(); return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, today()] }],
  ['all', 'Semua', () => [null, today()]],
]

export default function ReportView() {
  const { toast, settings } = useApp()
  const [r, setR] = useState('today')
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    const [from, to] = RANGES.find((x) => x[0] === r)[2]()
    setErr('')
    api('/reports', { query: { from, to } }).then(setData).catch((e) => setErr(e.message))
  }, [r])

  const label = RANGES.find((x) => x[0] === r)[1]
  const s = data?.summary
  const copy = () => {
    if (!data) return
    const t = [`Laporan ${label} — ${settings.cafe_name}`, `Periode: ${data.from} s/d ${data.to}`, `Transaksi: ${s.orders}`, `Penjualan kotor: ${rp(s.gross)}`, `Diskon: ${rp(s.discount)}`,
      `Penjualan bersih: ${rp(s.net)}`, `HPP: ${rp(s.hpp)}`, `Laba kotor: ${rp(s.profit)} (${pct(s.margin)})`, `Pajak dipungut: ${rp(s.tax)}`, '', 'Laba per menu:',
      ...data.per_menu.map((m) => `- ${m.name}: ${m.qty} terjual, laba ${rp(m.profit)}`)].join('\n')
    navigator.clipboard?.writeText(t).then(() => toast('Ringkasan disalin'), () => toast('Tidak bisa menyalin'))
  }

  const series = data?.series || []
  const mx = Math.max(1, ...series.map((b) => Math.max(b.net, b.profit)))
  const every = Math.ceil(series.length / (window.innerWidth < 600 ? 7 : 14))

  return (
    <section>
      <div className="top" style={{ marginBottom: 8 }}><h1>Laporan Laba &amp; HPP</h1><div className="tr"><button className="btn2" onClick={copy}>Salin ringkasan</button></div></div>
      <div className="fl">{RANGES.map(([k, l]) => <button key={k} aria-pressed={r === k} onClick={() => setR(k)}>{l}</button>)}</div>
      {err && <p className="err">{err}</p>}
      {!data ? <div className="eb">Memuat laporan…</div> : (
        <>
          <div className="kp">
            <div className={'st hero' + (s.profit < 0 ? ' neg' : '')}><small>Laba kotor · {label}</small><div className="rp">{rp(s.profit)}</div></div>
            <div className="st"><small>Penjualan bersih</small><div className="rp">{rp(s.net)}</div></div>
            <div className="st"><small>HPP</small><div className="rp">{rp(s.hpp)}</div></div>
            <div className={'st' + (s.margin < 0 ? ' neg' : '')}><small>Margin laba</small><div>{pct(s.margin)}</div></div>
            <div className="st"><small>Transaksi</small><div>{s.orders}</div></div>
            <div className="st"><small>Rata-rata / transaksi</small><div className="rp">{rp(s.average)}</div></div>
          </div>
          <div className="bk">
            <div className="row"><span>Penjualan kotor (sebelum diskon)</span><b className="rp">{rp(s.gross)}</b></div>
            <div className="row"><span>Diskon promo</span><span className="rp">−{rp(s.discount)}</span></div>
            <div className="row"><span>Penjualan bersih</span><b className="rp">{rp(s.net)}</b></div>
            <div className="row"><span>HPP (biaya bahan)</span><span className="rp">−{rp(s.hpp)}</span></div>
            <div className="row big"><span>Laba kotor</span><span className="rp">{rp(s.profit)}</span></div>
            <div className="row mut"><span>Pajak dipungut (bukan pendapatan)</span><span className="rp">{rp(s.tax)}</span></div>
          </div>

          <div className="rh">Penjualan &amp; laba {data.group === 'month' ? 'per bulan' : 'per hari'} · {label}</div>
          <div className="chart">
            <div className="lg"><span><i style={{ background: 'var(--br)' }} />Penjualan bersih</span><span><i style={{ background: '#3f9d63' }} />Laba kotor</span></div>
            <div className="cols">
              {series.map((b) => (
                <div className="col" key={b.key} title={`${b.label}: penjualan ${rp(b.net)}, laba ${rp(b.profit)}`}>
                  <div className="bars"><span style={{ height: (b.net / mx) * 100 + '%', background: 'var(--br)' }} /><span style={{ height: (Math.max(0, b.profit) / mx) * 100 + '%', background: '#3f9d63' }} /></div>
                </div>
              ))}
            </div>
            <div className="xl">{series.map((b, i) => <span key={b.key}>{i % every === 0 ? b.label : ''}</span>)}</div>
          </div>

          <div className="rh">Laba per menu</div>
          <table className="tb">
            {data.per_menu.length ? (
              <>
                <thead><tr><th>Menu</th><th className="n">Terjual</th><th className="n">Penjualan</th><th className="n">HPP</th><th className="n">Laba</th><th className="n">Margin</th></tr></thead>
                <tbody>{data.per_menu.map((m) => (
                  <tr key={m.menu_id ?? m.name}><td className="nm">{m.name}</td><td className="n" data-l="Terjual">{m.qty}</td><td className="n" data-l="Penjualan">{rp(m.sales)}</td>
                    <td className="n" data-l="HPP">{rp(m.hpp)}</td><td className={'n' + (m.profit < 0 ? ' neg' : '')} data-l="Laba">{rp(m.profit)}</td><td className="n" data-l="Margin">{pct(m.margin)}</td></tr>
                ))}</tbody>
              </>
            ) : <tbody><tr><td className="eb">Belum ada penjualan di periode ini.</td></tr></tbody>}
          </table>

          <div className="rh">HPP per porsi (resep &amp; harga bahan saat ini)</div>
          <table className="tb">
            <thead><tr><th>Menu</th><th className="n">Harga jual</th><th className="n">HPP / porsi</th><th className="n">Laba / porsi</th><th className="n">Margin</th></tr></thead>
            <tbody>{data.hpp_table.map((m) => (
              <tr key={m.menu_id + m.name}>
                <td className="nm">{m.name}{(!m.has_recipe || m.cost_missing) && <small style={{ color: '#d9761f', fontWeight: 400 }}> {m.has_recipe ? '(harga bahan belum lengkap)' : '(belum ada resep)'}</small>}</td>
                <td className="n" data-l="Harga jual">{rp(m.price)}</td><td className="n" data-l="HPP / porsi">{rp(m.hpp)}</td>
                <td className={'n' + (m.profit < 0 ? ' neg' : '')} data-l="Laba / porsi">{rp(m.profit)}</td><td className="n" data-l="Margin">{pct(m.margin)}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="note">HPP = harga beli bahan × takaran resep, dicatat saat struk dicetak. Laba kotor = penjualan bersih (setelah diskon, tanpa pajak) − HPP; belum termasuk gaji, sewa, dan biaya lain.</p>
        </>
      )}
    </section>
  )
}
