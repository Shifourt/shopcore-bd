"use client";
import Link from 'next/link';
import {Suspense,useEffect,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {taka} from '@/lib/catalog';
function Success(){
 const p=useSearchParams();
 const order=p.get('order')||'';
 const total=Number(p.get('total')||0);
 const[bn,setBn]=useState(false);
 useEffect(()=>setBn(localStorage.getItem('shopcore-lang')==='bn'),[]);
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-24 sm:pb-10 p-4">
  <div className="max-w-md mx-auto bg-white rounded-3xl border border-orange-100 p-8 mt-8 text-center">
   <p className="text-6xl">✅</p>
   <h1 className="text-3xl font-extrabold mt-4">{bn?'অর্ডার সফল হয়েছে!':'Order placed!'}</h1>
   <p className="mt-3 text-stone-500">{bn?'ধন্যবাদ। আমরা কল করে অর্ডারটি নিশ্চিত করব।':'Thank you. We will call to confirm your order.'}</p>
   {order&&<p className="mt-5 bg-orange-50 border border-orange-100 rounded-2xl p-4">
    <span className="block text-xs font-bold text-stone-500">{bn?'অর্ডার নম্বর':'ORDER NUMBER'}</span>
    <b className="text-xl">{order}</b>
    {total>0&&<span className="block mt-1 font-black text-orange-600">{taka(total)} · {bn?'ক্যাশ অন ডেলিভারি':'Cash on delivery'}</span>}
   </p>}
   <div className="grid gap-3 mt-6">
    <Link href="/track-order" className="bg-orange-500 text-white rounded-2xl py-3.5 font-black">{bn?'অর্ডার ট্র্যাক করুন':'Track your order'}</Link>
    <Link href="/shop" className="border border-orange-200 rounded-2xl py-3.5 font-black">{bn?'আরও কেনাকাটা করুন':'Continue shopping'}</Link>
   </div>
   <p className="mt-4 text-xs text-stone-400">{bn?'ট্র্যাক করতে অর্ডার নম্বর ও মোবাইল নম্বর লাগবে।':'Tracking needs your order number and phone.'}</p>
  </div>
 </main>;
}
export default function Page(){return <Suspense fallback={<main className="p-10">Loading…</main>}><Success/></Suspense>}
