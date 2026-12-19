'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getProducts, taka, type Product } from '@/lib/catalog';

export default function ProductGrid() {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [state, setState] = useState('Loading products…');
  useEffect(() => {
    const t = setTimeout(() => {
      getProducts(q).then((items) => { setProducts(items); setState(items.length ? '' : 'No products found.'); }).catch(() => setState('API offline. Start Django on port 8000.'));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <section className="mx-auto max-w-6xl px-6 pb-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-widest text-rose-600">Shop</p><h2 className="text-3xl font-bold">Fashion & cosmetics</h2></div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dress, serum…" className="w-full max-w-sm rounded-full border px-5 py-3 outline-none focus:border-rose-500" />
      </div>
      {state && <p className="rounded-2xl bg-stone-100 p-5 text-stone-600">{state}</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => {
          const v = p.variants[0];
          return (
            <Link key={p.id} href={`/products/${p.slug}`} className="group overflow-hidden rounded-3xl border bg-white text-stone-900 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]?.image_url} alt={p.images[0]?.alt_text || p.name} className="aspect-[4/5] w-full object-cover" />
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{p.category?.name} · {p.brand?.name}</p>
                <h3 className="mt-1 font-bold group-hover:text-rose-700">{p.name}</h3>
                {v && <p className="mt-2 text-lg font-bold">{taka(v.price_paisa)} {v.compare_at_price_paisa && <span className="text-sm font-normal text-stone-400 line-through">{taka(v.compare_at_price_paisa)}</span>}</p>}
                <p className="mt-1 text-sm text-stone-500">{p.variants.length} variant{p.variants.length === 1 ? '' : 's'}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
