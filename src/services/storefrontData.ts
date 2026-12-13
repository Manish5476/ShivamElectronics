import {productsApi,categoriesApi,brandsApi,bannersApi} from './electronicsApi';
import type {ProductFilters} from '../types/electronics';
type Entry={expires:number;promise:Promise<unknown>};
const cache=new Map<string,Entry>();
export function invalidateStorefrontData(){cache.clear()}
function cached<T extends {success:boolean}>(key:string,loader:()=>Promise<T>):Promise<T>{
 const hit=cache.get(key);if(hit&&hit.expires>Date.now())return hit.promise as Promise<T>;
 const promise=loader().then(result=>{if(!result.success)cache.delete(key);return result},error=>{cache.delete(key);throw error});
 cache.set(key,{expires:Date.now()+30_000,promise});return promise;
}
export const storefrontData={
 products:(filters?:ProductFilters)=>cached('products:'+JSON.stringify(filters||{}),()=>productsApi.getAll({...filters,includeDrafts:false})),
 categories:()=>cached('categories',async()=>{const r=await categoriesApi.getAll();return {...r,data:r.data?.filter(x=>x.status==='ACTIVE')}}),
 brands:()=>cached('brands',async()=>{const r=await brandsApi.getAll();return {...r,data:r.data?.filter(x=>x.status==='ACTIVE')}}),
 banners:()=>cached('banners',()=>bannersApi.getAll({activeOnly:true})),
};
if(typeof window!=='undefined')window.addEventListener('hashchange',e=>{if(e.oldURL.includes('#/admin')&&!e.newURL.includes('#/admin'))invalidateStorefrontData()});
