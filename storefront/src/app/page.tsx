import ProductGrid from '@/components/ProductGrid';
import Link from 'next/link';
export default function Home(){
 return <main className="min-h-screen bg-[#fff7ed] text-stone-900">
  <div className="bg-stone-900 text-white text-center text-sm py-2 px-4">Cash on Delivery all over Bangladesh · Easy 7-day return</div>
  <header className="sticky top-0 z-10 bg-[#fff7ed]/95 backdrop-blur border-b border-orange-100">
   <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between gap-4">
    <Link href="/" className="text-2xl font-extrabold">ShopCore<span className="text-orange-500"> BD</span></Link>
    <nav className="hidden sm:flex gap-6 text-sm font-medium"><a href="#shop">Shop</a><a href="#categories">Categories</a><a href="#trust">Why us</a></nav>
    <Link href="/cart" className="bg-orange-500 text-white px-5 py-2.5 rounded-full font-semibold">Cart</Link>
   </div>
  </header>
  <section className="mx-auto max-w-6xl px-4 py-14 grid md:grid-cols-2 gap-10 items-center">
   <div>
    <p className="text-orange-600 font-bold tracking-widest text-sm">FASHION & COSMETICS</p>
    <h1 className="text-5xl font-extrabold leading-tight mt-3">Look good.<br/>Pay at your door.</h1>
    <p className="text-stone-600 text-lg mt-4">Authentic fashion and cosmetics, delivered nationwide. Cash on delivery, bKash and Nagad — no advance needed for COD.</p>
    <a href="#shop" className="inline-block mt-7 bg-orange-500 text-white px-8 py-3.5 rounded-full font-bold">Shop now</a>
   </div>
   <div className="rounded-3xl bg-gradient-to-br from-orange-400 to-rose-400 min-h-72 flex items-end p-8 text-white shadow-xl">
    <div><p className="text-sm font-bold tracking-widest">WELCOME OFFER</p><p className="text-4xl font-extrabold mt-1">10% off first order</p><p className="mt-2">Use code <b>WELCOME10</b> at checkout</p></div>
   </div>
  </section>
  <section id="categories" className="mx-auto max-w-6xl px-4 pb-4 grid grid-cols-2 md:grid-cols-4 gap-4">
   {['Fashion','Dresses','Cosmetics','Skincare'].map(c=><a key={c} href="#shop" className="bg-white rounded-2xl border border-orange-100 p-6 text-center font-bold shadow-sm hover:shadow-md">{c}</a>)}
  </section>
  <section id="shop" className="mx-auto max-w-6xl px-4 py-10">
   <h2 className="text-3xl font-extrabold mb-6">Shop products</h2>
   <ProductGrid/>
  </section>
  <section id="trust" className="mx-auto max-w-6xl px-4 pb-14 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
   {[['Cash on Delivery','Pay when you receive'],['Easy Return','7 days, simple process'],['Authentic Products','Checked before dispatch'],['Nationwide Courier','Dhaka ৳60 · Outside ৳120']].map(([t,d])=><div key={t} className="bg-white rounded-2xl border border-orange-100 p-5"><b>{t}</b><p className="text-sm text-stone-500 mt-1">{d}</p></div>)}
  </section>
  <footer className="bg-stone-900 text-stone-300">
   <div className="mx-auto max-w-6xl px-4 py-10 grid md:grid-cols-3 gap-8">
    <div><b className="text-white text-xl">ShopCore BD</b><p className="text-sm mt-2">Fashion & cosmetics for Bangladesh.</p></div>
    <div className="text-sm grid gap-2"><b className="text-white">Help</b><span>Delivery: Dhaka ৳60, outside ৳120</span><span>Return: 7 days (opened cosmetics excluded)</span><span>Cash on Delivery available</span></div>
    <div className="text-sm grid gap-2"><b className="text-white">Payments</b><span>Cash on Delivery</span><span>bKash · Nagad · Cards via SSLCommerz</span></div>
   </div>
  </footer>
 </main>;
}
