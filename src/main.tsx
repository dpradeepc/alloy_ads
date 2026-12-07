import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import { Shell } from './Shell'
import { Alerts, Cac, Campaigns, Couriers, Orders, Overview, Skus } from './pages'
const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } } })
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={qc}><BrowserRouter><Routes><Route element={<Shell />}>
    <Route index element={<Overview />} /><Route path="campaigns" element={<Campaigns />} /><Route path="cac" element={<Cac />} /><Route path="skus" element={<Skus />} />
    <Route path="couriers" element={<Couriers />} /><Route path="orders" element={<Orders />} /><Route path="alerts" element={<Alerts />} />
  </Route></Routes></BrowserRouter></QueryClientProvider>)
