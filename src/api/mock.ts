import { ApiError, Params, Row } from './client'
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
let s = 7
const r = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const BE = 45000 // breakeven cost per delivered order, paise
const status = (cpd: number, n: number) => n < 20 ? 'insufficient_data' : cpd > BE * 1.05 ? 'above_breakeven' : cpd > BE * 0.9 ? 'near_breakeven' : 'below_breakeven'
function perf(): Row {
  const spend = Math.round(4000 + r() * 22000) * 100
  const orders = Math.max(5, Math.round(spend / 100 / (160 + r() * 260)))
  const resolved = Math.round(orders * (0.55 + r() * 0.4))
  const delivered = Math.max(1, Math.round(resolved * (0.5 + r() * 0.4)))
  const cpd = Math.round(spend / delivered)
  return { spend_paise: spend, orders_placed: orders, platform_purchases: orders + Math.round(r() * 6), platform_cpp_paise: Math.round(spend / orders),
    delivered, delivered_pct: +(delivered / resolved).toFixed(3), rto_pct: +(1 - delivered / resolved).toFixed(3), cost_per_delivered_paise: cpd,
    breakeven_paise: BE, contribution_paise: Math.round(delivered * BE * 1.15 - spend), maturity: resolved / orders > 0.8 ? 'matured' : 'projected',
    sample_size: orders, status: status(cpd, orders) }
}
const names = ['Summer Combo', 'Kitchen Gadgets', 'Hair Care Kit', 'Fitness Band', 'Home Decor', 'Kids Toys']
const rows: Row[] = []
names.forEach((c, i) => {
  const platform = i % 2 ? 'google' : 'meta'
  rows.push({ id: `c${i}`, level: 'campaign', name: c, platform, ...perf() })
  for (let a = 0; a < 2; a++) {
    rows.push({ id: `c${i}s${a}`, level: 'adset', parent: `c${i}`, name: `${c}, audience ${a + 1}`, platform, ...perf() })
    for (let d = 0; d < 2; d++) rows.push({ id: `c${i}s${a}a${d}`, level: 'ad', parent: `c${i}s${a}`, name: `${c}, audience ${a + 1}, video ${d + 1}`, platform, ...perf() })
  }
})
const camps = (p: Params) => rows.filter(x => x.level === 'campaign' && (!p.platform || x.platform === p.platform))
const sum = (a: Row[], k: string) => a.reduce((t, x) => t + x[k], 0)
const prev = (v: number) => v * (0.88 + r() * 0.22)
const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toISOString().slice(0, 10))
const couriers = ['Delhivery', 'DTDC', 'Velocity', 'Shiprocket']
const kpi = (key: string, label: string, value: number, unit: string, good: string, n?: number, note?: string) => ({ key, label, value, unit, previous: prev(value), good, sample_size: n, note })

