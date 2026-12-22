"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {getProducts,taka,type Product} from '@/lib/catalog';
export default function ProductGrid(){
 const[products,setProducts]=useState<Product[]>([]);
 const[q,setQ]=useState('');const[cat,setCat]=useState('');
 const[state,setState]=useState('Loading products…');
 const[bn,setBn]=useState(false);
 useEffect(()=>{setBn(localStorage.getItem('shopcore-lang')==='bn')},[]);
 useEffect(()=>{const t=setTimeout(()=>{getProducts(q,cat).then(items=>{setProducts(items);setState(items.length?'':(bn?'কোনো পণ্য পাওয়া যায়নি।':'No products found.'))}).catch(()=>setState('API offline. Start Django on port 8000.'))},250);return()=>clearTimeout(t)},[q,cat,bn]);
 return <section>
  <div className="flex flex-wrap gap-2 mb-4">{[['',bn?'সব':'All'],['fashion','Fashion'],['dresses','Dresses'],['cosmetics','Cosmetics'],['skincare','Skincare']].map(([slug,label])=><button key={slug} onClick={()=>setCat(slug)} className={`px-4 py-2 rounded-full font-bold border ${cat===slug?'bg-[#111827] text-white border-[#111827]':'bg-white border-orange-200'}`}>{label}</button>)}</div>
  <input value={q} onChange={e=>setQ(e.target.value)} placeholder={bn?'খুঁজুন: ড্রেস, সিরাম…':'Search dress, serum…'} className="w-full max-w-sm rounded-full border border-orange-200 bg-white px-5 py-3 outline-none focus:border-orange-500 mb-6"/>
  {state&&<p className="rounded-2xl bg-white p-5 text-stone-600">{state}</p>}
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
   {products.map(p=>{const v=p.variants[0];const off=v?.compare_at_price_paisa?Math.round((1-v.price_paisa/v.compare_at_price_paisa)*100):0;
    return <Link key={p.id} href={`/products/${p.slug}`} className="group block">
     <div className="relative aspect-[4/5] bg-[#fff6ed] rounded-2xl overflow-hidden border border-[#111827]/5 group-hover:shadow-lg transition">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.images[0]?.image_url} alt={p.images[0]?.alt_text||p.name} className="h-full w-full object-cover group-hover:scale-105 transition duration-700"/>
      {off>0&&<span className="absolute top-2 right-2 bg-orange-500 text-white text-xs font-black px-2 py-1 rounded-lg">-{off}%</span>}
      <span className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 bg-white/90 backdrop-blur rounded-lg text-[10px] font-black uppercase tracking-widest"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/>{bn?'স্টক আছে':'In stock'}</span>
     </div>
     <div className="pt-3">
      <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{p.category?.name}{p.brand?.name?' · '+p.brand.name:''}</p>
      <h3 className="text-sm font-bold leading-snug line-clamp-2 group-hover:text-orange-600">{p.name}</h3>
      {v&&<p className="mt-1 font-black">{taka(v.price_paisa)} {v.compare_at_price_paisa&&<span className="text-sm font-normal text-stone-400 line-through">{taka(v.compare_at_price_paisa)}</span>}</p>}
      <p className="text-[11px] font-bold text-stone-400 italic">📦 {bn?'২৪-৪৮ ঘণ্টায় শিপিং':'Ships in 24-48 hours'}</p>
     </div>
    </Link>})}
  </div>
 </section>;
}
