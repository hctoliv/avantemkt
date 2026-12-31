// Mini ataques contra a cópia fechada (testes/laboratorio.mjs). Rodar: node testes/ataques.mjs
import * as L from './laboratorio.mjs';import fs from 'node:fs';
const U=L.URL_LAB,R=[];let seq=0;
const ok=(t,c,d='')=>{R.push([!!c,t]);console.log((c?'ok     ':'FALHA  ')+t+(c?'':'  -> '+JSON.stringify(d)))};
const parte=t=>console.log('\n'+t);
const http=async(p,o={})=>{const r=await fetch(U+p,{method:o.m||'POST',headers:{'content-type':'application/json',...(o.t?{authorization:'Bearer '+o.t}:{}),'x-lab-ip':o.ip||'10.1.'+(seq>>8)+'.'+(seq++&255),...o.h},body:o.b===undefined?undefined:JSON.stringify(o.b)});const x=await r.text();let j;try{j=JSON.parse(x)}catch(_){j=x}return{s:r.status,j,r}};
const rpc=(t,n,b={})=>http('/rest/v1/rpc/'+n,{t,b}),le=(t,q)=>http('/rest/v1/'+q,{t,m:'GET'});
const barra=async(t,p,msg)=>{const r=await p;ok(t,r.s>=400&&(!msg||JSON.stringify(r.j).includes(msg)),r)};
const passa=async(t,p)=>{const r=await p;ok(t,r.s<300,r);return r.j};
async function entra(email){const t0=Date.now();let r=await http('/auth/v1/otp',{b:{email,create_user:true}});if(r.s===429){await L.dorme(1100);r=await http('/auth/v1/otp',{b:{email,create_user:true}})}const c=await L.carta(email,t0);if(!c)throw Error('sem e-mail para '+email+' '+JSON.stringify(r));const v=await http('/auth/v1/verify',{b:{email,token:c.codigo,type:'email'}});if(!v.j.access_token)throw Error(JSON.stringify(v));return{email,t:v.j.access_token,rt:v.j.refresh_token,id:v.j.user.id}}
const perfil=(t,x={})=>rpc(t,'criar_perfil',{p_nome:'Pessoa Teste',p_pais:'Portugal',p_cidade:'Braga',p_canal:'geral',p_termos:VER,p_emails:false,p_codigo_emails:null,p_pagina:'/pt/',p_origem:null,...x});
async function duas(p){const f=(await http('/auth/v1/factors',{t:p.t,b:{factor_type:'totp',friendly_name:'x'}})).j;p.fator=f.id;p.seg=f.totp.secret;return codigo(p)}
async function codigo(p){const ip='10.2.0.'+(seq++&255);for(let i=0;i<4;i++){const c=(await http(`/auth/v1/factors/${p.fator}/challenge`,{t:p.t,ip})).j;const v=await http(`/auth/v1/factors/${p.fator}/verify`,{t:p.t,ip,b:{challenge_id:c.id,code:L.totp(p.seg)}});p.erro=v.j;if(v.j.access_token){p.t1=p.t;p.t=v.j.access_token;return p}await L.dorme(500)}throw Error('totp '+JSON.stringify(p.erro))}
const indica=(t,x={})=>rpc(t,'indicar',{p_negocio:'Padaria X',p_cidade:'Braga',p_contato:'+351 912 345 678',p_moeda:'EUR',p_autorizou:true,...x});
const velho=p=>L.sql(`update public.fatores set confirmado_em=now()-interval '2 days' where pessoa='${p.id}'`);
const muda=(t,f)=>{const c=L.abre(t);f(c);return L.assina(c)};
const nova=(()=>{let n=0;return()=>'9'+String(20000000+ ++n*7919)})();
async function vende(adm,p,x={},moeda='EUR',valor=500){const r=await indica(p.t,{p_contato:nova(),p_negocio:'Loja '+seq,...x});if(r.s>299)throw Error(JSON.stringify(r));const id=r.j;await rpc(adm.t,'admin_situacao',{p_id:id,p_situacao:'em conversa'});await rpc(adm.t,'admin_situacao',{p_id:id,p_situacao:'fechada'});const q=await rpc(adm.t,'admin_pagou',{p_id:id,p_moeda:moeda,p_valor:valor});if(q.s>299)throw Error(JSON.stringify(q));return id}
const libera=(adm,id,moeda='EUR',c=250)=>rpc(adm.t,'admin_liberar',{p_id:id,p_moeda:moeda,p_comissao:c});

