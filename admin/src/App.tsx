import {useEffect,useState} from 'react'
const API=import.meta.env.VITE_API_URL||'http://127.0.0.1:8000/api/v1'
const taka=(p:number)=>'৳'+Math.round((p||0)/100).toLocaleString('en-BD')
const PAGES=['Dashboard','Orders','Products','Inventory','Categories','Brands','Customers','Discounts','Reports','Integrations','Settings']
const STATUSES=['PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED','RETURNED','PAID_OUT_OF_STOCK_REVIEW']
type Any=Record<string,any>
export default function App(){
 const[page,setPage]=useState('Dashboard');const[token,setToken]=useState(localStorage.getItem('staff-token')||'')
 const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[msg,setMsg]=useState('')
 const[dash,setDash]=useState<Any|null>(null);const[products,setProducts]=useState<Any[]>([]);const[orders,setOrders]=useState<Any[]>([])
 const[brands,setBrands]=useState<Any[]>([]);const[brandName,setBrandName]=useState('');const[catEditing,setCatEditing]=useState('');const[customers,setCustomers]=useState<Any[]>([]);const[coupons,setCoupons]=useState<Any[]>([]);const[categories,setCategories]=useState<Any[]>([]);const[catForm,setCatForm]=useState<Any>({name:'',parent:'',description:''})
 const[form,setForm]=useState<Any>({name:'',category:'',brand:'',kind:'FASHION',price_bdt:'',compare_at_bdt:'',stock:'',sku:'',size:'',color:'',image_url:'',description:'',status:'ACTIVE'})
 const[inventory,setInventory]=useState<Any[]>([]);const[orderQuery,setOrderQuery]=useState('');const[orderFilter,setOrderFilter]=useState('ALL');const[selectedOrder,setSelectedOrder]=useState<any>(null);const[editing,setEditing]=useState('');const[variantRows,setVariantRows]=useState<Any[]>([]);const[coupon,setCoupon]=useState<Any>({code:'',kind:'PERCENT',value:10})
 const auth={'Content-Type':'application/json',Authorization:'Token '+token}
 const get=(path:string,set:(d:any)=>void)=>fetch(API+path,{headers:auth}).then(async r=>{if(!r.ok)throw new Error('Load failed: '+path);set(await r.json())}).catch(e=>setMsg(e.message))
 const loadAll=()=>{if(!token)return;get('/staff/dashboard/',setDash);get('/staff/orders/',setOrders);get('/staff/inventory/',setInventory);get('/staff/customers/',setCustomers);get('/staff/coupons/',setCoupons);get('/staff/categories/',setCategories);get('/staff/brands/',setBrands);
  fetch(API+'/products/').then(r=>r.json()).then(d=>setProducts(Array.isArray(d)?d:d.results||[])).catch(()=>{})}
 useEffect(loadAll,[token])
 const login=async()=>{const r=await fetch(API+'/auth/staff-login/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok){setMsg(d.detail||'Login failed');return}localStorage.setItem('staff-token',d.token);setToken(d.token);setMsg('Logged in as '+d.email)}
 const logout=()=>{localStorage.removeItem('staff-token');setToken('')}
 const startEdit=(p:Any)=>{const v=p.variants?.[0]||{};setEditing(p.slug);setForm({name:p.name,category:p.category?.name||'',brand:p.brand?.name||'',kind:p.kind,price_bdt:v.price_paisa?v.price_paisa/100:'',compare_at_bdt:v.compare_at_price_paisa?v.compare_at_price_paisa/100:'',stock:'',sku:v.sku||'',size:'',color:'',image_url:p.images?.[0]?.image_url||'',description:p.description||'',status:p.status});setVariantRows((p.variants||[]).slice(1).map((v:Any)=>({sku:v.sku,name:v.name,size:v.options?.size||'',color:v.options?.color||'',price_bdt:v.price_paisa/100,stock:''})));setPage('Create Product')}
 const archiveProduct=async(p:Any)=>{if(!confirm('Archive '+p.name+'?'))return;await fetch(API+'/staff/products/'+p.slug+'/archive/',{method:'POST',headers:auth});setMsg('Archived: '+p.name);loadAll()}
 const uploadImage=async(file:File)=>{const fd=new FormData();fd.append('file',file);const r=await fetch(API+'/staff/upload-image/',{method:'POST',headers:{Authorization:'Token '+token},body:fd});const d=await r.json();if(r.ok){setForm({...form,image_url:d.url});setMsg('Image uploaded')}else setMsg('Upload failed')}
 const createProduct=async()=>{const r=await fetch(API+(editing?'/staff/products/'+editing+'/':'/staff/products/'),{method:editing?'PATCH':'POST',headers:auth,body:JSON.stringify({...form,variants:variantRows})});const d=await r.json();if(!r.ok){setMsg(d.detail||'Create failed');return}setMsg((editing?'Updated: ':'Created: ')+d.name);setEditing('');setPage('Products');loadAll()}
 const createCategory=async()=>{const r=await fetch(API+(catEditing?'/staff/categories/'+catEditing+'/':'/staff/categories/'),{method:catEditing?'PATCH':'POST',headers:auth,body:JSON.stringify(catForm)});const d=await r.json();if(!r.ok){setMsg(d.detail||'Category failed');return}setMsg('Category saved: '+d.name);setCatForm({name:'',parent:'',description:''});setCatEditing('');loadAll()}
 const createBrand=async()=>{const r=await fetch(API+'/staff/brands/',{method:'POST',headers:auth,body:JSON.stringify({name:brandName})});const d=await r.json();if(!r.ok){setMsg(d.detail||'Brand failed');return}setMsg('Brand saved: '+d.name);setBrandName('');loadAll()}
 const deleteBrand=async(b:Any)=>{if(!confirm('Delete brand '+b.name+'?'))return;const r=await fetch(API+'/staff/brands/'+b.slug+'/',{method:'DELETE',headers:auth});if(!r.ok){const d=await r.json().catch(()=>({}));setMsg(d.detail||'Delete failed');return}setMsg('Brand deleted');loadAll()}
 const deleteCategory=async(c:Any)=>{if(!confirm('Delete category '+c.name+'?'))return;const r=await fetch(API+'/staff/categories/'+c.slug+'/',{method:'DELETE',headers:auth});if(!r.ok){const d=await r.json().catch(()=>({}));setMsg(d.detail||'Delete failed');return}setMsg('Category deleted');loadAll()}
 const createCoupon=async()=>{const r=await fetch(API+'/staff/coupons/',{method:'POST',headers:auth,body:JSON.stringify(coupon)});if(!r.ok){setMsg('Coupon failed');return}setMsg('Coupon saved: '+coupon.code.toUpperCase());loadAll()}
 const setStatus=async(num:string,status:string)=>{const r=await fetch(API+'/staff/orders/'+num+'/status/',{method:'POST',headers:auth,body:JSON.stringify({status})});if(!r.ok){setMsg('Status update failed');return}setMsg(num+' → '+status);loadAll()}
 const inp='border border-orange-200 rounded-lg w-full p-3 bg-white'
 const card='bg-white rounded-2xl p-5 shadow-sm border border-orange-100'
 if(!token)return <div className="min-h-screen bg-[#fff7ed] flex items-center justify-center p-6"><div className={card+' w-full max-w-md space-y-3'}>
  <h1 className="text-2xl font-bold">ShopCore BD Admin</h1><p className="text-stone-500">Staff login</p>{msg&&<p className="text-orange-700">{msg}</p>}
  <input className={inp} placeholder="Staff email" value={email} onChange={e=>setEmail(e.target.value)}/>
  <input type="password" className={inp} placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}/>
  <button onClick={login} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-3 rounded-lg w-full font-semibold">Login</button></div></div>
 return <div className="min-h-screen bg-[#fff7ed] text-stone-900 flex">
  <aside className="w-60 bg-white border-r border-orange-100 p-5 flex flex-col">
   <h1 className="font-bold text-xl mb-1">🛍️ ShopCore BD</h1><p className="text-sm text-stone-500 mb-6">Bangladesh store admin</p>
   {PAGES.map(x=><button key={x} onClick={()=>setPage(x)} className={`block w-full text-left px-3 py-2.5 rounded-lg mb-1 ${page===x?'bg-orange-500 text-white font-semibold':'hover:bg-orange-50'}`}>{x}</button>)}
   <button onClick={logout} className="mt-auto text-left px-3 py-2 text-stone-500">Logout</button></aside>
  <main className="flex-1 p-8 overflow-x-auto"><div className="flex items-center justify-between mb-6"><h2 className="text-3xl font-bold">{page}</h2>
   </div>
   {msg&&<p className="mb-4 bg-orange-100 text-orange-800 px-4 py-2 rounded-lg">{msg}</p>}
   {page==='Dashboard'&&dash&&<div className="space-y-4"><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {[['Total sales (paid)',taka(dash.total_sales_paisa)],['Orders',dash.total_orders],['Pending orders',dash.pending_orders],['Products',dash.products],['Customers',dash.customers],['COD orders',dash.cod_orders],['Online orders',dash.online_orders]].map(([k,v])=>
     <div key={k} className={card}><p className="text-stone-500 text-sm">{k}</p><b className="text-3xl">{v}</b></div>)}</div>
    <div className="grid lg:grid-cols-2 gap-4"><div className={card}><h3 className="font-bold mb-3">Top categories</h3>
     {(dash.categories||[]).map((c:Any)=><p key={c.name} className="flex justify-between py-1"><span>{c.name}</span><b>{c.products} products</b></p>)}</div>
    <div className={card}><h3 className="font-bold mb-3">Recent orders</h3>
     {(dash.recent_orders||[]).map((o:Any)=><p key={o.order_number} className="flex justify-between py-1"><span>{o.order_number} · {o.customer_name}</span><b>{taka(o.total_paisa)}</b></p>)}</div></div></div>}
   {page==='Products'&&<div><div className="flex justify-end mb-3"><button onClick={()=>{setEditing('');setPage('Create Product')}} className="bg-orange-500 text-white px-4 py-2.5 rounded-lg font-semibold">+ Create Product</button></div><div className={card}><table className="w-full text-left"><thead><tr className="border-b text-stone-500"><th className="p-3">Product</th><th>Category</th><th>Kind</th><th>Status</th><th>From</th><th></th></tr></thead>
    <tbody>{products.map(p=><tr key={p.id} className="border-b"><td className="p-3 font-medium">{p.name}<br/><small className="text-stone-500">{p.slug}</small></td><td>{p.category?.name}</td><td>{p.kind}</td><td>{p.status}</td>
    <td>{p.variants?.length?taka(Math.min(...p.variants.map((v:Any)=>v.price_paisa))):'-'}</td><td><button onClick={()=>startEdit(p)} className="text-orange-600 font-semibold">Edit</button> <button onClick={()=>archiveProduct(p)} className="text-red-500 font-semibold ml-2">Archive</button></td></tr>)}</tbody></table></div></div>}
   {page==='Create Product'&&<div className={card+' max-w-3xl'}><div className="grid grid-cols-2 gap-3">
    {[['name','Product name *'],['price_bdt','Price ৳ *'],['compare_at_bdt','Compare-at price ৳'],['stock','Stock quantity'],['sku','SKU'],['size','Size'],['color','Color / shade'],['image_url','Image URL']].map(([k,label])=>
     <label key={k} className="text-sm">{label}<input className={inp} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}
    <label className="text-sm">Category<select className={inp} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.name}>{c.parent?c.parent+' / ':''}{c.name}</option>)}</select></label>
    <label className="text-sm">Brand<select className={inp} value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})}><option value="">Select brand</option>{brands.map(b=><option key={b.id} value={b.name}>{b.name}</option>)}</select></label>
    <label className="text-sm">Kind<select className={inp} value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}><option>FASHION</option><option>COSMETICS</option><option>OTHER</option></select></label>
    <label className="text-sm">Status<select className={inp} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>ACTIVE</option><option>DRAFT</option></select></label>
    <label className="text-sm col-span-2">Description<textarea className={inp} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label></div>
    <div className="mt-4"><div className="flex justify-between items-center"><b>Extra variants</b><button type="button" onClick={()=>setVariantRows([...variantRows,{sku:'',name:'',size:'',color:'',price_bdt:'',stock:''}])} className="text-orange-600 font-semibold">+ Add variant</button></div>
    {variantRows.map((v,i)=><div key={i} className="grid grid-cols-6 gap-2 mt-2">{['sku','name','size','color','price_bdt','stock'].map(k=><input key={k} className={inp} placeholder={k} value={v[k]} onChange={e=>{const rows=[...variantRows];rows[i]={...rows[i],[k]:e.target.value};setVariantRows(rows)}}/>)}</div>)}
    <label className="text-sm block mt-4">Upload image<input type="file" accept="image/*" className={inp} onChange={e=>e.target.files?.[0]&&uploadImage(e.target.files[0])}/></label>
    {form.image_url&&<img src={form.image_url} className="mt-2 h-24 rounded-lg object-cover"/>}</div>
    <button onClick={createProduct} className="mt-4 bg-orange-500 text-white px-6 py-3 rounded-lg font-semibold">{editing?'Save changes':'Create product'}</button></div>}
   {page==='Orders'&&<div className={card}><div className="flex gap-2 mb-3"><input className={inp} placeholder="Search order, name, phone, district" value={orderQuery} onChange={e=>setOrderQuery(e.target.value)}/><select className={inp} value={orderFilter} onChange={e=>setOrderFilter(e.target.value)}><option>ALL</option>{STATUSES.map(x=><option key={x}>{x}</option>)}<option>COD</option><option>ONLINE</option></select></div>
    {selectedOrder&&<div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-3"><div className="flex justify-between"><b>{selectedOrder.order_number}</b><button onClick={()=>setSelectedOrder(null)}>Close</button></div>
    <p className="text-sm mt-1">{selectedOrder.customer_name} · {selectedOrder.customer_phone} · {selectedOrder.customer_email||''}</p>
    <p className="text-sm">{selectedOrder.address}, {selectedOrder.district}</p>
    <p className="text-sm">Status {selectedOrder.status} · {selectedOrder.payment_method}/{selectedOrder.payment_status} · Subtotal {taka(selectedOrder.subtotal_paisa)} · Discount {taka(selectedOrder.discount_paisa)} · Shipping {taka(selectedOrder.shipping_paisa)} · <b>Total {taka(selectedOrder.total_paisa)}</b></p>
    {(selectedOrder.items||[]).map((i:Any)=><p key={i.id} className="text-sm mt-1">{i.product_name} ({i.variant_name}) {i.sku} × {i.quantity} = {taka(i.line_total_paisa)}</p>)}
    {selectedOrder.note&&<p className="text-sm">Note: {selectedOrder.note}</p>}</div>}
    <table className="w-full text-left"><thead><tr className="border-b text-stone-500"><th className="p-3">Order</th><th>Customer</th><th>District</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead>
    <tbody>{orders.filter((o:Any)=>(orderFilter==='ALL'||o.status===orderFilter||o.payment_method===orderFilter)&&(o.order_number+o.customer_name+o.customer_phone+o.district).toLowerCase().includes(orderQuery.toLowerCase())).map(o=><tr key={o.id} className="border-b"><td className="p-3 font-medium"><button className="text-orange-600" onClick={()=>setSelectedOrder(o)}>{o.order_number}</button></td><td>{o.customer_name}<br/><small className="text-stone-500">{o.customer_phone}</small></td><td>{o.district}</td>
    <td><select className="border border-orange-200 rounded p-1.5" value={o.status} onChange={e=>setStatus(o.order_number,e.target.value)}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select></td>
    <td>{o.payment_method} / {o.payment_status}</td><td>{taka(o.total_paisa)}</td></tr>)}</tbody></table></div>}
   {page==='Categories'&&<div className="space-y-4"><div className={card+' max-w-2xl'}><h3 className="font-bold mb-3">Create category</h3><div className="grid grid-cols-2 gap-3">
    <input className={inp} placeholder="Category name *" value={catForm.name} onChange={e=>setCatForm({...catForm,name:e.target.value})}/>
    <select className={inp} value={catForm.parent} onChange={e=>setCatForm({...catForm,parent:e.target.value})}><option value="">No parent</option>{categories.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</select>
    <input className={inp+' col-span-2'} placeholder="Description" value={catForm.description} onChange={e=>setCatForm({...catForm,description:e.target.value})}/></div>
    <button onClick={createCategory} className="mt-3 bg-orange-500 text-white px-5 py-2.5 rounded-lg font-semibold">{catEditing?'Save category':'Create category'}</button></div>
    <div className={card}>{categories.map(c=><p key={c.id} className="flex justify-between py-2 border-b"><span><b>{c.name}</b>{c.parent?' · under '+c.parent:''} <small className="text-stone-500">{c.slug}</small></span><span>{c.products} products <button onClick={()=>{setCatEditing(c.slug);setCatForm({name:c.name,parent:c.parent||'',description:c.description||''})}} className="text-orange-600 font-semibold ml-3">Edit</button><button onClick={()=>deleteCategory(c)} className="text-red-500 font-semibold ml-2">Delete</button></span></p>)}</div></div>}
   {page==='Brands'&&<div className="space-y-4"><div className={card+' max-w-2xl'}><h3 className="font-bold mb-3">Create brand</h3><div className="flex gap-3"><input className={inp} placeholder="Brand name *" value={brandName} onChange={e=>setBrandName(e.target.value)}/><button onClick={createBrand} className="bg-orange-500 text-white px-5 py-2.5 rounded-lg font-semibold shrink-0">Create brand</button></div></div><div className={card}>{brands.length?brands.map(b=><p key={b.id} className="flex justify-between py-2 border-b"><span><b>{b.name}</b> <small className="text-stone-500">{b.slug}</small></span><span>{b.products} products <button onClick={()=>deleteBrand(b)} className="text-red-500 font-semibold ml-3">Delete</button></span></p>):<p className="text-stone-500">No brands yet.</p>}</div></div>}
   {page==='Inventory'&&<div className={card}><div className="flex gap-3 mb-3"><span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm">Low stock: {inventory.filter((x:Any)=>x.alert==='LOW_STOCK').length}</span><span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-sm">Expiry soon: {inventory.filter((x:Any)=>x.alert==='EXPIRY_SOON').length}</span><span className="bg-stone-200 px-3 py-1 rounded-full text-sm">Batches: {inventory.length}</span></div>
    <table className="w-full text-left"><thead><tr className="border-b text-stone-500"><th className="p-3">Product</th><th>SKU</th><th>Batch</th><th>On hand</th><th>Reserved</th><th>Available</th><th>Expiry</th><th>Status</th><th>Alert</th></tr></thead>
    <tbody>{inventory.map((x:Any,i:number)=><tr key={i} className="border-b"><td className="p-3 font-medium">{x.product}</td><td>{x.sku}</td><td>{x.batch}</td><td>{x.on_hand}</td><td>{x.reserved}</td><td>{x.available}</td><td>{x.expiry||'-'}</td><td>{x.status}</td><td>{x.alert&&<span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs">{x.alert}</span>}</td></tr>)}</tbody></table></div>}
    {page==='Customers'&&<div className={card}><table className="w-full text-left"><thead><tr className="border-b text-stone-500"><th className="p-3">Customer</th><th>Phone</th><th>District</th><th>Orders</th><th>Spent</th></tr></thead>
    <tbody>{customers.map((c,i)=><tr key={i} className="border-b"><td className="p-3">{c.customer_name}</td><td>{c.customer_phone}</td><td>{c.district}</td><td>{c.orders}</td><td>{taka(c.spent_paisa)}</td></tr>)}</tbody></table></div>}
   {page==='Discounts'&&<div className="space-y-4"><div className={card+' max-w-2xl'}><h3 className="font-bold mb-3">Create coupon</h3><div className="grid grid-cols-3 gap-3">
    <input className={inp} placeholder="Code e.g. EID15" value={coupon.code} onChange={e=>setCoupon({...coupon,code:e.target.value})}/>
    <select className={inp} value={coupon.kind} onChange={e=>setCoupon({...coupon,kind:e.target.value})}><option>PERCENT</option><option>FIXED</option></select>
    <input className={inp} placeholder="Value" value={coupon.value} onChange={e=>setCoupon({...coupon,value:e.target.value})}/></div>
    <button onClick={createCoupon} className="mt-3 bg-orange-500 text-white px-5 py-2.5 rounded-lg font-semibold">Save coupon</button></div>
    <div className={card}>{coupons.map(c=><p key={c.code} className="flex justify-between py-2 border-b"><span><b>{c.code}</b> · {c.kind} {c.value}</span><span>used {c.used_count} · {c.is_active?'active':'off'}</span></p>)}</div></div>}
   {page==='Reports'&&dash&&<div className="grid lg:grid-cols-2 gap-4"><div className={card}><h3 className="font-bold mb-3">Sales</h3>
    <p className="flex justify-between py-1"><span>Paid sales</span><b>{taka(dash.total_sales_paisa)}</b></p>
    <p className="flex justify-between py-1"><span>COD orders</span><b>{dash.cod_orders}</b></p>
    <p className="flex justify-between py-1"><span>Online orders</span><b>{dash.online_orders}</b></p></div>
    <div className={card}><h3 className="font-bold mb-3">Categories</h3>{(dash.categories||[]).map((c:Any)=><p key={c.name} className="flex justify-between py-1"><span>{c.name}</span><b>{c.products}</b></p>)}</div></div>}
   {page==='Integrations'&&<div className="grid lg:grid-cols-2 gap-4">
    <div className={card}><h3 className="font-bold">SSLCommerz</h3><p className="text-stone-500 mt-2">Sandbox proven. Live store ID + password go in server .env only, never in this page.</p></div>
    <div className={card}><h3 className="font-bold">Meta Pixel + CAPI</h3><p className="text-stone-500 mt-2">Pixel loader, CAPI Purchase and catalog feed built. Needs your real Pixel ID + token to prove live.</p></div></div>}
   {page==='Settings'&&<div className={card+' max-w-2xl'}><h3 className="font-bold mb-2">Store settings</h3>
    <p className="text-stone-500">Currency BDT · Timezone Asia/Dhaka · Reservation 15 min · Return window 7 days. Editable settings form is a later slice; secrets stay in server .env.</p></div>}
  </main></div>
}
