import {isWeight} from './weight.js';
const enc=new TextEncoder(), ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main', rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships', pro='http://schemas.openxmlformats.org/package/2006/relationships';
const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
const esc=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]??''));
const crc=a=>{let n=-1;for(const b of a){n^=b;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^-1)>>>0};
function zip(files){
 const parts=[],central=[];let offset=0,bytes=0;
 const pack=(len,fn)=>{const a=new Uint8Array(len);const d=new DataView(a.buffer);fn((p,v)=>d.setUint16(p,v,true),(p,v)=>d.setUint32(p,v,true));return a;};
 for(const [name,value] of Object.entries(files)){const k=enc.encode(name),v=enc.encode(value),c=crc(v);
 const l=pack(30,(w,d)=>{d(0,0x04034b50);w(4,20);w(12,33);d(14,c);d(18,v.length);d(22,v.length);w(26,k.length);});
 const h=pack(46,(w,d)=>{d(0,0x02014b50);w(4,20);w(6,20);w(14,33);d(16,c);d(20,v.length);d(24,v.length);w(28,k.length);d(42,offset);});
 parts.push(l,k,v);central.push(h,k);offset+=l.length+k.length+v.length;bytes+=h.length+k.length;}
 const end=pack(22,(w,d)=>{d(0,0x06054b50);w(8,Object.keys(files).length);w(10,Object.keys(files).length);d(12,bytes);d(16,offset);});
 const out=new Uint8Array(offset+bytes+22);let cursor=0;for(const p of [...parts,...central,end]){out.set(p,cursor);cursor+=p.length;}return out;
}
const num=x=>Number.isFinite(Number(x))?Number(x):0;
function sheet(title,meta,labels,rows,widths,lastStyle=0){
 const all=[[title],[meta],labels,...rows], end=String.fromCharCode(64+labels.length);
 const data=all.map((r,i)=>'<row r="'+(i+1)+'" ht="'+(i===0?32:i===2?24:21)+'" customHeight="1">'+r.map((v,j)=>{const ref=String.fromCharCode(65+j)+(i+1);const style=i===0?1:i===1?2:i===2?3:lastStyle&&i===all.length-1?(typeof v==='number'?6:5):typeof v==='number'?4:0;
 return typeof v==='number'?'<c r="'+ref+'" s="'+style+'"><v>'+v+'</v></c>':'<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';}).join('')+'</row>').join('');
 return xml('<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A3:'+end+Math.max(3,all.length-lastStyle)+'"/><mergeCells count="2"><mergeCell ref="A1:'+end+'1"/><mergeCell ref="A2:'+end+'2"/></mergeCells></worksheet>');
}
const styles=xml('<styleSheet xmlns="'+ns+'"><fonts count="4"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="17"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FF9A1623"/><name val="Arial"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF9A1623"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFCE9EA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">'+[[0,0,0],[1,2,0],[3,3,0],[2,2,0],[0,0,3],[3,3,0],[3,3,3]].map(([f,g,n])=>'<xf numFmtId="'+n+'" fontId="'+f+'" fillId="'+g+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
export function makeSalesXlsx({date='',branch='كل الفروع',summary=[],orders=[]}={}){
 const meta='مأكولات الشام | '+date+' | '+branch;
 const sum=summary.map(x=>[x.name+(isWeight(x)?' (غرام)':''),num(x.qty),num(x.total)]);
 sum.push(['الإجمالي',summary.some(isWeight)?summary.filter(x=>!isWeight(x)).reduce((s,x)=>s+num(x.qty),0)+' قطعة، '+summary.filter(isWeight).reduce((s,x)=>s+num(x.qty),0)+' غ':sum.reduce((s,x)=>s+x[1],0),sum.reduce((s,x)=>s+x[2],0)]);
 const orderRows=orders.map(o=>[o.id,o.branchName??o.branch,o.completedAt??o.deliveredAt??o.at,o.status,num(o.price??o.total)]);
 const details=orders.flatMap(o=>(o.lines??[]).map(l=>[o.id,l.name+(isWeight(l)?' (غرام)':''),num(l.qty),num(l.price),num(l.qty)*num(l.price),l.note??'']));
 const names=['الملخص حسب الصنف','الطلبات','تفاصيل الأصناف'];
 const types='application/vnd.openxmlformats-officedocument.';
 const entries=names.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+types+'spreadsheetml.worksheet+xml"/>').join('');
 const links=names.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('');
 return zip({
 '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+types+'spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+types+'spreadsheetml.styles+xml"/>'+entries+'</Types>'),
 '_rels/.rels':xml('<Relationships xmlns="'+pro+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
 'xl/workbook.xml':xml('<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><bookViews><workbookView/></bookViews><sheets>'+names.map((name,i)=>'<sheet name="'+name+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'),
 'xl/_rels/workbook.xml.rels':xml('<Relationships xmlns="'+pro+'">'+links+'<Relationship Id="rId4" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>'),
 'xl/styles.xml':styles,
 'xl/worksheets/sheet1.xml':sheet('ملخّص الكميات والمبيعات حسب الصنف',meta,['الصنف','الكمية المباعة','إجمالي الأصناف قبل الخصم (ل.س)'],sum,[38,20,36],1),
 'xl/worksheets/sheet2.xml':sheet('الطلبات المحتسبة في التقرير',meta,['رقم الطلب','الفرع','تاريخ ووقت الطلب','الحالة','إجمالي الطلب (ل.س)'],orderRows,[17,34,29,20,24]),
 'xl/worksheets/sheet3.xml':sheet('تفاصيل الأصناف المباعة',meta,['رقم الطلب','الصنف','الكمية','سعر الوحدة/الغرام (ل.س)','الإجمالي (ل.س)','ملاحظات'],details,[17,30,12,22,22,40])
 });
}
export function downloadSalesXlsx(input){const url=URL.createObjectURL(new Blob([makeSalesXlsx(input)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download='مبيعات-مأكولات-الشام-'+(String(input?.date??'').replace(/[^0-9-]/g,'')||'تقرير')+'.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
