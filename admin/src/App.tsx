import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api/v1'
const sections = ['Dashboard','Products','Orders','Payments','Meta','Settings']

export default function App() {
  const [health, setHealth] = useState('checking')
  useEffect(() => {
    fetch(`${API_URL}/health/`).then(async (res) => {
      const data = await res.json().catch(() => ({}))
      setHealth(data.status ?? `error ${res.status}`)
    }).catch(() => setHealth('offline'))
  }, [])
  return (
    <div className="flex min-h-screen bg-neutral-50 text-neutral-900">
      <aside className="w-64 border-r bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">ShopCore BD</p>
        <h1 className="mt-1 text-2xl font-bold">Admin</h1>
        <nav className="mt-8 space-y-2">
          {sections.map((name) => <div key={name} className="rounded-lg px-3 py-2 hover:bg-neutral-100">{name}</div>)}
        </nav>
      </aside>
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold">Dashboard</h2>
          <span className="rounded-full border bg-white px-3 py-1 text-sm">API: {health}</span>
        </div>
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {['Products','Orders','Payments'].map((name) => (
            <div key={name} className="rounded-2xl border bg-white p-6"><h3 className="font-semibold">{name}</h3><p className="mt-2 text-neutral-600">Coming in next phases.</p></div>
          ))}
        </section>
        <p className="mt-8 text-sm text-neutral-500">Meta Pixel/CAPI and Bangladesh payment credentials will live in Settings, masked and encrypted server-side.</p>
      </main>
    </div>
  )
}
