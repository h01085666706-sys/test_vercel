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
