-- Plataforma de indicação da Avante MKT. Rodar uma vez, inteiro, num projeto novo do Supabase.
-- Regras: cada pessoa vê só o que é dela. Dinheiro só muda por função de administrador com 2 fatores.
-- Toda mudança em indicação, saque, tarifa e administrador fica num registro que ninguém edita.
-- O saldo é uma anotação. A plataforma não guarda dinheiro, IBAN, chave Pix nem senha.
begin;

create table public.tarifas (
  moeda text primary key check (moeda in ('EUR','BRL')),
  preco numeric(10,2) not null check (preco > 0),
  comissao numeric(10,2) check (comissao > 0 and comissao <= preco)
);
insert into public.tarifas values ('EUR',500,250),('BRL',897,375);

create table public.perfis (
  id uuid primary key references auth.users(id) on delete restrict,
  nome text not null check (char_length(nome) between 1 and 80),
  email text not null,
  canal text not null default 'geral' check (canal in ('geral','motoboy')),
  pais text not null check (char_length(pais) <= 60),
  cidade text not null check (char_length(cidade) <= 80),
  aceite_termos_em timestamptz,
  aceite_emails_em timestamptz,
  aceite_texto text check (char_length(aceite_texto) <= 200), -- o texto exato que a pessoa marcou
  versao_termos text check (char_length(versao_termos) <= 20),
  pagina text check (char_length(pagina) <= 60),
  origem text check (origem ~ '^[a-z0-9-]{1,40}$'),
  saiu_em timestamptz,
  bloqueado boolean not null default false,
  criado_em timestamptz not null default now()
);
create table public.administradores (id uuid primary key references auth.users(id) on delete restrict);

create table public.indicacoes (
  id bigint generated always as identity primary key,
  pessoa uuid not null default auth.uid() references public.perfis(id) on delete restrict,
  negocio text not null check (char_length(trim(negocio)) between 2 and 120),
  cidade text not null check (char_length(trim(cidade)) between 2 and 120),
  contato text not null check (char_length(trim(contato)) between 3 and 160),
  moeda text not null references public.tarifas(moeda),
  dono_autorizou boolean not null check (dono_autorizou),
  situacao text not null default 'recebida' check (situacao in ('recebida','em conversa','fechada','cliente pagou','liberada','nao fechou')),
  comissao numeric(10,2) not null default 0 check (comissao >= 0),
  liberada_em timestamptz,
  criada_em timestamptz not null default now(),
  check ((situacao = 'liberada') = (comissao > 0))
);
create index on public.indicacoes (pessoa, criada_em desc);
create index on public.indicacoes (situacao) where situacao not in ('liberada','nao fechou');

create table public.saques (
  id bigint generated always as identity primary key,
  pessoa uuid not null references public.perfis(id) on delete restrict,
  moeda text not null references public.tarifas(moeda),
  valor numeric(10,2) not null check (valor > 0),
  situacao text not null default 'pedido' check (situacao in ('pedido','pago','recusado')),
  pedido_em timestamptz not null default now(),
  resolvido_em timestamptz
);
create unique index um_saque_aberto on public.saques (pessoa, moeda) where situacao = 'pedido';
create index on public.saques (pessoa, pedido_em desc);

create table public.registro (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  quem uuid,
  tabela text not null,
  acao text not null,
  antes jsonb,
  depois jsonb
);

-- Quem é da equipe. sou_admin() só diz sim com o segundo fator confirmado (aal2).
create function public.sou_equipe() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.administradores where id = auth.uid()) $$;
create function public.sou_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(auth.jwt()->>'aal','') = 'aal2' and exists (select 1 from public.administradores where id = auth.uid()) $$;

create function public.anotar() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.registro (quem, tabela, acao, antes, depois)
  values (auth.uid(), tg_table_name, tg_op,
    case when tg_op <> 'INSERT' then to_jsonb(old) - 'contato' end,
    case when tg_op <> 'DELETE' then to_jsonb(new) - 'contato' end);
  return null;
