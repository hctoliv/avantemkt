-- Testes de ataque. Rodam num Postgres vazio, com um auth de mentira. Nunca rodar no projeto de verdade.
\set QUIET on
\pset tuples_only on
\pset format unaligned
create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('aal',coalesce(nullif(current_setting('t.aal',true),''),'aal1')) $$;
alter default privileges in schema public grant all on tables to anon, authenticated;
grant usage on schema auth, public to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
\ir 001_plataforma.sql
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','a@x','{"nome":"Ana","pais":"Portugal","cidade":"Braga","termos":"sim","emails":"sim","emails_texto":"Aceito","origem":"classificados","pagina":"/pt/"}'),('00000000-0000-0000-0000-00000000000b','b@x','{"nome":"Bia","canal":"motoboy","origem":"<script>","emails_texto":"x"}'),('00000000-0000-0000-0000-00000000000c','h@x','{"nome":"Equipe"}');
insert into administradores values ('00000000-0000-0000-0000-00000000000c');
create table resultado(n int generated always as identity, ok boolean, teste text, obtido text);
create function espera(teste text, esperado text, q text) returns void language plpgsql as $$
declare r text; m text := ''; begin begin if q ~* '^\s*(insert|update|delete)' then execute q; else execute q into r; end if; if coalesce(r,'')='' then r:='PASSOU'; end if; exception when others then r := 'BARRADO'; m := ' ('||sqlerrm||')'; end;
insert into resultado(ok,teste,obtido) values (r=esperado,teste,r||m); end $$;
grant insert on resultado to anon, authenticated; grant execute on function espera(text,text,text) to anon, authenticated;
\set ana 'set t.uid=\'00000000-0000-0000-0000-00000000000a\'; set t.aal=\'aal1\';'
\set bia 'set t.uid=\'00000000-0000-0000-0000-00000000000b\'; set t.aal=\'aal1\';'
\set adm 'set t.uid=\'00000000-0000-0000-0000-00000000000c\'; set t.aal=\'aal2\';'
\o /dev/null
set role authenticated; :ana
select espera('Pessoa indica','PASSOU',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou) values('Padaria X','Braga','912','EUR',true)$$);
select espera('Indicar já com comissão','BARRADO',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou,situacao,comissao) values('YY','Braga','912','EUR',true,'liberada',999)$$);
select espera('Indicar em nome de outra','BARRADO',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou,pessoa) values('YY','Braga','912','EUR',true,'00000000-0000-0000-0000-00000000000b')$$);
select espera('Indicar sem ok do dono','BARRADO',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou) values('YY','Braga','912','EUR',false)$$);
select espera('Moeda inventada','BARRADO',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou) values('YY','Braga','912','USD',true)$$);
select espera('Mudar a própria comissão','BARRADO',$$update indicacoes set comissao=999$$);
select espera('Apagar indicação','BARRADO',$$delete from indicacoes$$);
select espera('Criar saque direto na tabela','BARRADO',$$insert into saques(pessoa,moeda,valor) values(auth.uid(),'EUR',500)$$);
select espera('Saque sem saldo','BARRADO',$$select pedir_saque('EUR')::text$$);
select espera('Virar administrador','BARRADO',$$insert into administradores values(auth.uid())$$);
select espera('Usar função de administrador','BARRADO',$$select admin_situacao(1,'em conversa')::text$$);
select espera('Mudar a tarifa','BARRADO',$$update tarifas set comissao=500$$);
select espera('Ver o saldo de outra','BARRADO',$$select saldo_de('00000000-0000-0000-0000-00000000000b','EUR')::text$$);
select espera('Desbloquear a própria conta','BARRADO',$$select admin_bloquear(auth.uid(),false)::text$$);
select espera('Ler o registro','0',$$select count(*)::text from registro$$);
select espera('Trocar o próprio e-mail no perfil','BARRADO',$$update perfis set email='x'$$);
:bia
select espera('Bia vê indicações da Ana','0',$$select count(*)::text from indicacoes$$);
select espera('Bia vê só o próprio perfil','1',$$select count(*)::text from perfis$$);
select espera('Bia vê quem é administrador','BARRADO',$$select count(*)::text from administradores$$);
select espera('Origem estranha é descartada','PASSOU',$$select coalesce(origem,'') from perfis$$);
select espera('Sem aceite, sem texto de aceite','PASSOU',$$select coalesce(aceite_texto,'') from perfis$$);
:ana
select espera('Origem e aceite gravados','classificados Aceito',$$select origem||' '||aceite_texto from perfis where aceite_emails_em is not null$$);
:adm
set t.aal='aal1';
select espera('Administrador sem 2 fatores mexe','BARRADO',$$select admin_situacao(1,'em conversa')::text$$);
select espera('Administrador sem 2 fatores vê outros','0',$$select count(*)::text from indicacoes$$);
set t.aal='aal2';
select espera('Liberar sem o cliente ter pago','BARRADO',$$select admin_situacao(1,'liberada')::text$$);
select espera('Situação inventada','BARRADO',$$select admin_situacao(1,'qualquer')::text$$);
select espera('Em conversa','PASSOU',$$select admin_situacao(1,'em conversa')::text$$);
select espera('Fechada','PASSOU',$$select admin_situacao(1,'fechada')::text$$);
select espera('Cliente pagou','PASSOU',$$select admin_situacao(1,'cliente pagou')::text$$);
:ana
select espera('Saldo antes do ok','0',$$select trunc(saldo)::text from meus_saldos() where moeda='EUR'$$);
:adm
select espera('Hector libera','PASSOU',$$select admin_situacao(1,'liberada')::text$$);
select espera('Liberar duas vezes','BARRADO',$$select admin_situacao(1,'liberada')::text$$);
:ana
select espera('Saldo em euro','250',$$select trunc(saldo)::text from meus_saldos() where moeda='EUR'$$);
select espera('Saldo em real não mistura','0',$$select trunc(saldo)::text from meus_saldos() where moeda='BRL'$$);
select espera('Sacar em moeda errada','BARRADO',$$select pedir_saque('BRL')::text$$);
select espera('Saque','250',$$select trunc(pedir_saque('EUR'))::text$$);
select espera('Segundo saque','BARRADO',$$select pedir_saque('EUR')::text$$);
:adm
select espera('Desfazer comissão já sacada','BARRADO',$$select admin_situacao(1,'cliente pagou')::text$$);
select espera('Marcar saque pago','PASSOU',$$select admin_saque(1,'pago')::text$$);
select espera('Pagar duas vezes','BARRADO',$$select admin_saque(1,'pago')::text$$);
select espera('Saque com situação vazia','BARRADO',$$select admin_saque(1,null)::text$$);
select espera('Apagar o registro','BARRADO',$$delete from registro$$);
select espera('Bloquear a Bia','PASSOU',$$select admin_bloquear('00000000-0000-0000-0000-00000000000b',true)::text$$);
:bia
select espera('Conta bloqueada indica','BARRADO',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou) values('YY','SP','912','BRL',true)$$);
:ana
select espera('19 indicações seguidas','PASSOU',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou) select 'N'||g,'Braga','912','BRL',true from generate_series(1,19) g$$);
select espera('21ª indicação no dia','BARRADO',$$insert into indicacoes(negocio,cidade,contato,moeda,dono_autorizou) values('YY','SP','912','BRL',true)$$);
set role anon; set t.uid='';
select espera('Visitante lê perfis','BARRADO',$$select count(*)::text from perfis$$);
select espera('Visitante saca','BARRADO',$$select pedir_saque('EUR')::text$$);
select espera('Visitante vê saldos','BARRADO',$$select count(*)::text from meus_saldos()$$);
reset role;
select espera('Dono do banco muda o registro','BARRADO',$$update registro set acao='x'$$);
select espera('Registro guarda contato do dono do negócio','0',$$select count(*)::text from registro where depois ? 'contato'$$);
\o
select case when ok then 'ok   ' else 'FALHA ' end||teste||' -> '||obtido from resultado order by n;
select count(*) filter (where ok)||' de '||count(*)||' como esperado' from resultado;
