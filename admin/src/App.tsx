import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api/v1'
const sections = ['Dashboard', 'Products', 'Orders', 'Payments', 'Meta', 'Settings']

type Variant = { id: string; sku: string; price_paisa: number }
type Product = {
  id: string
  name: string
  slug: string
  kind: string
  status: string
  category: { name: string } | null
  brand: { name: string } | null
  variants: Variant[]
  images: { image_url: string; alt_text: string }[]
}

const taka = (paisa: number) => `\u09f3${(paisa / 100).toLocaleString('en-BD')}`

export default function App() {
  const [health, setHealth] = useState('checking')
  const [section, setSection] = useState('Dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [q, setQ] = useState('')
  const [state, setState] = useState('')

  useEffect(() => {
    fetch(`${API_URL}/health/`).then(async (res) => {
      const data = await res.json().catch(() => ({}))
      setHealth(data.status ?? `error ${res.status}`)
    }).catch(() => setHealth('offline'))
  }, [])

  useEffect(() => {
    if (section !== 'Products') return
    const t = setTimeout(() => {
      setState('Loading products\u2026')
      fetch(`${API_URL}/products/${q ? `?q=${encodeURIComponent(q)}` : ''}`)
        .then(async (res) => {
          if (!res.ok) throw new Error('failed')
          const data = await res.json()
          const items: Product[] = Array.isArray(data) ? data : data.results
          setProducts(items)
          setState(items.length ? '' : 'No products found. Seed demo data or change search.')
        })
        .catch(() => setState('API offline. Start Django on port 8000.'))
    }, 250)
    return () => clearTimeout(t)
  }, [section, q])

  return (
    <div className="flex min-h-screen bg-neutral-50 text-neutral-900">
      <aside className="w-64 border-r bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">ShopCore BD</p>
        <h1 className="mt-1 text-2xl font-bold">Admin</h1>
        <nav className="mt-8 space-y-2">
          {sections.map((name) => (
            <button
              key={name}
              onClick={() => setSection(name)}
              className={`block w-full rounded-lg px-3 py-2 text-left hover:bg-neutral-100 ${section === name ? 'bg-neutral-900 font-semibold text-white hover:bg-neutral-900' : ''}`}
            >
              {name}
            </button>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold">{section}</h2>
          <span className="rounded-full border bg-white px-3 py-1 text-sm">API: {health}</span>
        </div>

        {section === 'Dashboard' && (
          <>
            <section className="mt-8 grid gap-4 sm:grid-cols-3">
              {['Products', 'Orders', 'Payments'].map((name) => (
                <div key={name} className="rounded-2xl border bg-white p-6">
                  <h3 className="font-semibold">{name}</h3>
                  <p className="mt-2 text-neutral-600">
                    {name === 'Products' ? 'Catalog is live. Open Products in the sidebar.' : 'Coming in next phases.'}
                  </p>
                </div>
              ))}
            </section>
            <p className="mt-8 text-sm text-neutral-500">Meta Pixel/CAPI and Bangladesh payment credentials will live in Settings, masked and encrypted server-side.</p>
          </>
        )}

        {section === 'Products' && (
          <>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search dress, serum…"
              className="mt-8 w-full max-w-md rounded-full border bg-white px-5 py-3 outline-none focus:border-neutral-900"
            />
            {state && <p className="mt-6 rounded-2xl bg-neutral-100 p-5 text-neutral-600">{state}</p>}
            {products.length > 0 && (
              <div className="mt-6 overflow-hidden rounded-2xl border bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-100 text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Brand</th>
                      <th className="px-4 py-3">Kind</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Variants</th>
                      <th className="px-4 py-3">From</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id} className="border-t">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {p.images[0] && <img src={p.images[0].image_url} alt={p.images[0].alt_text || p.name} className="h-10 w-10 rounded-lg object-cover" />}
                            <div>
                              <p className="font-semibold">{p.name}</p>
                              <p className="text-xs text-neutral-500">/{p.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">{p.category?.name ?? '\u2014'}</td>
                        <td className="px-4 py-3">{p.brand?.name ?? '\u2014'}</td>
                        <td className="px-4 py-3">{p.kind}</td>
                        <td className="px-4 py-3">{p.status}</td>
                        <td className="px-4 py-3">{p.variants.length}</td>
                        <td className="px-4 py-3 font-semibold">
                          {p.variants.length ? taka(Math.min(...p.variants.map((v) => v.price_paisa))) : '\u2014'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-4 text-sm text-neutral-500">Read-only for now. Create/edit arrives with staff login, so nobody can change the catalog without permission.</p>
          </>
        )}

        {section !== 'Dashboard' && section !== 'Products' && (
          <p className="mt-8 rounded-2xl border bg-white p-6 text-neutral-600">Coming in next phases.</p>
        )}
      </main>
    </div>
  )
}