end $$;
create trigger anotar after insert or update or delete on public.indicacoes for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.saques for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.tarifas for each row execute function public.anotar();
create trigger anotar after insert or update or delete on public.administradores for each row execute function public.anotar();

create function public.registro_fixo() returns trigger language plpgsql set search_path = '' as
$$ begin raise exception 'O registro não pode ser alterado.'; end $$;
create trigger fixo before update or delete on public.registro for each row execute function public.registro_fixo();
create trigger fixo_tudo before truncate on public.registro for each statement execute function public.registro_fixo();

create function public.novo_perfil() returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb);
begin
  insert into public.perfis (id, nome, email, canal, pais, cidade, aceite_termos_em, aceite_emails_em, aceite_texto, versao_termos, pagina, origem) values (
    new.id, coalesce(nullif(left(trim(m->>'nome'),80),''),'Sem nome'), new.email,
    case when m->>'canal' = 'motoboy' then 'motoboy' else 'geral' end,
    left(coalesce(m->>'pais',''),60), left(coalesce(m->>'cidade',''),80),
    case when m->>'termos' = 'sim' then now() end,
    case when m->>'emails' = 'sim' then now() end,
    case when m->>'emails' = 'sim' then left(m->>'emails_texto',200) end,
    left(m->>'versao',20), left(m->>'pagina',60),
    case when m->>'origem' ~ '^[a-z0-9-]{1,40}$' then m->>'origem' end);
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users for each row execute function public.novo_perfil();
create function public.email_mudou() returns trigger language plpgsql security definer set search_path = '' as
$$ begin update public.perfis set email = new.email where id = new.id; return new; end $$;
create trigger ao_mudar_email after update of email on auth.users for each row execute function public.email_mudou();

-- Freio de abuso: no máximo 20 indicações por pessoa em 24 horas, e conta bloqueada não indica.
-- A trava no perfil impede passar do limite com pedidos ao mesmo tempo.
create function public.freio_indicacao() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.perfis where id = new.pessoa and not bloqueado for update;
  if not found then raise exception 'Sua conta não pode indicar agora. Fale com a gente.'; end if;
  if (select count(*) from public.indicacoes where pessoa = new.pessoa and criada_em > now() - interval '24 hours') >= 20
  then raise exception 'Você chegou a 20 indicações em 24 horas. Tente de novo mais tarde.'; end if;
  return new;
end $$;
create trigger freio before insert on public.indicacoes for each row execute function public.freio_indicacao();

create function public.saldo_de(p uuid, m text) returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce((select sum(comissao) from public.indicacoes where pessoa = p and moeda = m and situacao = 'liberada'),0)
       - coalesce((select sum(valor) from public.saques where pessoa = p and moeda = m and situacao in ('pedido','pago')),0) $$;
create function public.meus_saldos() returns table (moeda text, saldo numeric) language sql stable security definer set search_path = '' as
$$ select t.moeda, public.saldo_de(auth.uid(), t.moeda) from public.tarifas t $$;

create function public.pedir_saque(p_moeda text) returns numeric language plpgsql security definer set search_path = '' as $$
declare s numeric;
begin
  perform 1 from public.perfis where id = auth.uid() and not bloqueado for update;
  if not found then raise exception 'Sua conta não pode sacar agora. Fale com a gente.'; end if;
  if exists (select 1 from public.saques where pessoa = auth.uid() and moeda = p_moeda and situacao = 'pedido')
  then raise exception 'Você já tem um saque em andamento.'; end if;
  s := public.saldo_de(auth.uid(), p_moeda);
  if s <= 0 then raise exception 'Você ainda não tem saldo para sacar.'; end if;
  insert into public.saques (pessoa, moeda, valor) values (auth.uid(), p_moeda, s);
  return s;
end $$;

