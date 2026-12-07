import { NavLink, Outlet } from 'react-router-dom'
import { isMock } from './api/client'
import { ago } from './fmt'
import { useData, useFilters } from './ui'

export const NAV = [['/', 'Overview'], ['/campaigns', 'Campaigns and ads'], ['/cac', 'CAC'], ['/skus', 'SKUs'], ['/couriers', 'Couriers'], ['/orders', 'Orders and reconciliation'], ['/alerts', 'Alerts and data quality']]
export function Shell() {
  const f = useFilters(), dq = useData<any>('/data-quality'), fr = dq.data?.data.freshness
  const sel = 'rounded-md border border-line bg-panel px-3 py-1.5 text-sm'
  return <div className="min-h-screen md:flex">
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto border-b border-line bg-panel p-3 md:w-56 md:flex-none md:flex-col md:border-b-0 md:border-r md:p-4">
      <div className="mb-0 px-2 py-1 font-bold md:mb-4">Delivered Profit</div>
      {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `whitespace-nowrap rounded-md px-3 py-2 text-sm ${isActive ? 'bg-accent font-semibold text-white' : 'text-muted hover:bg-paper'}`}>{label}</NavLink>)}
    </nav>
    <div className="min-w-0 flex-1 p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <select aria-label="Date range" className={sel} value={f.days} onChange={e => f.set('days', e.target.value)}>{[7, 30, 90].map(d => <option key={d} value={d}>Last {d} days</option>)}</select>
        <select aria-label="Platform" className={sel} value={f.platform} onChange={e => f.set('platform', e.target.value)}><option value="">Meta and Google</option><option value="meta">Meta</option><option value="google">Google</option></select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.matured} onChange={e => f.set('matured', e.target.checked ? '1' : '0')} />Matured orders only</label>
        <span className="ml-auto text-xs text-muted">{fr ? `Orders synced ${ago(fr.orders_at)}, ads ${ago(fr.ads_at)}` : ''}</span>
        {isMock && <span className="rounded-full border border-warn/50 px-2 py-0.5 text-xs font-medium text-warn" title="Set VITE_API_MODE=live to use the backend">Sample data</span>}
      </div>
      <Outlet />
    </div></div>
}
