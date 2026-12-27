import { useEffect } from 'react'

export default function Modal({ title, onClose, children, className = 'fmc', label }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="md" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={className} role="dialog" aria-modal="true" aria-label={label || title}>
        {title && (
          <h3><span>{title}</span><button type="button" className="x" style={{ display: 'grid' }} onClick={onClose} aria-label="Tutup">×</button></h3>
        )}
        {children}
      </div>
    </div>
  )
}
