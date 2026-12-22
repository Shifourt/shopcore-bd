"use client";
import Link from 'next/link';
import {Suspense,useEffect,useState} from 'react';
import {useSearchParams} from 'next/navigation';
function Result(){
 const p=useSearchParams();
 const status=p.get('status')||'unknown';
 const order=p.get('order')||'';
 const ok=status==='paid';
 const[bn,setBn]=useState(false);
 useEffect(()=>setBn(localStorage.getItem('shopcore-lang')==='bn'),[]);
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-24 sm:pb-10 p-4">
  <div className="max-w-md mx-auto bg-white rounded-3xl border border-orange-100 p-8 mt-8 text-center">
   <p className="text-6xl">{ok?'✅':'⚠️'}</p>
   <h1 className="text-3xl font-extrabold mt-4">{ok?(bn?'পেমেন্ট সফল হয়েছে!':'Payment successful!'):(bn?'পেমেন্ট সম্পূর্ণ হয়নি':'Payment not completed')}</h1>
   {order&&<p className="mt-4 bg-orange-50 border border-orange-100 rounded-2xl p-4">
    <span className="block text-xs font-bold text-stone-500">{bn?'অর্ডার নম্বর':'ORDER NUMBER'}</span>
    <b className="text-xl">{order}</b></p>}
   <p className="mt-4 text-stone-500">{ok?(bn?'আপনার অর্ডার নিশ্চিত হয়েছে।':'Your order is confirmed.'):(bn?'কোনো টাকা নিশ্চিত হয়নি। আবার চেষ্টা করুন বা ক্যাশ অন ডেলিভারি বেছে নিন।':'No money was confirmed. Try again or choose cash on delivery.')}</p>
   <div className="grid gap-3 mt-6">
    <Link href="/track-order" className="bg-orange-500 text-white rounded-2xl py-3.5 font-black">{bn?'অর্ডার ট্র্যাক করুন':'Track your order'}</Link>
    <Link href="/shop" className="border border-orange-200 rounded-2xl py-3.5 font-black">{bn?'আরও কেনাকাটা করুন':'Continue shopping'}</Link>
   </div>
  </div>
 </main>;
}
export default function Page(){return <Suspense fallback={<main className="p-10">Loading…</main>}><Result/></Suspense>}
