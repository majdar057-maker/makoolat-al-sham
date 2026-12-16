begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('sham-show-branch-photos','sham-show-branch-photos',true,4194304,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy sham_show_branch_photo_insert on storage.objects for insert to authenticated with check(
 bucket_id='sham-show-branch-photos' and sham_show_private.has_manage(split_part(name,'/',1))
 and name ~ '^[a-z0-9-]{1,60}/[a-f0-9-]{36}\.(jpg|png|webp)$'
);
create or replace function sham_show_private.branch_display_set(p_branch text,p_state text,p_eta_minutes int,p_photo text)
returns public.sham_show_branch_display language plpgsql security definer set search_path='' as $$
declare rec public.sham_show_branch_display; url text:=nullif(btrim(p_photo),'');
begin
 if not sham_show_private.has_manage(p_branch) then raise exception 'manager required' using errcode='42501'; end if;
 perform 1 from public.sham_show_branches b where b.id=p_branch for update;
 if not found then raise exception 'invalid branch'; end if;
 if p_photo is null then select d.photo into url from public.sham_show_branch_display d where d.branch=p_branch; end if;
 if url is not null and not exists(select 1 from sham_show_private.approved_branch_media a where a.branch=p_branch and a.photo=url) and not exists(select 1 from storage.objects ob
 where ob.bucket_id='sham-show-branch-photos' and split_part(ob.name,'/',1)=p_branch
 and ob.name ~ '^[a-z0-9-]{1,60}/[a-f0-9-]{36}\.(jpg|png|webp)$'
 and url='https://barbjcacuvqsjgckpzol.supabase.co/storage/v1/object/public/sham-show-branch-photos/'||ob.name)
 then raise exception 'photo not approved for this branch' using errcode='42501'; end if;
 if p_state='closed' then p_eta_minutes:=null; end if;
 insert into public.sham_show_branch_display(branch,state,eta_minutes,photo) values(p_branch,p_state,p_eta_minutes,url)
 on conflict (branch) do update set state=excluded.state,eta_minutes=excluded.eta_minutes,photo=excluded.photo
 returning * into rec;
 return rec;
end $$;


commit;