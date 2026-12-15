export const ASSET='https://makoolatsham.com/wp-content/uploads/2026/04/';
export const LOGO=ASSET+'IMG_%D9%A2%D9%A0%D9%A2%D9%A5%D9%A0%D9%A7%D9%A2%D9%A8_%D9%A2%D9%A0%D9%A3%D9%A7%D9%A5%D9%A1-540x400-1.jpg';
export const BRANCHES=[
['baghdad','شارع بغداد • عين الكرش الرئيسي','شارع بغداد — الفرع الرئيسي',true],
['sadat','شارع بغداد • موقف السادات','شارع بغداد — موقف السادات',true],
['dweilaa','الدويلعة','مقابل بن حسيب',true],['tadamon','التضامن','أول شارع نسرين',true],['babila','ببيلا','الشارع العام',true],['dummar','مشروع دمر','الجزيرة العاشرة',true],['sinaa','الصناعة','مقابل كراج الست',true],['rabwa','الربوة','بعد سكة الحديد',true],['ain-karsh','عين الكرش • قسم المشوي','مقابل نيو هرايزن',true],['mezzeh','المزة','شيخ سعد',true],['kashkoul','كشكول','مقابل شارع الدير، بناء فارس',true],['ain-tarma','عين ترما','ساحة الخزان',true],['airport','طريق المطار','منتزه الربيع',true],['douma','دوما','مقابل البريد',true],['hameh','الهامة','دمشق وريفها',true],['dahia','الضاحية','دمشق وريفها',true],['arbin','عربين','مذكور في المصدر: قريباً',false],['kafr-batna','كفربطنا','مذكور في المصدر: قريباً',false]
].map(([id,name,address,active])=>({id,name,address,active,lat:null,lon:null}));
export const PRODUCTS=[
 {
  "id": "maria",
  "name": "ماريا الشام",
  "category": "الشاورما",
  "image": "0D8A2577.webp",
  "description": "ماريا الشام من قسم الشاورما.",
  "badge": "",
  "price": 27000,
  "units": 1,
  "group": "maria",
  "tags": []
 },
 {
  "id": "dish-2",
  "name": "بيتزا الشام",
  "category": "الشاورما",
  "image": "0D8A2590.webp",
  "description": "بيتزا الشام من قسم الشاورما.",
  "badge": "",
  "price": 28000,
  "units": 1,
  "group": "dish-2",
  "tags": []
 },
 {
  "id": "dish-3",
  "name": "ماريا خضار",
  "category": "الشاورما",
  "image": "0D8A2711.webp",
  "description": "ماريا خضار من قسم الشاورما.",
  "badge": "",
  "price": 28000,
  "units": 1,
  "group": "dish-3",
  "tags": []
 },
 {
  "id": "dish-4",
  "name": "وجبة فرط",
  "category": "الشاورما",
  "image": "0D8A2597.webp",
  "description": "وجبة فرط من قسم الشاورما.",
  "badge": "",
  "price": 28000,
  "units": 1,
  "group": "dish-4",
  "tags": []
 },
 {
  "id": "dish-5",
  "name": "وجبة خرطوشة",
  "category": "الشاورما",
  "image": "0D8A2698-1024x683.webp",
  "description": "وجبة خرطوشة من قسم الشاورما.",
  "badge": "",
  "price": 28000,
  "units": 1,
  "group": "dish-5",
  "tags": []
 },
 {
  "id": "shawarma",
  "name": "وجبة عربي",
  "category": "الشاورما",
  "image": "0D8A2583.webp",
  "description": "وجبة شاورما عربي من منيو مأكولات الشام.",
  "badge": "شائع",
  "price": 36000,
  "units": 1,
  "group": "shawarma",
  "tags": []
 },
 {
  "id": "dish-7",
  "name": "شاورما صمون",
  "category": "الشاورما",
  "image": "0D8A2629-1024x683.webp",
  "description": "شاورما صمون من قسم الشاورما.",
  "badge": "",
  "price": 28000,
  "units": 1,
  "group": "dish-7",
  "tags": []
 },
 {
  "id": "wrap",
  "name": "سندويش شاورما",
  "category": "الشاورما",
  "image": "0D8A2643-1024x683.webp",
  "description": "سندويش شاورما من قسم الشاورما.",
  "badge": "شائع",
  "price": 18000,
  "units": 1,
  "group": "wrap",
  "tags": []
 },
 {
  "id": "dish-9",
  "name": "فروج مشوي",
  "category": "الفروج",
  "image": "0D8A2729-1024x683.webp",
  "description": "فروج مشوي من قسم الفروج.",
  "badge": "",
  "price": 58000,
  "units": 1,
  "group": "dish-9",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "broasted",
  "name": "فروج بروستد",
  "category": "الفروج",
  "image": "0D8A2752-1024x683.webp",
  "description": "فروج بروستد من قسم الفروج.",
  "badge": "شائع",
  "price": 62000,
  "units": 1,
  "group": "broasted",
  "tags": [
   "مقرمش",
   "دجاج"
  ]
 },
 {
  "id": "dish-11",
  "name": "فروج مسحب",
  "category": "الفروج",
  "image": "0D8A2748-1024x683.webp",
  "description": "فروج مسحب من قسم الفروج.",
  "badge": "",
  "price": 58000,
  "units": 1,
  "group": "dish-11",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-12",
  "name": "نصف فروج مشوي",
  "category": "الفروج",
  "image": "0D8A2731-1024x683.webp",
  "description": "نصف فروج مشوي من قسم الفروج.",
  "badge": "",
  "price": 58000,
  "units": 1,
  "group": "dish-12",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-13",
  "name": "نصف فروج بروستد",
  "category": "الفروج",
  "image": "0D8A2754.webp",
  "description": "نصف فروج بروستد من قسم الفروج.",
  "badge": "",
  "price": 58000,
  "units": 1,
  "group": "dish-13",
  "tags": [
   "مقرمش",
   "دجاج"
  ]
 },
 {
  "id": "dish-14",
  "name": "نصف فروج مسحب",
  "category": "الفروج",
  "image": "0D8A2745-1024x683.webp",
  "description": "نصف فروج مسحب من قسم الفروج.",
  "badge": "",
  "price": 58000,
  "units": 1,
  "group": "dish-14",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-15",
  "name": "سندويش اسكالوب",
  "category": "السندويش",
  "image": "IMG_0734.webp",
  "description": "سندويش اسكالوب من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-15",
  "tags": [
   "مقرمش"
  ]
 },
 {
  "id": "dish-16",
  "name": "سندويش كريسبي",
  "category": "السندويش",
  "image": "IMG_0732.webp",
  "description": "سندويش كريسبي من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-16",
  "tags": [
   "مقرمش"
  ]
 },
 {
  "id": "dish-17",
  "name": "سندويش نيغت",
  "category": "السندويش",
  "image": "IMG_0730.webp",
  "description": "سندويش نيغت من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-17",
  "tags": [
   "مقرمش"
  ]
 },
 {
  "id": "dish-18",
  "name": "سندويش تويستر",
  "category": "السندويش",
  "image": "IMG_0741.webp",
  "description": "سندويش تويستر من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-18",
  "tags": []
 },
 {
  "id": "dish-19",
  "name": "ساندويش ماغنوم",
  "category": "السندويش",
  "image": "IMG_0727.webp",
  "description": "ساندويش ماغنوم من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-19",
  "tags": []
 },
 {
  "id": "dish-20",
  "name": "ساندويش فاهيتا",
  "category": "السندويش",
  "image": "IMG_0726.webp",
  "description": "ساندويش فاهيتا من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-20",
  "tags": []
 },
 {
  "id": "dish-21",
  "name": "ساندويش فرانشيسكو",
  "category": "السندويش",
  "image": "IMG_0723.webp",
  "description": "ساندويش فرانشيسكو من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-21",
  "tags": []
 },
 {
  "id": "dish-22",
  "name": "ساندويش مكسيكي",
  "category": "السندويش",
  "image": "IMG_0721.webp",
  "description": "ساندويش مكسيكي من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-22",
  "tags": []
 },
 {
  "id": "dish-23",
  "name": "ساندويش شيش",
  "category": "السندويش",
  "image": "IMG_0749.webp",
  "description": "ساندويش شيش من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-23",
  "tags": []
 },
 {
  "id": "dish-24",
  "name": "ساندويش سمك",
  "category": "السندويش",
  "image": "IMG_0687.webp",
  "description": "ساندويش سمك من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-24",
  "tags": []
 },
 {
  "id": "burger",
  "name": "تشيز برغر",
  "category": "السندويش",
  "image": "601357692_1179117614370924_1699869219930329366_n.jpg",
  "description": "تشيز برغر من قسم السندويش.",
  "badge": "",
  "price": 30000,
  "units": 1,
  "group": "burger",
  "tags": []
 },
 {
  "id": "dish-26",
  "name": "برغر",
  "category": "السندويش",
  "image": "612651967_1193285519620800_4063832280777450655_n.jpg",
  "description": "برغر من قسم السندويش.",
  "badge": "",
  "price": 22500,
  "units": 1,
  "group": "dish-26",
  "tags": []
 },
 {
  "id": "crispy",
  "name": "وجبة كريسبي",
  "category": "الوجبات",
  "image": "IMG_0626-1024x718.webp",
  "description": "وجبة دجاج مقرمش. فيك تضيف ملاحظتك قبل الطلب.",
  "badge": "شائع",
  "price": 40000,
  "units": 2,
  "group": "crispy",
  "tags": [
   "مقرمش",
   "دجاج"
  ]
 },
 {
  "id": "dish-28",
  "name": "وجبة سكالوب",
  "category": "الوجبات",
  "image": "IMG_0627-1024x727.webp",
  "description": "وجبة سكالوب من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-28",
  "tags": [
   "مقرمش",
   "دجاج"
  ]
 },
 {
  "id": "dish-29",
  "name": "وجبة سوبريم",
  "category": "الوجبات",
  "image": "IMG_0630-1024x721.webp",
  "description": "وجبة سوبريم من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-29",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-30",
  "name": "وجبة زنجر",
  "category": "الوجبات",
  "image": "IMG_0646-1024x741.webp",
  "description": "وجبة زنجر من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-30",
  "tags": [
   "حار",
   "دجاج"
  ]
 },
 {
  "id": "dish-31",
  "name": "وجبة ناغيت",
  "category": "الوجبات",
  "image": "IMG_0667.webp",
  "description": "وجبة ناغيت من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-31",
  "tags": [
   "مقرمش",
   "دجاج"
  ]
 },
 {
  "id": "dish-32",
  "name": "وجبة تويستر",
  "category": "الوجبات",
  "image": "twister-meal.webp",
  "description": "وجبة تويستر من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-32",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-33",
  "name": "وجبة مكسيكي",
  "category": "الوجبات",
  "image": "IMG_0707-1024x707.webp",
  "description": "وجبة مكسيكي من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-33",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-34",
  "name": "وجبة ماغنوم",
  "category": "الوجبات",
  "image": "IMG_0703-1024x745.webp",
  "description": "وجبة ماغنوم من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-34",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-35",
  "name": "وجبة فرانشيسكو",
  "category": "الوجبات",
  "image": "IMG_0712-1024x727.webp",
  "description": "وجبة فرانشيسكو من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-35",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-36",
  "name": "وجبة فهيتا",
  "category": "الوجبات",
  "image": "IMG_0698.webp",
  "description": "وجبة فهيتا من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-36",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-37",
  "name": "وجبة شيش",
  "category": "الوجبات",
  "image": "IMG_0748.webp",
  "description": "وجبة شيش من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-37",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-38",
  "name": "وجبة سمك",
  "category": "الوجبات",
  "image": "IMG_0657.webp",
  "description": "وجبة سمك من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-38",
  "tags": []
 },
 {
  "id": "dish-39",
  "name": "باستا",
  "category": "الوجبات",
  "image": "IMG_0653.webp",
  "description": "باستا من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-39",
  "tags": []
 },
 {
  "id": "dish-40",
  "name": "مسخن",
  "category": "الوجبات",
  "image": "0D8A2762-1024x683.webp",
  "description": "مسخن من قسم الوجبات.",
  "badge": "",
  "price": 38500,
  "units": 1,
  "group": "dish-40",
  "tags": [
   "دجاج"
  ]
 },
 {
  "id": "dish-41",
  "name": "سلطة سيزر",
  "category": "السلطات",
  "image": "IMG_0662.webp",
  "description": "سلطة سيزر من قسم السلطات.",
  "badge": "",
  "price": 14500,
  "units": 1,
  "group": "dish-41",
  "tags": []
 },
 {
  "id": "dish-42",
  "name": "كول سلو",
  "category": "السلطات",
  "image": "IMG_0651.webp",
  "description": "كول سلو من قسم السلطات.",
  "badge": "",
  "price": 14500,
  "units": 1,
  "group": "dish-42",
  "tags": []
 },
 {
  "id": "dish-43",
  "name": "برك",
  "category": "مقبلات",
  "image": "0D8A2744-1024x683.webp",
  "description": "برك من قسم مقبلات.",
  "badge": "",
  "price": 15500,
  "units": 1,
  "group": "dish-43",
  "tags": []
 },
 {
  "id": "dish-44",
  "name": "كبة مقلية",
  "category": "مقبلات",
  "image": "0D8A2722-1024x683.webp",
  "description": "كبة مقلية من قسم مقبلات.",
  "badge": "",
  "price": 15500,
  "units": 1,
  "group": "dish-44",
  "tags": []
 },
 {
  "id": "dish-45",
  "name": "بطاطا صمون",
  "category": "البطاطا",
  "image": "",
  "description": "بطاطا صمون من قسم البطاطا.",
  "badge": "شائع",
  "price": 9500,
  "units": 1,
  "group": "dish-45",
  "tags": []
 },
 {
  "id": "dish-46",
  "name": "بطاطا مقلية",
  "category": "البطاطا",
  "image": "",
  "description": "بطاطا مقلية من قسم البطاطا.",
  "badge": "",
  "price": 9500,
  "units": 1,
  "group": "dish-46",
  "tags": []
 },
 {
  "id": "dish-47",
  "name": "سندويش شاورما لحمة",
  "category": "شاورما لحمة",
  "image": "",
  "description": "سندويش شاورما لحمة من قسم شاورما لحمة.",
  "badge": "",
  "price": 25500,
  "units": 1,
  "group": "dish-47",
  "tags": [
   "لحم"
  ]
 },
 {
  "id": "dish-48",
  "name": "مياه معدنية",
  "category": "مشروبات",
  "image": "",
  "description": "مياه معدنية من قسم مشروبات.",
  "badge": "",
  "price": 4500,
  "units": 1,
  "group": "dish-48",
  "tags": []
 },
 {
  "id": "dish-49",
  "name": "مشروب غازي",
  "category": "مشروبات",
  "image": "",
  "description": "مشروب غازي من قسم مشروبات.",
  "badge": "",
  "price": 4500,
  "units": 1,
  "group": "dish-49",
  "tags": []
 },
 {
  "id": "dish-50",
  "name": "علبة ثوم صغيرة",
  "category": "إضافات",
  "image": "",
  "description": "إضافة جنب وجبتك.",
  "badge": "",
  "price": 3500,
  "units": 1,
  "group": "dish-50",
  "tags": []
 },
 {
  "id": "dish-51",
  "name": "علبة ثوم (نص كيلو)",
  "category": "إضافات",
  "image": "",
  "description": "إضافة جنب وجبتك.",
  "badge": "",
  "price": 3500,
  "units": 1,
  "group": "dish-51",
  "tags": []
 },
 {
  "id": "dish-52",
  "name": "ربطة خبز سياحي صغيرة",
  "category": "إضافات",
  "image": "",
  "description": "إضافة جنب وجبتك.",
  "badge": "",
  "price": 3500,
  "units": 1,
  "group": "dish-52",
  "tags": []
 },
 {
  "id": "dish-53",
  "name": "ربطة خبز سياحي كبيرة",
  "category": "إضافات",
  "image": "",
  "description": "إضافة جنب وجبتك.",
  "badge": "",
  "price": 3500,
  "units": 1,
  "group": "dish-53",
  "tags": []
 }
];
export const CATEGORIES=["الأكثر طلباً", "الشاورما", "الفروج", "السندويش", "الوجبات", "السلطات", "مقبلات", "البطاطا", "شاورما لحمة", "مشروبات", "إضافات"];
export const CONFIG={first:10,referral:10,free:85000,perKm:4000,loyalty:3,promo:''};
export function seed(branches=BRANCHES){let stock={},prices={};for(const [i,b] of branches.entries()){stock[b.id]={};prices[b.id]={};for(const p of PRODUCTS){stock[b.id][p.group]=b.active?(p.id==='crispy'&&i%3===1?0:40):0; prices[b.id][p.id]=p.price+(i%3)*1000;}}return {stock,prices,products:PRODUCTS,config:CONFIG,orders:[],credits:{},customers:{}}}
const rad=x=>x*Math.PI/180;
export function distance(a,b){ const z=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,z)))}
export function nearest(branches,loc){return !loc?null:branches.filter(b=>b.active&&Number.isFinite(b.lat)&&Number.isFinite(b.lon)).map(b=>({b,km:distance(loc,b)})).sort((x,y)=>x.km-y.km)[0]??null;}
export function breakdown(lines,cfg,km,isPickup,first,ref,credit=0){const sub=lines.reduce((n,x)=>n+x.price*x.qty,0),cut=Math.round(sub*Math.max(first?cfg.first:0,ref?cfg.referral:0)/100),del=isPickup||sub>=cfg.free?0:Math.ceil(km)*cfg.perKm,used=Math.min(Math.max(0,credit),sub-cut);return {sub,cut,del,used,total:sub-cut+del-used}}
