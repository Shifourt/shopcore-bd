export type CartItem={variant_id:string;product_name:string;variant_name:string;sku:string;price_paisa:number;image_url:string;quantity:number};
const KEY='shopcore-cart';
export function readCart():CartItem[]{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}}
export function saveCart(items:CartItem[]){localStorage.setItem(KEY,JSON.stringify(items));window.dispatchEvent(new Event('cart-changed'))}
export function addToCart(item:Omit<CartItem,'quantity'>){const items=readCart();const found=items.find(i=>i.variant_id===item.variant_id);if(found)found.quantity+=1;else items.push({...item,quantity:1});saveCart(items)}
