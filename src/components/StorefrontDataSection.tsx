import {useEffect,useState} from 'react';
import {typedSupabase} from '../lib/supabase';
import {Link} from 'react-router-dom';
import {resolvePublicImageUrl} from '../lib/publicImages';
type Item={id:string;title:string;body?:string;image?:string|null;link?:string};
export default function StorefrontDataSection({kind,title}:{kind:'brands'|'faqs'|'testimonials'|'festival_promotions';title:string}){
 const [rows,setRows]=useState<Item[]>([]),[state,setState]=useState('loading');
 useEffect(()=>{let active=true;setState('loading');const load=async()=>{
  let items:Item[]=[];let error:unknown;
  if(kind==='brands'){const r=await typedSupabase.from('brands').select('id,name,logo_url').eq('status','ACTIVE').order('sort_order').limit(24);error=r.error;items=(r.data||[]).map(x=>({id:x.id,title:x.name,image:x.logo_url,link:'/brands'}));}
  if(kind==='faqs'){const r=await typedSupabase.from('faqs').select('id,question,answer').eq('active',true).order('sort_order').limit(20);error=r.error;items=(r.data||[]).map(x=>({id:x.id,title:x.question,body:x.answer}));}
  if(kind==='testimonials'){const r=await typedSupabase.from('testimonials').select('id,customer_name,content').eq('active',true).eq('verified',true).order('sort_order').limit(12);error=r.error;items=(r.data||[]).map(x=>({id:x.id,title:x.customer_name,body:x.content}));}
  if(kind==='festival_promotions'){const now=new Date().toISOString();const r=await typedSupabase.from('offers').select('id,name,description,image_url').eq('status','ACTIVE').lte('start_date',now).gte('end_date',now).limit(12);error=r.error;items=(r.data||[]).map(x=>({id:x.id,title:x.name,body:x.description||'',image:x.image_url,link:'/offers'}));}
  if(active){setRows(items);setState(error?'error':'ready');}
 };void load();return()=>{active=false};},[kind]);
 if(state==='ready'&&!rows.length)return null;
 return <section className="mx-auto max-w-[1280px] px-4 py-8"><h2 className="font-display text-2xl font-bold mb-4">{title}</h2>{state==='loading'?<p role="status">Loading…</p>:state==='error'?<p role="alert">This section is temporarily unavailable.</p>:<div className={'grid gap-3 '+(kind==='faqs'?'grid-cols-1':'grid-cols-2 md:grid-cols-3 lg:grid-cols-4')}>{rows.map(item=>kind==='faqs'?<details className="border rounded-xl bg-[var(--surface-card)] p-4" key={item.id}><summary className="font-bold cursor-pointer">{item.title}</summary><p className="text-sm mt-2">{item.body}</p></details>:<article className="border rounded-xl bg-[var(--surface-card)] p-4 min-w-0" key={item.id}>{item.image&&<img loading="lazy" className="w-full h-24 object-contain mb-2" src={resolvePublicImageUrl(item.image)} alt={item.title}/>}<h3 className="font-bold break-words">{item.title}</h3>{item.body&&<p className="text-sm mt-2">{item.body}</p>}{item.link&&<Link className="underline text-sm" to={item.link}>Explore</Link>}</article>)}</div>}</section>;
}
