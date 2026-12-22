"use client";
import ProductGrid from '@/components/ProductGrid';
import Link from 'next/link';
import {useEffect,useState} from 'react';
const T={
 en:{top:'Cash on Delivery all over Bangladesh · Easy 7-day return',shop:'Shop',cats:'Categories',why:'Why us',cart:'Cart',kicker:'FASHION & COSMETICS',h1a:'Look good.',h1b:'Pay at your door.',sub:'Authentic fashion and cosmetics, delivered nationwide. Cash on delivery, bKash and Nagad.',cta:'Shop now',offer:'WELCOME OFFER',off:'10% off first order',code:'Use code',checkout:'at checkout',products:'Shop products',home:'Home',track:'Track',
 trust:[['Cash on Delivery','Pay when you receive'],['Easy Return','7 days, simple process'],['Authentic Products','Checked before dispatch'],['Nationwide Courier','Dhaka ৳60 · Outside ৳120']]},
 bn:{top:'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি · সহজ ৭ দিনের রিটার্ন',shop:'কিনুন',cats:'ক্যাটাগরি',why:'কেন আমরা',cart:'কার্ট',kicker:'ফ্যাশন ও কসমেটিকস',h1a:'দারুণ লুক।',h1b:'টাকা দিন দরজায়।',sub:'খাঁটি ফ্যাশন ও কসমেটিকস, সারা দেশে ডেলিভারি। ক্যাশ অন ডেলিভারি, বিকাশ ও নগদ।',cta:'এখনই কিনুন',offer:'স্বাগত অফার',off:'প্রথম অর্ডারে ১০% ছাড়',code:'কোড ব্যবহার করুন',checkout:'চেকআউটে',products:'পণ্য কিনুন',home:'হোম',track:'ট্র্যাক',
 trust:[['ক্যাশ অন ডেলিভারি','পণ্য পেয়ে টাকা দিন'],['সহজ রিটার্ন','৭ দিন, সহজ প্রক্রিয়া'],['খাঁটি পণ্য','পাঠানোর আগে যাচাই'],['সারা দেশে কুরিয়ার','ঢাকা ৳৬০ · বাইরে ৳১২০']]}
};
export default function Home(){
 const[lang,setLang]=useState<'en'|'bn'>('en');
 useEffect(()=>{const s=localStorage.getItem('shopcore-lang');if(s==='bn'||s==='en')setLang(s)},[]);
 const toggle=()=>{const n=lang==='en'?'bn':'en';setLang(n);localStorage.setItem('shopcore-lang',n)};
 const t=T[lang];
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-20 sm:pb-0">
  <div className="bg-[#111827] text-white text-center text-sm py-2 px-4">{t.top}</div>
  <header className="sticky top-0 z-10 bg-[#fff6ed]/95 backdrop-blur border-b border-orange-100">
   <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between gap-3">
    <Link href="/" className="text-2xl font-extrabold">ShopCore<span className="text-orange-500"> BD</span></Link>
    <nav className="hidden sm:flex gap-6 text-sm font-bold uppercase tracking-widest"><a href="/shop">{t.shop}</a><a href="#categories">{t.cats}</a><a href="#trust">{t.why}</a></nav>
    <div className="flex gap-2">
     <button onClick={toggle} className="border border-orange-200 bg-white px-4 py-2.5 rounded-full font-bold">{lang==='en'?'বাংলা':'English'}</button>
     <Link href="/cart" className="hidden sm:block bg-[#111827] text-white px-5 py-2.5 rounded-full font-bold hover:bg-orange-500">{t.cart}</Link>
    </div>
   </div>
  </header>
  <section className="relative overflow-hidden">
   <div className="absolute top-10 right-10 w-96 h-96 bg-orange-500/10 blur-[120px] rounded-full"/>
   <div className="relative mx-auto max-w-6xl px-4 py-14 grid md:grid-cols-2 gap-10 items-center">
    <div>
     <div className="flex items-center gap-2"><div className="w-8 h-px bg-orange-500"/><span className="text-xs font-bold text-orange-600 tracking-widest">{t.kicker}</span></div>
     <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.05] tracking-tight mt-4">{t.h1a}<br/><span className="italic text-orange-500">{t.h1b}</span></h1>
     <p className="text-stone-600 text-lg mt-5 max-w-md">{t.sub}</p>
     <a href="/shop" className="inline-block mt-7 bg-[#111827] text-white px-10 py-4 rounded-2xl font-black hover:bg-orange-500">{t.cta} →</a>
    </div>
    <div className="rounded-[48px] bg-gradient-to-br from-orange-400 to-rose-400 min-h-80 flex items-end p-8 text-white shadow-2xl">
     <div><p className="text-sm font-bold tracking-widest">{t.offer}</p><p className="text-4xl font-extrabold mt-1">{t.off}</p><p className="mt-2">{t.code} <b>WELCOME10</b> {t.checkout}</p></div>
    </div>
   </div>
  </section>
  <section id="categories" className="mx-auto max-w-6xl px-4 pb-4 grid grid-cols-2 md:grid-cols-4 gap-4">
   {['Fashion','Dresses','Cosmetics','Skincare'].map(c=><a key={c} href="/shop" className="bg-white rounded-2xl border border-orange-100 p-6 text-center font-bold shadow-sm">{c}</a>)}
  </section>
  <section id="shop" className="mx-auto max-w-6xl px-4 py-10"><h2 className="text-3xl font-extrabold mb-6">{t.products}</h2><ProductGrid/></section>
  <section id="featured-collections" className="mx-auto max-w-6xl px-4 pb-14">
   <h2 className="text-3xl font-extrabold mb-6">{lang==='bn'?'বিশেষ কালেকশন':'Featured collections'}</h2>
   <div className="grid md:grid-cols-3 gap-4">
    {[['👗',lang==='bn'?'ফ্যাশন':'Fashion',lang==='bn'?'পোশাক, প্রতিদিনের স্টাইল':'Clothing, everyday style','from-orange-400 to-rose-400'],
      ['💄',lang==='bn'?'কসমেটিকস':'Cosmetics',lang==='bn'?'খাঁটি, মেয়াদ যাচাই করা':'Authentic, expiry checked','from-rose-400 to-pink-500'],
      ['🧴',lang==='bn'?'স্কিনকেয়ার':'Skincare',lang==='bn'?'ত্বকের যত্ন, সঠিক পণ্য':'Skin care, right product','from-amber-400 to-orange-500']].map(([icon,name,sub,grad])=>
     <Link key={name} href="/shop" className={`rounded-[32px] p-8 text-white bg-gradient-to-br ${grad} hover:scale-[1.02] transition`}>
      <span className="text-4xl">{icon}</span><h3 className="text-2xl font-extrabold mt-4">{name}</h3><p className="opacity-90 mt-1">{sub}</p>
      <span className="inline-block mt-5 bg-white text-[#111827] font-black px-4 py-2 rounded-full text-sm">{lang==='bn'?'কিনুন →':'Shop now →'}</span>
     </Link>)}
   </div>
   <div className="grid md:grid-cols-3 gap-4 mt-10 text-center">
    {[['1',lang==='bn'?'পণ্য বেছে নিন':'Pick your product',lang==='bn'?'সাইজ/রঙ সিলেক্ট করুন':'Choose size or shade'],
      ['2',lang==='bn'?'অর্ডার করুন':'Place order',lang==='bn'?'ক্যাশ অন ডেলিভারি বা অনলাইন':'COD or pay online'],
      ['3',lang==='bn'?'পেয়ে টাকা দিন':'Pay at your door',lang==='bn'?'২৪-৪৮ ঘণ্টায় ডেলিভারি':'Delivered in 24-48 hours']].map(([n,title,sub])=>
     <div key={n} className="bg-white rounded-3xl border border-orange-100 p-6">
      <span className="inline-flex w-10 h-10 items-center justify-center rounded-full bg-orange-500 text-white font-black">{n}</span>
      <h3 className="font-extrabold mt-3">{title}</h3><p className="text-sm text-stone-500 mt-1">{sub}</p>
     </div>)}
   </div>
  </section>
  <section id="trust" className="mx-auto max-w-6xl px-4 pb-14 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
   {t.trust.map(([a,b])=><div key={a} className="bg-white rounded-2xl border border-orange-100 p-5"><b>{a}</b><p className="text-sm text-stone-500 mt-1">{b}</p></div>)}
  </section>
  <footer className="bg-[#111827] text-stone-300"><div className="mx-auto max-w-6xl px-4 py-10 grid md:grid-cols-3 gap-8">
   <div><b className="text-white text-xl">ShopCore BD</b><p className="text-sm mt-2">Fashion & cosmetics for Bangladesh.</p></div>
   <div className="text-sm grid gap-2"><b className="text-white">Help</b><span>Delivery: Dhaka ৳60, outside ৳120</span><span>Return: 7 days (opened cosmetics excluded)</span></div>
   <div className="text-sm grid gap-2"><b className="text-white">Payments</b><span>Cash on Delivery</span><span>bKash · Nagad · Cards via SSLCommerz</span></div>
  </div></footer>
  <nav className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-orange-100 grid grid-cols-4 text-center text-xs font-bold py-2">
   <Link href="/" className="py-1">⌂<br/>{t.home}</Link><a href="/shop" className="py-1">▦<br/>{t.shop}</a><Link href="/cart" className="py-1">🛒<br/>{t.cart}</Link><Link href="/track-order" className="py-1">◎<br/>{t.track}</Link>
  </nav>
 </main>;
}
