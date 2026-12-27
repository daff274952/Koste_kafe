import { useEffect, useState } from 'react'

// Browser mengirim "beforeinstallprompt" sekali di awal, jadi disimpan sampai tombol pasang ditampilkan.
let saved = null
const listeners = new Set()
const set = (e) => { saved = e; listeners.forEach((f) => f(e)) }

export function startPwa() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e) })
  addEventListener('appinstalled', () => set(null))
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { /* tanpa HTTPS: aplikasi tetap jalan biasa */ }))
  }
}

/** Fungsi untuk memasang aplikasi, atau null bila browser belum/tidak menawarkannya. */
export function useInstall() {
  const [e, setE] = useState(saved)
  useEffect(() => { setE(saved); listeners.add(setE); return () => { listeners.delete(setE) } }, [])
  return e && (async () => { e.prompt(); await e.userChoice; set(null) })
}
