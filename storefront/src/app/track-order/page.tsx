"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {API_URL} from '@/lib/api';
import {taka} from '@/lib/catalog';
export default function Track(){
 const[n,setN]=useState('');const[phone,setPhone]=useState('');const[res,setRes]=useState<any>(null);const[err,setErr]=useState('');const[bn,setBn]=useState(false);
 useEffect(()=>setBn(localStorage.getItem('shopcore-lang')==='bn'),[]);
 async function go(e:React.FormEvent){e.preventDefault();setErr('');setRes(null);
  const r=await fetch(`${API_URL}/orders/track/`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_number:n,phone})});
  const d=await r.json();if(!r.ok){setErr(d.detail||'Not found');return}setRes(d)}
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-24 sm:pb-10 p-4"><div className="max-w-md mx-auto bg-white rounded-3xl border border-orange-100 p-8 mt-8">
  <Link href="/" className="font-bold text-orange-600">← ShopCore BD</Link>
  <h1 className="text-3xl font-extrabold mt-4">{bn?'অর্ডার ট্র্যাক করুন':'Track your order'}</h1>
  <form onSubmit={go} className="grid gap-3 mt-5">
   <input required className="border border-orange-200 rounded-2xl p-3 outline-none focus:border-orange-500" placeholder={bn?'অর্ডার নম্বর, যেমন SC-XXXXXX':'Order number, e.g. SC-XXXXXX'} value={n} onChange={e=>setN(e.target.value)}/>
   <input required className="border border-orange-200 rounded-2xl p-3 outline-none focus:border-orange-500" placeholder={bn?'অর্ডারের মোবাইল নম্বর':'Phone used for order'} value={phone} onChange={e=>setPhone(e.target.value)}/>
   <button className="bg-orange-500 text-white rounded-2xl py-3.5 font-black">{bn?'ট্র্যাক করুন':'Track'}</button>
  </form>
  {err&&<p className="mt-4 text-red-600 font-semibold">{err}</p>}
  {res&&<div className="mt-6 grid gap-2 text-sm">
   <p className="text-lg"><b>{res.order_number}</b> · <span className="bg-orange-100 text-orange-700 font-black px-2 py-1 rounded-lg">{res.status}</span></p>
   <p>{bn?'পেমেন্ট':'Payment'}: {res.payment_method} / {res.payment_status} · {taka(res.total_paisa)}</p>
   <p>{bn?'জেলা':'District'}: {res.district}</p>
   {res.items.map((i:any,k:number)=><p key={k}>• {i.product} {i.variant?'('+i.variant+')':''} × {i.quantity}</p>)}
   <div className="border-t pt-3 grid gap-1">{res.history.map((h:any,k:number)=><p key={k} className="text-stone-500">{h.at.slice(0,16)} — <b className="text-stone-800">{h.status}</b></p>)}</div>
  </div>}
 </div></main>;
}
