export const inr = (paise: number, compact = false) => {
  const v = paise / 100, a = Math.abs(v), sign = v < 0 ? '−' : ''
  if (compact && a >= 1e5) return `${sign}₹${a >= 1e7 ? (a / 1e7).toFixed(2) + ' Cr' : (a / 1e5).toFixed(2) + ' L'}`
  return `${sign}₹${Math.round(a).toLocaleString('en-IN')}`
}
export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`
export const num = (n: number) => Math.round(n).toLocaleString('en-IN')
export const ago = (iso?: string) => {
  if (!iso) return 'unknown'
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 6e4))
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`
}
