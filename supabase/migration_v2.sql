-- TIL Board v2 마이그레이션: 수정 비밀번호 (Supabase SQL Editor에 붙여 넣어 실행)
-- 내용은 supabase/schema.sql 하단 v2 블록과 동일하다.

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
