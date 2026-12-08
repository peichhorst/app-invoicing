import { describe, expect, it } from 'vitest';
import { buildProductFormPayload, createProductFormValues, formatProductFormError, updateProductFormField, type EditableProduct } from '@/lib/product-form';
import { normalizeProductPayload } from '@/lib/products';
const product: EditableProduct = { id:'p',name:'Hosting',slug:'hosting',description:null,type:'ONE_TIME',status:'DRAFT',unitAmount:0,currency:'usd',interval:null,intervalCount:null,tags:['a, b'],features:['Backups, nightly'] };
describe('shared product create/edit form', () => {
  it('prefills zero prices and nullable fields without changing cents', () => {
    expect(createProductFormValues(product)).toMatchObject({ name:'Hosting',slug:'hosting',description:'',unitAmount:'0.00',currency:'USD',interval:'',intervalCount:'' });
  });
  it('preserves unchanged list entries containing commas', () => {
    expect(buildProductFormPayload(createProductFormValues(product),product)).toMatchObject({tags:['a, b'],features:['Backups, nightly']});
  });
  it('clears scheduling fields for one-time products and restores subscription defaults', () => {
    let form={...createProductFormValues(),unitAmount:'10.00'};
    form=updateProductFormField(form,'type','ONE_TIME');
    expect(buildProductFormPayload(form)).toMatchObject({interval:null,intervalCount:null});
    form=updateProductFormField(form,'type','SUBSCRIPTION');
    expect(form).toMatchObject({interval:'MONTH',intervalCount:'1'});
  });
  it('sends edited descriptions and features with commas as single lines', () => {
    const form={...createProductFormValues(product),unitAmount:'24.95',description:' Updated ',features:'Backups, nightly\n Support '};
    expect(buildProductFormPayload(form,product)).toMatchObject({unitAmount:2495,description:'Updated',features:['Backups, nightly','Support']});
  });
  it('accepts nullable database fields while preserving price validation', () => {
    const body={...buildProductFormPayload(createProductFormValues(product),product),stripeProductId:null,stripePriceId:null};
    expect(normalizeProductPayload(body)).toMatchObject({unitAmount:0,intervalCount:null,description:null,stripePriceId:null});
    expect(()=>normalizeProductPayload({...body,unitAmount:-1})).toThrow();
    expect(()=>normalizeProductPayload({...body,type:'SUBSCRIPTION'})).toThrow();
  });
  it('formats API validation issues as readable errors', () => {
    expect(formatProductFormError([{message:'Price must be positive'}],'Failed')).toBe('Price must be positive');
    expect(formatProductFormError('Missing product','Failed')).toBe('Missing product');
    expect(formatProductFormError(null,'Failed')).toBe('Failed');
  });
});

describe('product decimal prices',()=>{
 it.each([[1995,'19.95'],[1,'0.01'],[0,'0.00'],[123456,'1234.56']])('round trips %s cents as %s', (cents,display)=>{const saved={...product,unitAmount:Number(cents)};const form=createProductFormValues(saved);expect(form.unitAmount).toBe(display);expect(buildProductFormPayload(form,saved).unitAmount).toBe(cents);});
 it('accepts pasted currency and formats only valid input',()=>{const form=createProductFormValues(product);expect(updateProductFormField(form,'unitAmount','$1,234.56').unitAmount).toBe('1234.56');expect(updateProductFormField(form,'unitAmount','1.234')).toBe(form);});
 it.each(['','-1','1.234','NaN'])('rejects invalid price %s before saving',price=>{expect(()=>buildProductFormPayload({...createProductFormValues(product),unitAmount:price})).toThrow();});
});
