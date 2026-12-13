import { parseVariantAttributes, validVariantPricing } from '../../lib/retailValidation';
import { useEffect, useState } from 'react';
import { typedSupabase as supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { PERMISSIONS } from '../../lib/permissions';
import { Package, RefreshCw } from 'lucide-react';

type Variant = { id: string; product_id: string; sku: string; attributes: Record<string,string>; price: number; stock_quantity: number; image_url: string|null; active: boolean };
const blank = {sku:'',attributes:'',price:'',stock:'0',image:'',active:false};
export default function VariantsManager() {
 const {hasPermission}=useAuth();
 const canEdit=hasPermission(PERMISSIONS.VARIANTS_MANAGE);
 const [products,setProducts]=useState<{id:string;name:string}[]>([]);
 const [product,setProduct]=useState('');
 const [rows,setRows]=useState<Variant[]>([]);
 const [form,setForm]=useState(blank);
 const [editing,setEditing]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 useEffect(()=>{supabase.from('products').select('id,name').order('name').then(({data,error})=>{if(error)setError(error.message);else setProducts(data||[]);});},[]);
 const load=async(id:string)=>{setBusy(true);setError('');const {data,error}=await supabase.from('product_variants').select('*').eq('product_id',id).order('sku');if(error)setError(error.message);else setRows((data||[]).map(v=>({...v,attributes:v.attributes as Record<string,string>})));setBusy(false);};
 useEffect(()=>{setRows([]);setEditing(null);setForm(blank);if(product)void load(product);},[product]);
 const save=async(e:React.FormEvent)=>{e.preventDefault();setError('');setMessage('');
 let attributes:Record<string,string>; try { attributes=parseVariantAttributes(form.attributes); } catch(e) {setError((e as Error).message);return;}
 const price=Number(form.price),stock=Number(form.stock);if(!form.sku.trim()||!validVariantPricing(form.price,form.stock)){setError('Enter a SKU, valid price and whole stock quantity.');return;}
 setBusy(true);const entry={product_id:product,sku:form.sku.trim(),attributes,price,stock_quantity:stock,image_url:form.image.trim()||null,active:form.active};
 const q=editing?supabase.from('product_variants').update(entry).eq('id',editing):supabase.from('product_variants').insert(entry);
 const {error}=await q.select('id').single();if(error){setError(error.message);setBusy(false);return;}setForm(blank);setEditing(null);setMessage('Variant saved');await load(product);};
 return <div className="erp-page"><div className="erp-heading"><div><p className="erp-eyebrow">Catalogue / Configuration</p><h1>Product variants</h1><p>Manage electronics-specific options, prices and showroom availability.</p></div><Package size={28}/></div>
 <div className="erp-panel"><label htmlFor="variant-product">Product</label><select id="variant-product" className="erp-input w-full" value={product} onChange={e=>setProduct(e.target.value)}><option value="">Select a product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
 {error&&<p role="alert" className="erp-error">{error}</p>}{message&&<p role="status">{message}</p>}
 {product&&<div className="grid gap-4 xl:grid-cols-[1fr_360px]"><section className="erp-panel min-w-0"><div className="erp-heading"><h2>Variants · {rows.length}</h2><button aria-label="Refresh variants" className="erp-secondary" onClick={()=>load(product)}><RefreshCw size={16}/></button></div>{busy?<p role="status">Loading…</p>:!rows.length?<p>No variants configured for this product.</p>:<div className="erp-table-wrap"><table className="erp-table"><thead><tr><th>SKU / Options</th><th>Price</th><th>Stock</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(v=><tr key={v.id}><td><strong>{v.sku}</strong><p>{Object.entries(v.attributes).map(([k,val])=>k+': '+val).join(' · ')}</p></td><td>₹{v.price.toLocaleString('en-IN')}</td><td>{v.stock_quantity}</td><td>{v.active?'Active':'Draft'}</td><td>{canEdit&&<button className="erp-secondary" onClick={()=>{setEditing(v.id);setForm({sku:v.sku,attributes:Object.entries(v.attributes).map(([k,val])=>k+': '+val).join('\n'),price:String(v.price),stock:String(v.stock_quantity),image:v.image_url||'',active:v.active});}}>Edit</button>}</td></tr>)}</tbody></table></div>}</section>
 {canEdit&&<form onSubmit={save} className="erp-panel space-y-3"><h2>{editing?'Edit variant':'New variant'}</h2><label>SKU<input required className="erp-input w-full" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/></label><label>Attributes (one Name: Value per line)<textarea required rows={4} className="erp-input w-full" value={form.attributes} onChange={e=>setForm({...form,attributes:e.target.value})}/></label><label>Price (₹)<input required min="0" step=".01" type="number" className="erp-input w-full" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>Stock<input required type="number" min="0" step="1" className="erp-input w-full" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></label><label>Image URL<input className="erp-input w-full" value={form.image} onChange={e=>setForm({...form,image:e.target.value})}/></label><label className="flex gap-2 items-center"><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Published for showroom comparison</label><div className="flex gap-2"><button disabled={busy} className="erp-primary">Save variant</button><button type="button" className="erp-secondary" onClick={()=>{setEditing(null);setForm(blank);}}>Reset</button></div></form>}</div>}</div>;
}
