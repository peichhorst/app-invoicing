import {beforeEach,describe,it,expect,vi} from 'vitest';
import {compatibleInvoiceProducts,productInvoiceInterval} from '@/lib/invoice-products';
const db=vi.hoisted(()=>({product:{findMany:vi.fn()}}));vi.mock('@/lib/prisma',()=>({default:db}));
import {validateInvoiceProducts} from '@/lib/invoice-products-server';
const once={id:'once',name:'Setup',description:null,unitAmount:1000,currency:'usd',type:'ONE_TIME',interval:null,intervalCount:null};
const monthly={...once,id:'monthly',type:'SUBSCRIPTION',interval:'MONTH',intervalCount:1};const yearly={...monthly,id:'yearly',interval:'YEAR'};
beforeEach(()=>{vi.resetAllMocks();});
describe('compatible product choices',()=>{
 it('only shows one-time products on a one-time invoice',()=>{expect(compatibleInvoiceProducts([once,monthly,yearly],false)).toEqual([once]);});
 it('shows subscription products, then restricts to one shared interval',()=>{expect(compatibleInvoiceProducts([once,monthly,yearly],true)).toEqual([monthly,yearly]);expect(compatibleInvoiceProducts([once,monthly,yearly],true,'month')).toEqual([monthly]);});
 it('has no product choices for an empty catalog or mismatched type',()=>{expect(compatibleInvoiceProducts([],false)).toEqual([]);expect(compatibleInvoiceProducts([once],true)).toEqual([]);});
 it('maps exact equivalent intervals and rejects unsupported counts',()=>{expect(productInvoiceInterval({...monthly,intervalCount:3})).toBe('quarter');expect(productInvoiceInterval({...monthly,intervalCount:12})).toBe('year');expect(productInvoiceInterval({...monthly,intervalCount:2})).toBeNull();expect(compatibleInvoiceProducts([{...monthly,intervalCount:2}],true)).toEqual([]);});
});
describe('server billing validation',()=>{
 it.each([[monthly,false,'month'],[once,true,'month'],[yearly,true,'month']])('rejects mismatched product %# before saving',async(product,recurring,interval)=>{db.product.findMany.mockResolvedValue([product]);await expect(validateInvoiceProducts([{productId:product.id}],{recurring:recurring as boolean,interval:interval as string})).rejects.toThrow();});
 it('allows custom items without requiring any catalog',async()=>{await validateInvoiceProducts([{productId:null}],{recurring:true,interval:'month'});expect(db.product.findMany).not.toHaveBeenCalled();});
 it('allows valid compatible products',async()=>{db.product.findMany.mockResolvedValue([monthly]);await expect(validateInvoiceProducts([{productId:'monthly'}],{recurring:true,interval:'month'})).resolves.toBeUndefined();});
 it('preserves saved legacy product links without changing agreed billing',async()=>{db.product.findMany.mockResolvedValue([once]);await expect(validateInvoiceProducts([{productId:'once'}],{recurring:true,interval:'month',preservedProductIds:['once']})).resolves.toBeUndefined();});
});
