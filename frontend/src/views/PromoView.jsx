import { useApp } from '../store.js'
import { IcPen } from '../components/Icons.jsx'

export default function PromoView() {
  const { promos, promoId, setPromoId, isSuper, openForm, toast } = useApp()
  return (
    <section>
      <div className="top" style={{ marginBottom: 6 }}><h1>Promo</h1>
        {isSuper && <div className="tr"><button className="addm" onClick={() => openForm('promo')}>+ Tambah Promo</button></div>}
      </div>
      <p className="mut" style={{ margin: 0 }}>Ketuk “Pakai” untuk menerapkan promo ke tagihan berjalan{isSuper ? ', atau pensil untuk mengubah, menonaktifkan, dan menghapus' : ''}.</p>
      <div className="pl">
        {promos.map((p) => (
          <div key={p.id} className={'pc' + (promoId === p.id ? ' on' : '') + (p.is_active ? '' : ' off')}>
            {isSuper && <button className="ed" onClick={() => openForm('promo', p.id)} aria-label={'Ubah promo ' + p.code}><IcPen /></button>}
            <code>{p.code}</code>{!p.is_active && <span className="tg">Nonaktif</span>}
            <p>{p.description}</p>
            <button disabled={!p.is_active} onClick={() => { const on = promoId !== p.id; setPromoId(on ? p.id : null); toast(on ? `Promo ${p.code} dipakai` : 'Promo dilepas') }}>
              {promoId === p.id ? 'Sedang dipakai' : 'Pakai'}
            </button>
          </div>
        ))}
        {!promos.length && <div className="eb">Belum ada promo.</div>}
      </div>
    </section>
  )
}
