"use client";
import Link from 'next/link';
import {useEffect,useMemo,useState} from 'react';
import {API_URL} from '@/lib/api';
import {getProducts,taka,type Product} from '@/lib/catalog';
type Cat={name:string;slug:string;parent?:string|null};
export default function Shop(){
 const[cats,setCats]=useState<Cat[]>([]);
 const[products,setProducts]=useState<Product[]>([]);
 const[cat,setCat]=useState('');
 const[q,setQ]=useState('');
 const[price,setPrice]=useState('');
 const[sort,setSort]=useState('new');
 const[open,setOpen]=useState(false);
 const[bn,setBn]=useState(false);
 const[state,setState]=useState('Loading…');
 useEffect(()=>{setBn(localStorage.getItem('shopcore-lang')==='bn');
  fetch(`${API_URL}/categories/`).then(r=>r.json()).then(d=>setCats(Array.isArray(d)?d:d.results||[])).catch(()=>{})},[]);
 useEffect(()=>{const t=setTimeout(()=>{getProducts(q,cat).then(items=>{setProducts(items);setState(items.length?'':(bn?'কোনো পণ্য পাওয়া যায়নি।':'No products found.'))}).catch(()=>setState('API offline. Start Django on port 8000.'))},250);return()=>clearTimeout(t)},[q,cat,bn]);
 const shown=useMemo(()=>{let list=[...products];
  if(price){const[max]=price.split('-').map(Number);const min=Number(price.split('-')[0]);list=list.filter(p=>{const v=p.variants[0];return v&&v.price_paisa>=min*100&&(max?v.price_paisa<=max*100:true)})}
  if(sort==='low')list.sort((a,b)=>(a.variants[0]?.price_paisa||0)-(b.variants[0]?.price_paisa||0));
  if(sort==='high')list.sort((a,b)=>(b.variants[0]?.price_paisa||0)-(a.variants[0]?.price_paisa||0));
  return list},[products,price,sort]);
 const sidebar=<aside className="w-full lg:w-72 shrink-0"><div className="lg:sticky lg:top-24 grid gap-7">
  <div className="flex items-center justify-between"><h2 className="font-extrabold">⚙ {bn?'ফিল্টারসমূহ':'Filters'}</h2>
   <button onClick={()=>{setCat('');setPrice('');setQ('')}} className="text-sm font-bold text-orange-600">{bn?'সব মুছুন':'Clear all'}</button></div>
  <div className="border-b border-orange-100 pb-6">
   <h3 className="font-bold mb-3">{bn?'ক্যাটাগরি':'Categories'}</h3>
   <div className="grid gap-1">
    <button onClick={()=>setCat('')} className={`text-left py-1.5 font-semibold flex justify-between ${cat===''?'text-orange-600':'text-stone-500'}`}>{bn?'সব পণ্য':'All products'}{cat===''&&<span className="w-1.5 h-1.5 rounded-full bg-orange-500 self-center"/>}</button>
    {cats.map(c=><button key={c.slug} onClick={()=>setCat(c.slug)} className={`text-left py-1.5 font-semibold flex justify-between ${c.parent?'ml-4 text-sm':''} ${cat===c.slug?'text-orange-600':'text-stone-500 hover:text-[#111827]'}`}>{c.name}{cat===c.slug&&<span className="w-1.5 h-1.5 rounded-full bg-orange-500 self-center"/>}</button>)}
   </div>
  </div>
  <div className="border-b border-orange-100 pb-6">
   <h3 className="font-bold mb-3">{bn?'দামের পরিসীমা':'Price range'}</h3>
   <div className="grid gap-2.5">{[['',bn?'সব দাম':'All prices'],['0-500','৳500 '+(bn?'এর নিচে':'under')],['500-1000','৳500 – ৳1,000'],['1000-2000','৳1,000 – ৳2,000'],['2000-','৳2,000+']].map(([val,label])=><label key={val} className="flex items-center gap-3 cursor-pointer text-stone-600 font-medium">
    <input type="radio" name="price" checked={price===val} onChange={()=>setPrice(val)} className="accent-orange-500 w-4 h-4"/>{label}</label>)}</div>
  </div>
  <div className="bg-white rounded-3xl p-6 border border-orange-100">
   <b>{bn?'ক্যাশ অন ডেলিভারি':'Cash on Delivery'}</b>
   <p className="text-sm text-stone-500 mt-1">{bn?'সারা বাংলাদেশে, পণ্য পেয়ে টাকা দিন।':'All over Bangladesh, pay when you receive.'}</p>
  </div>
 </div></aside>;
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-24 sm:pb-12">
  <div className="mx-auto max-w-6xl px-4 py-8">
   <p className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-400"><Link href="/" className="hover:text-orange-600">{bn?'হোম':'Home'}</Link> / <span className="text-orange-600">{bn?'শপ':'Shop'}</span>{cat&&<> / {cats.find(c=>c.slug===cat)?.name||cat}</>}</p>
   <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mt-4">{cat?(cats.find(c=>c.slug===cat)?.name||cat):(bn?'সব পণ্য':'Shop all')}</h1>
   <div className="w-16 h-1.5 bg-orange-500 rounded-full my-5"/>
   <div className="flex flex-wrap gap-3 items-center justify-between mb-6">
    <input value={q} onChange={e=>setQ(e.target.value)} placeholder={bn?'খুঁজুন…':'Search products…'} className="rounded-full border border-orange-200 bg-white px-5 py-3 outline-none focus:border-orange-500 w-full max-w-sm"/>
    <div className="flex gap-2">
     <button onClick={()=>setOpen(true)} className="lg:hidden bg-[#111827] text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-widest">{bn?'ফিল্টার':'Filters'} ⚙</button>
     <select value={sort} onChange={e=>setSort(e.target.value)} className="rounded-xl border border-orange-200 bg-white px-4 py-3 font-semibold">
      <option value="new">{bn?'নতুন আগে':'Newest'}</option><option value="low">{bn?'দাম: কম থেকে বেশি':'Price: low to high'}</option><option value="high">{bn?'দাম: বেশি থেকে কম':'Price: high to low'}</option>
     </select>
    </div>
   </div>
   <div className="flex flex-col lg:flex-row gap-10 items-start">
    <div className="hidden lg:block">{sidebar}</div>
    <div className="flex-1 w-full">
     {state&&<p className="rounded-2xl bg-white p-5 text-stone-600">{state}</p>}
     <div className="grid grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-8">
      {shown.map(p=>{const v=p.variants[0];const off=v?.compare_at_price_paisa?Math.round((1-v.price_paisa/v.compare_at_price_paisa)*100):0;
       return <Link key={p.id} href={`/products/${p.slug}`} className="group block">
        <div className="relative aspect-[4/5] bg-white rounded-2xl overflow-hidden border border-[#111827]/5 group-hover:shadow-lg transition">
         {/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.images[0]?.image_url} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition duration-700"/>
         {off>0&&<span className="absolute top-2 right-2 bg-orange-500 text-white text-xs font-black px-2 py-1 rounded-lg">-{off}%</span>}
         <span className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 bg-white/90 rounded-lg text-[10px] font-black uppercase tracking-widest"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/>{bn?'স্টক আছে':'In stock'}</span>
        </div>
        <div className="pt-3"><p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{p.category?.name}</p>
         <h3 className="text-sm font-bold line-clamp-2 group-hover:text-orange-600">{p.name}</h3>
         {v&&<p className="mt-1 font-black">{taka(v.price_paisa)} {v.compare_at_price_paisa&&<span className="text-sm font-normal text-stone-400 line-through">{taka(v.compare_at_price_paisa)}</span>}</p>}
         <p className="text-[11px] font-bold text-stone-400 italic">📦 {bn?'২৪-৪৮ ঘণ্টায় শিপিং':'Ships in 24-48 hours'}</p></div>
       </Link>})}
     </div>
    </div>
   </div>
  </div>
  {open&&<div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={()=>setOpen(false)}>
   <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-[#fff6ed] p-6 overflow-y-auto" onClick={e=>e.stopPropagation()}>
    <button onClick={()=>setOpen(false)} className="float-right font-black text-xl">✕</button>{sidebar}
   </div></div>}
 </main>;
}
