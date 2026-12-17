-- Shared store for the demo's comment mode (prototype/comments/commentStore.ts).
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
--
-- Anyone who has the demo link can read, add, resolve and delete comments (no login), so the policies
-- below are open to the `anon` role on purpose. The check constraints only blunt accidental abuse.

create table if not exists public.comments (
  id          uuid primary key,
  page        text not null,                 -- pathname + hash of the page the pin lives on
  selector    text not null,                 -- CSS selector of the element the pin is attached to
  el_text     text not null default '',      -- first characters of that element's text
  rel_x       real not null check (rel_x between 0 and 1),
  rel_y       real not null check (rel_y between 0 and 1),
  author      text not null check (char_length(author) between 1 and 60),
  role        text not null check (role in ('PO', 'Designer', 'BA', 'QA', 'BD', 'Customer')),
  body        text not null check (char_length(body) between 1 and 2000),
  image       text check (image is null or char_length(image) <= 700000),  -- JPEG data URL of the element
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists comments_page_idx on public.comments (page, created_at);

alter table public.comments enable row level security;

drop policy if exists "comments read"   on public.comments;
drop policy if exists "comments add"    on public.comments;
drop policy if exists "comments update" on public.comments;
drop policy if exists "comments delete" on public.comments;

create policy "comments read"   on public.comments for select to anon using (true);
create policy "comments add"    on public.comments for insert to anon with check (true);
create policy "comments update" on public.comments for update to anon using (true) with check (true);
create policy "comments delete" on public.comments for delete to anon using (true);

grant select, insert, update, delete on public.comments to anon;
