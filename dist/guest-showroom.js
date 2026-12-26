import {isWeight} from './weight.js';
import {roomSuffix} from './presentation-room.js?v=connect9';
export const guest=document.body?.dataset.guest==='sham';
export const GUEST_STORE='sham-guest-orders-v1'+roomSuffix, GUEST_SETTINGS='sham-guest-settings-v1'+roomSuffix, GUEST_TRACK='sham-guest-track-v1:'+roomSuffix;
export function guestConfig(){try{const v=JSON.parse(localStorage.getItem(GUEST_SETTINGS)||'{}');return {display:v.display||{},costs:v.costs||{},promos:Array.isArray(v.promos)?v.promos:[],permissions:v.permissions&&typeof v.permissions==='object'?v.permissions:{}};}catch{return {display:{},costs:{},promos:[],permissions:{}};}}
export function guestMargins(orders,branch,date,dateKey){
 const rows=new Map();
 for(const o of orders){if(o.branch!==branch||o.status!=='done'||dateKey(o.deliveredAt||o.at)!==date)continue;
 for(const l of o.lines){const r=rows.get(l.id)||{name:l.name+(isWeight(l)?' (غرام)':''),qty:0,revenue:0,food_cost:0,margin:0,missing_qty:0};r.qty+=l.qty;r.revenue+=l.price*l.qty;if(l.unitCost==null)r.missing_qty+=l.qty;else r.food_cost+=l.unitCost*l.qty;rows.set(l.id,r);}}
 return [...rows.values()].map(r=>({...r,food_cost:r.missing_qty?null:r.food_cost,margin:r.missing_qty?null:r.revenue-r.food_cost}));
}
