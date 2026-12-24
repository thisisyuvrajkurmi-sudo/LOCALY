create table profiles(id uuid primary key references auth.users on delete cascade, role text not null default 'user' check (role in ('user','admin')), created_at timestamptz default now());
alter table profiles enable row level security;
create policy own_profile on profiles for select using (id = auth.uid());
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id) values(new.id); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();
create function is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;
create function set_status() returns trigger language plpgsql as $$ begin new.status := case when tg_table_name='jobs' then 'pending' else 'approved' end; new.created_at := now(); return new; end $$;
do $$ declare t text; begin
foreach t in array array['jobs','marketplace_listings','deals','services','lost_found','community_posts'] loop
  execute format('create table %I(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references profiles on delete cascade, title text not null check (char_length(title) between 3 and 100), description text not null check (char_length(description)<=2000), category text not null, location text not null, city text not null default ''Jharsuguda'', contact text not null check (contact ~ ''^[6-9][0-9]{9}$''), price numeric check (price>=0), image_url text, status text not null, created_at timestamptz not null default now())', t);
  execute format('create index on %I(city, created_at desc)', t);
  execute format('create trigger st before insert on %I for each row execute function set_status()', t);
  execute format('alter table %I enable row level security', t);
  execute format('create policy r on %I for select to authenticated using (status=''approved'' or user_id=auth.uid() or is_admin())', t);
  execute format('create policy i on %I for insert to authenticated with check (user_id=auth.uid())', t);
  execute format('create policy u on %I for update to authenticated using (is_admin())', t);
  execute format('create policy d on %I for delete to authenticated using (user_id=auth.uid() or is_admin())', t);
end loop; end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('images','images',true,2000000,array['image/jpeg','image/png','image/webp']);
create policy img_add on storage.objects for insert to authenticated with check (bucket_id='images' and (storage.foldername(name))[1]=auth.uid()::text);
