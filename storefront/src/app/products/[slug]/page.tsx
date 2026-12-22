"use client";
import Link from 'next/link';
import {Suspense,useEffect,useState} from 'react';
import {useParams} from 'next/navigation';
import {getProduct,getProducts,taka,type Product} from '@/lib/catalog';
import {addToCart} from '@/lib/cart';
function Detail(){
 const slug=String(useParams().slug||'');
 const[product,setProduct]=useState<Product|null>(null);
 const[selected,setSelected]=useState(0);
 const[qty,setQty]=useState(1);
 const[msg,setMsg]=useState('');
 const[bn,setBn]=useState(false);
 const[img,setImg]=useState(0);
 const[related,setRelated]=useState<Product[]>([]);
 useEffect(()=>{setBn(localStorage.getItem('shopcore-lang')==='bn');setImg(0);setSelected(0);getProduct(slug).then(prod=>{setProduct(prod);getProducts('').then(all=>{const same=all.filter(x=>x.slug!==prod.slug&&(x.category?.name===prod.category?.name||x.kind===prod.kind));const rest=all.filter(x=>x.slug!==prod.slug&&!same.includes(x));setRelated([...same,...rest].slice(0,4))}).catch(()=>setRelated([]))}).catch(()=>setMsg('Product not found or API offline.'))},[slug]);
 if(!product)return <main className="min-h-screen bg-[#fff6ed] p-10 text-[#111827]">{msg||'Loading…'}</main>;
 const v=product.variants[selected];
 const add=(go:boolean)=>{if(!v)return;for(let i=0;i<qty;i++)addToCart({variant_id:v.id,product_name:product.name,variant_name:v.name,sku:v.sku,price_paisa:v.price_paisa,image_url:product.images[0]?.image_url||''});if(go)window.location.href='/cart';else setMsg(bn?'কার্টে যোগ হয়েছে ✓':'Added to cart ✓')};
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-36 sm:pb-10">
  <div className="mx-auto max-w-6xl px-4 py-6 grid md:grid-cols-2 gap-10">
   <div><div className="relative">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={product.images[img]?.image_url||product.images[0]?.image_url} alt={product.name} className="aspect-[4/5] w-full rounded-[32px] object-cover border border-orange-100"/>
    <span className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2 py-1 bg-white/90 rounded-lg text-[10px] font-black uppercase tracking-widest"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/>{bn?'স্টক আছে':'In stock'}</span>
   </div>
   {product.images.length>1&&<div className="flex gap-2 mt-3">{product.images.map((im,i)=><button key={i} onClick={()=>setImg(i)} className={`w-16 h-20 rounded-2xl overflow-hidden border-2 ${i===img?'border-orange-500':'border-orange-100'}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={im.image_url} alt="" className="h-full w-full object-cover"/></button>)}</div>}</div>
   <section>
    <Link href="/" className="text-orange-600 font-bold">← {bn?'কেনাকাটা চালিয়ে যান':'Continue shopping'}</Link>
    <p className="mt-5 text-xs font-bold uppercase tracking-widest text-stone-400">{product.category?.name}{product.brand?.name?' · '+product.brand.name:''}</p>
    <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{product.name}</h1>
    <p className="mt-4 text-stone-600 leading-relaxed">{product.description}</p>
    {v&&<p className="mt-6 text-3xl font-black">{taka(v.price_paisa)} {v.compare_at_price_paisa&&<span className="text-lg font-normal text-stone-400 line-through">{taka(v.compare_at_price_paisa)}</span>}</p>}
    <p className="mt-5 text-sm font-bold">{bn?'অপশন বেছে নিন':'Choose option'}</p>
    <div className="mt-2 flex flex-wrap gap-2">{product.variants.map((item,i)=><button key={item.id} onClick={()=>setSelected(i)} className={`rounded-full border px-4 py-2 font-semibold ${i===selected?'border-[#111827] bg-[#111827] text-white':'bg-white border-orange-200'}`}>{item.name||item.sku}</button>)}</div>
    <div className="mt-5 flex items-center gap-3"><span className="text-sm font-bold">{bn?'পরিমাণ':'Quantity'}</span>
     <button onClick={()=>setQty(Math.max(1,qty-1))} className="w-9 h-9 rounded-full bg-white border border-orange-200 font-black">−</button><b>{qty}</b>
     <button onClick={()=>setQty(qty+1)} className="w-9 h-9 rounded-full bg-white border border-orange-200 font-black">+</button></div>
    <div className="mt-6 hidden sm:grid grid-cols-2 gap-3">
     <button onClick={()=>add(false)} className="rounded-2xl border-2 border-[#111827] py-4 font-black">{bn?'কার্টে যোগ করুন':'Add to cart'}</button>
     <button onClick={()=>add(true)} className="rounded-2xl bg-orange-500 text-white py-4 font-black">{bn?'এখনই কিনুন':'Buy now'}</button>
    </div>
    {msg&&<p className="mt-3 font-bold text-emerald-600">{msg}</p>}
    <div className="mt-7 bg-white rounded-3xl border border-orange-100 p-5 grid gap-3 text-sm">
     <p>🚚 <b>{bn?'ডেলিভারি':'Delivery'}:</b> {bn?'ঢাকা ৳৬০ · ঢাকার বাইরে ৳১২০ · ২৪-৪৮ ঘণ্টা':'Dhaka ৳60 · Outside Dhaka ৳120 · 24-48 hours'}</p>
     <p>💵 <b>{bn?'পেমেন্ট':'Payment'}:</b> {bn?'ক্যাশ অন ডেলিভারি · বিকাশ · নগদ':'Cash on Delivery · bKash · Nagad'}</p>
     <p>↩️ <b>{bn?'রিটার্ন':'Return'}:</b> {product.is_returnable?(bn?'৭ দিনের মধ্যে রিটার্ন':'7-day return'):(bn?'খোলা পণ্য রিটার্ন হবে না':'Opened item not returnable')}</p>
     {Object.entries(product.attributes||{}).map(([k,val])=><p key={k} className="flex justify-between"><span className="capitalize text-stone-500">{k.replaceAll('_',' ')}</span><b>{String(val)}</b></p>)}
     {v&&<p className="flex justify-between"><span className="text-stone-500">SKU</span><b>{v.sku}</b></p>}
    </div>
   </section>
  </div>
  {related.length>0&&<section className="mx-auto max-w-6xl px-4 pb-10">
   <h2 className="text-2xl font-extrabold tracking-tight">{bn?'আপনার পছন্দ হতে পারে':'You may also like'}</h2>
   <div className="w-14 h-1.5 bg-orange-500 rounded-full my-4"/>
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8">
    {related.map(rp=>{const rv=rp.variants[0];return <Link key={rp.id} href={`/products/${rp.slug}`} className="group block">
     <div className="relative aspect-[4/5] bg-white rounded-2xl overflow-hidden border border-[#111827]/5 group-hover:shadow-lg transition">
      {/* eslint-disable-next-line @next/next/no-img-element */}<img src={rp.images[0]?.image_url} alt={rp.name} className="h-full w-full object-cover group-hover:scale-105 transition duration-700"/>
     </div>
     <div className="pt-3"><p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{rp.category?.name}</p>
      <h3 className="text-sm font-bold line-clamp-2 group-hover:text-orange-600">{rp.name}</h3>
      {rv&&<p className="mt-1 font-black">{taka(rv.price_paisa)} {rv.compare_at_price_paisa&&<span className="text-sm font-normal text-stone-400 line-through">{taka(rv.compare_at_price_paisa)}</span>}</p>}
     </div></Link>})}
   </div>
  </section>}
  <div className="sm:hidden fixed bottom-16 inset-x-0 z-20 px-3 grid grid-cols-2 gap-2">
   <button onClick={()=>add(false)} className="rounded-2xl border-2 border-[#111827] bg-white py-3.5 font-black">{bn?'কার্টে যোগ':'Add to cart'}</button>
   <button onClick={()=>add(true)} className="rounded-2xl bg-orange-500 text-white py-3.5 font-black">{bn?'এখনই কিনুন':'Buy now'}</button>
  </div>
 </main>;
}
export default function ProductPage(){return <Suspense fallback={<main className="p-10">Loading…</main>}><Detail/></Suspense>}
