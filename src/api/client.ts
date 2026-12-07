import { z } from 'zod'
export type Params = Record<string, string | number | boolean | undefined>
export type Row = Record<string, any>
export interface Meta { currency?: string; indicative?: boolean; data_freshness?: Record<string, string>; next_cursor?: string | null }
export interface Envelope<T> { data: T; meta: Meta }
export type Status = 'below_breakeven' | 'near_breakeven' | 'above_breakeven' | 'insufficient_data'
export interface Kpi { key: string; label: string; value: number; unit: 'paise' | 'pct' | 'count' | 'days'; previous?: number; good?: 'up' | 'down'; sample_size?: number; note?: string }

// Switch with VITE_API_MODE=mock|live. Everything else in the app is identical in both modes.
export const isMock = (import.meta.env.VITE_API_MODE ?? 'mock') === 'mock'
const BASE = import.meta.env.VITE_API_URL ?? ''
const Env = z.object({ data: z.unknown(), meta: z.record(z.unknown()).default({}) })

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public requestId?: string) { super(message) }
}
// Replace with your OIDC client when auth is ready.
let tokenProvider: () => string | null = () => localStorage.getItem('access_token')
export const setTokenProvider = (f: () => string | null) => { tokenProvider = f }

const qs = (p: Params) => {
  const u = new URLSearchParams()
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '') u.set(k, String(v))
  const s = u.toString(); return s ? `?${s}` : ''
}
export async function api<T>(method: 'GET' | 'POST' | 'PATCH', path: string, params: Params = {}, body?: unknown): Promise<Envelope<T>> {
  let raw: unknown
  if (isMock) {
    const { mockHandle } = await import('./mock') // mock code is not shipped in live builds
    raw = await mockHandle(method, path, params, body)
  } else {
    const t = tokenProvider()
    const res = await fetch(`${BASE}/v1${path}${method === 'GET' ? qs(params) : ''}`, {
      method, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) { const e = (json as any).error ?? {}; throw new ApiError(e.code ?? 'internal', e.message ?? res.statusText, res.status, e.request_id) }
    raw = json
  }
  return Env.parse(raw) as Envelope<T>
}
export const get = <T,>(path: string, params: Params = {}) => api<T>('GET', path, params)
