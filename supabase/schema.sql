-- TIL Board: til_posts 테이블 + RLS
-- Supabase SQL Editor에서 실제로 실행한 SQL과 동일하게 유지한다.

create table til_posts (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(nickname) between 1 and 20),
  content  text not null check (char_length(content)  between 1 and 140),
  created_at timestamptz not null default now()
);
alter table til_posts enable row level security;
create policy "anyone can read"   on til_posts for select using (true);
create policy "anyone can insert" on til_posts for insert with check (true);
grant select, insert on til_posts to anon, authenticated;

-- ============================================================
-- v2: 수정 비밀번호 (수정·삭제 기능)
-- 왜: anon 키만으로 수정·삭제를 허용하면서도 테이블 직접 update/delete는 막기 위해,
--     비밀번호(bcrypt 해시)를 확인하는 SECURITY DEFINER 함수만 anon에 열어 둔다.
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

alter table til_posts add column if not exists password_hash text;

-- 직접 insert/update/delete 금지, 해시 컬럼은 읽기 금지 (Supabase 기본 권한까지 회수)
drop policy if exists "anyone can insert" on til_posts;
revoke all on til_posts from anon, authenticated;
grant select (id, nickname, content, created_at) on til_posts to anon, authenticated;

create or replace function public.create_post(p_nickname text, p_content text, p_password text)
returns table (id uuid, nickname text, content text, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions
as $$
#variable_conflict use_column
begin
  if p_password is null or char_length(p_password) not between 4 and 64 then
    raise exception 'invalid password' using errcode = '22023';
  end if;
  return query
    insert into til_posts as t (nickname, content, password_hash)
    values (p_nickname, p_content, crypt(p_password, gen_salt('bf')))
    returning t.id, t.nickname, t.content, t.created_at;
end;
$$;

-- p_nickname/p_content가 null이면 기존 값 유지 (PATCH)
create or replace function public.update_post(p_id uuid, p_password text, p_nickname text, p_content text)
returns text
language plpgsql security definer set search_path = public, extensions
as $$
declare v_hash text;
begin
  select password_hash into v_hash from til_posts where id = p_id;
  if not found then return 'not_found'; end if;
  if v_hash is null or p_password is null or v_hash <> crypt(p_password, v_hash) then
    return 'forbidden';
  end if;
  update til_posts
     set nickname = coalesce(p_nickname, nickname),
         content  = coalesce(p_content, content)
   where id = p_id;
  return 'ok';
end;
$$;

create or replace function public.delete_post(p_id uuid, p_password text)
returns text
language plpgsql security definer set search_path = public, extensions
as $$
declare v_hash text;
begin
  select password_hash into v_hash from til_posts where id = p_id;
  if not found then return 'not_found'; end if;
  if v_hash is null or p_password is null or v_hash <> crypt(p_password, v_hash) then
    return 'forbidden';
  end if;
  delete from til_posts where id = p_id;
  return 'ok';
end;
$$;

revoke execute on function public.create_post(text, text, text) from public;
revoke execute on function public.update_post(uuid, text, text, text) from public;
revoke execute on function public.delete_post(uuid, text) from public;
grant execute on function public.create_post(text, text, text) to anon, authenticated;
grant execute on function public.update_post(uuid, text, text, text) to anon, authenticated;
grant execute on function public.delete_post(uuid, text) to anon, authenticated;
