alter table profiles add name text default '' check(char_length(name)<=60), add phone text check(phone ~ '^[6-9][0-9]{9}$'), add email text, add suspended boolean not null default false;
update profiles p set email=u.email from auth.users u where u.id=p.id;
create or replace function new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,email) values(new.id,new.email); return new; end $$;
create function guard_profile() returns trigger language plpgsql as $$ begin if auth.uid() is not null and not is_admin() then new.role:=old.role; new.suspended:=old.suspended; new.email:=old.email; end if; return new; end $$;
create trigger guard before update on profiles for each row execute function guard_profile();
create policy prof_admin on profiles for select using (is_admin());
create policy prof_edit on profiles for update using (id=auth.uid() or is_admin());
create function active() returns boolean language sql stable security definer set search_path=public as $$ select not coalesce((select suspended from profiles where id=auth.uid()),true) $$;

create table comments(id bigint generated always as identity primary key, post_id uuid not null references community_posts on delete cascade, user_id uuid not null default auth.uid() references profiles on delete cascade, author text, body text not null check(char_length(body) between 1 and 500), created_at timestamptz default now());
create table likes(post_id uuid references community_posts on delete cascade, user_id uuid default auth.uid() references profiles on delete cascade, primary key(post_id,user_id));
create table saved_items(tbl text, post_id uuid, user_id uuid default auth.uid() references profiles on delete cascade, title text, primary key(user_id,post_id));
create table reports(id bigint generated always as identity primary key, tbl text not null check(tbl in ('jobs','marketplace_listings','deals','services','lost_found','community_posts')), post_id uuid not null, user_id uuid default auth.uid() references profiles on delete cascade, reason text not null check(char_length(reason) between 3 and 300), unique(user_id,post_id));
create table job_applications(id bigint generated always as identity primary key, job_id uuid not null references jobs on delete cascade, user_id uuid not null default auth.uid() references profiles on delete cascade, note text not null check(char_length(note)<=1000), phone text not null check(phone ~ '^[6-9][0-9]{9}$'), status text not null default 'applied' check(status in ('applied','shortlisted','rejected')), unique(job_id,user_id));
create table notifications(id bigint generated always as identity primary key, user_id uuid not null references profiles on delete cascade, body text not null, created_at timestamptz default now());
create index on comments(post_id); create index on job_applications(job_id); create index on notifications(user_id);

do $$ declare t text; begin foreach t in array array['comments','likes','saved_items','reports','job_applications','notifications'] loop execute format('alter table %I enable row level security',t); end loop; end $$;
create policy r on comments for select to authenticated using(exists(select 1 from community_posts p where p.id=post_id));
create policy i on comments for insert to authenticated with check(user_id=auth.uid() and active());
create policy d on comments for delete using(user_id=auth.uid() or is_admin());
create policy r on likes for select to authenticated using(true);
create policy i on likes for insert with check(user_id=auth.uid() and active());
create policy d on likes for delete using(user_id=auth.uid());
create policy a on saved_items for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy i on reports for insert with check(user_id=auth.uid() and active());
create policy a on reports for select using(is_admin());
create policy d on reports for delete using(is_admin());
create policy r on job_applications for select using(user_id=auth.uid() or exists(select 1 from jobs j where j.id=job_id and j.user_id=auth.uid()));
create policy i on job_applications for insert with check(user_id=auth.uid() and active() and status='applied' and exists(select 1 from jobs j where j.id=job_id and j.status='approved'));
create policy u on job_applications for update using(exists(select 1 from jobs j where j.id=job_id and j.user_id=auth.uid()));
revoke update on job_applications from authenticated; grant update(status) on job_applications to authenticated;
create policy r on notifications for select using(user_id=auth.uid());

create function set_author() returns trigger language plpgsql security definer set search_path=public as $$ begin new.author:=coalesce((select nullif(name,'') from profiles where id=new.user_id),'Member'); return new; end $$;
create trigger au before insert on comments for each row execute function set_author();
create function notify() returns trigger language plpgsql security definer set search_path=public as $$ begin
 if tg_table_name='comments' then insert into notifications(user_id,body) select user_id,'New comment on '||title from community_posts where id=new.post_id and user_id<>new.user_id;
 elsif tg_table_name='job_applications' then insert into notifications(user_id,body) select user_id,'New applicant for '||title from jobs where id=new.job_id;
 elsif old.status<>new.status then insert into notifications(user_id,body) values(new.user_id,'Job approved: '||new.title); end if; return new; end $$;
create trigger n after insert on comments for each row execute function notify();
create trigger n after insert on job_applications for each row execute function notify();
create trigger n after update on jobs for each row execute function notify();
create function cleanup() returns trigger language plpgsql security definer set search_path=public as $$ begin delete from reports where post_id=old.id; delete from saved_items where post_id=old.id; return old; end $$;

alter table deals add expires date;
do $$ declare t text; begin foreach t in array array['jobs','marketplace_listings','deals','services','lost_found','community_posts'] loop
 execute format('alter table %I add lat double precision, add lng double precision',t);
 execute format('create policy not_suspended on %I as restrictive for insert to authenticated with check(active())',t);
 execute format('create trigger clean after delete on %I for each row execute function cleanup()',t);
end loop; end $$;
create policy img_active on storage.objects as restrictive for insert to authenticated with check(active());
