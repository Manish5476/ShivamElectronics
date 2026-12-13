export function positiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}
export function parseVariantAttributes(text: string): Record<string,string> {
  const attributes: Record<string,string> = Object.create(null);
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const index = line.indexOf(':');
    const name = line.slice(0,index).trim(), value = line.slice(index+1).trim();
    if (index < 1 || !name || !value) throw new Error('Enter attributes as Name: Value, one per line.');
    if (Object.prototype.hasOwnProperty.call(attributes,name)) throw new Error('Duplicate attribute: '+name);
    attributes[name]=value;
  }
  if (!Object.keys(attributes).length) throw new Error('At least one attribute is required.');
  return attributes;
}
export function validVariantPricing(price:string, stock:string):boolean {
  return !!price.trim() && !!stock.trim() && Number.isFinite(Number(price)) && Number(price)>=0 && Number.isSafeInteger(Number(stock)) && Number(stock)>=0;
}

export function cartLineKey(item:{productId:string;variantId?:string|null}):string {return item.productId+(item.variantId?':'+item.variantId:'');}
export function capCartQuantity(quantity:number,stock?:number):number {return Math.max(1,Math.min(99,Number.isSafeInteger(quantity)?quantity:1,stock===undefined?99:Math.max(1,stock)));}
