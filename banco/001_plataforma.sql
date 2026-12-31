-- Plataforma de indicação da Avante MKT. Rodar uma vez, inteiro, num projeto novo do Supabase.
-- Regras: cada pessoa vê só o que é dela. Dinheiro só muda por função da equipe com 2 etapas.
-- Quem ligou as 2 etapas não entra só com o e-mail. Saque exige as 2 etapas, de todo mundo.
-- Toda mudança em indicação, saque, tarifa, prazo e equipe fica num registro que ninguém edita.
-- O saldo é uma anotação. A plataforma não guarda dinheiro, IBAN, chave Pix nem senha.
begin;

-- Função nova nasce fechada. Sem "in schema", porque a permissão de fábrica do Postgres é global (B1).
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- Texto de gente: tamanho certo, com letra ou número, sem quebra de linha nem caractere que esconde ou inverte (B9).
create function public.texto_ok(t text, menor int, maior int) returns boolean language sql immutable set search_path = '' as $$
  select t is null or (t = btrim(t) and char_length(t) between menor and maior and t ~ '[[:alnum:]]'
    and t !~ '[\u0001-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB\U000E0000-\U000E0FFF]') $$;

-- O contato é um telefone só ou um e-mail só. Aqui ele vira um formato que dá para comparar (M1). Outra coisa dá nulo.
create function public.chave(t text) returns text language sql immutable set search_path = '' as $$
  with n as (select lower(btrim(normalize(t, NFKC))) as t),
  d as (select t, ltrim(regexp_replace(replace(t,'(0)',''),'[^0-9]','','g'),'0') as num from n)
  select case
    when t ~ '^[a-z0-9._%+''-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
      case when split_part(t,'@',2) in ('gmail.com','googlemail.com') then replace(split_part(split_part(t,'@',1),'+',1),'.','')||'@gmail.com'
        else split_part(split_part(t,'@',1),'+',1)||'@'||split_part(t,'@',2) end
    when t ~ '^\+?[0-9 ().-]+$' and char_length(num) between 8 and 15 then num end from d $$;
