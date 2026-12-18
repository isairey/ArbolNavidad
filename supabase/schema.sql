-- Abeto 3D · esquema de base de datos para Supabase (PostgreSQL)
-- Ejecuta todo este archivo en el SQL Editor de tu proyecto.
-- Las tablas tienen RLS sin políticas: nadie puede leerlas ni escribir en ellas
-- directamente con la clave pública. Solo las funciones RPC (security definer)
-- exponen las operaciones permitidas.

create extension if not exists pgcrypto;

create table if not exists public.trees (
  slug text primary key,
  code text not null unique,
  title text not null,
  style jsonb not null default '{}'::jsonb,
  open_on date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  tree_slug text not null references public.trees(slug) on delete cascade,
  sender text not null,
  message text not null,
  color text not null default 'red',
  pattern text not null default 'plain',
  sticker text not null default 'gift',
  created_at timestamptz not null default now()
);

create index if not exists gifts_tree_slug_idx on public.gifts (tree_slug, created_at);

alter table public.trees enable row level security;
alter table public.gifts enable row level security;
revoke all on public.trees from anon, authenticated;
revoke all on public.gifts from anon, authenticated;

-- Letras y números aleatorios (sin caracteres que se confunden).
create or replace function public.abeto_rand(p_chars text, p_len int)
returns text language plpgsql volatile set search_path = public, extensions as $$
declare v_out text := ''; i int; n int := length(p_chars);
begin
  for i in 1..p_len loop
    v_out := v_out || substr(p_chars, 1 + (get_byte(gen_random_bytes(1), 0) % n), 1);
  end loop;
  return v_out;
end; $$;

-- Fecha de hoy en México.
create or replace function public.abeto_today()
returns date language sql stable set search_path = public as $$
  select (now() at time zone 'America/Mexico_City')::date;
$$;

-- Fecha de apertura por defecto: 25 de diciembre del año en curso.
create or replace function public.abeto_default_open_on()
returns date language sql stable set search_path = public as $$
  select make_date(extract(year from public.abeto_today())::int, 12, 25);
$$;

-- Solo se guardan las claves conocidas del estilo.
create or replace function public.abeto_clean_style(p_style jsonb)
returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'theme', left(coalesce(p_style->>'theme', 'midnight'), 24),
    'tree', left(coalesce(p_style->>'tree', 'classic'), 24),
    'topper', left(coalesce(p_style->>'topper', 'star'), 24),
    'shape', left(coalesce(p_style->>'shape', 'classic'), 24),
    'lights', case when (p_style->>'lights') = 'false' then false else true end
  );
$$;

create or replace function public.abeto_create_tree(p_title text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_title text := left(btrim(coalesce(p_title, '')), 40);
  v_slug text;
  v_code text;
  v_tree public.trees;
begin
  if v_title = '' then return jsonb_build_object('ok', false, 'error', 'invalid_title'); end if;
  loop
    v_slug := public.abeto_rand('abcdefghijkmnpqrstuvwxyz23456789', 6);
    exit when not exists (select 1 from public.trees where slug = v_slug);
  end loop;
  loop
    v_code := public.abeto_rand('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 6);
    exit when not exists (select 1 from public.trees where code = v_code);
  end loop;
  insert into public.trees (slug, code, title, style, open_on)
  values (v_slug, v_code, v_title, public.abeto_clean_style('{}'::jsonb), public.abeto_default_open_on())
  returning * into v_tree;
  return jsonb_build_object('ok', true, 'slug', v_tree.slug, 'code', v_tree.code, 'title', v_tree.title,
    'style', v_tree.style, 'open_on', v_tree.open_on, 'created_at', v_tree.created_at,
    'is_open', (public.abeto_today() >= v_tree.open_on), 'owner', true, 'gifts', '[]'::jsonb);
end; $$;

create or replace function public.abeto_get_tree(p_slug text, p_code text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tree public.trees;
  v_owner boolean;
  v_gifts jsonb;
begin
  select * into v_tree from public.trees where slug = lower(btrim(coalesce(p_slug, '')));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  v_owner := coalesce(upper(btrim(p_code)) = v_tree.code, false);
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'sender', g.sender, 'color', g.color,
      'pattern', g.pattern, 'sticker', g.sticker, 'created_at', g.created_at) order by g.created_at), '[]'::jsonb)
    into v_gifts from public.gifts g where g.tree_slug = v_tree.slug;
  return jsonb_build_object('ok', true, 'slug', v_tree.slug, 'title', v_tree.title, 'style', v_tree.style,
    'open_on', v_tree.open_on, 'is_open', (public.abeto_today() >= v_tree.open_on), 'owner', v_owner,
    'code', case when v_owner then v_tree.code else null end, 'gifts', v_gifts);
end; $$;

