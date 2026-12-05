-- Dados de demonstração (Quixeramobim/CE). Rode no SQL Editor só se quiser exemplos.
-- Não roda se já existirem solicitações.
do $$
declare
  cats text[] := array['buraco','buraco','buraco','iluminacao','iluminacao','lixo','lixo','esgoto','calcada','poda','outros'];
  hoods text[] := array['Centro','Conjunto Esperança','Vila São Paulo','Nova Pompeia','Alto São Francisco','Maravilha','Planalto Renascer'];
  streets text[] := array['R. Antônio Conselheiro','Rua Luis Prata Girão','Rua das Flores','Av. Geraldo Bizarria de Carvalho','R. Adolfo Nogueira','R. Cel. Teófilo Lessa','R. Benjamin Barroso','R. da Cruz'];
  people text[] := array['João Pereira','Ana Souza','Carlos Lima','Francisca Alves','Pedro Rocha','Luana Costa'];
  staff text[] := array['Equipe da prefeitura'];
  prios text[] := array['critica','alta','media','media','baixa'];
  c text; st text; age float; created timestamptz; rid text; team text; t timestamptz; idx int; x float;
begin
  if exists (select 1 from public.requests) then raise notice 'Já existem solicitações; nada foi feito.'; return; end if;
  perform setseed(0.42);
  for i in 1..42 loop
    c := cats[1 + floor(random() * array_length(cats, 1))::int];
    age := 1 + random() * 45;
    created := now() - make_interval(secs => age * 86400);
    x := random() + least(age / 60, 0.5);
    st := case when x > 1.05 then 'resolvida' when x > 0.8 then 'em_andamento' when x > 0.6 then 'encaminhada' when x > 0.35 then 'em_analise' else 'recebida' end;
    idx := array_position(array['recebida','em_analise','encaminhada','em_andamento','resolvida'], st);
    team := case c when 'buraco' then 'Manutenção de vias' when 'lixo' then 'Limpeza e resíduos' when 'iluminacao' then 'Iluminação pública'
                   when 'calcada' then 'Obras e calçadas' when 'esgoto' then 'Drenagem urbana' when 'poda' then 'Meio ambiente' else 'Ouvidoria' end;
    rid := 'ZLX-' || nextval('public.request_seq');
    insert into public.requests (id, title, description, category, status, priority, address, neighborhood, lat, lng, created_at, created_by_name, responsible, resolution)
    values (rid,
      case c when 'buraco' then 'Buraco na via' when 'lixo' then 'Lixo acumulado' when 'iluminacao' then 'Poste com lâmpada queimada'
             when 'calcada' then 'Calçada quebrada' when 'esgoto' then 'Bueiro entupido' when 'poda' then 'Mato alto/poda' else 'Placa de rua caída' end,
      case c when 'buraco' then 'Buraco profundo na faixa direita, dificultando a passagem de veículos.' when 'lixo' then 'Lixo acumulado na esquina há mais de uma semana.'
             when 'iluminacao' then 'Rua totalmente escura à noite.' when 'calcada' then 'Calçada com placas soltas, idosos já tropeçaram.'
             when 'esgoto' then 'Bueiro entupido causando alagamento quando chove.' when 'poda' then 'Mato alto tomando a calçada.' else 'Placa de identificação da rua caída no chão.' end,
      c, st, prios[1 + floor(random() * 5)::int],
      streets[1 + floor(random() * array_length(streets, 1))::int] || ', ' || (10 + floor(random() * 900))::int,
      hoods[1 + floor(random() * array_length(hoods, 1))::int],
      -5.1990 + (random() - 0.5) * 0.022, -39.2927 + (random() - 0.5) * 0.026, created,
      people[1 + floor(random() * array_length(people, 1))::int],
      case when idx >= 3 then team end,
      case when st = 'resolvida' then jsonb_build_object('service', 'Reparo realizado', 'description', 'Serviço executado pela equipe.', 'date', to_char(current_date - 1, 'YYYY-MM-DD')) end);
    insert into public.history (request_id, at, title, author) values (rid, created, 'Solicitação recebida', 'Sistema');
    t := created;
    if idx >= 2 then t := least(t + make_interval(secs => (0.1 + random() * 1.4) * 86400), now()); insert into public.history (request_id, at, title, author) values (rid, t, 'Em análise pela prefeitura', staff[1]); end if;
    if idx >= 3 then t := least(t + make_interval(secs => (0.1 + random() * 1.4) * 86400), now()); insert into public.history (request_id, at, title, author) values (rid, t, 'Encaminhada à equipe ' || team, staff[1]); end if;
    if idx >= 4 then t := least(t + make_interval(secs => (0.1 + random() * 1.4) * 86400), now()); insert into public.history (request_id, at, title, author) values (rid, t, 'Equipe em campo', staff[1]); end if;
    if idx >= 5 then t := least(t + make_interval(secs => (0.1 + random() * 1.4) * 86400), now()); insert into public.history (request_id, at, title, author) values (rid, t, 'Solicitação resolvida', staff[1]); end if;
  end loop;
end $$;
