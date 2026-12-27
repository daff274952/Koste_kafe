import { useId } from 'react'

const hexOk = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? h : '#c98a4b')
const shade = (h, f) => {
  const n = parseInt(hexOk(h).slice(1), 16)
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.max(0, Math.min(255, v * (1 + f)))).toString(16).padStart(2, '0')).join('')
}

/** Gambar ilustrasi menu (SVG) — dipakai bila menu belum punya foto. */
export function ArtSvg({ type, color }) {
  const g = 'g' + useId().replace(/[^a-z0-9]/gi, '')
  const a = hexOk(color), b = shade(a, -0.38)
  const grad = (
    <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
  )
  const fill = `url(#${g})`
  const sh = <ellipse cx="50" cy="92" rx="26" ry="4" fill="#0002" />
  switch (type) {
    case 'frappe': return (<svg viewBox="0 0 100 100">{grad}{sh}<path d="M64 6l-8 26" stroke="#d94a3a" strokeWidth="4" strokeLinecap="round" /><path d="M30 38h40l-5 52H35z" fill={fill} /><path d="M33 52c8 4 26 4 35-1" stroke="#fff6" strokeWidth="2" fill="none" /><path d="M30 40c-4-10 6-16 12-12 2-8 14-8 16 0 8-4 16 4 12 12z" fill="#fffaf3" /><path d="M38 31c6 3 14 3 22-1" stroke={b} strokeWidth="2.5" fill="none" strokeLinecap="round" /><path d="M36 38h4v50h-3z" fill="#fff3" /></svg>)
    case 'latte': return (<svg viewBox="0 0 100 100">{grad}{sh}<path d="M60 4l-6 30" stroke="#5aa36b" strokeWidth="4" strokeLinecap="round" /><path d="M32 26h36l-4 64H36z" fill="#f4eee6" /><path d="M33.5 46h33l-2.8 44H36.3z" fill={fill} /><path d="M32 26h36l-.7 10H32.7z" fill="#fffdf8" /><path d="M36 28h4v60h-3z" fill="#fff5" /></svg>)
    case 'cup': return (<svg viewBox="0 0 100 100">{grad}<ellipse cx="48" cy="82" rx="34" ry="7" fill="#e7ddd6" /><path d="M24 40h48l-5 36H29z" fill="#fff" /><path d="M71 46c12 0 12 18 -2 18" stroke="#fff" strokeWidth="5" fill="none" /><ellipse cx="48" cy="40" rx="24" ry="6" fill={fill} /><path d="M40 22c-4 5 4 7 0 12M52 18c-4 6 4 8 0 14" stroke="#c9b8ae" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>)
    case 'juice': return (<svg viewBox="0 0 100 100">{grad}{sh}<path d="M58 6l-4 30" stroke="#333" strokeWidth="3.5" strokeLinecap="round" /><path d="M30 30h40l-5 60H35z" fill="#fff8" /><path d="M31.5 38h37l-4.3 52H35.8z" fill={fill} /><circle cx="68" cy="32" r="10" fill={a} stroke="#fff" strokeWidth="2" /><path d="M68 22v20M58 32h20" stroke="#fff" strokeWidth="1.2" /></svg>)
    case 'fries': return (<svg viewBox="0 0 100 100">{sh}{[30, 38, 46, 54, 62, 42, 50].map((x, i) => <rect key={i} x={x} y={18 + (i % 3) * 6} width="7" height="40" rx="2" fill={a} transform={`rotate(${(i - 3) * 4} ${x} 60)`} />)}<path d="M26 46h48l-6 44H32z" fill="#d9452f" /><path d="M38 62h24" stroke="#fff8" strokeWidth="3" strokeLinecap="round" /></svg>)
    case 'crois': return (<svg viewBox="0 0 100 100">{grad}<ellipse cx="50" cy="74" rx="40" ry="11" fill="#efe7e1" /><path d="M14 64c8-30 64-30 72 0-10 6-18-2-22-4-8 6-20 6-28 0-4 2-12 10-22 4z" fill={fill} /><path d="M36 44l6 20M50 40v22M64 44l-6 20" stroke={b} strokeWidth="2" opacity=".6" /></svg>)
    case 'bowl': return (<svg viewBox="0 0 100 100"><ellipse cx="50" cy="44" rx="34" ry="14" fill={a} /><circle cx="62" cy="38" r="8" fill="#fff" /><circle cx="62" cy="38" r="4" fill="#f6c94b" /><circle cx="38" cy="40" r="3" fill="#6fae4a" /><circle cx="46" cy="34" r="2.5" fill="#d94a3a" /><path d="M14 46h72c-2 24-18 36-36 36S16 70 14 46z" fill="#fff" /><path d="M14 46h72" stroke="#e4d8cf" strokeWidth="2" /><path d="M30 58c10 6 30 6 40 0" stroke="#6b3e26" strokeWidth="2.5" fill="none" opacity=".5" /></svg>)
    default: return (<svg viewBox="0 0 100 100"><ellipse cx="50" cy="80" rx="40" ry="10" fill="#efe7e1" /><path d="M14 56l64-26v34L14 78z" fill={a} /><path d="M78 30v34l10 4V36z" fill={a} opacity=".8" /><path d="M14 56l64-26 10 6-62 26z" fill={b} /><path d="M14 72l64-20" stroke="#0001" strokeWidth="2" /></svg>)
  }
}

/** Foto menu bila ada, selain itu ilustrasi. */
export default function Art({ menu, src }) {
  const url = src !== undefined ? src : menu?.image_url
  if (url) return <img src={url} alt="" loading="lazy" />
  return <ArtSvg type={menu?.art_type} color={menu?.color} />
}

/** Gambar kategori; tanpa kategori = "Semua". */
export function CatIcon({ category: c }) {
  if (!c) return (
    <svg viewBox="0 0 40 40"><rect x="8" y="8" width="10" height="10" rx="3" fill="#e8b46b" /><rect x="22" y="8" width="10" height="10" rx="3" fill="#8a5a3c" /><rect x="8" y="22" width="10" height="10" rx="3" fill="#ee6a82" /><rect x="22" y="22" width="10" height="10" rx="3" fill="#a8c25a" /></svg>
  )
  return <ArtSvg type={c.art_type} color={c.color} />
}
