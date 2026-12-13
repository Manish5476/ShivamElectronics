import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
const load = async path => {
 const code=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;
 return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
};
const v=await load('../src/lib/retailValidation.ts');
const p=await load('../src/lib/permissions.ts');
test('stock movement accepts positive whole quantities only',()=>{for(const n of [0,-1,1.5,NaN,Infinity])assert.equal(v.positiveInteger(n),false);assert.equal(v.positiveInteger(1),true)});
test('variant options retain category-specific names',()=>assert.deepEqual({...v.parseVariantAttributes('Color: Black\nRAM: 8 GB')},{Color:'Black',RAM:'8 GB'}));
test('variant rejects missing and duplicate options',()=>{for(const s of ['', 'Color', 'Color: ', 'Color: Red\nColor: Blue'])assert.throws(()=>v.parseVariantAttributes(s))});
test('variant price and stock validation',()=>{assert.equal(v.validVariantPricing('49999.99','0'),true);for(const a of [['','1'],['-1','1'],['1','1.5'],['1','-1']])assert.equal(v.validVariantPricing(...a),false)});
test('permissions fail closed for unknown roles and limited grants',()=>{assert.deepEqual(p.getPermissionsForRole('UNKNOWN'),[]);assert.equal(p.hasPermission([],p.PERMISSIONS.HOMEPAGE_PUBLISH),false);assert.equal(p.hasAllPermissions([p.PERMISSIONS.INVENTORY_VIEW],[p.PERMISSIONS.INVENTORY_VIEW,p.PERMISSIONS.INVENTORY_ADJUST]),false)});

test('cart keys isolate variants of the same product',()=>{assert.notEqual(v.cartLineKey({productId:'p',variantId:'a'}),v.cartLineKey({productId:'p',variantId:'b'}));assert.equal(v.cartLineKey({productId:'p'}),'p')});
test('cart quantities respect stock and maximum',()=>{assert.equal(v.capCartQuantity(25,4),4);assert.equal(v.capCartQuantity(150),99);assert.equal(v.capCartQuantity(2,2),2)});