create or replace function public.abeto_add_gift(p_slug text, p_sender text, p_message text,
  p_color text default 'red', p_pattern text default 'plain', p_sticker text default 'gift')
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_tree public.trees;
  v_sender text := left(btrim(regexp_replace(coalesce(p_sender, ''), '\s+', ' ', 'g')), 40);
  v_message text := left(btrim(coalesce(p_message, '')), 500);
  v_color text := case when p_color in ('red','green','gold','blue','pink','purple','teal') then p_color else 'red' end;
  v_pattern text := case when p_pattern in ('plain','dots','stripes','stars','plaid') then p_pattern else 'plain' end;
  v_sticker text := case when p_sticker in ('gift','heart','star','tree','snow','candy','sock','bell') then p_sticker else 'gift' end;
  v_gift public.gifts;
  v_total int;
begin
  select * into v_tree from public.trees where slug = lower(btrim(coalesce(p_slug, '')));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if v_sender = '' then return jsonb_build_object('ok', false, 'error', 'invalid_sender'); end if;
  if v_message = '' then return jsonb_build_object('ok', false, 'error', 'invalid_message'); end if;
  select count(*) into v_total from public.gifts where tree_slug = v_tree.slug;
  if v_total >= 200 then return jsonb_build_object('ok', false, 'error', 'tree_full'); end if;
  insert into public.gifts (tree_slug, sender, message, color, pattern, sticker)
  values (v_tree.slug, v_sender, v_message, v_color, v_pattern, v_sticker) returning * into v_gift;
  return jsonb_build_object('ok', true, 'gift', jsonb_build_object('id', v_gift.id, 'sender', v_gift.sender,
    'color', v_gift.color, 'pattern', v_gift.pattern, 'sticker', v_gift.sticker, 'created_at', v_gift.created_at), 'total', v_total + 1);
end; $$;

create or replace function public.abeto_lookup(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_tree public.trees;
begin
  select * into v_tree from public.trees where code = upper(btrim(coalesce(p_code, '')));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'slug', v_tree.slug, 'title', v_tree.title);
end; $$;

create or replace function public.abeto_open_gift(p_slug text, p_code text, p_gift uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_tree public.trees; v_gift public.gifts;
begin
  select * into v_tree from public.trees where slug = lower(btrim(coalesce(p_slug, '')));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if coalesce(upper(btrim(p_code)) = v_tree.code, false) is not true then
    return jsonb_build_object('ok', false, 'error', 'not_owner');
  end if;
  if public.abeto_today() < v_tree.open_on then
    return jsonb_build_object('ok', false, 'error', 'locked', 'open_on', v_tree.open_on);
  end if;
  select * into v_gift from public.gifts where id = p_gift and tree_slug = v_tree.slug;
  if not found then return jsonb_build_object('ok', false, 'error', 'gift_not_found'); end if;
  return jsonb_build_object('ok', true, 'gift', jsonb_build_object('id', v_gift.id, 'sender', v_gift.sender,
    'message', v_gift.message, 'color', v_gift.color, 'pattern', v_gift.pattern, 'sticker', v_gift.sticker,
    'created_at', v_gift.created_at));
end; $$;

create or replace function public.abeto_update_tree(p_slug text, p_code text, p_title text default null,
  p_open_on date default null, p_style jsonb default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_tree public.trees; v_title text; v_style jsonb;
begin
  select * into v_tree from public.trees where slug = lower(btrim(coalesce(p_slug, '')));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if coalesce(upper(btrim(p_code)) = v_tree.code, false) is not true then
    return jsonb_build_object('ok', false, 'error', 'not_owner');
  end if;
  v_title := left(btrim(coalesce(p_title, v_tree.title)), 40);
  if v_title = '' then v_title := v_tree.title; end if;
  if p_open_on is not null and (p_open_on < public.abeto_today() or p_open_on > (public.abeto_today() + 730)) then
    return jsonb_build_object('ok', false, 'error', 'invalid_date');
  end if;
  v_style := public.abeto_clean_style(coalesce(p_style, v_tree.style));
  update public.trees set title = v_title, style = v_style, open_on = coalesce(p_open_on, v_tree.open_on)
  where slug = v_tree.slug returning * into v_tree;
  return jsonb_build_object('ok', true, 'slug', v_tree.slug, 'title', v_tree.title, 'style', v_tree.style,
    'open_on', v_tree.open_on, 'is_open', (public.abeto_today() >= v_tree.open_on), 'owner', true, 'code', v_tree.code);
end; $$;

grant execute on function public.abeto_create_tree(text) to anon, authenticated;
grant execute on function public.abeto_get_tree(text, text) to anon, authenticated;
grant execute on function public.abeto_add_gift(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.abeto_lookup(text) to anon, authenticated;
grant execute on function public.abeto_open_gift(text, text, uuid) to anon, authenticated;
grant execute on function public.abeto_update_tree(text, text, text, date, jsonb) to anon, authenticated;
