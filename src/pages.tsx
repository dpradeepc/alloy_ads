import { useState } from 'react'
import { Row } from './api/client'
import { inr } from './fmt'
import { Blocks, Col, DataTable, Panel, Q, useData, Block } from './ui'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const C = (key: string, header: string, fmt?: Col['fmt']): Col => ({ key, header, fmt })
const campCols = [C('name', 'Name'), C('spend_paise', 'Spend', 'inr'), C('orders_placed', 'Orders', 'int'), C('platform_cpp_paise', 'Platform cost per order', 'inr'), C('delivered_pct', 'Delivered', 'pct'), C('rto_pct', 'RTO', 'pct'), C('cost_per_delivered_paise', 'Cost per delivered order', 'inr'), C('breakeven_paise', 'Breakeven', 'inr'), C('contribution_paise', 'Contribution', 'inr'), C('status', 'Status', 'status'), C('maturity', 'Maturity', 'maturity')]

// The signature view: what the ad platforms report next to what a delivered order really costs.
function Reality() {
  const q = useData<{ kpis: any[]; reality: { platform_cpp_paise: number; cost_per_delivered_paise: number } }>('/overview/summary')
  return <div className="mb-4"><Panel title="What the platforms report vs what you pay"><Q q={q}>{({ reality: r }) => {
    const gap = r.cost_per_delivered_paise / r.platform_cpp_paise - 1, base = (r.platform_cpp_paise / r.cost_per_delivered_paise) * 100
    return <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><div className="text-xs text-muted">Meta and Google report, per order</div><div className="text-3xl font-semibold">{inr(r.platform_cpp_paise)}</div></div>
        <div className="text-right"><div className="text-xs text-muted">You pay, per delivered order</div><div className="text-3xl font-semibold">{inr(r.cost_per_delivered_paise)}</div></div>
      </div>
      <div className="mt-4 flex h-4 overflow-hidden rounded-sm bg-paper" role="img" aria-label={`Real cost is ${(gap * 100).toFixed(0)}% higher than reported`}>
        <div className="bg-ink" style={{ width: `${base}%` }} />
        <div className="flex-1" style={{ background: 'repeating-linear-gradient(45deg,#b3261e 0 4px,#fff 4px 8px)' }} />
      </div>
      <p className="mt-2 text-sm text-muted">The platforms understate your real cost per order by <span className="font-semibold text-bad">{(gap * 100).toFixed(0)}%</span>. The striped part is spend on orders that were never delivered.</p>
    </div> }}</Q></Panel></div>
}
export const Overview = () => <><Reality /><Blocks blocks={[
  { kind: 'kpis', path: '/overview/summary' },
  { kind: 'line', title: 'Orders per day', path: '/overview/timeseries', x: 'date', series: [{ key: 'placed', label: 'Placed' }, { key: 'delivered', label: 'Delivered' }, { key: 'rto', label: 'RTO' }], span: 2 },
  { kind: 'bars', title: 'Where orders end up', path: '/overview/funnel', x: 'stage', y: 'count', span: 1 },
  { kind: 'table', title: 'Needs attention', path: '/overview/attention', cols: [C('type', 'Type'), C('item', 'Item'), C('signal', 'Signal'), C('impact_paise_weekly', 'Weekly impact', 'inr')] }]} /></>

export function Campaigns() {
  const [level, setLevel] = useState('campaign'), [sel, setSel] = useState<Row | null>(null), [by, setBy] = useState('state')
  const q = useData<Row[]>('/campaigns', { level }), bq = useData<Row[]>(`/campaigns/${sel?.id}/breakdown`, { by }, !!sel)
  const tab = (v: string, cur: string, set: (s: string) => void, label: string) => <button key={v} aria-pressed={cur === v} onClick={() => set(v)} className={`rounded-md border px-3 py-1.5 text-sm ${cur === v ? 'border-accent bg-accent text-white' : 'border-line bg-panel'}`}>{label}</button>
  return <div className="space-y-4">
    <div className="flex gap-2">{[['campaign', 'Campaigns'], ['adset', 'Ad sets'], ['ad', 'Ads']].map(([v, l]) => tab(v, level, v2 => { setLevel(v2); setSel(null) }, l))}</div>
    <Panel title="Platform numbers vs delivered numbers"><Q q={q}>{rows => <DataTable rows={rows} cols={campCols} onSelect={setSel} selected={sel?.id} />}</Q></Panel>
    {sel ? <Panel title={`Breakdown for ${sel.name}`} right={<div className="flex gap-2">{[['state', 'State'], ['pincode', 'Pincode'], ['courier', 'Courier'], ['placement', 'Placement']].map(([v, l]) => tab(v, by, setBy, l))}</div>}>
      <Q q={bq}>{rows => <div className="h-64"><ResponsiveContainer><BarChart data={rows}><XAxis dataKey="key" tick={{ fontSize: 12 }} /><YAxis tickFormatter={v => `${Math.round(v * 100)}%`} width={44} tick={{ fontSize: 12 }} /><Tooltip formatter={(v: number) => `${(v * 100).toFixed(0)}%`} /><Bar dataKey="delivered_pct" name="Delivered" fill="#0b6e66" /><Bar dataKey="rto_pct" name="RTO" fill="#b3261e" /></BarChart></ResponsiveContainer></div>}</Q></Panel>
      : <p className="text-sm text-muted">Select a row to see its delivered and RTO rates by state, pincode, courier or placement.</p>}
  </div>
}
export const Cac = () => <Blocks blocks={[
  { kind: 'kpis', path: '/cac/summary' },
  { kind: 'table', title: 'CAC by campaign: placed vs delivered', path: '/cac/campaigns', cols: [C('name', 'Campaign'), C('platform', 'Platform'), C('spend_paise', 'Spend', 'inr'), C('new_placed', 'New customers placed', 'int'), C('new_delivered', 'New customers delivered', 'int'), C('cac_placed_paise', 'CAC placed', 'inr'), C('cac_delivered_paise', 'CAC delivered', 'inr'), C('breakeven_paise', 'Breakeven', 'inr'), C('gap_paise', 'Gap', 'inr'), C('status', 'Status', 'status')] },
  { kind: 'line', title: 'CAC by acquisition week', path: '/cac/cohorts', x: 'week', money: true, series: [{ key: 'cac_placed', label: 'CAC placed' }, { key: 'cac_delivered', label: 'CAC delivered' }, { key: 'breakeven', label: 'Breakeven' }] }]} />