const routes: [string, RegExp, (p: Params, m: RegExpMatchArray, b?: unknown) => unknown][] = [
  ['GET', /^\/overview\/summary$/, p => {
    const c = camps(p), sp = sum(c, 'spend_paise'), pl = sum(c, 'orders_placed'), dl = sum(c, 'delivered')
    return { kpis: [kpi('spend', 'Ad spend', sp, 'paise', 'down'), kpi('placed', 'Orders placed', pl, 'count', 'up'), kpi('dp', 'Delivered', dl / (pl * 0.85), 'pct', 'up', pl),
      kpi('rto', 'RTO', 1 - dl / (pl * 0.85), 'pct', 'down', pl), kpi('cpd', 'Cost per delivered order', sp / dl, 'paise', 'down', dl), kpi('contrib', 'Contribution (indicative)', sum(c, 'contribution_paise'), 'paise', 'up')],
      reality: { platform_cpp_paise: Math.round(sp / pl), cost_per_delivered_paise: Math.round(sp / dl) } }
  }],
  ['GET', /^\/overview\/timeseries$/, () => days(30).map(date => { const placed = Math.round(70 + r() * 50); return { date, placed, delivered: Math.round(placed * (0.5 + r() * 0.15)), rto: Math.round(placed * (0.2 + r() * 0.1)) } })],
  ['GET', /^\/overview\/funnel$/, () => [['Placed', 1000], ['Confirmed', 840], ['Shipped', 790], ['Delivered', 520], ['RTO or lost', 270]].map(([stage, count]) => ({ stage, count }))],
  ['GET', /^\/overview\/attention$/, () => [
    { type: 'Ad', item: 'Kitchen Gadgets, audience 1, video 2', signal: 'Cost per delivered order is 40% over breakeven', impact_paise_weekly: 820000 },
    { type: 'Courier', item: 'DTDC in 5 Telangana pincodes', signal: 'RTO is double the other couriers', impact_paise_weekly: 450000 },
    { type: 'Data', item: 'Attribution coverage', signal: 'Fell from 85% to 62% since yesterday', impact_paise_weekly: 0 }] ],
  ['GET', /^\/campaigns$/, p => rows.filter(x => x.level === (p.level ?? 'campaign') && (!p.platform || x.platform === p.platform))],
  ['GET', /^\/campaigns\/([^/]+)\/breakdown$/, p => {
    const keys: Record<string, string[]> = { state: ['Telangana', 'Maharashtra', 'Uttar Pradesh', 'Bihar', 'Karnataka'], courier: couriers, pincode: ['500001', '400001', '226001', '800001', '560001'], placement: ['Feed', 'Reels', 'Stories', 'Search'] }
    return (keys[String(p.by ?? 'state')] ?? keys.state).map(k => ({ key: k, orders: Math.round(30 + r() * 200), delivered_pct: +(0.45 + r() * 0.4).toFixed(2), rto_pct: +(0.1 + r() * 0.35).toFixed(2) }))
  }],
  ['GET', /^\/cac\/summary$/, p => { const c = camps(p), sp = sum(c, 'spend_paise'); return { kpis: [kpi('cacp', 'CAC on placed orders', sp / (sum(c, 'orders_placed') * 0.7), 'paise', 'down'), kpi('cacd', 'CAC on delivered orders', sp / (sum(c, 'delivered') * 0.7), 'paise', 'down'), kpi('be', 'Breakeven CAC', BE, 'paise', 'up'), kpi('rep', 'Repeat rate', 0.18, 'pct', 'up')] } }],
  ['GET', /^\/cac\/campaigns$/, p => camps(p).map(c => { const np = Math.round(c.orders_placed * 0.7), nd = Math.max(1, Math.round(c.delivered * 0.7)), cd = Math.round(c.spend_paise / nd)
    return { id: c.id, name: c.name, platform: c.platform, spend_paise: c.spend_paise, new_placed: np, new_delivered: nd, cac_placed_paise: Math.round(c.spend_paise / np), cac_delivered_paise: cd, breakeven_paise: BE, gap_paise: cd - BE, sample_size: np, status: status(cd, np) } })],
  ['GET', /^\/cac\/cohorts$/, () => Array.from({ length: 10 }, (_, i) => ({ week: `W${i + 1}`, cac_placed: Math.round(26000 + r() * 8000), cac_delivered: Math.round(42000 + r() * 16000), breakeven: BE }))],
  ['GET', /^\/skus\/summary$/, () => ({ kpis: [kpi('n', 'Active SKUs', 8, 'count', 'up'), kpi('dp', 'Delivered', 0.61, 'pct', 'up'), kpi('cpo', 'Contribution per order', 6200, 'paise', 'up'), kpi('bad', 'SKUs under breakeven', 2, 'count', 'down')] })],
  ['GET', /^\/skus$/, () => ['Combo pack', 'Peeler set', 'Hair oil', 'Fitness band', 'Wall clock', 'Toy car', 'Spice rack', 'LED strip'].map((name, i) => { const o = Math.round(80 + r() * 400), dp = 0.45 + r() * 0.4, aov = Math.round(35000 + r() * 30000), cpo = Math.round(-4000 + r() * 16000), ad = Math.round(o * (8000 + r() * 6000)), tc = Math.round(o * dp * cpo * 1.6), net = tc - ad
    return { id: `SKU-${i + 1}`, sku: `SKU-${i + 1}`, name, orders: o, delivered_pct: +dp.toFixed(3), rto_pct: +(1 - dp).toFixed(3), aov_paise: aov, contribution_per_order_paise: cpo, total_contribution_paise: tc, attributed_spend_paise: ad, net_paise: net, action: net > 0 ? 'Scale' : dp < 0.55 ? 'Fix RTO' : 'Review ads' } })],
  ['GET', /^\/couriers\/summary$/, () => ({ kpis: [kpi('dr', 'Delivery rate', 0.63, 'pct', 'up'), kpi('rto', 'RTO rate', 0.27, 'pct', 'down'), kpi('fa', 'First-attempt delivery', 0.71, 'pct', 'up'), kpi('tat', 'Average delivery time', 4.2, 'days', 'down'), kpi('ndr', 'NDR cases recovered', 0.46, 'pct', 'up')] })],
  ['GET', /^\/couriers\/scorecard$/, p => couriers.filter(c => !p.courier || c === p.courier).map(c => ({ id: c, courier: c, shipments: Math.round(300 + r() * 900), delivered_pct: +(0.55 + r() * 0.25).toFixed(3), rto_pct: +(0.15 + r() * 0.2).toFixed(3), first_attempt_pct: +(0.6 + r() * 0.2).toFixed(3), avg_days: +(3 + r() * 3).toFixed(1), ndr_resolved_pct: +(0.35 + r() * 0.3).toFixed(3), avg_freight_paise: Math.round(5500 + r() * 3000), status: r() > 0.5 ? 'Within SLA' : 'Below SLA' }))],
  ['GET', /^\/couriers\/trend$/, () => days(30).map(date => ({ date, ...Object.fromEntries(couriers.map(c => [c, +(0.5 + r() * 0.3).toFixed(3)])) }))],
  ['GET', /^\/couriers\/pincodes$/, () => ['500081', '500032', '226010', '800014', '110044', '560066'].map(pin => ({ id: pin, pincode: pin, state: pin[0] === '5' ? 'Telangana' : 'Other', orders: Math.round(40 + r() * 160), rto_pct: +(0.25 + r() * 0.3).toFixed(3), best: pick(couriers), worst: pick(couriers), suggestion: 'Reallocate or restrict COD' }))],
  ['GET', /^\/reconciliation\/funnel$/, () => [['Meta-reported purchases', 612], ['Google-reported conversions', 410], ['Store orders', 880], ['Shipped', 790], ['Delivered', 520], ['RTO or lost', 270]].map(([stage, count]) => ({ stage, count, value_paise: Number(count) * 49900 }))],
  ['GET', /^\/orders\/unmatched$/, () => Array.from({ length: 8 }, (_, i) => ({ id: `ORD-${100200 + i}`, source: i % 3 ? 'Shopify' : 'Custom site', utm_present: i % 2 ? 'Yes' : 'No', click_id_present: 'No', reason: i % 2 ? 'No ad ID in UTM' : 'No UTM or click ID' }))],
  ['GET', /^\/alert-rules$/, () => [{ id: 'r1', name: 'Cost per delivered order high', scope: 'All Meta campaigns', threshold: 'Over ₹450', floor: '₹5,000 spend, 30 orders', notify: 'Email, Slack', status: 'On' }, { id: 'r2', name: 'RTO high', scope: 'Each courier', threshold: 'Over 35%', floor: '50 orders', notify: 'Slack', status: 'On' }]],
  ['GET', /^\/alerts$/, () => [{ id: 'a1', at: '2 hours ago', rule: 'RTO high', item: 'DTDC', status: 'Open' }, { id: 'a2', at: 'Yesterday', rule: 'Cost per delivered order high', item: 'Kitchen Gadgets', status: 'Acknowledged' }]],
  ['GET', /^\/data-quality$/, () => ({ kpis: [kpi('cov', 'Orders matched to an ad', 0.82, 'pct', 'up'), kpi('unm', 'Products without SKU mapping', 14, 'count', 'down'), kpi('dup', 'Duplicate orders', 3, 'count', 'down')], freshness: { orders_at: new Date(Date.now() - 12 * 6e4).toISOString(), ads_at: new Date(Date.now() - 5 * 36e5).toISOString(), couriers_at: new Date(Date.now() - 40 * 6e4).toISOString() } })],
]
function pick<T>(a: T[]) { return a[Math.floor(r() * a.length)] }

export async function mockHandle(method: string, path: string, p: Params, body?: unknown) {
  await sleep(200)
  const h = routes.find(([m, re]) => m === method && re.test(path))
  if (!h) throw new ApiError('not_found', `No mock for ${method} ${path}`, 404)
  const now = Date.now()
  return { data: h[2](p, path.match(h[1])!, body), meta: { currency: 'INR', indicative: true, data_freshness: { orders_at: new Date(now - 12 * 6e4).toISOString(), ads_at: new Date(now - 5 * 36e5).toISOString() } } }
}
