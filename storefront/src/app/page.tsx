import ProductGrid from '@/components/ProductGrid';
import { Suspense } from 'react';
import { getApiHealth } from '@/lib/api';

async function HealthBadge() {
  const health = await getApiHealth();
  return <Suspense fallback={<span className="rounded-full border px-3 py-1 text-sm">API: checking</span>}><HealthBadge /></Suspense>;
}

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10">
      <header className="flex items-center justify-between border-b pb-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-neutral-500">ShopCore BD</p>
          <h1 className="text-3xl font-bold">Fashion &amp; Cosmetics</h1>
        </div>
        <Suspense fallback={<span className="rounded-full border px-3 py-1 text-sm">API: checking</span>}><HealthBadge /></Suspense>
      </header>
      <section className="py-16">
        <h2 className="max-w-2xl text-5xl font-bold leading-tight">A Bangladesh-first headless store, built step by step.</h2>
        <p className="mt-6 max-w-xl text-lg text-neutral-600">Catalog, checkout, bKash/Nagad-ready payments, couriers, and Meta events will connect to the Django API.</p>
      </section>
      <section className="grid gap-4 pb-16 sm:grid-cols-3">
        {['Fashion', 'Cosmetics', 'New arrivals'].map((name) => (
          <div key={name} className="rounded-2xl border p-6">
            <h3 className="text-xl font-semibold">{name}</h3>
            <p className="mt-2 text-neutral-600">Products coming in Phase 2.</p>
          </div>
        ))}
      </section>
      <ProductGrid />
      <footer className="mt-auto border-t pt-6 text-sm text-neutral-500">Cash on delivery · bKash · Nagad · Nationwide courier</footer>
    </main>
  );
}
