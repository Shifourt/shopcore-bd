"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
const QA={
 en:[['How do I pay?','Cash on Delivery all over Bangladesh. You can also pay online with bKash, Nagad or card through SSLCommerz.'],
 ['Delivery charge and time?','Dhaka ৳60, outside Dhaka ৳120. Free above ৳2,000 in Dhaka and ৳3,000 outside. Usually 24-48 hours.'],
 ['Can I return a product?','Yes, within 7 days if unused. Opened cosmetics cannot be returned for hygiene reasons.'],
 ['Are products authentic?','Yes. Every product is checked before dispatch, with batch and expiry tracked for cosmetics.'],
 ['How do I track my order?','Use the Track page with your order number and the phone number you ordered with.']],
 bn:[['পেমেন্ট কিভাবে করবো?','সারা বাংলাদেশে ক্যাশ অন ডেলিভারি। SSLCommerz দিয়ে বিকাশ, নগদ বা কার্ডেও পেমেন্ট করা যায়।'],
 ['ডেলিভারি চার্জ ও সময়?','ঢাকা ৳৬০, ঢাকার বাইরে ৳১২০। ঢাকায় ৳২,০০০ ও বাইরে ৳৩,০০০ এর উপরে ফ্রি। সাধারণত ২৪-৪৮ ঘণ্টা।'],
 ['রিটার্ন করা যাবে?','হ্যাঁ, ৭ দিনের মধ্যে অব্যবহৃত পণ্য। খোলা কসমেটিকস স্বাস্থ্যগত কারণে রিটার্ন হবে না।'],
 ['পণ্য কি খাঁটি?','হ্যাঁ। পাঠানোর আগে প্রতিটি পণ্য যাচাই হয়, কসমেটিকসের ব্যাচ ও মেয়াদ ট্র্যাক করা হয়।'],
 ['অর্ডার ট্র্যাক কিভাবে করবো?','ট্র্যাক পেজে অর্ডার নম্বর ও অর্ডারের মোবাইল নম্বর দিন।']]
};
export default function Faq(){
 const[bn,setBn]=useState(false);const[open,setOpen]=useState(0);
 useEffect(()=>setBn(localStorage.getItem('shopcore-lang')==='bn'),[]);
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-24 sm:pb-10 p-4"><div className="max-w-2xl mx-auto mt-8">
  <Link href="/" className="font-bold text-orange-600">← ShopCore BD</Link>
  <h1 className="text-4xl font-extrabold mt-4">{bn?'সাধারণ জিজ্ঞাসা':'Frequently asked questions'}</h1>
  <div className="grid gap-3 mt-7">{QA[bn?'bn':'en'].map(([q,a],i)=><div key={q} className="bg-white rounded-2xl border border-orange-100 overflow-hidden">
   <button onClick={()=>setOpen(open===i?-1:i)} className="w-full text-left p-5 font-bold flex justify-between">{q}<span>{open===i?'−':'+'}</span></button>
   {open===i&&<p className="px-5 pb-5 text-stone-600">{a}</p>}
  </div>)}</div>
 </div></main>;
}
