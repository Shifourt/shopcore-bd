"use client";
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {readCart,saveCart,type CartItem} from '@/lib/cart';
import {getProducts,taka,type Product} from '@/lib/catalog';
export default function Shell(){
 const path=usePathname();const router=useRouter();
 const[bn,setBn]=useState(false);
 const[cartOpen,setCartOpen]=useState(false);
 const[items,setItems]=useState<CartItem[]>([]);
 const[searchOpen,setSearchOpen]=useState(false);
 const[q,setQ]=useState('');
 const[results,setResults]=useState<Product[]>([]);
 useEffect(()=>setBn(localStorage.getItem('shopcore-lang')==='bn'),[]);
 useEffect(()=>{if(cartOpen)setItems(readCart())},[cartOpen]);
 useEffect(()=>{const t=setTimeout(()=>{if(q.trim())getProducts(q).then(setResults).catch(()=>setResults([]));else setResults([])},250);return()=>clearTimeout(t)},[q]);
 function toggleLang(){localStorage.setItem('shopcore-lang',bn?'en':'bn');location.reload()}
 function setQty(id:string,qty:number){const next=items.map(i=>i.variant_id===id?{...i,quantity:Math.max(qty,0)}:i).filter(i=>i.quantity>0);setItems(next);saveCart(next)}
 const subtotal=items.reduce((s,i)=>s+i.price_paisa*i.quantity,0);
 const count=items.reduce((s,i)=>s+i.quantity,0);
 return <>
  {path!=='/'&&<header className="sticky top-0 z-30 bg-[#fff6ed]/90 backdrop-blur border-b border-orange-100">
   <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
    <Link href="/" className="text-xl font-extrabold">ShopCore <span className="text-orange-600">BD</span></Link>
    <nav className="hidden md:flex gap-6 font-semibold text-stone-600">
     <Link href="/shop" className="hover:text-orange-600">{bn?'শপ':'Shop'}</Link>
     <Link href="/faq" className="hover:text-orange-600">FAQ</Link>
     <Link href="/track-order" className="hover:text-orange-600">{bn?'ট্র্যাক':'Track'}</Link>
    </nav>
    <div className="flex items-center gap-2">
     <button onClick={()=>setSearchOpen(true)} className="px-3 py-2 rounded-full bg-white border border-orange-200 font-bold">🔍</button>
     <button onClick={toggleLang} className="px-3 py-2 rounded-full bg-white border border-orange-200 font-bold">{bn?'English':'বাংলা'}</button>
     <button onClick={()=>setCartOpen(true)} className="px-4 py-2 rounded-full bg-[#111827] text-white font-bold">🛒 {bn?'কার্ট':'Cart'}{count>0?` (${count})`:''}</button>
    </div>
   </div>
  </header>}
  {searchOpen&&<div className="fixed inset-0 z-50 bg-black/40 p-4" onClick={()=>setSearchOpen(false)}>
   <div className="max-w-xl mx-auto mt-16 bg-white rounded-3xl p-5" onClick={e=>e.stopPropagation()}>
    <div className="flex gap-2"><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder={bn?'পণ্য খুঁজুন…':'Search products…'} className="flex-1 border border-orange-200 rounded-2xl px-4 py-3 outline-none focus:border-orange-500"/>
    <button onClick={()=>setSearchOpen(false)} className="font-black px-2">✕</button></div>
    <div className="grid gap-1 mt-3 max-h-80 overflow-y-auto">
     {results.map(p=><Link key={p.id} href={`/products/${p.slug}`} onClick={()=>setSearchOpen(false)} className="flex items-center gap-3 p-2 rounded-2xl hover:bg-orange-50">
      {/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.images[0]?.image_url} alt="" className="w-12 h-14 object-cover rounded-xl"/>
      <span className="flex-1 font-semibold text-sm">{p.name}</span>
      {p.variants[0]&&<b>{taka(p.variants[0].price_paisa)}</b>}</Link>)}
     {q&&results.length===0&&<p className="text-stone-500 p-2">{bn?'কিছু পাওয়া যায়নি':'Nothing found'}</p>}
    </div>
   </div></div>}
  {cartOpen&&<div className="fixed inset-0 z-50 bg-black/40" onClick={()=>setCartOpen(false)}>
   <div className="absolute right-0 top-0 bottom-0 w-96 max-w-[90vw] bg-[#fff6ed] p-6 overflow-y-auto" onClick={e=>e.stopPropagation()}>
    <div className="flex justify-between items-center"><h2 className="text-2xl font-extrabold">🛒 {bn?'আপনার কার্ট':'Your cart'}</h2>
    <button onClick={()=>setCartOpen(false)} className="font-black text-xl">✕</button></div>
    {items.length===0?<p className="mt-6 text-stone-500">{bn?'কার্ট খালি।':'Cart is empty.'}</p>:
    <><div className="grid gap-4 mt-6">{items.map(i=><div key={i.variant_id} className="flex gap-3 bg-white rounded-2xl p-3 border border-orange-100">
      {/* eslint-disable-next-line @next/next/no-img-element */}<img src={i.image_url} alt="" className="w-16 h-20 object-cover rounded-xl"/>
      <div className="flex-1"><b className="text-sm">{i.product_name}</b><p className="text-xs text-stone-500">{i.variant_name}</p>
       <div className="flex items-center gap-2 mt-2">
        <button onClick={()=>setQty(i.variant_id,i.quantity-1)} className="w-7 h-7 rounded-full border font-black">−</button><b>{i.quantity}</b>
        <button onClick={()=>setQty(i.variant_id,i.quantity+1)} className="w-7 h-7 rounded-full border font-black">+</button>
        <span className="ml-auto font-black">{taka(i.price_paisa*i.quantity)}</span></div></div>
     </div>)}</div>
     <p className="flex justify-between font-extrabold text-lg mt-6"><span>{bn?'সাবটোটাল':'Subtotal'}</span><span>{taka(subtotal)}</span></p>
     <button onClick={()=>{setCartOpen(false);router.push('/cart')}} className="w-full mt-4 bg-orange-500 text-white rounded-2xl py-3.5 font-black">{bn?'চেকআউট':'Checkout'}</button></>}
   </div></div>}
  <button onClick={toggleLang} className="fixed top-3 right-3 z-40 sm:hidden px-3 py-2 rounded-full bg-white border border-orange-200 font-bold shadow">{bn?'English':'বাংলা'}</button>
  <nav className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-white border-t border-orange-100 grid grid-cols-4 text-center text-xs font-bold py-2">
   <Link href="/" className="py-1">⌂<br/>{bn?'হোম':'Home'}</Link>
   <Link href="/shop" className="py-1">▦<br/>{bn?'শপ':'Shop'}</Link>
   <button onClick={()=>setCartOpen(true)} className="py-1">🛒<br/>{bn?'কার্ট':'Cart'}</button>
   <Link href="/track-order" className="py-1">◎<br/>{bn?'ট্র্যাক':'Track'}</Link>
  </nav>
 </>;
}