-- Celular do Brasil sem o 55 e sem o nono dígito, para 11 97777-6666 e 11 7777-6666 serem o mesmo. O DDD sempre fica.
create function public.curto(k text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(k, '^(55)?([1-9][1-9])9?([0-9]{8})$', '\2\3') $$;
-- Barra a comissão: o mesmo e-mail, ou um telefone que contém o outro (código do país, número a mais).
create function public.batem(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(a = b or (a !~ '@' and b !~ '@' and (strpos(a,b) > 0 or strpos(b,a) > 0
    or strpos(public.curto(a),public.curto(b)) > 0 or strpos(public.curto(b),public.curto(a)) > 0)), false) $$;
-- Só avisa: mesmos 8 últimos dígitos com DDD diferente podem ser dois negócios de verdade.
create function public.parecem(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(a !~ '@' and b !~ '@' and right(a,8) = right(b,8), false) $$;

-- Textos que a pessoa aceita. O painel mostra o texto daqui, e o aceite guarda só o código. Texto novo é linha nova.
create table public.textos (
  codigo text primary key check (codigo ~ '^[a-z0-9-]{1,20}$'),
  texto text not null check (char_length(texto) between 1 and 300)
);
insert into public.textos values ('emails-1','Aceito receber e-mails da Avante MKT sobre indicações. Posso sair quando quiser.');

-- Regras do programa: uma linha só.
create table public.programa (
  unica boolean primary key default true check (unica),
  versao_termos text not null check (char_length(versao_termos) between 1 and 20),
  texto_emails text not null references public.textos(codigo),
  fim timestamptz not null -- depois disso ninguém indica, só quem tem sem_prazo
);
insert into public.programa (versao_termos, texto_emails, fim) values ('2026-12-31-2', 'emails-1', '2027-02-01T03:00:00Z');

-- Tarifa nova é linha nova. Vale a do dia da indicação (B2).
create table public.tarifas (
  moeda text not null check (moeda in ('EUR','BRL')),
  desde timestamptz not null default now(),
  preco numeric(10,2) not null check (preco > 0),
  comissao numeric(10,2) not null check (comissao > 0 and comissao <= preco),
  primary key (moeda, desde)
);
insert into public.tarifas (moeda, preco, comissao) values ('EUR',500,250),('BRL',897,375);
create function public.tarifa_fixa() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.desde >= now() then return new; end if;
  raise exception 'Tarifa não muda para trás. Inclua uma linha nova.';
end $$;
create trigger fixa before insert or update or delete on public.tarifas for each row execute function public.tarifa_fixa();
create trigger fixa_tudo before truncate on public.tarifas for each statement execute function public.tarifa_fixa();

-- Sem ligação de chave com auth.users, para o login poder ser apagado e o histórico de pagamento ficar (B8).
create table public.perfis (
  id uuid primary key,
  nome text not null check (public.texto_ok(nome,1,80)),
  email text not null,
  canal text not null default 'geral' check (canal in ('geral','motoboy','motorista')),
  pais text check (public.texto_ok(pais,2,60)),
  cidade text check (public.texto_ok(cidade,2,80)),
  versao_termos text not null,
  recebe_emails boolean not null default false,
  pagina text check (pagina ~ '^/[a-z0-9/._-]{0,59}$'),
  origem text check (origem ~ '^[a-z0-9-]{1,40}$'),
  sem_prazo boolean not null default false, -- convites antigos, sem data: a equipe liga pelo SQL Editor
  bloqueado boolean not null default false,
  apagado_em timestamptz,
  criado_em timestamptz not null default now()
);
create index on public.perfis (criado_em desc);

-- Prova de cada sim e de cada não. O código é a versão das regras ou o texto em public.textos, sempre escolhido pelo banco.
create table public.aceites (
  id bigint generated always as identity primary key,
  pessoa uuid not null references public.perfis(id) on delete restrict,
  tipo text not null check (tipo in ('termos','emails')),
  sim boolean not null,
  codigo text not null,
  quando timestamptz not null default now()
);
create index on public.aceites (pessoa, quando desc);

-- Quem é da equipe fica preso ao aplicativo autenticador que tinha quando entrou.
create table public.administradores (
  id uuid primary key references auth.users(id) on delete restrict,
  fator uuid not null,
  desde timestamptz not null default now()
);

create table public.saques (
  id bigint generated always as identity primary key,
  pessoa uuid not null references public.perfis(id) on delete restrict,
  moeda text not null check (moeda in ('EUR','BRL')),
  valor numeric(10,2) not null check (valor > 0),
  situacao text not null default 'pedido' check (situacao in ('pedido','pago','recusado')),
  pedido_em timestamptz not null default now(),
  resolvido_em timestamptz,
  resolvido_por uuid,
  check ((situacao = 'pedido') = (resolvido_em is null))
);
create unique index um_saque_aberto on public.saques (pessoa, moeda) where situacao = 'pedido';
create index on public.saques (pessoa, id desc);
create index on public.saques (situacao, id);

create table public.indicacoes (
  id bigint generated always as identity primary key,
  pessoa uuid not null references public.perfis(id) on delete restrict,
  negocio text not null check (public.texto_ok(negocio,2,120)),
  cidade text not null check (public.texto_ok(cidade,2,120)),
  contato text check (public.texto_ok(contato,3,160)),
  chave text generated always as (public.chave(contato)) stored,
  moeda text not null check (moeda in ('EUR','BRL')), -- a pessoa sugere, a equipe confirma no pagamento
  dono_autorizou boolean not null check (dono_autorizou),
  situacao text not null default 'recebida' check (situacao in ('recebida','em conversa','fechada','cliente pagou','liberada','nao fechou')),
  valor_pago numeric(10,2) check (valor_pago > 0),
  comissao numeric(10,2) not null default 0 check (comissao >= 0),
  liberada_em timestamptz,
  saque_id bigint references public.saques(id) on delete restrict, -- em que saque esta comissão entrou
  criada_em timestamptz not null default now(),
  check (contato is null or chave is not null),
  check ((situacao = 'liberada') = (comissao > 0)),
  check ((situacao = 'liberada') = (liberada_em is not null)),
  check ((situacao in ('cliente pagou','liberada')) = (valor_pago is not null)),
  check (comissao <= coalesce(valor_pago,0)),
  check (saque_id is null or situacao = 'liberada')
);
create index on public.indicacoes (pessoa, id desc);
create index on public.indicacoes (situacao, id);
create index on public.indicacoes (saque_id);

-- A hora em que cada aplicativo autenticador foi confirmado. O created_at do Supabase é a hora do cadastro, não serve.
create table public.fatores (
  id uuid primary key,
  pessoa uuid not null,
  confirmado_em timestamptz not null default now()
);

create table public.registro (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  quem uuid,
  tabela text not null,
  acao text not null,
  antes jsonb,
  depois jsonb
);

-- ===== Quem está falando =====

-- Quando a pessoa digitou o código do aplicativo autenticador pela última vez nesta sessão.
create function public.segunda_etapa_em() returns timestamptz language sql stable security definer set search_path = '' as $$
  select to_timestamp(max((x->>'timestamp')::bigint)) from jsonb_array_elements(
    case when jsonb_typeof(auth.jwt()->'amr') = 'array' then auth.jwt()->'amr' else '[]'::jsonb end) x where x->>'method' = 'totp' $$;
create function public.tem_fator() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') $$;
-- Sessão de verdade: e-mail confirmado, sessão que não foi encerrada, sem senha.
create function public.sessao() returns uuid language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
    and exists (select 1 from auth.sessions s where s.user_id = u.id and s.id::text = auth.jwt()->>'session_id')
    and not coalesce(auth.jwt()->'amr' @> '[{"method":"password"}]', false) $$;
-- eu(): a sessão, já com as 2 etapas se a pessoa ligou. É esta que todo o resto usa.
create function public.eu() returns uuid language sql stable security definer set search_path = '' as $$
  select s from public.sessao() s where s is not null and (coalesce(auth.jwt()->>'aal','') = 'aal2' or not public.tem_fator()) $$;
-- Equipe: 2 etapas nas últimas 12 horas (B6), com o mesmo aplicativo que foi conferido na entrada (A2).
create function public.sou_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal','') = 'aal2' and coalesce(public.segunda_etapa_em() > now() - interval '12 hours', false)
    and exists (select 1 from public.administradores a join auth.mfa_factors f on f.id = a.fator and f.user_id = a.id and f.status = 'verified'
      join public.perfis p on p.id = a.id and not p.bloqueado and p.apagado_em is null where a.id = public.eu()) $$; -- bloquear tira da equipe (N2)

-- O painel chama isto primeiro para saber que tela mostrar.
create function public.minha_situacao() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('sessao', public.sessao() is not null, 'eu', public.eu() is not null, 'tem_fator', public.tem_fator(),
    'segunda_etapa_em', public.segunda_etapa_em(),
    'equipe', exists (select 1 from public.administradores where id = public.eu()), 'admin', public.sou_admin(),
    'perfil', exists (select 1 from public.perfis where id = public.eu()),
    'termos_em_dia', exists (select 1 from public.perfis p, public.programa g where p.id = public.eu() and p.versao_termos = g.versao_termos),
    'versao_termos', g.versao_termos, 'fim', g.fim, 'codigo_emails', t.codigo, 'texto_emails', t.texto)
  from public.programa g join public.textos t on t.codigo = g.texto_emails $$;

-- ===== Registro =====

-- Sem nome, negócio nem contato: o registro não pode ser apagado, então não guarda dado de ninguém.
create function public.anotar() returns trigger language plpgsql security definer set search_path = '' as $$
declare fora text[] := '{contato,chave,negocio,cidade}';
begin
  insert into public.registro (quem, tabela, acao, antes, depois)
  values (auth.uid(), tg_table_name, tg_op,
    case when tg_op <> 'INSERT' then to_jsonb(old) - fora end,
    case when tg_op <> 'DELETE' then to_jsonb(new) - fora end);
  return null;
end $$;
create trigger anotar after insert or update or delete on public.indicacoes for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.saques for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.tarifas for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.programa for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.administradores for each row execute function public.anotar();

create function public.registro_fixo() returns trigger language plpgsql set search_path = '' as
$$ begin raise exception 'O registro não pode ser alterado.'; end $$;
create trigger fixo before update or delete on public.registro for each row execute function public.registro_fixo();
create trigger fixo_tudo before truncate on public.registro for each statement execute function public.registro_fixo();
create trigger fixo before update or delete on public.textos for each row execute function public.registro_fixo();
create trigger fixo_tudo before truncate on public.textos for each statement execute function public.registro_fixo();
create trigger fixo before update or delete on public.aceites for each row execute function public.registro_fixo();
create trigger fixo_tudo before truncate on public.aceites for each statement execute function public.registro_fixo();

-- ===== Login =====

-- Aqui ninguém tem senha. Sem isto, alguém criaria a conta de outra pessoa com uma senha e esperaria ela confirmar o e-mail.
create function public.sem_senha() returns trigger language plpgsql set search_path = '' as
$$ begin new.encrypted_password := ''; return new; end $$;
create trigger sem_senha before insert or update of encrypted_password on auth.users for each row execute function public.sem_senha();

create function public.email_mudou() returns trigger language plpgsql security definer set search_path = '' as
$$ begin update public.perfis set email = new.email where id = new.id and apagado_em is null; return null; end $$;
create trigger ao_mudar_email after update of email on auth.users for each row when (old.email is distinct from new.email) execute function public.email_mudou();

create function public.fator_mudou() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then delete from public.fatores where id = old.id; return null; end if;
  if new.status = 'verified' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    insert into public.fatores (id, pessoa) values (new.id, new.user_id) on conflict (id) do update set confirmado_em = now(), pessoa = excluded.pessoa;
  end if;
  return null;
end $$;
create trigger fator_mudou after insert or update or delete on auth.mfa_factors for each row execute function public.fator_mudou();

-- Só entra na equipe quem já confirmou um aplicativo autenticador (A2).
create function public.equipe_com_fator() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select f.id into new.fator from auth.mfa_factors f join auth.users u on u.id = f.user_id
    where f.user_id = new.id and f.status = 'verified' and f.factor_type = 'totp' and u.email_confirmed_at is not null order by f.created_at limit 1;
  if new.fator is null then raise exception 'Antes, a pessoa precisa entrar no painel e ligar as 2 etapas em Meus dados.'; end if;
  return new;
end $$;
create trigger com_fator before insert or update on public.administradores for each row execute function public.equipe_com_fator();

-- ===== O que a pessoa faz =====

-- O perfil nasce aqui, no primeiro acesso, com o e-mail já confirmado (M3).
create function public.criar_perfil(p_nome text, p_pais text, p_cidade text, p_canal text, p_termos text, p_emails boolean, p_codigo_emails text, p_pagina text, p_origem text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_eu uuid := public.eu(); v_email text; v_versao text; v_codigo text;
begin
  if v_eu is null then raise exception 'Entre de novo para continuar.'; end if;
  select versao_termos, texto_emails into v_versao, v_codigo from public.programa;
  if p_termos is distinct from v_versao or (p_emails and p_codigo_emails is distinct from v_codigo) then raise exception 'As regras mudaram. Recarregue a página, leia e aceite de novo.'; end if;
  if not coalesce(public.texto_ok(btrim(p_nome),1,80), false) then raise exception 'Escreva seu nome sem símbolos especiais.'; end if;
  if not coalesce(public.texto_ok(btrim(p_pais),2,60), false) or not coalesce(public.texto_ok(btrim(p_cidade),2,80), false) then raise exception 'Escreva o país e a cidade.'; end if;
  select email into v_email from auth.users where id = v_eu;
  insert into public.perfis (id, nome, email, canal, pais, cidade, versao_termos, recebe_emails, pagina, origem)
  values (v_eu, btrim(p_nome), v_email, case when p_canal in ('motoboy','motorista') then p_canal else 'geral' end, btrim(p_pais), btrim(p_cidade), v_versao, coalesce(p_emails,false),
    case when p_pagina ~ '^/[a-z0-9/._-]{0,59}$' then p_pagina end, case when p_origem ~ '^[a-z0-9-]{1,40}$' then p_origem end)
  on conflict (id) do nothing;
  if not found then raise exception 'Sua conta já existe.'; end if;
  insert into public.aceites (pessoa, tipo, sim, codigo) values (v_eu, 'termos', true, v_versao);
  if p_emails then insert into public.aceites (pessoa, tipo, sim, codigo) values (v_eu, 'emails', true, v_codigo); end if;
end $$;

create function public.aceitar_termos(p_termos text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_termos is distinct from (select versao_termos from public.programa) then raise exception 'As regras mudaram. Recarregue a página, leia e aceite de novo.'; end if;
  update public.perfis set versao_termos = p_termos where id = public.eu() and versao_termos <> p_termos and apagado_em is null;
  if found then insert into public.aceites (pessoa, tipo, sim, codigo) values (public.eu(), 'termos', true, p_termos); end if;
end $$;

create function public.receber_emails(p_sim boolean, p_codigo text) returns void language plpgsql security definer set search_path = '' as $$
declare v_codigo text := (select texto_emails from public.programa);
begin
  if p_sim is null or (p_sim and p_codigo is distinct from v_codigo) then raise exception 'O texto mudou. Recarregue a página e leia de novo.'; end if;
  update public.perfis set recebe_emails = p_sim where id = public.eu() and recebe_emails <> p_sim and apagado_em is null;
  if found then insert into public.aceites (pessoa, tipo, sim, codigo) values (public.eu(), 'emails', p_sim, v_codigo); end if;
end $$;

-- Exige termos em dia, prazo aberto (B5) e no máximo 20 em 24 horas. A trava no perfil segura pedidos ao mesmo tempo.
create function public.indicar(p_negocio text, p_cidade text, p_contato text, p_moeda text, p_autorizou boolean) returns bigint language plpgsql security definer set search_path = '' as $$
declare p public.perfis; g public.programa; n bigint;
begin
  select * into p from public.perfis where id = public.eu() and not bloqueado and apagado_em is null for update;
  if not found then raise exception 'Sua conta não pode indicar agora. Fale com a gente.'; end if;
  select * into g from public.programa;
  if p.versao_termos <> g.versao_termos then raise exception 'As regras mudaram. Recarregue a página, leia e aceite de novo.'; end if;
  if p.canal in ('motoboy','motorista') and p_moeda is distinct from 'BRL' then raise exception 'O programa de motoboys e motoristas vale para negócios no Brasil.'; end if;
  if now() >= g.fim and not p.sem_prazo then raise exception 'O prazo para novas indicações terminou. Fale com a gente.'; end if;
  if p_autorizou is not true then raise exception 'Confirme que o dono autorizou.'; end if;
  if p_moeda is null or p_moeda not in ('EUR','BRL') then raise exception 'Escolha onde fica o negócio.'; end if;
  if not coalesce(public.texto_ok(btrim(p_negocio),2,120), false) or not coalesce(public.texto_ok(btrim(p_cidade),2,120), false) then raise exception 'Escreva o nome e a cidade do negócio, sem símbolos especiais.'; end if;
  if not coalesce(public.texto_ok(btrim(p_contato),3,160), false) or public.chave(p_contato) is null then raise exception 'Escreva um contato só: o WhatsApp com DDD ou o e-mail do dono.'; end if;
  if p_moeda = 'BRL' and p_contato !~ '@' and char_length(public.chave(p_contato)) < 10 then raise exception 'Escreva o telefone com DDD.'; end if;
  if (select count(*) from public.indicacoes where pessoa = p.id and criada_em > now() - interval '24 hours') >= 20
  then raise exception 'Você chegou a 20 indicações em 24 horas. Tente de novo mais tarde.'; end if;
  insert into public.indicacoes (pessoa, negocio, cidade, contato, moeda, dono_autorizou) values (p.id, btrim(p_negocio), btrim(p_cidade), btrim(p_contato), p_moeda, true) returning id into n;
  return n;
end $$;

-- Saldo: comissões liberadas que ainda não entraram em saque nenhum.
create function public.meu_resumo() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'indicacoes', (select count(*) from public.indicacoes where pessoa = public.eu()),
    'andamento', (select count(*) from public.indicacoes where pessoa = public.eu() and situacao not in ('liberada','nao fechou')),
    'moedas', (select jsonb_agg(jsonb_build_object('moeda', m,
      'saldo', (select coalesce(sum(comissao),0) from public.indicacoes where pessoa = public.eu() and moeda = m and situacao = 'liberada' and saque_id is null),
      'a_caminho', (select coalesce(sum(valor),0) from public.saques where pessoa = public.eu() and moeda = m and situacao = 'pedido'),
      'recebido', (select coalesce(sum(valor),0) from public.saques where pessoa = public.eu() and moeda = m and situacao = 'pago'),
      'usada', exists (select 1 from public.indicacoes where pessoa = public.eu() and moeda = m)) order by m desc) from unnest(array['EUR','BRL']) m)) $$;

-- Saque: 2 etapas digitadas nos últimos 15 minutos, com todo aplicativo confirmado há pelo menos 24 horas (N1).
-- Sem a hora da confirmação anotada, não saca.
-- A espera dá tempo de a pessoa ver o aviso se alguém entrar no e-mail dela e ligar outro aparelho.
create function public.pedir_saque(p_moeda text) returns numeric language plpgsql security definer set search_path = '' as $$
declare v_eu uuid := public.eu(); s numeric; n bigint;
begin
  perform 1 from public.perfis where id = v_eu and not bloqueado and apagado_em is null for update;
  if not found then raise exception 'Sua conta não pode sacar agora. Fale com a gente.'; end if;
  if not public.tem_fator() then raise exception 'Ligue as 2 etapas em Meus dados para poder sacar.'; end if;
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' or not coalesce(public.segunda_etapa_em() > now() - interval '15 minutes', false)
  then raise exception 'Confirme de novo o código do seu aplicativo autenticador.'; end if;
  if exists (select 1 from auth.mfa_factors f left join public.fatores c on c.id = f.id and c.pessoa = f.user_id
    where f.user_id = v_eu and f.status = 'verified' and coalesce(c.confirmado_em > now() - interval '24 hours', true))
  then raise exception 'Você ligou as 2 etapas há pouco. Por segurança, o saque abre 24 horas depois.'; end if;
  if exists (select 1 from public.saques where pessoa = v_eu and moeda = p_moeda and situacao = 'pedido')
  then raise exception 'Você já tem um saque em andamento.'; end if;
  select sum(comissao) into s from public.indicacoes where pessoa = v_eu and moeda = p_moeda and situacao = 'liberada' and saque_id is null;
  if coalesce(s,0) <= 0 then raise exception 'Você ainda não tem saldo para sacar.'; end if;
  insert into public.saques (pessoa, moeda, valor) values (v_eu, p_moeda, s) returning id into n;
  update public.indicacoes set saque_id = n where pessoa = v_eu and moeda = p_moeda and situacao = 'liberada' and saque_id is null;
  return s;
end $$;

-- ===== O que a equipe faz =====

-- Confere a permissão, trava a pessoa e depois a indicação, sempre nesta ordem. Ninguém mexe na própria indicação (B3).
create function public.admin_pega(p_id bigint) returns public.indicacoes language plpgsql security definer set search_path = '' as $$
declare i public.indicacoes;
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  perform 1 from public.perfis where id = (select pessoa from public.indicacoes where id = p_id) for update;
  select * into i from public.indicacoes where id = p_id for update;
  if not found then raise exception 'Indicação não encontrada.'; end if;
  if exists (select 1 from public.perfis where id = i.pessoa and apagado_em is not null) then raise exception 'Os dados desta pessoa foram apagados. A indicação não anda mais.'; end if;
  if i.pessoa = auth.uid() then raise exception 'Outra pessoa da equipe precisa cuidar da sua indicação.'; end if;
  return i;
end $$;

-- Caminho: recebida, em conversa, fechada, cliente pagou, liberada.
create function public.admin_situacao(p_id bigint, p_situacao text) returns void language plpgsql security definer set search_path = '' as $$
declare i public.indicacoes := public.admin_pega(p_id);
begin
  if not coalesce((i.situacao, p_situacao) in (('recebida','em conversa'),('em conversa','fechada'),('nao fechou','em conversa'),
    ('recebida','nao fechou'),('em conversa','nao fechou'),('fechada','nao fechou'),('cliente pagou','nao fechou')), false)
  then raise exception 'De "%" não dá para ir direto a "%".', i.situacao, p_situacao; end if;
  update public.indicacoes set situacao = p_situacao, valor_pago = null where id = p_id;
end $$;

-- A equipe confirma em que moeda e quanto o cliente pagou. Vale isto, não o que a pessoa escolheu (A1).
create function public.admin_pagou(p_id bigint, p_moeda text, p_valor numeric) returns void language plpgsql security definer set search_path = '' as $$
declare i public.indicacoes := public.admin_pega(p_id);
begin
  if i.situacao not in ('fechada','cliente pagou') then raise exception 'De "%" não dá para ir direto a "cliente pagou".', i.situacao; end if;
  if p_moeda is null or p_moeda not in ('EUR','BRL') or p_valor is null or p_valor <= 0 then raise exception 'Confirme a moeda e o valor que o cliente pagou.'; end if;
  update public.indicacoes set situacao = 'cliente pagou', moeda = p_moeda, valor_pago = p_valor where id = p_id;
end $$;

-- Quanto cada indicação paga paga de comissão, pela tarifa do dia em que chegou, e quais outras têm o mesmo contato ou nome.
create function public.comissao_de(i public.indicacoes) returns numeric language sql stable security definer set search_path = '' as $$
  select comissao from public.tarifas where moeda = i.moeda and desde <= i.criada_em order by desde desc limit 1 $$;
create function public.admin_conferir(p_ids bigint[]) returns table (id bigint, comissao numeric, valor_pago numeric, repetidas jsonb) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  if cardinality(p_ids) > 100 then raise exception 'Muitas de uma vez.'; end if;
  return query select i.id, public.comissao_de(i), i.valor_pago, (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'negocio', o.negocio, 'situacao', o.situacao, 'criada_em', o.criada_em,
      'motivo', case when public.batem(i.chave, o.chave) then 'contato' when public.parecem(i.chave, o.chave) then 'parecido' else 'nome' end) order by o.id), '[]') from public.indicacoes o
      where o.id <> i.id and (public.batem(i.chave, o.chave) or public.parecem(i.chave, o.chave) or (lower(o.negocio) = lower(i.negocio) and lower(o.cidade) = lower(i.cidade))))
    from public.indicacoes i where i.id = any(p_ids);
end $$;

-- A tela manda o valor que mostrou no botão. Se não for o do banco, não libera.
create function public.admin_liberar(p_id bigint, p_moeda text, p_comissao numeric) returns void language plpgsql security definer set search_path = '' as $$
declare i public.indicacoes; o bigint; c numeric;
begin
  perform pg_advisory_xact_lock(7301); -- uma liberação por vez, para duas repetidas não passarem juntas
  i := public.admin_pega(p_id);
  if i.situacao <> 'cliente pagou' then raise exception 'De "%" não dá para ir direto a "liberada".', i.situacao; end if;
  c := public.comissao_de(i);
  if c is null or p_moeda is distinct from i.moeda or p_comissao is distinct from c then raise exception 'O valor mudou. Recarregue a página e confira.'; end if;
  if c > i.valor_pago then raise exception 'O cliente pagou menos que a comissão. Confira o valor pago.'; end if;
  select x.id into o from public.indicacoes x where x.id <> i.id and public.batem(x.chave, i.chave)
    and (x.situacao = 'liberada' or (x.id < i.id and x.situacao <> 'nao fechou')) order by x.id limit 1;
  if o is not null then raise exception 'Mesmo contato da indicação nº %. Um negócio paga uma comissão só, para quem indicou primeiro.', o; end if;
  update public.indicacoes set situacao = 'liberada', comissao = c, liberada_em = now() where id = p_id;
end $$;
create function public.admin_desfazer(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare i public.indicacoes := public.admin_pega(p_id);
begin
  if i.situacao <> 'liberada' then raise exception 'Essa comissão não está liberada.'; end if;
  if i.saque_id is not null then raise exception 'Essa comissão já entrou no saque nº %.', i.saque_id; end if;
  update public.indicacoes set situacao = 'cliente pagou', comissao = 0, liberada_em = null where id = p_id;
end $$;

create function public.admin_saque(p_id bigint, p_situacao text) returns void language plpgsql security definer set search_path = '' as $$
declare s public.saques; p public.perfis;
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  if p_situacao is null or p_situacao not in ('pago','recusado') then raise exception 'Situação inválida.'; end if;
  select * into p from public.perfis where id = (select pessoa from public.saques where id = p_id) for update;
  select * into s from public.saques where id = p_id and situacao = 'pedido' for update;
  if not found then raise exception 'Esse saque já foi resolvido.'; end if;
  if s.pessoa = auth.uid() then raise exception 'Outra pessoa da equipe precisa cuidar do seu saque.'; end if;
  if p_situacao = 'pago' and p.bloqueado then raise exception 'A conta está bloqueada. Desbloqueie antes de pagar, ou recuse o saque.'; end if;
  update public.saques set situacao = p_situacao, resolvido_em = now(), resolvido_por = auth.uid() where id = p_id;
  if p_situacao = 'recusado' then update public.indicacoes set saque_id = null where saque_id = p_id; end if;
end $$;

create function public.admin_bloquear(p_id uuid, p_sim boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  if p_id = auth.uid() then raise exception 'Você não pode bloquear a própria conta.'; end if;
  update public.perfis set bloqueado = p_sim where id = p_id and apagado_em is null;
  if not found then raise exception 'Conta não encontrada.'; end if;
  insert into public.registro (quem, tabela, acao, depois) values (auth.uid(), 'perfis', case when p_sim then 'BLOQUEAR' else 'DESBLOQUEAR' end, jsonb_build_object('id', p_id));
end $$;

-- Apaga os dados de uma pessoa que pediu. Ficam só valores, datas e números das indicações e saques (B8).
create function public.admin_apagar_pessoa(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  select email into v_email from public.perfis where id = p_id and apagado_em is null for update;
  if not found then raise exception 'Conta não encontrada.'; end if;
  if exists (select 1 from public.administradores where id = p_id) then raise exception 'Essa conta é da equipe. Tire da equipe antes.'; end if;
  if exists (select 1 from public.saques where pessoa = p_id and situacao = 'pedido')
  or exists (select 1 from public.indicacoes where pessoa = p_id and (situacao = 'cliente pagou' or (situacao = 'liberada' and saque_id is null)))
  then raise exception 'Essa pessoa ainda tem dinheiro para receber. Resolva antes de apagar.'; end if;
  update public.indicacoes set situacao = 'nao fechou' where pessoa = p_id and situacao in ('recebida','em conversa','fechada');
  update public.indicacoes set negocio = 'Apagado', cidade = 'Apagado', contato = null where pessoa = p_id;
  update public.perfis set nome = 'Apagado', email = '', pais = null, cidade = null, pagina = null, origem = null, recebe_emails = false, bloqueado = true, apagado_em = now() where id = p_id;
  delete from auth.users where id = p_id;
  delete from auth.audit_log_entries where strpos(payload::text, p_id::text) > 0 or strpos(lower(payload::text), to_json(lower(v_email))::text) > 0;
  insert into public.registro (quem, tabela, acao, depois) values (auth.uid(), 'perfis', 'APAGAR', jsonb_build_object('id', p_id));
end $$;

-- ===== Permissões =====

alter table public.textos enable row level security;
alter table public.fatores enable row level security;
alter table public.programa enable row level security;
alter table public.tarifas enable row level security;
alter table public.perfis enable row level security;
alter table public.aceites enable row level security;
alter table public.administradores enable row level security;
alter table public.indicacoes enable row level security;
alter table public.saques enable row level security;
alter table public.registro enable row level security;
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Só leitura, e só do que é da pessoa ou para a equipe. Toda escrita passa por função.
-- Coluna por coluna: valor pago pelo cliente, chave do contato e quem resolveu o saque não saem por aqui (N5).
grant select on public.tarifas, public.registro to authenticated;
grant select (id, nome, email, canal, pais, cidade, recebe_emails, origem, sem_prazo, bloqueado, apagado_em, criado_em) on public.perfis to authenticated;
grant select (id, pessoa, negocio, cidade, contato, moeda, situacao, comissao, liberada_em, saque_id, criada_em) on public.indicacoes to authenticated;
grant select (id, pessoa, moeda, valor, situacao, pedido_em, resolvido_em) on public.saques to authenticated;
create policy ver on public.tarifas for select to authenticated using ((select public.eu()) is not null);
create policy ver on public.perfis for select to authenticated using (id = (select public.eu()) or (select public.sou_admin()));
create policy ver on public.indicacoes for select to authenticated using (pessoa = (select public.eu()) or (select public.sou_admin()));
create policy ver on public.saques for select to authenticated using (pessoa = (select public.eu()) or (select public.sou_admin()));
create policy ver on public.registro for select to authenticated using ((select public.sou_admin()));
grant execute on function public.eu(), public.sou_admin(), public.minha_situacao(), public.meu_resumo(), public.pedir_saque(text),
  public.criar_perfil(text,text,text,text,text,boolean,text,text,text), public.aceitar_termos(text), public.receber_emails(boolean,text),
  public.indicar(text,text,text,text,boolean), public.admin_situacao(bigint,text), public.admin_pagou(bigint,text,numeric), public.admin_liberar(bigint,text,numeric),
  public.admin_desfazer(bigint), public.admin_conferir(bigint[]), public.admin_saque(bigint,text), public.admin_bloquear(uuid,boolean), public.admin_apagar_pessoa(uuid) to authenticated;
commit;
-- Equipe: ver o passo a passo em SEGURANCA.md. A pessoa entra, liga as 2 etapas e só depois é incluída.
