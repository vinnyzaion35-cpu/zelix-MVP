-- =====================================================================
-- Zelix — esquema, regras de acesso e API (funções RPC) no Supabase
--
-- Modelo de segurança:
--   * Nenhuma tabela pode ser lida ou alterada diretamente pelo navegador
--     (RLS ligado, sem políticas, e privilégios revogados de anon/authenticated).
--   * Todo acesso passa pelas funções "public.*" abaixo, que conferem quem
--     está logado, o papel (cidadão ou prefeitura), validam e limitam os dados.
--   * O papel "admin" só pode ser dado pelo dono do projeto, via SQL (veja make_admin.sql).
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 80),
  role        text not null default 'citizen' check (role in ('citizen', 'admin')),
  avatar_path text,
  created_at  timestamptz not null default now()
);

create sequence public.request_seq start 24001;

create table public.requests (
  id              text primary key,
  title           text not null,
  description     text not null,
  category        text not null check (category in ('buraco', 'lixo', 'iluminacao', 'calcada', 'esgoto', 'poda', 'outros')),
  status          text not null default 'recebida' check (status in ('recebida', 'em_analise', 'encaminhada', 'em_andamento', 'resolvida')),
  priority        text not null default 'media' check (priority in ('critica', 'alta', 'media', 'baixa')),
  address         text not null,
  neighborhood    text not null,
  lat             double precision not null,
  lng             double precision not null,
  created_at      timestamptz not null default now(),
  created_by      uuid references auth.users (id) on delete set null,
  created_by_name text not null,
  responsible     text,
  resolution      jsonb
);
create index requests_created_by on public.requests (created_by, created_at);

create table public.request_photos (
  id         uuid primary key default gen_random_uuid(),
  request_id text not null references public.requests (id) on delete cascade,
  kind       text not null check (kind in ('request', 'resolution')),
  path       text not null unique,
  position   int not null default 0
);
create index request_photos_request on public.request_photos (request_id);

create table public.history (
  id         uuid primary key default gen_random_uuid(),
  request_id text not null references public.requests (id) on delete cascade,
  at         timestamptz not null default now(),
  title      text not null,
  author     text not null,
  note       text,
  internal   boolean not null default false
);
create index history_request on public.history (request_id);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  request_id text not null references public.requests (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete set null,
  author     text not null,
  text       text not null,
  at         timestamptz not null default now()
);
create index comments_request on public.comments (request_id);
create index comments_user on public.comments (user_id, at);

