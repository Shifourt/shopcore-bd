'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getProduct, taka, type Product } from '@/lib/catalog';
import { addToCart } from '@/lib/cart';

function ProductDetail() {
  const slug = String(useParams().slug || '');
  const [product, setProduct] = useState<Product | null>(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => { getProduct(slug).then(setProduct).catch(() => setError('Product not found or API offline.')); }, [slug]);
  if (error) return <main className="mx-auto max-w-4xl p-10"><Link href="/" className="text-rose-700">← Back</Link><p className="mt-6">{error}</p></main>;
  if (!product) return <main className="p-10">Loading…</main>;
  const v = product.variants[selected];
  return (
    <main className="mx-auto grid text-stone-900 max-w-6xl gap-10 px-6 py-10 md:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={product.images[0]?.image_url} alt={product.name} className="aspect-[4/5] w-full rounded-3xl object-cover" />
      <section>
        <Link href="/" className="text-rose-700">← Continue shopping</Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-stone-500">{product.category?.name} · {product.brand?.name}</p>
        <h1 className="mt-2 text-4xl font-bold">{product.name}</h1>
        <p className="mt-4 text-stone-600">{product.description}</p>
        {v && <p className="mt-6 text-3xl font-bold">{taka(v.price_paisa)} {v.compare_at_price_paisa && <span className="text-lg font-normal text-stone-400 line-through">{taka(v.compare_at_price_paisa)}</span>}</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          {product.variants.map((item, i) => <button key={item.id} onClick={() => setSelected(i)} className={`rounded-full border px-4 py-2 text-stone-900 ${i === selected ? 'border-rose-600 bg-rose-600 text-white' : 'bg-white'}`}>{item.name || item.sku}</button>)}
        </div>
        <dl className="mt-8 space-y-2 rounded-3xl bg-stone-100 p-5 text-sm">
          {Object.entries(product.attributes).map(([k, val]) => <div key={k} className="flex justify-between gap-4"><dt className="capitalize text-stone-500">{k.replaceAll('_', ' ')}</dt><dd className="text-right font-medium">{val}</dd></div>)}
          <div className="flex justify-between"><dt className="text-stone-500">Return</dt><dd className="font-medium">{product.is_returnable ? 'Returnable' : 'Opened item not returnable'}</dd></div>
          {v && <div className="flex justify-between"><dt className="text-stone-500">SKU</dt><dd className="font-medium">{v.sku}</dd></div>}
        </dl>
        {v && <button onClick={() => { addToCart({ variant_id: v.id, product_name: product.name, variant_name: v.name, sku: v.sku, price_paisa: v.price_paisa, image_url: product.images[0]?.image_url || '' }); window.location.href = '/cart'; }} className="mt-8 w-full rounded-full bg-stone-900 py-4 font-semibold text-white">Add to cart</button>}
        <p className="mt-3 text-center text-sm text-stone-500">Cash on delivery · bKash · Nagad · Nationwide courier</p>
      </section>
    </main>
  );
}

export default function ProductPage() {
  return <Suspense fallback={<main className="p-10">Loading…</main>}><ProductDetail /></Suspense>;
}
