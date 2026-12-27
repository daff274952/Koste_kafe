const S = (p) => ({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, ...p })

export const IcMenu = () => <svg {...S()}><path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 8V6M3 20h18" /></svg>
export const IcStock = () => <svg {...S()}><path d="M3 8l9-5 9 5-9 5zM3 8v8l9 5 9-5V8M12 13v8" /></svg>
export const IcReport = () => <svg {...S()}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
export const IcHist = () => <svg {...S()}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
export const IcPromo = () => <svg {...S()}><path d="M12 3l2.2 2.1 3-.4.6 3 2.7 1.4-1.3 2.9 1.3 2.9-2.7 1.4-.6 3-3-.4L12 21l-2.2-2.1-3 .4-.6-3-2.7-1.4L4.8 12 3.5 9.1l2.7-1.4.6-3 3 .4z" /><path d="M9.5 14.5l5-5" /></svg>
export const IcSet = () => <svg {...S()}><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></svg>
export const IcOut = () => <svg {...S()}><path d="M14 4H6v16h8M10 12h10M17 9l3 3-3 3" /></svg>
export const IcPen = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>
export const IcSearch = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mut"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
export const IcBell = () => <svg width="20" height="20" {...S()}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" /></svg>
export const IcFire = () => <svg viewBox="0 0 24 24" fill="#e8673a"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" /></svg>
export const IcSnow = () => <svg viewBox="0 0 24 24" fill="none" stroke="#4a90d9" strokeWidth="2" strokeLinecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /></svg>
export const IcCash = () => <svg {...S({ strokeWidth: 1.6 })}><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>
export const IcCard = () => <svg {...S({ strokeWidth: 1.6 })}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></svg>
export const IcQr = () => <svg {...S({ strokeWidth: 1.6 })}><path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h2M19 15v5M15 18v2" /></svg>
