import { useEffect, useState } from 'react'
import App from './App.jsx'
import Landing from './views/Landing.jsx'

// Alamat utama = profil kafe. #kasir = halaman masuk dan aplikasi kasir (juga alamat awal aplikasi yang dipasang/PWA).
const isKasir = () => location.hash === '#kasir'

export default function Root() {
  const [kasir, setKasir] = useState(isKasir)
  useEffect(() => {
    const f = () => setKasir(isKasir())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { if (kasir) window.scrollTo(0, 0) }, [kasir])
  return kasir ? <App /> : <Landing />
}
