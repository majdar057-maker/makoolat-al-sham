// USDA National Nutrient Database, SR28 (May 2016), ABBREV.txt, per 100g edible portion.
// Dish recipe composition and portions below are hypothetical demo assumptions, NOT measured restaurant nutrition.
export const NUTRITION_SOURCE='https://fdc.nal.usda.gov/download-datasets/';
export const NUTRITION_NOTE='تقدير حسب مكونات وأوزان افتراضية من بيانات USDA؛ ليس تحليلاً فعلياً لوجبات المطعم.';
const N={breast:[165,31.02,'05064','صدر دجاج مشوي'],thigh:[179,24.76,'05098','فخذ دجاج مشوي بلا جلد'],whole:[239,27.30,'05009','دجاج مشوي مع الجلد'],fried:[289,22.54,'05007','دجاج مقلي مع التغليف'],tenders:[271,19.22,'21401','قطع دجاج مقلية'],nuggets:[268,12.02,'22974','ناغيت محضر'],pita:[275,9.10,'18041','خبز عربي'],bun:[279,9.77,'18350','خبز صمون'],fries:[301.33,3.4567,'21238/21247/21249','متوسط 3 عينات بطاطا مقلية'],oil:[884,0,'04044','زيت نباتي'],mayo:[680,0.96,'04025','مايونيز'],garlic:[149,6.36,'11215','ثوم'],lemon:[22,.35,'09152','عصير ليمون'],water:[0,0,'14555','ماء'],pickle:[12,.5,'11937','مخلل'],lettuce:[17,1.23,'11251','خس'],tomato:[18,.88,'11529','بندورة'],mozzarella:[300,22.17,'01026','موزاريلا كاملة الدسم'],cheddar:[404,22.87,'01009','جبنة شيدر'],beef:[270,25.75,'23573','لحم بقري مفروم 80/20 مشوي'],steak:[243,26.96,'13930','لحم بقري مشوي مع الدهن'],fish:[85,18.73,'15192','سمك قد مطبوخ'],pasta:[128,4.53,'20106','معكرونة مطبوخة'],cabbage:[25,1.28,'11109','ملفوف'],carrot:[41,.93,'11124','جزر'],caesar:[542,2.17,'43015','صلصة سيزر'],bulgur:[83,3.08,'20013','برغل مطبوخ'],onion:[40,1.1,'11282','بصل'],pepper:[27,1,'11951','فلفل حلو'],cola:[42,0,'14148','مشروب كولا عادي'],crumb:[395,13.35,'18079','بقسماط'],flour:[364,10.33,'20081','طحين'],egg:[143,12.56,'01123','بيض'],feta:[264,14.21,'01019','جبنة فيتا'],crouton:[407,11.9,'18242','خبز محمص'],tomatosauce:[24,1.2,'43217','صلصة بندورة']};
const chickenMix={breast:60,thigh:30,oil:10};
const toumMix={oil:70,garlic:15,lemon:12,water:3};
const R={
 maria:{shaw:110,pita:100,mozzarella:30,toum:20,pickle:20},
 'dish-2':{pita:150,shaw:90,mozzarella:65,tomatosauce:40,pepper:25,oil:5},
 'dish-3':{pita:120,mozzarella:50,tomato:50,onion:20,pepper:30,oil:10},
 'dish-4':{shaw:170,fries:120,pita:60,toum:30,pickle:30},
 'dish-5':{shaw:130,pita:90,fries:100,toum:25,pickle:25},
 shawarma:{shaw:150,pita:100,fries:110,toum:30,pickle:30},
 'dish-7':{shaw:110,bun:85,toum:25,pickle:20},wrap:{shaw:100,pita:65,toum:20,pickle:15},
 'dish-9':{whole:520,fries:180,pita:100,toum:50,pickle:40},
 broasted:{fried:520,fries:180,pita:100,toum:50,pickle:40},
 'dish-11':{tenders:360,fries:180,pita:100,toum:50,pickle:40},
 'dish-12':{whole:260,fries:100,pita:60,toum:25,pickle:20},
 'dish-13':{fried:260,fries:100,pita:60,toum:25,pickle:20},
 'dish-14':{tenders:180,fries:100,pita:60,toum:25,pickle:20},
 'dish-15':{breast:100,crumb:25,egg:12,oil:10,bun:80,mayo:15,lettuce:15},
 'dish-16':{tenders:115,bun:80,mayo:20,lettuce:20},
 'dish-17':{nuggets:110,bun:80,mayo:20,pickle:20},
 'dish-18':{tenders:105,pita:70,mayo:20,lettuce:20,tomato:20},
 'dish-19':{tenders:130,bun:90,cheddar:25,mayo:20,lettuce:15},
 'dish-20':{breast:125,bun:85,pepper:40,onion:25,oil:10,mozzarella:20},
 'dish-21':{breast:125,bun:85,mozzarella:30,mayo:20,pickle:15},
 'dish-22':{breast:120,bun:85,pepper:40,onion:20,oil:10,mayo:15},
 'dish-23':{breast:120,pita:75,toum:25,pickle:20,oil:5},
 'dish-24':{fish:110,crumb:25,egg:12,oil:10,bun:85,mayo:20,lettuce:20},
 burger:{beef:120,bun:80,cheddar:25,mayo:15,tomato:25,pickle:15,lettuce:15},
 'dish-26':{beef:120,bun:80,mayo:15,tomato:25,pickle:15,lettuce:15},
 crispy:{tenders:190,fries:130,pita:60,toum:30,pickle:25},
 'dish-28':{breast:170,crumb:35,egg:20,oil:15,fries:130,pita:60,toum:25,pickle:25},
 'dish-29':{tenders:180,cheddar:35,fries:130,pita:60,mayo:25,lettuce:25},
 'dish-30':{tenders:185,fries:130,bun:80,mayo:25,lettuce:25},
 'dish-31':{nuggets:180,fries:130,pita:60,mayo:25,pickle:25},
 'dish-32':{tenders:160,fries:130,pita:80,mayo:25,lettuce:25,tomato:25},
 'dish-33':{breast:180,pepper:60,onion:30,oil:15,fries:130,pita:60,mayo:25},
 'dish-34':{tenders:190,cheddar:30,fries:130,bun:80,mayo:25,lettuce:25},
 'dish-35':{breast:180,mozzarella:40,mayo:25,fries:130,pita:60,pickle:25},
 'dish-36':{breast:180,pepper:60,onion:40,oil:15,fries:130,pita:60,mozzarella:30},
 'dish-37':{breast:200,oil:12,fries:130,pita:60,toum:30,pickle:25},
 'dish-38':{fish:190,crumb:35,egg:20,oil:18,fries:130,pita:60,mayo:25},
 'dish-39':{pasta:240,breast:90,tomatosauce:85,mozzarella:35,oil:10},
 'dish-40':{whole:180,pita:130,onion:90,oil:20},
 'dish-41':{lettuce:150,breast:100,crouton:35,caesar:30,cheddar:15},
 'dish-42':{cabbage:110,carrot:35,mayo:30},
 'dish-43':{flour:55,feta:45,oil:15,water:30},
 'dish-44':{bulgur:85,beef:65,onion:25,oil:15},
 'dish-45':{bun:80,fries:120,toum:20,pickle:15},
 'dish-46':{fries:150},'dish-47':{steak:110,pita:75,tomato:25,onion:20,pickle:20,oil:8},
 'dish-48':{water:500},'dish-49':{cola:330},'dish-50':{toum:50},'dish-51':{toum:500},'dish-52':{pita:300},'dish-53':{pita:600}
};
function expandMixes(parts){const out={};for(const [key,g] of Object.entries(parts)){const mix=key==='shaw'?chickenMix:key==='toum'?toumMix:null;if(mix){for(const [k,w] of Object.entries(mix))out[k]=(out[k]||0)+g*w/100;}else out[key]=(out[key]||0)+g;}return out;}
function estimate(parts, gramsOverride=null){parts=expandMixes(parts);let total=0,kcal=0,protein=0;for(const [key,g] of Object.entries(parts)){total+=g;kcal+=N[key][0]*g/100;protein+=N[key][1]*g/100;}const grams=gramsOverride==null?total:Number(gramsOverride);if(!Number.isFinite(grams)||grams<0||!total)return null;const ratio=grams/total;return {grams,kcal:Math.round(kcal*ratio),protein:Math.round(protein*ratio*10)/10,per100Kcal:Math.round(kcal*100/total),per100Protein:Math.round(protein*100/total*10)/10,estimated:true,recipe:Object.entries(parts).map(([key,g])=>({name:N[key][3],grams:Math.round(g*ratio*10)/10,per100Kcal:N[key][0],per100Protein:N[key][1],usdaId:N[key][2]}))};}
export function looseShawarmaNutrition(grams=100){return estimate(chickenMix,grams);}
export function nutritionEstimate(id,grams=null){return id==='shawarma-loose-weight'?looseShawarmaNutrition(grams??100):R[id]?estimate(R[id],grams):null;}
export function recipeComponents(id,grams=null){return nutritionEstimate(id,grams)?.recipe??[];}

export function nutritionTotal(lines){let kcal=0,protein=0,missing=0;for(const l of lines||[]){const weighted=l.weightBased===true||l.id==='shawarma-loose-weight',n=nutritionEstimate(l.id,weighted?Number(l.qty):null);if(!n){missing++;continue;}const count=weighted?1:Number(l.qty)||0;kcal+=n.kcal*count;protein+=n.protein*count;}return {kcal:Math.round(kcal),protein:Math.round(protein*10)/10,missing,estimated:true};}
