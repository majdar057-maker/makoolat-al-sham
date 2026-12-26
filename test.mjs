import {test} from 'node:test';
import {strict as a} from 'node:assert';
import {BRANCHES,CONFIG,seed,nearest,breakdown} from './dist/data.js';
test('official branch directory differentiates Baghdad entries and upcoming branches',()=>{
 a.equal(BRANCHES.length,18); a.equal(BRANCHES.filter(b=>b.active).length,16);a.notEqual(BRANCHES[0].id,BRANCHES[1].id);
});
test('GPS disabled means no suggestion; GPS prefers nearest verified active coordinates',()=>{
 const rows=[{id:'a',active:true,lat:33.5,lon:36.3},{id:'b',active:true,lat:33.503,lon:36.3},{id:'c',active:false,lat:33.5032,lon:36.3},{id:'d',active:true,lat:null,lon:null}];
 a.equal(nearest(rows,null),null);a.equal(nearest(rows,{lat:33.50325,lon:36.3}).b.id,'b');a.equal(nearest(BRANCHES,{lat:33.5,lon:36.3}),null);
});
test('branch stock and price differ and stock is counted per ingredient units',()=>{
 const s=seed();a.equal(s.stock.sadat.crispy,0);a.equal(s.stock.baghdad.crispy,40);a.equal(s.products.find(p=>p.id==='crispy').units,2);a.notEqual(s.prices.sadat.shawarma,s.prices.baghdad.shawarma);
});
test('discounts do not stack and apply before delivery; credits cannot create negative total',()=>{
 a.deepEqual(breakdown([{price:40000,qty:1}],CONFIG,2,false,true,true,0),{sub:40000,cut:4000,del:8000,used:0,total:44000});
 a.equal(breakdown([{price:90000,qty:1}],CONFIG,3,false,false,false,200000).total,0);
});
test('the preview can accept 15 shawarma sandwiches in a single line',()=>{const d=seed();a.ok(d.stock.baghdad.wrap>=15);a.equal(d.prices.baghdad.wrap,18000)});
import {demoAllowed} from './dist/demo-permissions.js';
import {staffDrivers,assignReady} from './dist/staff-refresh.js';
test('showroom role permissions are independent per branch and role',()=>{
 const settings={permissions:{baghdad:{sales:{drivers:false,contact:false},delivery:{complete:false}}}};
 a.equal(demoAllowed(settings,'baghdad','sales','drivers'),false);
 a.equal(demoAllowed(settings,'sadat','sales','drivers'),true);
 a.equal(demoAllowed(settings,'baghdad','delivery','complete'),false);
 a.equal(demoAllowed(settings,'baghdad','sales','process'),true);
 a.equal(demoAllowed(settings,'baghdad','sales','unknown'),false);
});
test('cashier-managed driver roster remains isolated and participates in assignment',()=>{
 const d=seed();d.driverRoster={baghdad:[{id:'baghdad-new',name:'مندوب تجريبي',available:true}]};
 a.deepEqual(staffDrivers(d,'baghdad').map(x=>x.id),['baghdad-new']);
 a.equal(staffDrivers(d,'sadat').length,3);
 const o={id:'test',branch:'baghdad',type:'delivery',status:'ready',at:new Date().toISOString()};
 d.orders.push(o);a.equal(assignReady(o,d)?.id,'baghdad-new');a.equal(o.status,'assigned');
 d.driverAvailability={'baghdad-new':false};a.equal(staffDrivers(d,'baghdad')[0].available,false);
});
