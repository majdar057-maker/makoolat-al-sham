// Additive training-only item, separate from the existing fixed-size dish.
export const WEIGHT_ID='shawarma-loose-weight';
export const WEIGHT_MIN=50,WEIGHT_MAX=5000;
export const WEIGHT_PRICE_100=10000; // illustrative only, admin may set real quoted price later
export function isWeight(p){return p?.id===WEIGHT_ID||p?.weightBased===true;}
export function weightQty(q){return Number.isSafeInteger(q)&&q>=WEIGHT_MIN&&q<=WEIGHT_MAX;}
export const qtyLabel=l=>isWeight(l)?l.qty+' غ':String(l.qty);
export function ensureWeightItem(db,branches){
 if(!db?.products||!db?.stock||!db?.prices)return db;
 if(!db.products.some(p=>p.id===WEIGHT_ID))db.products=[...db.products,{id:WEIGHT_ID,name:'شاورما دجاج فرط بالوزن',category:'الشاورما',image:null,description:'شاورما دجاج بالوزن · بدون خبز وإضافات. سعر كل 100 غ تجريبي.',badge:'جديد',price:WEIGHT_PRICE_100,units:1,group:WEIGHT_ID,weightBased:true,tags:['شاورما فرط','بروتين','كيلو','غرام']}];
 for(const b of branches){(db.stock[b.id]??={});(db.prices[b.id]??={});if(db.stock[b.id][WEIGHT_ID]==null)db.stock[b.id][WEIGHT_ID]=100000;if(db.prices[b.id][WEIGHT_ID]==null)db.prices[b.id][WEIGHT_ID]=WEIGHT_PRICE_100;}
 return db;
}
