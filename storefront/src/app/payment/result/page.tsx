'use client';
import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
function Result(){const p=useSearchParams();const status=p.get('status')||'unknown';const order=p.get('order')||'';const ok=status==='paid';return <main className="mx-auto max-w-2xl px-6 py-16"><section className="rounded-3xl bg-white p-8 text-stone-900 shadow"><h1 className="text-3xl font-bold">{ok?'Payment successful':'Payment not completed'}</h1><p className="mt-4">Order {order} · Status: {status}</p><p className="mt-2 text-stone-500">{ok?'Your order is confirmed.':'No money was confirmed. You can try again or choose cash on delivery.'}</p><Link href="/" className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 font-semibold text-white">Continue shopping</Link></section></main>}
export default function Page(){return <Suspense fallback={<main className="p-10">Loading…</main>}><Result/></Suspense>}