create table public.supports (
  request_id text not null references public.requests (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  primary key (request_id, user_id)
);

create table public.likes (
  request_id text not null references public.requests (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  primary key (request_id, user_id)
);

-- RLS ligado e sem políticas = ninguém acessa as tabelas pela API.
alter table public.profiles       enable row level security;
alter table public.requests       enable row level security;
alter table public.request_photos enable row level security;
alter table public.history        enable row level security;
alter table public.comments       enable row level security;
alter table public.supports       enable row level security;
alter table public.likes          enable row level security;

-- ---------------------------------------------------------------------
-- Funções internas (schema "private", não exposto pela API)
-- ---------------------------------------------------------------------

create function private.require_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null or not exists (select 1 from public.profiles where id = v) then
    raise exception 'Sessão expirada. Entre novamente.' using errcode = '28000';
  end if;
  return v;
end $$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create function private.require_admin() returns public.profiles
language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  if p.id is null or p.role <> 'admin' then
    raise exception 'Acesso restrito à prefeitura.' using errcode = '42501';
  end if;
  return p;
end $$;

/** Remove caracteres de controle/direcionais, apara espaços e confere o tamanho. */
create function private.clean(p text, p_min int, p_max int, p_field text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  v := btrim(regexp_replace(coalesce(p, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F​-‏‪-‮⁦-⁩]', '', 'g'));
  if char_length(v) < p_min or char_length(v) > p_max then
    raise exception '% deve ter entre % e % caracteres.', p_field, p_min, p_max using errcode = '22023';
  end if;
  return v;
end $$;

create function private.optional(p text, p_max int, p_field text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if p is null or btrim(p) = '' then return null; end if;
  return private.clean(p, 1, p_max, p_field);
end $$;

/** Para outros cidadãos: só o primeiro nome e a inicial do sobrenome (LGPD). */
create function private.public_name(n text) returns text
language sql immutable set search_path = '' as $$
  select case
    when array_length(regexp_split_to_array(btrim(n), '\s+'), 1) > 1
      then split_part(btrim(n), ' ', 1) || ' ' ||
           left((regexp_split_to_array(btrim(n), '\s+'))[array_length(regexp_split_to_array(btrim(n), '\s+'), 1)], 1) || '.'
    else btrim(n)
  end
$$;

create function private.team_ok(t text) returns boolean
language sql immutable set search_path = '' as $$
  select t in ('Manutenção de vias', 'Limpeza e resíduos', 'Iluminação pública', 'Obras e calçadas', 'Drenagem urbana', 'Meio ambiente', 'Ouvidoria')
$$;

create function private.add_history(p_request text, p_author text, p_title text, p_note text default null, p_internal boolean default false) returns void
language sql security definer set search_path = '' as $$
  insert into public.history (request_id, author, title, note, internal) values (p_request, p_author, p_title, p_note, p_internal)
$$;

/** Confere se um arquivo enviado foi gravado por quem chama, na pasta certa, e ainda não foi usado. */
create function private.check_photo(p_path text, p_folder text, p_user uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_path is null
     or p_path !~ ('^' || p_folder || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
     or not exists (
       select 1 from storage.objects o
       where o.bucket_id = 'photos' and o.name = p_path and (o.owner_id = p_user::text or o.owner = p_user))
     or exists (select 1 from public.request_photos rp where rp.path = p_path) then
    raise exception 'Foto inválida. Envie a imagem novamente.' using errcode = '22023';
  end if;
end $$;

/** Quem pode ver um arquivo do bucket "photos" (usado na política do Storage). */
create function private.photo_visible(p_name text, p_owner text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    exists (select 1 from public.request_photos rp where rp.path = p_name)
    or p_owner = auth.uid()::text
    or private.is_admin()
  )
$$;

/** Monta o JSON de uma solicitação conforme quem está vendo. */
create function private.request_json(r public.requests, viewer uuid, adm boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id,
    'title', r.title,
    'description', r.description,
    'category', r.category,
    'status', r.status,
    'priority', r.priority,
    'address', r.address,
    'neighborhood', r.neighborhood,
    'lat', r.lat,
    'lng', r.lng,
    'photos', coalesce((select jsonb_agg(p.path order by p.position) from public.request_photos p where p.request_id = r.id and p.kind = 'request'), '[]'::jsonb),
    'createdAt', r.created_at,
    'createdByName', case when adm or r.created_by = viewer then r.created_by_name else private.public_name(r.created_by_name) end,
    'mine', (not adm and r.created_by is not null and r.created_by = viewer),
    'responsible', r.responsible,
    'supportCount', (select count(*) from public.supports s where s.request_id = r.id),
    'likeCount', (select count(*) from public.likes l where l.request_id = r.id),
    'supported', exists (select 1 from public.supports s where s.request_id = r.id and s.user_id = viewer),
    'liked', exists (select 1 from public.likes l where l.request_id = r.id and l.user_id = viewer),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'at', c.at, 'text', c.text,
        'mine', (not adm and c.user_id is not null and c.user_id = viewer),
        'author', case when adm or c.user_id = viewer then c.author else private.public_name(c.author) end
      ) order by c.at)
      from public.comments c where c.request_id = r.id), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', h.id, 'at', h.at, 'title', h.title, 'note', h.note, 'internal', h.internal,
        'author', case when adm then h.author else 'Prefeitura' end
      ) order by h.at desc)
      from public.history h where h.request_id = r.id and (adm or not h.internal)), '[]'::jsonb),
    'resolution', case when r.resolution is null then null else r.resolution || jsonb_build_object(
      'photos', coalesce((select jsonb_agg(p.path order by p.position) from public.request_photos p where p.request_id = r.id and p.kind = 'resolution'), '[]'::jsonb)
    ) end
  )
$$;

create function private.get_request(p_id text) returns public.requests
language plpgsql stable security definer set search_path = '' as $$
declare r public.requests;
begin
  select * into r from public.requests where id = p_id;
  if r.id is null then raise exception 'Solicitação não encontrada.' using errcode = 'P0002'; end if;
  return r;
end $$;

-- ---------------------------------------------------------------------
-- Novo usuário: cria o perfil, SEMPRE como cidadão
-- ---------------------------------------------------------------------

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  v_name := btrim(regexp_replace(coalesce(new.raw_user_meta_data ->> 'name', ''), '[\x01-\x1F\x7F​-‏‪-‮⁦-⁩]', '', 'g'));
  if char_length(v_name) < 2 then v_name := 'Cidadão'; end if;
  insert into public.profiles (id, name, role) values (new.id, left(v_name, 80), 'citizen');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------
-- API — perfil
-- ---------------------------------------------------------------------

create function public.me() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.require_user(); p public.profiles; v_email text;
begin
  select * into p from public.profiles where id = v;
  select email into v_email from auth.users where id = v;
  return jsonb_build_object('id', p.id, 'name', p.name, 'email', v_email, 'role', p.role, 'avatarPath', p.avatar_path);
end $$;

create function public.update_profile(p_name text default null, p_avatar_path text default null, p_remove_avatar boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.require_user();
begin
  if p_name is not null then
    update public.profiles set name = private.clean(p_name, 3, 80, 'O nome') where id = v;
  end if;
  if p_remove_avatar then
    update public.profiles set avatar_path = null where id = v;
  elsif p_avatar_path is not null then
    if p_avatar_path !~ ('^avatars/' || v::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
       or not exists (
         select 1 from storage.objects o
         where o.bucket_id = 'photos' and o.name = p_avatar_path and (o.owner_id = v::text or o.owner = v)) then
      raise exception 'Foto inválida. Envie a imagem novamente.' using errcode = '22023';
    end if;
    update public.profiles set avatar_path = p_avatar_path where id = v;
  end if;
  return public.me();
end $$;

-- ---------------------------------------------------------------------
-- API — cidadão
-- ---------------------------------------------------------------------

create function public.list_requests() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.require_user();
begin
  return coalesce((select jsonb_agg(private.request_json(r, v, false) order by r.created_at desc) from public.requests r), '[]'::jsonb);
end $$;

create function public.create_request(
  p_category text, p_description text, p_address text, p_neighborhood text,
  p_lat double precision, p_lng double precision, p_photos text[] default '{}'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := private.require_user();
  v_name text;
  v_desc text;
  v_title text;
  v_id text;
  i int;
begin
  if p_category is null or p_category not in ('buraco', 'lixo', 'iluminacao', 'calcada', 'esgoto', 'poda', 'outros') then
    raise exception 'Categoria inválida.' using errcode = '22023';
  end if;
  v_desc := private.clean(p_description, 10, 400, 'A descrição');
  -- só aceita pontos dentro da região do município (Quixeramobim/CE)
  if p_lat is null or p_lng is null or p_lat not between -5.699 and -4.699 or p_lng not between -39.7927 and -38.7927 then
    raise exception 'O local precisa estar dentro do município.' using errcode = '22023';
  end if;
  if coalesce(array_length(p_photos, 1), 0) > 3 then
    raise exception 'Envie no máximo 3 fotos.' using errcode = '22023';
  end if;
  if (select count(*) from public.requests where created_by = v and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Muitas denúncias em pouco tempo. Tente novamente mais tarde.' using errcode = '53400';
  end if;
  for i in 1 .. coalesce(array_length(p_photos, 1), 0) loop
    perform private.check_photo(p_photos[i], 'requests', v);
  end loop;

  select name into v_name from public.profiles where id = v;
  v_title := case p_category
    when 'buraco' then 'Buraco na rua' when 'lixo' then 'Lixo' when 'iluminacao' then 'Iluminação Pública'
    when 'calcada' then 'Calçada' when 'esgoto' then 'Esgoto' when 'poda' then 'Poda'
    else coalesce(nullif(left(btrim(split_part(regexp_replace(v_desc, '[!?\n]', '.', 'g'), '.', 1)), 48), ''), 'Outros')
  end;
  v_id := 'ZLX-' || nextval('public.request_seq');

  insert into public.requests (id, title, description, category, address, neighborhood, lat, lng, created_by, created_by_name)
  values (v_id, v_title, v_desc, p_category,
          private.clean(p_address, 3, 160, 'O endereço'), private.clean(p_neighborhood, 2, 80, 'O bairro'),
          p_lat, p_lng, v, v_name);
  for i in 1 .. coalesce(array_length(p_photos, 1), 0) loop
    insert into public.request_photos (request_id, kind, path, position) values (v_id, 'request', p_photos[i], i);
  end loop;
  perform private.add_history(v_id, 'Sistema', 'Solicitação recebida');
  return private.request_json(private.get_request(v_id), v, false);
end $$;

create function public.toggle_support(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.require_user(); r public.requests := private.get_request(p_id);
begin
  delete from public.supports where request_id = r.id and user_id = v;
  if not found then insert into public.supports (request_id, user_id) values (r.id, v); end if;
  return private.request_json(r, v, false);
end $$;

create function public.toggle_like(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.require_user(); r public.requests := private.get_request(p_id);
begin
  delete from public.likes where request_id = r.id and user_id = v;
  if not found then insert into public.likes (request_id, user_id) values (r.id, v); end if;
  return private.request_json(r, v, false);
end $$;

create function public.add_comment(p_id text, p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.require_user(); r public.requests := private.get_request(p_id); v_text text;
begin
  v_text := private.clean(p_text, 1, 280, 'O comentário');
  if (select count(*) from public.comments where user_id = v and at > now() - interval '1 hour') >= 30 then
    raise exception 'Muitos comentários em pouco tempo. Tente novamente mais tarde.' using errcode = '53400';
  end if;
  insert into public.comments (request_id, user_id, author, text)
  values (r.id, v, (select name from public.profiles where id = v), v_text);
  return private.request_json(r, v, false);
end $$;

-- ---------------------------------------------------------------------
-- API — prefeitura (exige papel admin em todas)
-- ---------------------------------------------------------------------

create function public.admin_list_requests() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare a public.profiles := private.require_admin();
begin
  return coalesce((select jsonb_agg(private.request_json(r, a.id, true) order by r.created_at desc) from public.requests r), '[]'::jsonb);
end $$;

create function public.admin_set_status(p_id text, p_status text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.profiles := private.require_admin(); r public.requests := private.get_request(p_id); v_note text;
begin
  if p_status is null or p_status not in ('recebida', 'em_analise', 'encaminhada', 'em_andamento') then
    raise exception 'Status inválido. Para concluir, use “Registrar resolução”.' using errcode = '22023';
  end if;
  v_note := private.optional(p_note, 500, 'A mensagem');
  update public.requests set status = p_status where id = r.id;
  perform private.add_history(r.id, a.name, 'Status alterado para ' || case p_status
    when 'recebida' then 'Recebida' when 'em_analise' then 'Em análise' when 'encaminhada' then 'Encaminhada' else 'Em andamento' end, v_note);
  return private.request_json(private.get_request(r.id), a.id, true);
end $$;

create function public.admin_set_priority(p_id text, p_priority text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.profiles := private.require_admin(); r public.requests := private.get_request(p_id);
begin
  if p_priority is null or p_priority not in ('critica', 'alta', 'media', 'baixa') then
    raise exception 'Prioridade inválida.' using errcode = '22023';
  end if;
  update public.requests set priority = p_priority where id = r.id;
  perform private.add_history(r.id, a.name, 'Prioridade alterada para ' || case p_priority
    when 'critica' then 'Crítica' when 'alta' then 'Alta' when 'media' then 'Média' else 'Baixa' end, null, true);
  return private.request_json(private.get_request(r.id), a.id, true);
end $$;

create function public.admin_assign(p_id text, p_team text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.profiles := private.require_admin(); r public.requests := private.get_request(p_id);
begin
  if not coalesce(private.team_ok(p_team), false) then raise exception 'Equipe inválida.' using errcode = '22023'; end if;
  update public.requests set responsible = p_team where id = r.id;
  perform private.add_history(r.id, a.name, 'Responsável: ' || p_team, null, true);
  return private.request_json(private.get_request(r.id), a.id, true);
end $$;

create function public.admin_forward(p_id text, p_team text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.profiles := private.require_admin(); r public.requests := private.get_request(p_id);
begin
  if not coalesce(private.team_ok(p_team), false) then raise exception 'Equipe inválida.' using errcode = '22023'; end if;
  update public.requests
     set responsible = p_team,
         status = case when status in ('recebida', 'em_analise') then 'encaminhada' else status end
   where id = r.id;
  perform private.add_history(r.id, a.name, 'Encaminhada à equipe ' || p_team);
  return private.request_json(private.get_request(r.id), a.id, true);
end $$;

create function public.admin_add_update(p_id text, p_text text, p_internal boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.profiles := private.require_admin(); r public.requests := private.get_request(p_id); v_internal boolean := coalesce(p_internal, true);
begin
  perform private.add_history(r.id, a.name, case when v_internal then 'Observação interna' else 'Atualização' end,
                              private.clean(p_text, 1, 1000, 'O texto'), v_internal);
  return private.request_json(r, a.id, true);
end $$;

create function public.admin_resolve(
  p_id text, p_service text, p_description text, p_materials text, p_date date, p_notes text, p_photos text[] default '{}'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.profiles := private.require_admin(); r public.requests := private.get_request(p_id); v_desc text; i int;
begin
  if r.status = 'resolvida' then raise exception 'Esta solicitação já foi resolvida.' using errcode = '22023'; end if;
  if p_date is null or p_date > current_date + 1 or p_date < date '2000-01-01' then
    raise exception 'Data de conclusão inválida.' using errcode = '22023';
  end if;
  if coalesce(array_length(p_photos, 1), 0) > 4 then raise exception 'Envie no máximo 4 fotos.' using errcode = '22023'; end if;
  for i in 1 .. coalesce(array_length(p_photos, 1), 0) loop
    perform private.check_photo(p_photos[i], 'resolutions', a.id);
  end loop;
  v_desc := private.clean(p_description, 2, 500, 'A descrição do serviço');
  update public.requests
     set status = 'resolvida',
         resolution = jsonb_strip_nulls(jsonb_build_object(
           'service', private.clean(p_service, 2, 80, 'O serviço'),
           'description', v_desc,
           'materials', private.optional(p_materials, 300, 'Os materiais'),
           'date', to_char(p_date, 'YYYY-MM-DD'),
           'notes', private.optional(p_notes, 1000, 'As observações')))
   where id = r.id;
  for i in 1 .. coalesce(array_length(p_photos, 1), 0) loop
    insert into public.request_photos (request_id, kind, path, position) values (r.id, 'resolution', p_photos[i], i);
  end loop;
  perform private.add_history(r.id, a.name, 'Solicitação resolvida', v_desc);
  return private.request_json(private.get_request(r.id), a.id, true);
end $$;

-- ---------------------------------------------------------------------
-- Privilégios: fecha tudo e libera só as funções da API para usuários logados
-- ---------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function
  public.me(),
  public.update_profile(text, text, boolean),
  public.list_requests(),
  public.create_request(text, text, text, text, double precision, double precision, text[]),
  public.toggle_support(text),
  public.toggle_like(text),
  public.add_comment(text, text),
  public.admin_list_requests(),
  public.admin_set_status(text, text, text),
  public.admin_set_priority(text, text),
  public.admin_assign(text, text),
  public.admin_forward(text, text),
  public.admin_add_update(text, text, boolean),
  public.admin_resolve(text, text, text, text, date, text, text[])
to authenticated;

-- usados pelas políticas do Storage (o schema private não é exposto pela API)
grant execute on function private.photo_visible(text, text), private.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket privado de fotos (só JPEG, até 3 MB)
--   requests/<uuid>.jpg           fotos das denúncias (o dono é gravado pelo Storage, não aparece no caminho)
--   resolutions/<uuid>.jpg        evidências da prefeitura (só admin envia)
--   avatars/<uid>/<uuid>.jpg      foto de perfil (visível só ao dono e à prefeitura)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

create policy zelix_photos_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'photos'
  -- o dono gravado precisa ser quem está enviando
  and coalesce(owner_id, owner::text) = auth.uid()::text
  and (
    name ~ '^requests/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    or (name ~ '^resolutions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' and private.is_admin())
    or name = ('avatars/' || auth.uid()::text || '/' || substring(name from '^avatars/[0-9a-f-]{36}/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg)$'))
  )
);

create policy zelix_photos_select on storage.objects for select to authenticated
using (bucket_id = 'photos' and private.photo_visible(name, owner_id));

create policy zelix_photos_delete_own_avatar on storage.objects for delete to authenticated
using (bucket_id = 'photos' and split_part(name, '/', 1) = 'avatars' and owner_id = auth.uid()::text);