export const Skus = () => <Blocks blocks={[
  { kind: 'kpis', path: '/skus/summary' },
  { kind: 'table', title: 'SKU scorecard', path: '/skus', cols: [C('sku', 'SKU'), C('name', 'Product'), C('orders', 'Orders', 'int'), C('delivered_pct', 'Delivered', 'pct'), C('rto_pct', 'RTO', 'pct'), C('aov_paise', 'Order value', 'inr'), C('contribution_per_order_paise', 'Contribution per order', 'inr'), C('attributed_spend_paise', 'Ad spend', 'inr'), C('net_paise', 'Net after ads', 'inr'), C('action', 'Suggested action')] },
  { kind: 'bars', title: 'Net after ads by SKU', path: '/skus', x: 'name', y: 'net_paise', money: true }]} />
export const Couriers = () => <Blocks blocks={[
  { kind: 'kpis', path: '/couriers/summary' },
  { kind: 'table', title: 'Courier scorecard', path: '/couriers/scorecard', cols: [C('courier', 'Courier'), C('shipments', 'Shipments', 'int'), C('delivered_pct', 'Delivered', 'pct'), C('rto_pct', 'RTO', 'pct'), C('first_attempt_pct', 'First attempt', 'pct'), C('avg_days', 'Average days'), C('ndr_resolved_pct', 'NDR recovered', 'pct'), C('avg_freight_paise', 'Average freight', 'inr'), C('status', 'SLA')] },
  { kind: 'line', title: 'Delivery rate by courier', path: '/couriers/trend', x: 'date', pctAxis: true, series: ['Delhivery', 'DTDC', 'Velocity', 'Shiprocket'].map(k => ({ key: k, label: k })), span: 2 },
  { kind: 'table', title: 'Pincode hotspots', path: '/couriers/pincodes', cols: [C('pincode', 'Pincode'), C('state', 'State'), C('orders', 'Orders', 'int'), C('rto_pct', 'RTO', 'pct'), C('best', 'Best courier'), C('worst', 'Worst courier'), C('suggestion', 'Suggestion')], span: 1 }]} />
export const Orders = () => <Blocks blocks={[
  { kind: 'bars', title: 'Platform vs store vs delivered', path: '/reconciliation/funnel', x: 'stage', y: 'count', span: 1 },
  { kind: 'table', title: 'Reconciliation', path: '/reconciliation/funnel', cols: [C('stage', 'Stage'), C('count', 'Orders', 'int'), C('value_paise', 'Value', 'inr')], span: 2 },
  { kind: 'table', title: 'Orders with no campaign or ad found', path: '/orders/unmatched', cols: [C('id', 'Order'), C('source', 'Source'), C('utm_present', 'UTM present'), C('click_id_present', 'Click ID present'), C('reason', 'Likely reason')] }]} />
export const Alerts = () => <Blocks blocks={[
  { kind: 'kpis', path: '/data-quality' },
  { kind: 'table', title: 'Alert rules', path: '/alert-rules', cols: [C('name', 'Rule'), C('scope', 'Scope'), C('threshold', 'Threshold'), C('floor', 'Minimum before firing'), C('notify', 'Notify'), C('status', 'Status')] },
  { kind: 'table', title: 'Recent alerts', path: '/alerts', cols: [C('at', 'When'), C('rule', 'Rule'), C('item', 'Item'), C('status', 'Status')] }]} />
export type { Block }
