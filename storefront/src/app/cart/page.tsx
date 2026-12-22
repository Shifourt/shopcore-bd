"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {API_URL} from '@/lib/api';
import {readCart,saveCart,type CartItem} from '@/lib/cart';
import {taka} from '@/lib/catalog';
export default function CartPage(){
 const[items,setItems]=useState<CartItem[]>([]);
 const[form,setForm]=useState({customer_name:'',customer_phone:'',customer_email:'',district:'Dhaka',address:'',note:'',coupon_code:'',payment_method:'COD'});
 const[msg,setMsg]=useState('');const[busy,setBusy]=useState(false);const[bn,setBn]=useState(false);
 useEffect(()=>{setItems(readCart());setBn(localStorage.getItem('shopcore-lang')==='bn')},[]);
 const subtotal=items.reduce((s,i)=>s+i.price_paisa*i.quantity,0);
 const shipping=form.district.trim().toLowerCase()==='dhaka'?(subtotal>=200000?0:6000):(subtotal>=300000?0:12000);
 function update(next:CartItem[]){setItems(next);saveCart(next)}
 async function checkout(e:React.FormEvent){e.preventDefault();setBusy(true);setMsg('');
  try{const res=await fetch(`${API_URL}/checkout/`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,idempotency_key:crypto.randomUUID(),items:items.map(i=>({variant_id:i.variant_id,quantity:i.quantity}))})});
  const data=await res.json();if(!res.ok)throw new Error(JSON.stringify(data));
  if(data.payment_url){update([]);window.location.href=data.payment_url;return}
  update([]);setMsg(bn?`অর্ডার হয়েছে: ${data.order_number} · মোট ${taka(data.total_paisa)} ক্যাশ অন ডেলিভারি`:`Order placed: ${data.order_number} · Total ${taka(data.total_paisa)} cash on delivery`)}
  catch(err){setMsg(`Checkout failed: ${err instanceof Error?err.message:'unknown error'}`)}finally{setBusy(false)}}
 const field=(name:keyof typeof form,label:string,required=true)=>(<label className="block text-sm font-semibold">{label}<input required={required} value={form[name]} onChange={e=>setForm({...form,[name]:e.target.value})} className="mt-1 w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-orange-500"/></label>);
 return <main className="min-h-screen bg-[#fff6ed] text-[#111827] pb-24 sm:pb-10"><div className="mx-auto max-w-6xl px-4 py-8">
  <Link href="/" className="text-orange-600 font-bold">← {bn?'কেনাকাটা চালিয়ে যান':'Continue shopping'}</Link>
  <h1 className="mt-3 text-4xl font-extrabold">{bn?'কার্ট ও চেকআউট':'Cart & checkout'}</h1>
  {msg&&<p className="mt-6 rounded-3xl bg-emerald-50 border border-emerald-200 p-5 font-bold text-emerald-900">{msg} <Link className="underline" href="/track-order">{bn?'অর্ডার ট্র্যাক করুন':'Track order'}</Link></p>}
  {items.length===0?<p className="mt-8 rounded-3xl bg-white border border-orange-100 p-6">{bn?'আপনার কার্ট খালি।':'Your cart is empty.'}</p>:
  <div className="mt-8 grid gap-8 lg:grid-cols-2">
   <section className="space-y-4">
    {items.map(i=><div key={i.variant_id} className="flex gap-4 rounded-3xl border border-orange-100 bg-white p-4">
     {/* eslint-disable-next-line @next/next/no-img-element */}<img src={i.image_url} alt="" className="h-24 w-20 rounded-2xl object-cover"/>
     <div className="flex-1"><h2 className="font-bold">{i.product_name}</h2><p className="text-sm text-stone-500">{i.variant_name} · {i.sku}</p>
      <p className="mt-2 font-black">{taka(i.price_paisa*i.quantity)}</p>
      <div className="mt-2 flex items-center gap-3">
       <button onClick={()=>update(items.map(x=>x.variant_id===i.variant_id?{...x,quantity:Math.max(1,x.quantity-1)}:x))} className="rounded-full border border-orange-200 px-3 py-1 font-black">−</button><b>{i.quantity}</b>
       <button onClick={()=>update(items.map(x=>x.variant_id===i.variant_id?{...x,quantity:x.quantity+1}:x))} className="rounded-full border border-orange-200 px-3 py-1 font-black">+</button>
       <button onClick={()=>update(items.filter(x=>x.variant_id!==i.variant_id))} className="text-sm font-bold text-red-600">{bn?'বাদ দিন':'Remove'}</button>
      </div></div></div>)}
    <div className="rounded-3xl bg-white border border-orange-100 p-5 grid gap-2">
     <p className="flex justify-between"><span>{bn?'সাবটোটাল':'Subtotal'}</span><b>{taka(subtotal)}</b></p>
     <p className="flex justify-between"><span>{bn?'ডেলিভারি চার্জ':'Delivery charge'}</span><b>{shipping?taka(shipping):(bn?'ফ্রি':'Free')}</b></p>
     <p className="flex justify-between text-lg border-t pt-2"><span>{bn?'মোট (কুপন ছাড়া)':'Total before coupon'}</span><b>{taka(subtotal+shipping)}</b></p>
     <p className="text-xs text-stone-500">{bn?'কুপন ছাড় সার্ভারে হিসাব হবে।':'Coupon discount calculated by server.'}</p>
    </div>
   </section>
   <form onSubmit={checkout} className="space-y-4 rounded-3xl border border-orange-100 bg-white p-6 h-fit">
    <h2 className="text-2xl font-extrabold">{bn?'চেকআউট':'Checkout'}</h2>
    <div className="grid grid-cols-2 gap-3">
     <button type="button" onClick={()=>setForm({...form,payment_method:'COD'})} className={form.payment_method==='COD'?'rounded-2xl bg-[#111827] py-3 font-black text-white':'rounded-2xl border border-orange-200 py-3 font-black'}>{bn?'ক্যাশ অন ডেলিভারি':'Cash on delivery'}</button>
     <button type="button" onClick={()=>setForm({...form,payment_method:'ONLINE'})} className={form.payment_method==='ONLINE'?'rounded-2xl bg-orange-500 py-3 font-black text-white':'rounded-2xl border border-orange-200 py-3 font-black'}>{bn?'অনলাইনে পেমেন্ট':'Pay online'}</button>
    </div>
    {field('customer_name',bn?'পুরো নাম':'Full name')}{field('customer_phone',bn?'মোবাইল নম্বর':'Phone')}
    {field('customer_email',bn?'ইমেইল (ঐচ্ছিক)':'Email (optional)',false)}{field('district',bn?'জেলা':'District')}
    {field('address',bn?'পুরো ঠিকানা':'Full address')}{field('coupon_code',bn?'কুপন (ঐচ্ছিক)':'Coupon (optional)',false)}
    {field('note',bn?'নোট (ঐচ্ছিক)':'Note (optional)',false)}
    <button disabled={busy} className="w-full rounded-2xl bg-orange-500 py-4 font-black text-white disabled:opacity-50">{busy?(bn?'অর্ডার হচ্ছে…':'Placing order…'):form.payment_method==='ONLINE'?(bn?'অনলাইনে পেমেন্ট করুন':'Pay online'):(bn?'অর্ডার করুন':'Place COD order')}</button>
   </form>
  </div>}
 </div></main>;
}