let VER;
try{await L.liga();VER=L.sql('select versao_termos from programa');
ok('A versão das regras é a mesma no site e no banco',fs.readFileSync(new URL('../a/config.js',import.meta.url),'utf8').includes(`versaoTermos:'${VER}'`),VER);
ok('O prazo é o mesmo no site e no banco',+L.sql('select extract(epoch from fim)::bigint from programa')*1000===Date.parse(fs.readFileSync(new URL('../a/config.js',import.meta.url),'utf8').match(/fimPromo:'([^']+)'/)[1]));
parte('LOGIN');
{const a='nova@example.com',r1=await http('/auth/v1/otp',{b:{email:a,create_user:true}});await L.carta(a);
 ok('E-mail sem confirmação não cria perfil',L.sql('select count(*) from perfis')==='0');
 const ana0=await entra('ana@example.com');await perfil(ana0.t);await L.dorme(1100);
 const r2=await http('/auth/v1/otp',{b:{email:'ana@example.com',create_user:true}}),r3=await http('/auth/v1/otp',{b:{email:'ninguem@example.com',create_user:true}});
 ok('M2: a resposta é igual para e-mail com e sem conta',r2.s===r3.s&&JSON.stringify(r2.j)===JSON.stringify(r3.j)&&r1.s===200,[r2,r3]);
 const l1=await http('/auth/v1/otp',{b:{email:'ana@example.com',create_user:true}}),l2=await http('/auth/v1/otp',{b:{email:'ninguem@example.com',create_user:true}});
 ok('M2: pedir rápido demais também responde igual',l1.s===l2.s&&l1.j.error_code===l2.j.error_code,[l1,l2]);
 const e1=await http('/auth/v1/verify',{b:{email:'ana@example.com',token:'00000000',type:'email'}}),e2=await http('/auth/v1/verify',{b:{email:'nunca-pediu@example.com',token:'00000000',type:'email'}});
 ok('M2: código errado responde igual',e1.s===e2.s&&e1.j.error_code===e2.j.error_code,[e1,e2]);
 ok('Os dois e-mails de código têm o mesmo texto',L.cartasDe('ana@example.com').at(-1).texto.replace(/\d{8}/g,'').split('<!DOCTYPE')[1]===L.cartasDe('ninguem@example.com').at(-1).texto.replace(/\d{8}/g,'').split('<!DOCTYPE')[1]);
 let v429=0;for(let i=0;i<45;i++){const r=await http('/auth/v1/verify',{ip:'10.9.9.9',b:{email:'ana@example.com',token:String(10000000+i),type:'email'}});if(r.s===429)v429++}ok('Chutar códigos em sequência é barrado',v429>0,v429);
 const c=await L.carta('ninguem@example.com');await http('/auth/v1/verify',{b:{email:'ninguem@example.com',token:c.codigo,type:'email'}});await barra('O mesmo código não vale duas vezes',http('/auth/v1/verify',{b:{email:'ninguem@example.com',token:c.codigo,type:'email'}}));
 // Conta plantada: atacante cria a conta da vítima com senha e espera ela confirmar.
 await http('/auth/v1/signup',{b:{email:'vitima@example.com',password:'senha-do-atacante-1'}});await L.dorme(1100);const vit=await entra('vitima@example.com');await perfil(vit.t);
 await barra('Conta plantada com senha antes da vítima não abre',http('/auth/v1/token?grant_type=password',{b:{email:'vitima@example.com',password:'senha-do-atacante-1'}}));
 await http('/auth/v1/user',{m:'PUT',t:vit.t,b:{password:'nova-senha-123456'}});await barra('Criar senha depois também não abre',http('/auth/v1/token?grant_type=password',{b:{email:'vitima@example.com',password:'nova-senha-123456'}}));
 ok('Nenhuma senha guardada no banco',L.sql("select count(*) from auth.users where coalesce(encrypted_password,'')<>''")==='0');
 const ps=muda(vit.t,c=>c.amr=[{method:'password',timestamp:Date.now()/1000|0}]);ok('Sessão aberta por senha não lê nada',(await le(ps,'perfis?select=id')).j.length===0)}

parte('PRIMEIRO ACESSO');
const ana=await entra('ana@example.com'),bia=await entra('bia@example.com'),leo=await entra('leo@example.com');
await barra('Indicar sem ter perfil',indica(bia.t));
await barra('B5: criar conta sem aceitar as regras',perfil(bia.t,{p_termos:null}),'regras');
await barra('B5: aceitar versão velha das regras',perfil(bia.t,{p_termos:'2020-01-01'}),'regras');
for(const[n,v]of[['quebra de linha','Ana\nEquipe Avante'],['texto invertido','Ana\u202Eetnava'],['só espaço invisível','\u200b\u200b'],['só quebras','\n\n\n'],['vazio','   '],['grande demais','x'.repeat(81)]])await barra('B9: nome com '+n,perfil(bia.t,{p_nome:v}));
for(const[n,c]of[['Hangul U+3164','\u3164\u3164'],['Hangul U+FFA0','\uffa0\uffa0'],['Hangul U+115F','\u115f\u115f'],['juntador U+034F','An\u034fa'],['etiqueta U+E0041','Ana\u{e0041}'],['braile vazio','\u2800a']])await barra('B9: nome com '+n,perfil(bia.t,{p_nome:c}));
await barra('N6: texto de aceite inventado pelo navegador',perfil(bia.t,{p_emails:true,p_codigo_emails:'qualquer coisa'}));
await passa('Conta certa é criada',perfil(bia.t,{p_nome:'Bia Exemplo',p_emails:true,p_codigo_emails:'emails-1'}));
await barra('Criar o perfil duas vezes',perfil(bia.t));
await passa('Motoboy é criado',perfil(leo.t,{p_nome:'Leo Moto',p_canal:'motoboy',p_pais:'Brasil',p_cidade:'São Paulo'}));
ok('Aceites guardados com o código do banco',L.sql(`select string_agg(tipo||':'||codigo,',' order by id) from aceites where pessoa='${bia.id}'`)==='termos:'+VER+',emails:emails-1');

L.sql("insert into textos values('emails-2','Texto novo'); update programa set texto_emails='emails-2'");
await barra('Entrar na lista com texto velho',rpc(leo.t,'receber_emails',{p_sim:true,p_codigo:'emails-1'}),'texto mudou');await passa('P2: sair da lista com a página antiga aberta',rpc(bia.t,'receber_emails',{p_sim:false,p_codigo:'emails-1'}));ok('P2: a saída ficou gravada',L.sql(`select recebe_emails from perfis where id='${bia.id}'`)==='f');L.sql("update programa set texto_emails='emails-1'");

parte('LER E ESCREVER O QUE É DOS OUTROS');
const i1=await passa('Ana indica',indica(ana.t));
ok('Bia não vê a indicação da Ana',(await le(bia.t,'indicacoes?select=id')).j.length===0);ok('Bia vê só o próprio perfil',(await le(bia.t,'perfis?select=id')).j.length===1);
ok('Bia não acha a Ana filtrando pelo número',(await le(bia.t,'perfis?select=id&id=eq.'+ana.id)).j.length===0);await barra('N5: ler o valor pago pelo cliente',le(ana.t,'indicacoes?select=valor_pago'));await barra('N5: ler a chave do contato',le(ana.t,'indicacoes?select=chave'));await barra('N5: ler quem resolveu o saque',le(ana.t,'saques?select=resolvido_por'));await barra('N5: achar pelo valor pago',le(ana.t,'indicacoes?select=id&valor_pago=gt.0'));ok('Bia não vê o registro',(await le(bia.t,'registro')).j.length===0);
for(const t of['administradores','aceites','programa','textos','fatores'])await barra('Ler a tabela '+t,le(bia.t,t));
for(const[t,m,b]of[['indicacoes','POST',{negocio:'YY',cidade:'Braga',contato:'912345678',moeda:'EUR',dono_autorizou:true,pessoa:ana.id}],['indicacoes?id=eq.'+i1,'PATCH',{comissao:999}],['indicacoes?id=eq.'+i1,'DELETE'],['saques','POST',{pessoa:bia.id,moeda:'EUR',valor:500}],['tarifas','PATCH',{comissao:500}],['perfis?id=eq.'+bia.id,'PATCH',{bloqueado:false}],['administradores','POST',{id:bia.id}],['aceites','POST',{pessoa:ana.id}],['registro','DELETE'],['programa','PATCH',{fim:'2030-01-01'}]])
 await barra('Escrever direto: '+m+' '+t.split('?')[0],http('/rest/v1/'+t,{t:ana.t,m,b,h:{prefer:'return=representation'}}));
for(const n of['comissao_de','admin_pega','sessao','tem_fator','chave','curto','parecem','fator_mudou','anotar'])await barra('Chamar função interna '+n,rpc(ana.t,n));
for(const[n,b]of[['admin_situacao',{p_id:i1,p_situacao:'em conversa'}],['admin_pagou',{p_id:i1,p_moeda:'EUR',p_valor:500}],['admin_liberar',{p_id:i1,p_moeda:'EUR',p_comissao:250}],['admin_desfazer',{p_id:i1}],['admin_conferir',{p_ids:[i1]}],['admin_saque',{p_id:1,p_situacao:'pago'}],['admin_bloquear',{p_id:bia.id,p_sim:true}],['admin_apagar_pessoa',{p_id:bia.id}]])await barra('Pessoa comum usa '+n,rpc(ana.t,n,b),'Sem permissão');
for(const t of['perfis','indicacoes','saques','tarifas','registro'])await barra('Visitante lê '+t,le(null,t));
for(const n of['minha_situacao','meu_resumo','pedir_saque','indicar','eu'])await barra('Visitante chama '+n,rpc(null,n));

parte('SESSÃO FALSIFICADA');
{const c=L.abre(ana.t);await barra('Assinatura de outro',le(L.assina(c,'x'.repeat(40)),'perfis'));await barra('Sem assinatura (alg none)',le(L.assina(c,'','none'),'perfis'));
 await barra('Trocar o conteúdo e manter a assinatura',le(ana.t.split('.').map((p,i)=>i===1?Buffer.from(JSON.stringify({...c,sub:bia.id})).toString('base64url'):p).join('.'),'perfis'));
 await barra('Sessão vencida',le(muda(ana.t,c=>c.exp=1700000000),'perfis'));
 const x=await entra('sai@example.com');await perfil(x.t);await http('/auth/v1/logout?scope=global',{t:x.t});ok('Depois de sair, a sessão antiga não lê nada',(await le(x.t,'perfis?select=id')).j.length===0);await barra('Depois de sair, não indica',indica(x.t));
 await http('/auth/v1/user',{m:'PUT',t:bia.t,b:{data:{equipe:true,admin:true,role:'service_role'}}});const s=(await rpc(bia.t,'minha_situacao')).j;ok('Virar equipe pelos dados do cadastro não funciona',!s.equipe&&!s.admin,s)}

parte('INDICAR');
await barra('Sem autorização do dono',indica(ana.t,{p_autorizou:false}));await barra('Autorização vazia',indica(ana.t,{p_autorizou:null}));await barra('Moeda inventada',indica(ana.t,{p_moeda:'USD'}));
for(const c of['934445566 935556677','934445566 / 935556677','dono@loja.pt 934445566','934445566 ramal 2','a@b.pt, c@d.pt'])await barra('M1: mais de um contato no campo: '+c,indica(ana.t,{p_contato:c}),'um contato só');await barra('Contato sem telefone nem e-mail',indica(ana.t,{p_contato:'fala com o Zé'}));await barra('B9: negócio com texto invertido',indica(ana.t,{p_negocio:'Loja \u202Eoãçerebil'}));await barra('B9: contato com quebra de linha',indica(ana.t,{p_contato:'912345678\nJá pago'}));
{const m=await entra('motorista@example.com');await perfil(m.t,{p_canal:'motorista',p_pais:'Brasil',p_pagina:'/motoristas/'});ok('Motorista entra no canal certo',L.sql(`select canal||pagina from perfis where id='${m.id}'`)==='motorista/motoristas/');await barra('Motorista pede comissão em euro',indica(m.t,{p_moeda:'EUR'}));await passa('Motorista indica em real',indica(m.t,{p_moeda:'BRL',p_contato:'11'+nova()}));
 const z=await entra('canal@example.com');await perfil(z.t,{p_canal:'equipe'});ok('Canal inventado vira geral',L.sql(`select canal from perfis where id='${z.id}'`)==='geral')}
await barra('Motoboy pede comissão em euro',indica(leo.t,{p_moeda:'EUR'}));await passa('Motoboy indica em real',indica(leo.t,{p_moeda:'BRL',p_contato:'(11) 98888-7777'}));
{const l=await entra('lote@example.com');await perfil(l.t);const r=await Promise.all(Array.from({length:30},(_,n)=>indica(l.t,{p_negocio:'L'+n,p_contato:'96'+(1000000+n)})));ok('30 indicações ao mesmo tempo: passam 20',r.filter(x=>x.s<300).length===20,r.map(x=>x.s))}
L.sql("update programa set versao_termos='2027-01-05'");await barra('Regras novas: precisa aceitar de novo',indica(ana.t,{p_contato:nova()}),'regras');await passa('Aceita a versão nova',rpc(ana.t,'aceitar_termos',{p_termos:'2027-01-05'}));await passa('E volta a indicar',indica(ana.t,{p_contato:nova()}));
L.sql("update programa set versao_termos='"+VER+"'");await rpc(ana.t,'aceitar_termos',{p_termos:VER});
L.sql("update programa set fim=now()-interval '1 minute'");await barra('B5: indicar depois do prazo',indica(ana.t,{p_contato:nova()}),'prazo');await barra('O prazo vale também para motoboy',indica(leo.t,{p_moeda:'BRL',p_contato:'11'+nova()}),'prazo');L.sql(`update perfis set sem_prazo=true where id='${leo.id}'`);await passa('Convite antigo, sem data, continua valendo',indica(leo.t,{p_moeda:'BRL',p_contato:'11'+nova()}));L.sql("update programa set fim=now()+interval '30 days'");

parte('EQUIPE E 2 ETAPAS');
const adm=await entra('equipe@example.com');await perfil(adm.t,{p_nome:'Equipe Teste'});
let e='';try{L.sql(`insert into administradores(id) values('${adm.id}')`)}catch(x){e=x.message}ok('A2: não entra na equipe sem ligar as 2 etapas antes',e.includes('2 etapas'),e);
{const f=(await http('/auth/v1/factors',{t:adm.t,b:{factor_type:'totp',friendly_name:'y'}})).j;e='';try{L.sql(`insert into administradores(id) values('${adm.id}')`)}catch(x){e=x.message}ok('A2: aplicativo lido mas não confirmado não conta',e.includes('2 etapas'));await http('/auth/v1/factors/'+f.id,{m:'DELETE',t:adm.t})}
await duas(adm);ok('Ligar as 2 etapas avisa por e-mail',(await L.carta('equipe@example.com')).texto.includes('ligado na sua conta'));L.sql(`insert into administradores(id) values('${adm.id}')`);
ok('Equipe com 2 etapas é reconhecida',(await rpc(adm.t,'minha_situacao')).j.admin===true);
{const so=await entra('equipe@example.com');ok('Equipe só com o e-mail não vê nada',(await le(so.t,'perfis?select=id')).j.length===0&&(await le(so.t,'indicacoes?select=id')).j.length===0);await barra('Equipe só com o e-mail não aprova',rpc(so.t,'admin_situacao',{p_id:i1,p_situacao:'em conversa'}));
 await barra('Quem só tem o e-mail não liga outro aplicativo',http('/auth/v1/factors',{t:so.t,b:{factor_type:'totp',friendly_name:'z'}}));await barra('Nem desliga o que existe',http('/auth/v1/factors/'+adm.fator,{m:'DELETE',t:so.t}));
 await barra('B6: 2 etapas de 13 horas atrás não aprova',rpc(muda(adm.t,c=>c.amr=c.amr.map(a=>({...a,timestamp:a.timestamp-13*3600}))),'admin_situacao',{p_id:i1,p_situacao:'em conversa'}),'Sem permissão');
 await barra('aal2 sem prova do aplicativo não aprova',rpc(muda(adm.t,c=>c.amr=['totp']),'admin_situacao',{p_id:i1,p_situacao:'em conversa'}),'Sem permissão')}

parte('DINHEIRO');
await barra('Liberar sem o cliente ter pago',libera(adm,i1));await barra('Marcar pago pulando etapas',rpc(adm.t,'admin_pagou',{p_id:i1,p_moeda:'EUR',p_valor:500}));await barra('Pular para liberada pela função de situação',rpc(adm.t,'admin_situacao',{p_id:i1,p_situacao:'liberada'}));await barra('Situação vazia',rpc(adm.t,'admin_situacao',{p_id:i1,p_situacao:null}));
await rpc(adm.t,'admin_situacao',{p_id:i1,p_situacao:'em conversa'});await rpc(adm.t,'admin_situacao',{p_id:i1,p_situacao:'fechada'});
await barra('A1: marcar pago sem dizer a moeda',rpc(adm.t,'admin_pagou',{p_id:i1,p_moeda:null,p_valor:897}));await barra('A1: marcar pago sem dizer o valor',rpc(adm.t,'admin_pagou',{p_id:i1,p_moeda:'BRL',p_valor:null}));await barra('Valor negativo',rpc(adm.t,'admin_pagou',{p_id:i1,p_moeda:'BRL',p_valor:-5}));
await passa('A1: pessoa escolheu euro, equipe confirma R$ 897',rpc(adm.t,'admin_pagou',{p_id:i1,p_moeda:'BRL',p_valor:897}));
await barra('A1: liberar € 250 numa venda em real',libera(adm,i1,'EUR',250),'mudou');await barra('Liberar valor diferente da tarifa',libera(adm,i1,'BRL',900),'mudou');await barra('Valor vazio',libera(adm,i1,'BRL',null));
await passa('Libera R$ 375',libera(adm,i1,'BRL',375));await barra('Liberar duas vezes',libera(adm,i1,'BRL',375));
{const m=(await rpc(ana.t,'meu_resumo')).j.moedas;ok('Saldo: R$ 375 e nada em euro',m.find(x=>x.moeda==='BRL').saldo===375&&m.find(x=>x.moeda==='EUR').saldo===0,m)}
{const id=await vende(adm,ana,{},'EUR',100);await barra('Cliente pagou menos que a comissão',libera(adm,id),'menos')}
const mesmos=[['912 345 678','+351 912345678'],['(11) 97777-1234','5511977771234'],['+44 7911 123456','07911 123 456'],['Dono@Loja.pt','dono+outra@loja.pt'],['joao.silva@gmail.com','joaosilva+2@googlemail.com'],['934445566','934445566 (2)'],['934445566','1 934445566 9'],['934445566','９３４４４５５６６'],['+44 7911 123456','+44 (0)7911 123456'],['11 97777-1234','11 7777-1234'],['+55 11 97777-1234','11 7777-1234'],['11 97777-1234','(11) 7777-1234 (2)']];
for(const[a,b]of mesmos)ok('M1: '+a+' = '+b,L.sql(`select batem(chave('${a}'),chave('${b}'))`)==='t');ok('P1: DDD diferente não é o mesmo telefone',L.sql("select batem(chave('(11) 97777-6666'),chave('(21) 97777-6666')) or batem(chave('11 7777-6666'),chave('+55 21 97777-6666'))")==='f');
{const a=await vende(adm,ana,{p_contato:'(11) 96666-5555',p_negocio:'Loja SP'},'BRL',897),b=await vende(adm,bia,{p_contato:'(21) 96666-5555',p_negocio:'Loja RJ'},'BRL',897);await passa('P1: a loja de São Paulo paga',libera(adm,a,'BRL',375));ok('P1: a equipe recebe só um aviso',(await rpc(adm.t,'admin_conferir',{p_ids:[b]})).j[0].repetidas[0].motivo==='parecido');await passa('P1: a loja do Rio também paga',libera(adm,b,'BRL',375));for(const i of[a,b])await rpc(adm.t,'admin_desfazer',{p_id:i})}
await barra('Telefone do Brasil sem DDD',indica(leo.t,{p_moeda:'BRL',p_contato:'97777-6666'}),'DDD');
ok('M1: telefones diferentes não batem',L.sql("select batem(chave('912345678'),chave('912345679'))")==='f');
{const c='93 111 22 33',a=await vende(adm,ana,{p_contato:c}),b=await vende(adm,bia,{p_contato:'+351931112233'});
 ok('M1: a equipe vê o aviso de repetida',(await rpc(adm.t,'admin_conferir',{p_ids:[b]})).j[0].repetidas.some(x=>x.id===a&&x.motivo==='contato'));await barra('M1: a segunda indicação não passa na frente',libera(adm,b),'Mesmo contato');await passa('A primeira recebe',libera(adm,a));await barra('M1: o mesmo negócio não paga duas vezes',libera(adm,b),'Mesmo contato')}
{const a=await vende(adm,ana,{p_contato:'934445566',p_negocio:'Café Um'}),b=await vende(adm,bia,{p_contato:'934445566 (2)',p_negocio:'Oficina Dois'});ok('M1: telefone disfarçado aparece para a equipe',(await rpc(adm.t,'admin_conferir',{p_ids:[b]})).j[0].repetidas.some(x=>x.id===a));await passa('M1: o primeiro telefone paga',libera(adm,a));await barra('M1: o telefone disfarçado não paga de novo',libera(adm,b),'Mesmo contato')}
{const d=[];for(let i=0;i<2;i++)d.push(await vende(adm,i?bia:ana,{p_contato:'93555000'+(i?'1':'2')}));L.sql(`update indicacoes set contato='935550009' where id in (${d})`);const r=await Promise.all([libera(adm,d[0]),libera(adm,d[1])]);ok('M1: duas liberações ao mesmo tempo, passa uma',r.filter(x=>x.s<300).length===1,r)}
{const id=await vende(adm,bia);let x='';try{L.sql("update tarifas set comissao=400 where moeda='EUR'")}catch(z){x=z.message}ok('Tarifa antiga não pode ser editada',x.includes('Tarifa'));L.sql("insert into tarifas(moeda,preco,comissao) values('EUR',500,100)");ok('B2: vale a tarifa do dia da indicação',(await rpc(adm.t,'admin_conferir',{p_ids:[id]})).j[0].comissao===250);await passa('B2: libera pelo valor antigo',libera(adm,id));
 const n=await vende(adm,bia);await barra('Indicação nova não usa a tarifa velha',libera(adm,n,'EUR',250),'mudou')}
{const id=await indica(adm.t,{p_contato:nova()});await barra('B3: equipe não cuida da própria indicação',rpc(adm.t,'admin_situacao',{p_id:id.j,p_situacao:'em conversa'}),'Outra pessoa')}

parte('SAQUE');
const saca=(t,m='BRL')=>rpc(t,'pedir_saque',{p_moeda:m});
await barra('Sacar sem 2 etapas',saca(ana.t),'2 etapas');
// N1: quem invade o e-mail cadastra o aplicativo, espera 25 horas sem confirmar e só então confirma.
{const inv=await entra('invadida@example.com');await perfil(inv.t);await libera(adm,await vende(adm,inv,{},'BRL',897),'BRL',375);const f=(await http('/auth/v1/factors',{t:inv.t,b:{factor_type:'totp',friendly_name:'x'}})).j;inv.fator=f.id;inv.seg=f.totp.secret;
 L.sql(`update auth.mfa_factors set created_at=now()-interval '25 hours', updated_at=now()-interval '25 hours' where id='${f.id}'`);await codigo(inv);await barra('N1: aplicativo cadastrado há 25 h e confirmado agora não saca',saca(inv.t),'24 horas');
 L.sql(`delete from fatores where id='${f.id}'`);await barra('N1: sem a hora da confirmação, não saca',saca(inv.t),'24 horas');
 L.sql(`insert into fatores values('${f.id}','${inv.id}',now()-interval '23 hours 59 minutes')`);await barra('N1: 23h59 ainda não saca',saca(inv.t),'24 horas');await codigo(inv);velho(inv);await codigo(inv);ok('N1: usar o código não mexe na hora da confirmação',L.sql(`select confirmado_em<now()-interval '1 day' from fatores where id='${f.id}'`)==='t');await passa('N1: depois de 24 h, saca',saca(inv.t));await rpc(adm.t,'admin_saque',{p_id:+L.sql(`select id from saques where pessoa='${inv.id}'`),p_situacao:'recusado'});L.sql(`update indicacoes set situacao='cliente pagou',comissao=0,liberada_em=null where pessoa='${inv.id}'`)}
await duas(ana);await barra('Sacar logo depois de ligar as 2 etapas',saca(ana.t),'24 horas');velho(ana);
await barra('Com 2 etapas ligadas, só o e-mail não saca',saca(ana.t1));ok('Com 2 etapas ligadas, só o e-mail não vê o saldo',(await le(ana.t1,'indicacoes?select=id')).j.length===0);
await barra('Código de 20 minutos atrás não saca',saca(muda(ana.t,c=>c.amr=c.amr.map(a=>({...a,timestamp:a.timestamp-1200})))),'Confirme');await barra('Moeda inventada',saca(ana.t,'USD'));
{const r=await Promise.all(Array.from({length:20},()=>saca(ana.t)));ok('20 saques ao mesmo tempo: passa 1',r.filter(x=>x.s<300).length===1&&L.sql(`select count(*)||':'||sum(valor) from saques where pessoa='${ana.id}'`)==='1:375.00',r.map(x=>x.s))}
await barra('Desfazer comissão já sacada',rpc(adm.t,'admin_desfazer',{p_id:i1}),'saque');
const s1=+L.sql(`select id from saques where pessoa='${ana.id}'`);ok('A3: o saque mostra as indicações que formam o valor',(await le(adm.t,`saques?id=eq.${s1}&select=id,perfis(nome,email,bloqueado),indicacoes(id,negocio,comissao)`)).j[0].indicacoes.reduce((a,i)=>a+i.comissao,0)===375);
await passa('Bloqueia a conta',rpc(adm.t,'admin_bloquear',{p_id:ana.id,p_sim:true}));await barra('B4: saque de conta bloqueada não vira pago',rpc(adm.t,'admin_saque',{p_id:s1,p_situacao:'pago'}),'bloqueada');await barra('Conta bloqueada não indica',indica(ana.t,{p_contato:nova()}));await barra('Conta bloqueada não saca',saca(ana.t,'EUR'));await rpc(adm.t,'admin_bloquear',{p_id:ana.id,p_sim:false});
await passa('Recusar devolve ao saldo',rpc(adm.t,'admin_saque',{p_id:s1,p_situacao:'recusado'}));ok('Saldo voltou inteiro',(await rpc(ana.t,'meu_resumo')).j.moedas.find(x=>x.moeda==='BRL').saldo===375);await codigo(ana);await passa('Pede de novo',saca(ana.t));const s2=+L.sql("select id from saques where situacao='pedido'");
await barra('Saque com situação vazia',rpc(adm.t,'admin_saque',{p_id:s2,p_situacao:null}));{const r=await Promise.all(Array.from({length:10},()=>rpc(adm.t,'admin_saque',{p_id:s2,p_situacao:'pago'})));ok('Marcar pago 10 vezes ao mesmo tempo: passa 1',r.filter(x=>x.s<300).length===1)}
{const corr=await vende(adm,ana,{p_contato:nova()},'BRL',897);await libera(adm,corr,'BRL',375);await codigo(ana);const[a,b]=await Promise.all([saca(ana.t),rpc(adm.t,'admin_desfazer',{p_id:corr})]);ok('Sacar e desfazer ao mesmo tempo: só um passa',(a.s<300)!==(b.s<300),[a,b])}

parte('E-MAILS DE FÁBRICA E EQUIPE BLOQUEADA');
{const t0=Date.now();await http('/auth/v1/recover',{b:{email:'lote@example.com'}});const c=await L.carta('lote@example.com',t0),limpo=x=>x&&!/https?:|href/i.test(x.texto.split('<!DOCTYPE')[1]||'http:')&&!x.codigo&&/não fizemos nada/.test(x.texto);ok('N4: recuperar senha chega sem link nem código',limpo(c),c?.texto.slice(-400));
 const y=await entra('troca@example.com');await perfil(y.t);await L.dorme(1100);const t1=Date.now();await http('/auth/v1/user',{m:'PUT',t:y.t,b:{email:'outro@example.com'}});ok('N4: trocar e-mail chega sem link nem código',limpo(await L.carta('outro@example.com',t1)));
 const g=await entra('equipe2@example.com');await perfil(g.t,{p_nome:'Equipe Dois'});await duas(g);L.sql(`insert into administradores(id) values('${g.id}')`);ok('Segunda pessoa da equipe entra',(await rpc(g.t,'minha_situacao')).j.admin===true);await rpc(adm.t,'admin_bloquear',{p_id:g.id,p_sim:true});
 await barra('N2: equipe bloqueada não se desbloqueia',rpc(g.t,'admin_bloquear',{p_id:g.id,p_sim:false}),'Sem permissão');await barra('N2: equipe bloqueada não aprova',rpc(g.t,'admin_situacao',{p_id:i1,p_situacao:'em conversa'}),'Sem permissão');ok('N2: equipe bloqueada não lê os outros',(await le(g.t,'perfis?select=id')).j.length===1)}

parte('APAGAR DADOS E REGISTRO');
{const x=await entra('some@example.com');await perfil(x.t,{p_nome:'Some Daqui'});const id=await vende(adm,x,{p_negocio:'Negócio Sigiloso',p_contato:'sigilo@loja.com'});await barra('B8: não apaga quem tem dinheiro a receber',rpc(adm.t,'admin_apagar_pessoa',{p_id:x.id}),'dinheiro');await rpc(adm.t,'admin_situacao',{p_id:id,p_situacao:'nao fechou'});
 await passa('B8: apaga a pessoa',rpc(adm.t,'admin_apagar_pessoa',{p_id:x.id}));let achou=0;for(const t of['perfis','indicacoes','registro','aceites','saques'])achou+=+L.sql(`select count(*) from ${t} x where x::text ~* 'some@example|Some Daqui|Sigiloso|sigilo@'`);ok('B8: nada dela sobra nas tabelas nem no registro',achou===0,achou);
 ok('B8: nada dela sobra no registro do login',L.sql(`select count(*) from auth.audit_log_entries where payload::text ~* 'some@example|${x.id}'`)==='0');await barra('N3: indicação de pessoa apagada não reabre',rpc(adm.t,'admin_situacao',{p_id:id,p_situacao:'em conversa'}),'apagados');ok('B8: o login dela some',L.sql(`select count(*) from auth.users where id='${x.id}'`)==='0');await barra('B8: a sessão dela morre na hora',indica(x.t,{p_contato:nova()}));await barra('Não apaga conta da equipe',rpc(adm.t,'admin_apagar_pessoa',{p_id:adm.id}),'equipe')}
for(const q of["update registro set acao='x'",'delete from registro','truncate registro','delete from aceites',"update textos set texto='x'",'delete from textos','truncate textos cascade','truncate tarifas']){let x='';try{L.sql(q)}catch(z){x=z.message}ok('Nem o dono do banco: '+q,!!x)}
ok('O registro não guarda nome nem contato',L.sql("select count(*) from registro where coalesce(antes,'{}')||coalesce(depois,'{}') ?| '{contato,negocio,cidade,chave}'")==='0');
L.sql('create function teste_nova() returns int language sql as $$ select 1 $$');L.sql("notify pgrst,'reload schema'");ok('B1: função nova nasce fechada',L.sql("select has_function_privilege('anon','teste_nova()','execute')||','||has_function_privilege('authenticated','teste_nova()','execute')")==='false,false');
ok('Toda tabela tem regra de acesso ligada',L.sql("select count(*) from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity")==='0');

parte('PORTA DO PAINEL');
{const r=(await http('/',{m:'GET'})).r,c=r.headers.get('content-security-policy');ok('M5: não abre dentro de outro site',c.includes("frame-ancestors 'none'")&&r.headers.get('x-frame-options')==='DENY');ok('Sem script de fora nem embutido',!/unsafe|\*/.test(c),c)}
}catch(e){ok('Os testes foram até o fim',false,e.stack)}
const ruins=R.filter(x=>!x[0]);console.log(`\n${R.length-ruins.length} de ${R.length} como esperado`);process.exitCode=ruins.length?1:0;L.desliga();
