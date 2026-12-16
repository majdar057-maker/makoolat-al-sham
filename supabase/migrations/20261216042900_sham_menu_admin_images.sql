begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('sham-menu-images','sham-menu-images',true,4194304,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy sham_menu_images_admin_insert on storage.objects for insert to authenticated
with check (bucket_id='sham-menu-images' and sham_private.is_staff(null,'admin') and name ~ '^[A-Za-z0-9_-]{16,120}\.(jpg|jpeg|png|webp)$');
create or replace function sham_private.product_save(p_id text,p_name text,p_category text,p_description text,p_image text,p_badge text)
returns public.sham_products language plpgsql security definer set search_path='' as $$
declare result public.sham_products;
begin
 if auth.uid() is null or not sham_private.is_staff(null,'admin') then raise exception 'admin required' using errcode='42501';end if;
 if nullif(btrim(p_name),'') is null or length(btrim(p_name))>100 or nullif(btrim(p_category),'') is null or length(btrim(p_category))>70 or length(coalesce(p_description,''))>800 or length(coalesce(p_badge,''))>40
 then raise exception 'invalid product data' using errcode='22023';end if;
 if p_image is not null and p_image !~ '^https://(majdar057-maker\.github\.io/makoolat-al-sham/media/[A-Za-z0-9._%~-]+|barbjcacuvqsjgckpzol\.supabase\.co/storage/v1/object/public/sham-menu-images/[A-Za-z0-9_-]{16,120}\.(jpg|jpeg|png|webp))$'
 then raise exception 'invalid image source' using errcode='22023';end if;
 insert into public.sham_products (id,name,category,description,image,badge)
 values(p_id,btrim(p_name),btrim(p_category),coalesce(btrim(p_description),''),p_image,coalesce(btrim(p_badge),''))
 on conflict(id) do update set name=excluded.name,category=excluded.category,description=excluded.description,image=excluded.image,badge=excluded.badge
 returning * into result;
 return result;
end $$;
create or replace function public.sham_product_save(p_id text,p_name text,p_category text,p_description text,p_image text,p_badge text)
returns public.sham_products language sql security invoker set search_path='' as $$
 select sham_private.product_save(p_id,p_name,p_category,p_description,p_image,p_badge)
$$;
create or replace function sham_private.branch_save(p_branch text,p_address text,p_delivery_fee integer,p_active boolean)
returns public.sham_branches language plpgsql security definer set search_path='' as $$
declare result public.sham_branches;
begin
 if auth.uid() is null or not sham_private.is_staff(null,'admin') then raise exception 'admin required' using errcode='42501';end if;
 if p_active is null or p_delivery_fee is null or p_delivery_fee<0 or p_delivery_fee>100000000 or length(coalesce(p_address,''))>240 then raise exception 'invalid branch data' using errcode='22023';end if;
 perform 1 from public.sham_branches where id=p_branch for update;
 if not found then raise exception 'unknown branch' using errcode='22023';end if;
 if p_active and (not exists(select 1 from public.sham_branch_menu where branch=p_branch and price>0 and stock>0)
 or not exists(select 1 from public.sham_staff where branch=p_branch and role='sales')) then
  raise exception 'add priced in-stock item and cashier before opening' using errcode='22023';end if;
 update public.sham_branches set address=coalesce(btrim(p_address),''),delivery_fee=p_delivery_fee,active=p_active where id=p_branch returning * into result;
 return result;
end $$;
create or replace function public.sham_branch_save(p_branch text,p_address text,p_delivery_fee integer,p_active boolean)
returns public.sham_branches language sql security invoker set search_path='' as $$
 select sham_private.branch_save(p_branch,p_address,p_delivery_fee,p_active)
$$;
revoke all on function sham_private.product_save(text,text,text,text,text,text),sham_private.branch_save(text,text,integer,boolean),public.sham_product_save(text,text,text,text,text,text),public.sham_branch_save(text,text,integer,boolean) from public,anon,authenticated;
grant execute on function sham_private.product_save(text,text,text,text,text,text),sham_private.branch_save(text,text,integer,boolean),public.sham_product_save(text,text,text,text,text,text),public.sham_branch_save(text,text,integer,boolean) to authenticated;
commit;