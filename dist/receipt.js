import {isWeight,qtyLabel} from './weight.js';
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=x=>Number.isFinite(Number(x))?Number(x):0;
const fmt=new Intl.NumberFormat('en',{maximumFractionDigits:2});
const money=x=>'<bdi>'+fmt.format(n(x))+'</bdi> <span class="sham-receipt-currency">ل.س</span>';
const dateFmt=new Intl.DateTimeFormat('ar-SY-u-nu-latn',{timeZone:'Asia/Damascus',dateStyle:'medium',timeStyle:'short'});
const status={new:'وصل الطلب',accepted:'قيد التحضير',ready:'جاهز للتسليم',assigned:'عند السائق',done:'تم التسليم'};
export function receiptAmounts(order){
 const rows=(Array.isArray(order.lines)?order.lines:[]).map(line=>({...line,qty:n(line.qty),price:n(line.price),total:n(line.qty)*n(line.price)}));
 const subtotal=rows.reduce((s,line)=>s+line.total,0);
 const delivery=Math.max(0,n(order.deliveryFee??order.delivery??order.del));
 const discount=Math.max(0,n(order.discount??order.cut));
 const credits=Math.max(0,n(order.creditsUsed??order.used));
 const fact=order.total??order.price;
 const total=fact==null||!Number.isFinite(Number(fact))?subtotal+delivery-discount-credits:Number(fact);
 return {rows,subtotal,delivery,discount,credits,total};
}
export function receiptMarkup(order,{branchName,role='customer'}={}){
 const b=receiptAmounts(order);
 const d=order.at===undefined?null:new Date(order.at);
 const name=branchName||order.branchName||order.branch||'غير محدد';
 const mode={delivery:'توصيل',pickup:'استلام من الفرع'}[order.type]||'غير محدد';
 return `<article class="sham-receipt" dir="rtl" aria-label="فاتورة مأكولات الشام">
 <header class="sham-receipt-head"><div class="sham-receipt-brand">مأكولات الشام</div><h2>فاتورة طلب <bdi>#${e(order.id)}</bdi></h2><span>${role==='cashier'||role==='sales'?'نسخة المحاسبة':'نسخة الزبون'} · معاينة تجريبية</span></header>
 <dl class="sham-receipt-meta"><div><dt>الفرع</dt><dd>${e(name)}</dd></div><div><dt>تاريخ الطلب</dt><dd>${d&&!Number.isNaN(d.valueOf())?e(dateFmt.format(d)):'غير محدد'}</dd></div><div><dt>الاستلام</dt><dd>${mode}</dd></div>${order.status?`<div><dt>الحالة</dt><dd>${e(status[order.status]||order.status)}</dd></div>`:''}</dl>
 <table class="sham-receipt-grid"><thead><tr><th scope="col">الصنف</th><th scope="col">العدد</th><th scope="col">سعر الوحدة</th><th scope="col">الإجمالي</th></tr></thead>
 <tbody>${b.rows.map(line=>`<tr><th scope="row">${e(line.name)}${line.note?`<small>${e(line.note)}</small>`:''}</th><td><bdi>${e(qtyLabel(line))}</bdi></td><td>${isWeight(line)?money(line.pricePer100??line.price*100)+' / 100 غ':money(line.price)}</td><td>${money(line.total)}</td></tr>`).join('')||'<tr><td colspan="4">ما في أصناف مسجّلة.</td></tr>'}</tbody>
 <tfoot><tr><th scope="row" colspan="3">مجموع الأصناف</th><td>${money(b.subtotal)}</td></tr>
 ${b.delivery?`<tr><th scope="row" colspan="3">أجرة التوصيل</th><td>${money(b.delivery)}</td></tr>`:''}
 ${b.discount?`<tr><th scope="row" colspan="3">الخصم</th><td>− ${money(b.discount)}</td></tr>`:''}
 ${b.credits?`<tr><th scope="row" colspan="3">رصيد مستخدم</th><td>− ${money(b.credits)}</td></tr>`:''}
 <tr class="sham-receipt-total"><th scope="row" colspan="3">الإجمالي النهائي</th><td>${money(b.total)}</td></tr></tfoot></table>
 <p class="sham-receipt-payment">طريقة الدفع: نقداً عند الاستلام</p></article>`;
}
export function printReceipt(order,options){
 const frame=document.createElement('iframe');frame.title='فاتورة الطباعة';frame.className='sham-receipt-print-frame';
 const html='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>فاتورة مأكولات الشام</title><link rel="stylesheet" href="'+e(new URL('./receipt.css',import.meta.url).href)+'"><body>'+receiptMarkup(order,options)+'</body></html>';
 frame.addEventListener('load',()=>{const win=frame.contentWindow;if(!win)return;win.addEventListener('afterprint',()=>frame.remove(),{once:true});win.focus();win.print()},{once:true});
 frame.srcdoc=html;document.body.append(frame);
}
