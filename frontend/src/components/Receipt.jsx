import { useApp } from '../store.js'
import { optionsLabel, rp } from '../lib/calc.js'
import logo from '../assets/logo.webp'

export default function Receipt({ order: o, fresh, onClose }) {
  const { settings, toast } = useApp()
  const d = new Date(o.created_at)
  const text = () => [
    settings.cafe_name, settings.address, `#${o.number} · ${d.toLocaleString('id-ID')}`, `Kasir: ${o.cashier_name}`, o.customer_name ? `Pelanggan: ${o.customer_name}` : '', '',
    ...o.items.map((l) => `${l.qty}x ${l.menu_name}${l.options_label ? ' (' + l.options_label + ')' : ''}  ${rp(l.subtotal)}`), '',
    `Subtotal ${rp(o.subtotal)}`, o.discount ? `Promo ${o.promo_code} -${rp(o.discount)}` : '', `Pajak (${o.tax_rate}%) ${rp(o.tax)}`,
    `Total ${rp(o.total)}`, `${o.payment_method}${o.cash_received ? ' ' + rp(o.cash_received) + ' · Kembali ' + rp(o.change) : ''}`,
  ].filter((x) => x !== '').join('\n')
  const copy = () => navigator.clipboard?.writeText(text()).then(() => toast('Struk disalin'), () => toast('Tidak bisa menyalin'))

  return (
    <div className="md" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rc" role="dialog" aria-modal="true" aria-label="Struk">
        <img className="rc-logo" src={logo} alt="" />
        <div className="c"><b>{settings.cafe_name}</b>{settings.address ? ' · ' + settings.address : ''}</div>
        <div className="c">{d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} {d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · #{o.number}</div>
        <div className="c">Kasir: {o.cashier_name}</div>
        {o.customer_name && <div className="c">Pelanggan: <b>{o.customer_name}</b></div>}
        <hr />
        {o.items.map((l) => (
          <div className="row" key={l.id}>
            <span>{l.qty}× {l.menu_name}
              {(l.options_label || optionsLabel(l.options || {})) && <><br /><small style={{ color: '#998' }}>{l.options_label || optionsLabel(l.options || {})}</small></>}
              {l.note && <><br /><small style={{ color: '#c55' }}>“{l.note}”</small></>}
            </span>
            <span className="rp">{rp(l.subtotal)}</span>
          </div>
        ))}
        <hr />
        <div className="row"><span>Subtotal</span><span className="rp">{rp(o.subtotal)}</span></div>
        {o.discount > 0 && <div className="row"><span>Promo {o.promo_code}</span><span className="rp">−{rp(o.discount)}</span></div>}
        <div className="row"><span>Pajak ({o.tax_rate}%)</span><span className="rp">{rp(o.tax)}</span></div>
        <div className="row big" style={{ borderColor: '#cbb' }}><span>Total</span><span className="rp">{rp(o.total)}</span></div>
        <div className="row"><span>{o.payment_method}</span><span className="rp">{o.cash_received ? rp(o.cash_received) : ''}</span></div>
        {o.cash_received ? <div className="row"><span>Kembalian</span><span className="rp">{rp(o.change)}</span></div> : null}
        <hr />
        {fresh && <div className="ok">Pembayaran berhasil</div>}
        <div className="c">{settings.receipt_footer}</div>
        <div className="ra">
          <button className="s" onClick={copy}>Salin</button>
          <button className="s" onClick={() => window.print()}>Cetak</button>
          <button className="p" onClick={onClose} autoFocus>{fresh ? 'Pesanan Baru' : 'Tutup'}</button>
        </div>
      </div>
    </div>
  )
}
