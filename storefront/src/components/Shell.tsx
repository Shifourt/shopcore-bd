"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
export default function Shell(){
 const[lang,setLang]=useState('en');
 useEffect(()=>{setLang(localStorage.getItem('shopcore-lang')||'en')},[]);
 const toggle=()=>{const n=lang==='en'?'bn':'en';localStorage.setItem('shopcore-lang',n);location.reload()};
 const bn=lang==='bn';
 return <>
  <button onClick={toggle} className="fixed top-20 right-3 z-30 bg-white border border-orange-200 shadow px-3 py-1.5 rounded-full text-sm font-bold sm:hidden">{bn?'English':'বাংলা'}</button>
  <nav className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-orange-100 grid grid-cols-4 text-center text-xs font-bold py-2 text-[#111827]">
   <Link href="/" className="py-1">⌂<br/>{bn?'হোম':'Home'}</Link>
   <Link href="/#shop" className="py-1">▦<br/>{bn?'কিনুন':'Shop'}</Link>
   <Link href="/cart" className="py-1">🛒<br/>{bn?'কার্ট':'Cart'}</Link>
   <Link href="/track-order" className="py-1">◎<br/>{bn?'ট্র্যাক':'Track'}</Link>
  </nav>
 </>;
}