create function public.receber_emails(p_sim boolean) returns void language sql security definer set search_path = '' as $$
  update public.perfis set aceite_emails_em = case when p_sim then now() end, saiu_em = case when p_sim then null else now() end where id = auth.uid() $$;

-- Caminho: recebida, em conversa, fechada, cliente pagou, liberada. Só libera depois de "cliente pagou".
create function public.admin_situacao(p_id bigint, p_situacao text) returns void language plpgsql security definer set search_path = '' as $$
declare i public.indicacoes; c numeric;
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  select * into i from public.indicacoes where id = p_id for update;
  if not found then raise exception 'Indicação não encontrada.'; end if;
  perform 1 from public.perfis where id = i.pessoa for update;
  if not ((i.situacao, p_situacao) in (('recebida','em conversa'),('em conversa','fechada'),('fechada','cliente pagou'),('cliente pagou','liberada'),('liberada','cliente pagou'))
     or (p_situacao = 'nao fechou' and i.situacao in ('recebida','em conversa','fechada','cliente pagou'))
     or (i.situacao = 'nao fechou' and p_situacao = 'em conversa'))
  then raise exception 'De "%" não dá para ir direto a "%".', i.situacao, p_situacao; end if;
  if p_situacao = 'liberada' then
    select comissao into c from public.tarifas where moeda = i.moeda;
    if c is null then raise exception 'Falta definir a comissão em %.', i.moeda; end if;
  end if;
  update public.indicacoes set situacao = p_situacao, comissao = coalesce(c,0),
    liberada_em = case when p_situacao = 'liberada' then now() end where id = p_id;
  if public.saldo_de(i.pessoa, i.moeda) < 0 then raise exception 'Essa comissão já foi sacada.'; end if;
end $$;
create function public.admin_saque(p_id bigint, p_situacao text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  if p_situacao is null or p_situacao not in ('pago','recusado') then raise exception 'Situação inválida.'; end if;
  update public.saques set situacao = p_situacao, resolvido_em = now() where id = p_id and situacao = 'pedido';
  if not found then raise exception 'Esse saque já foi resolvido.'; end if;
end $$;
create function public.admin_bloquear(p_id uuid, p_sim boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'Sem permissão.'; end if;
  update public.perfis set bloqueado = p_sim where id = p_id;
  insert into public.registro (quem, tabela, acao, depois) values (auth.uid(), 'perfis', case when p_sim then 'BLOQUEAR' else 'DESBLOQUEAR' end, jsonb_build_object('id', p_id));
end $$;

alter table public.tarifas enable row level security;
alter table public.perfis enable row level security;
alter table public.administradores enable row level security;
alter table public.indicacoes enable row level security;
alter table public.saques enable row level security;
alter table public.registro enable row level security;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant select on public.tarifas, public.perfis, public.indicacoes, public.saques, public.registro to authenticated;
grant insert (negocio, cidade, contato, moeda, dono_autorizou) on public.indicacoes to authenticated;
create policy ver on public.tarifas for select to authenticated using (true);
create policy ver on public.perfis for select to authenticated using (id = (select auth.uid()) or (select public.sou_admin()));
create policy ver on public.indicacoes for select to authenticated using (pessoa = (select auth.uid()) or (select public.sou_admin()));
create policy criar on public.indicacoes for insert to authenticated with check (pessoa = (select auth.uid()));
create policy ver on public.saques for select to authenticated using (pessoa = (select auth.uid()) or (select public.sou_admin()));
create policy ver on public.registro for select to authenticated using ((select public.sou_admin()));
grant execute on function public.sou_equipe(), public.sou_admin(), public.meus_saldos(), public.pedir_saque(text), public.receber_emails(boolean),
  public.admin_situacao(bigint,text), public.admin_saque(bigint,text), public.admin_bloquear(uuid,boolean) to authenticated;
commit;
-- Depois do primeiro login do Hector, uma vez só: insert into public.administradores select id from auth.users where email = 'E-MAIL DELE';
