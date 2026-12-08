import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
const state=vi.hoisted(()=>({role:'OWNER',findUnique:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn(),refresh:vi.fn()}),redirect:(path:string)=>{throw new Error(`redirect:${path}`);},notFound:()=>{throw new Error('notFound');}}));
vi.mock('@/lib/auth',()=>({getCurrentUser:async()=>({id:'user',role:state.role})}));
vi.mock('@/lib/prisma',()=>({default:{product:{findUnique:state.findUnique}}}));
import ProductCreateForm from '@/app/dashboard/(with-shell)/products/ProductCreateForm';
import EditProductPage from '@/app/dashboard/(with-shell)/products/[slug]/edit/page';
import ProductDetailPage from '@/app/dashboard/(with-shell)/products/[slug]/page';
import { ProductActions } from '@/app/dashboard/(with-shell)/products/ProductActions';
vi.stubGlobal('React',React);afterAll(()=>{vi.unstubAllGlobals();});
const product={id:'p',name:'Hosting',slug:'hosting',description:'Hosting description',type:'ONE_TIME',status:'ACTIVE',unitAmount:1995,currency:'usd',interval:null,intervalCount:null,tags:'["hosting"]',features:'["Backups, nightly"]',updatedAt:new Date()};
beforeEach(()=>{state.role='OWNER';state.findUnique.mockReset().mockResolvedValue(product);});
describe('product editor entry points',()=>{
 it('provides an edit action from the catalog',()=>{expect(renderToStaticMarkup(<ProductActions id="p" slug="hosting"/>)).toContain('/dashboard/products/hosting/edit');});
 it('loads async route params and prepopulates the edit form',async()=>{
  const markup=renderToStaticMarkup(await EditProductPage({params:Promise.resolve({slug:'hosting'})}));
  expect(state.findUnique).toHaveBeenCalledWith({where:{slug:'hosting'}});
  expect(markup).toContain('Save changes');expect(markup).toContain('value="19.95"');expect(markup).toContain('Hosting description');expect(markup).not.toContain('id="product-features"');
  expect(markup).not.toContain('id="product-interval"');
  for(const field of ['currency','slug','tags','features']) expect(markup).not.toContain(`id="product-${field}"`);
  expect(markup).not.toContain('Price (cents)');
 });
 it('loads the detail page with async params and links to editing',async()=>{const markup=renderToStaticMarkup(await ProductDetailPage({params:Promise.resolve({slug:'hosting'})}));expect(markup).toContain('/dashboard/products/hosting/edit');});
 it('keeps product creation available with default subscription fields',()=>{const markup=renderToStaticMarkup(<ProductCreateForm/>);expect(markup).toContain('Create product');expect(markup).toContain('id="product-interval"');expect(markup).not.toContain('value="">One-time');expect(markup).toContain('value="MONTH" selected="">Month</option>');});
 it('blocks regular users before loading edit data',async()=>{state.role='USER';await expect(EditProductPage({params:Promise.resolve({slug:'hosting'})})).rejects.toThrow('redirect:/dashboard/products');expect(state.findUnique).not.toHaveBeenCalled();});
});
