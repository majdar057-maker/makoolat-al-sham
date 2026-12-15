import { BRANCHES, PRODUCTS, seed } from '../dist/data.js';
const q = v => v == null ? 'null' : typeof v === 'number' ? (Number.isFinite(v) ? String(v) : 'null') : typeof v === 'boolean' ? String(v) : "'"+String(v).replaceAll("'","''")+"'";
const rows = list => list.map(row=>'('+row.map(q).join(',')+')').join(',\n');
const model=seed(BRANCHES);
console.log(`-- Optional synthetic seed. For the new restaurant database ONLY. Never apply to XO.
-- Official listed branch names are visual reference material. Operational stock, prices and fees are test data.
begin;
insert into public.sham_branches(id,name,address,active,lat,lon,delivery_fee) values
${rows(BRANCHES.map(b=>[b.id,b.name,b.address,b.active,b.lat??null,b.lon??null,12000]))}
on conflict (id) do nothing;
insert into public.sham_products(id,name,category,image,description,badge) values
${rows(PRODUCTS.map(p=>[p.id,p.name,p.category,p.image||null,p.description||'',p.badge||'']))}
on conflict (id) do nothing;
insert into public.sham_branch_menu(branch,product,price,stock) values
${rows(BRANCHES.flatMap(b=>PRODUCTS.map(p=>[b.id,p.id,model.prices[b.id][p.id],Math.floor((model.stock[b.id][p.group]||0)/(p.units||1))])))}
on conflict (branch,product) do nothing;
commit;`);
