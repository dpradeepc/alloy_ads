import { ReactNode, useState } from 'react'
import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ApiError, Envelope, get, Kpi, Params, Row } from './api/client'
import { inr, num, pct } from './fmt'

export function useFilters() {
  const [sp, setSp] = useSearchParams()
  const days = Number(sp.get('days') ?? 30), platform = sp.get('platform') ?? '', matured = sp.get('matured') !== '0'
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  const params: Params = { from: iso(new Date(Date.now() - days * 864e5)), to: iso(new Date()), platform: platform || undefined, matured_only: matured }
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); n.set(k, v); setSp(n) }
  return { days, platform, matured, params, set }
}
export function useData<T>(path: string, extra: Params = {}, enabled = true) {
  const { params } = useFilters(), all = { ...params, ...extra }
  return useQuery({ queryKey: [path, all], queryFn: () => get<T>(path, all), enabled })
}
export function Q<T>({ q, children }: { q: UseQueryResult<Envelope<T>>; children: (d: T) => ReactNode }) {
  if (q.isLoading) return <div className="h-40 animate-pulse rounded-md bg-line/50" role="status" aria-label="Loading" />
  if (q.isError) return (
    <div role="alert" className="rounded-md border border-bad/40 p-4 text-sm">
      <p className="font-semibold text-bad">Could not load this data</p>
      <p className="mt-1 text-muted">{(q.error as ApiError).message}{(q.error as ApiError).requestId ? ` (request ${(q.error as ApiError).requestId})` : ''}</p>
      <button className="mt-3 rounded-md border border-line px-3 py-1.5 font-medium hover:bg-paper" onClick={() => q.refetch()}>Retry</button>
    </div>)
  return <>{children(q.data!.data)}</>
}
export const Panel = ({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) => (
  <section className="min-w-0 rounded-[10px] border border-line bg-panel p-4">
    {(title || right) && <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-[15px] font-semibold">{title}</h2>{right}</div>}
    {children}
  </section>)

const unitFmt = (v: number, u: Kpi['unit']) => u === 'paise' ? inr(v, true) : u === 'pct' ? pct(v) : u === 'days' ? `${v.toFixed(1)} days` : num(v)
export function KpiGrid({ kpis }: { kpis: Kpi[] }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{kpis.map(k => {
    const d = k.previous ? (k.value - k.previous) / k.previous : 0
    const good = k.good ? (k.good === 'up') === d >= 0 : true
    return <div key={k.key} className="rounded-[10px] border border-line bg-panel p-4">
      <div className="text-xs text-muted">{k.label}</div>
      <div className="mt-1 text-2xl font-semibold">{unitFmt(k.value, k.unit)}</div>
      {k.previous !== undefined && <div className={`mt-1 text-xs ${good ? 'text-good' : 'text-bad'}`}>{d >= 0 ? '+' : '−'}{Math.abs(d * 100).toFixed(1)}% vs previous period</div>}
      {k.sample_size && <div className="text-xs text-muted">{num(k.sample_size)} orders</div>}
    </div>
  })}</div>
}
const STATUS: Record<string, [string, string]> = {
  below_breakeven: ['Under breakeven', 'text-good border-good/50'], near_breakeven: ['Near breakeven', 'text-warn border-warn/50'],
  above_breakeven: ['Over breakeven', 'text-bad border-bad/50'], insufficient_data: ['Not enough data', 'text-muted border-line'] }
export const StatusPill = ({ s }: { s: string }) => { const [t, c] = STATUS[s] ?? [s, 'text-muted border-line']; return <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${c}`}>{t}</span> }

export interface Col { key: string; header: string; fmt?: 'inr' | 'pct' | 'int' | 'days' | 'status' | 'maturity' | 'text' }
const isNum = (c: Col) => !!c.fmt && !['status', 'maturity', 'text'].includes(c.fmt)
const cell = (r: Row, c: Col): ReactNode => {
  const v = r[c.key]
  switch (c.fmt) {
    case 'inr': return inr(v); case 'pct': return pct(v); case 'int': return num(v); case 'days': return `${v} d`
    case 'status': return <StatusPill s={v} />
    case 'maturity': return <span className={`rounded-full border px-2 py-0.5 text-xs ${v === 'matured' ? 'border-line' : 'border-dashed border-muted text-muted'}`}>{v === 'matured' ? 'Matured' : 'Projected'}</span>
    default: return v
  }
}
export function DataTable({ rows, cols, onSelect, selected }: { rows: Row[]; cols: Col[]; onSelect?: (r: Row) => void; selected?: string }) {
  const [sort, setSort] = useState<{ k: string; d: 1 | -1 } | null>(null)
  const data = sort ? [...rows].sort((a, b) => (a[sort.k] > b[sort.k] ? 1 : -1) * sort.d) : rows
  if (!rows.length) return <p className="text-sm text-muted">Nothing here for the selected filters. Widen the date range or clear the platform filter.</p>
  return <div className="overflow-x-auto"><table className="w-full text-sm">
    <thead><tr className="border-b border-line text-left text-muted">{cols.map(c => <th key={c.key} className={`whitespace-nowrap px-2 py-2 font-medium ${isNum(c) ? 'text-right' : ''}`}>
      <button onClick={() => setSort(s => s?.k === c.key ? { k: c.key, d: (-s.d) as 1 | -1 } : { k: c.key, d: -1 })}>{c.header}{sort?.k === c.key ? (sort.d === 1 ? ' ▲' : ' ▼') : ''}</button></th>)}</tr></thead>
    <tbody>{data.map((r, i) => <tr key={r.id ?? i} className={`border-b border-line/60 ${selected && r.id === selected ? 'bg-accent/10' : ''}`}>
      {cols.map((c, j) => <td key={c.key} className={`whitespace-nowrap px-2 py-2 ${isNum(c) ? 'text-right' : ''}`}>
        {j === 0 && onSelect ? <button className="text-left font-medium hover:underline" onClick={() => onSelect(r)}>{cell(r, c)}</button> : cell(r, c)}</td>)}</tr>)}</tbody></table></div>
}
const COLORS = ['#1e2b2f', '#0b6e66', '#b3261e', '#8f5200']
export type Block =
  | { kind: 'kpis'; path: string }
  | { kind: 'table'; title: string; path: string; cols: Col[]; span?: 1 | 2 | 3 }
  | { kind: 'line'; title: string; path: string; x: string; series: { key: string; label: string }[]; money?: boolean; pctAxis?: boolean; span?: 1 | 2 | 3 }
  | { kind: 'bars'; title: string; path: string; x: string; y: string; money?: boolean; span?: 1 | 2 | 3 }
const SPAN = { 1: '', 2: 'lg:col-span-2', 3: 'lg:col-span-3' }
const tick = { fontSize: 12, fill: '#5b6b68' }
function Chart({ b, rows }: { b: Extract<Block, { kind: 'line' | 'bars' }>; rows: Row[] }) {
  const f = (v: number) => b.kind === 'line' && b.pctAxis ? pct(v, 0) : b.money ? inr(v, true) : num(v)
  return <div className="h-64"><ResponsiveContainer>{b.kind === 'line' ?
    <LineChart data={rows}><CartesianGrid stroke="#d3dbd8" vertical={false} /><XAxis dataKey={b.x} tick={tick} minTickGap={24} /><YAxis tick={tick} tickFormatter={f} width={56} /><Tooltip formatter={(v: number) => f(v)} />
      {b.series.map((s, i) => <Line key={s.key} dataKey={s.key} name={s.label} stroke={COLORS[i % 4]} strokeWidth={2} dot={false} />)}</LineChart> :
    <BarChart data={rows} layout="vertical" margin={{ left: 24 }}><CartesianGrid stroke="#d3dbd8" horizontal={false} /><XAxis type="number" tick={tick} tickFormatter={f} /><YAxis type="category" dataKey={b.x} tick={tick} width={150} /><Tooltip formatter={(v: number) => f(v)} /><Bar dataKey={b.y} fill="#0b6e66" radius={[0, 3, 3, 0]} /></BarChart>}
  </ResponsiveContainer></div>
}
function BlockView({ b }: { b: Block }) {
  const q = useData<any>(b.path)
  if (b.kind === 'kpis') return <div className="lg:col-span-3"><Q q={q}>{d => <KpiGrid kpis={d.kpis} />}</Q></div>
  return <div className={SPAN[b.span ?? 3]}><Panel title={b.title}><Q q={q}>{d => b.kind === 'table' ? <DataTable rows={d} cols={b.cols} /> : <Chart b={b} rows={d} />}</Q></Panel></div>
}
export const Blocks = ({ blocks }: { blocks: Block[] }) => <div className="grid gap-4 lg:grid-cols-3">{blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>
