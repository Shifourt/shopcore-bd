import { API_URL } from './api';

export type Variant = { id: string; sku: string; name: string; options: Record<string, string>; price_paisa: number; price_bdt: string; compare_at_price_paisa: number | null };
export type Product = { id: string; name: string; slug: string; description: string; kind: string; attributes: Record<string, string>; is_returnable: boolean; category: { name: string; slug: string } | null; brand: { name: string } | null; variants: Variant[]; images: { image_url: string; alt_text: string }[] };

export async function getProducts(q = '', category = ''): Promise<Product[]> {
  const res = await fetch(`${API_URL}/products/?${new URLSearchParams({...(q?{q}:{}),...(category?{category}:{})})}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('products failed');
  const data = await res.json();
  return Array.isArray(data) ? data : data.results;
}

export async function getProduct(slug: string): Promise<Product> {
  const res = await fetch(`${API_URL}/products/${slug}/`, { cache: 'no-store' });
  if (!res.ok) throw new Error('product failed');
  return res.json();
}

export const taka = (paisa: number) => `৳${(paisa / 100).toLocaleString('en-BD')}`;
