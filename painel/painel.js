(()=>{'use strict';
const A=window.PAINEL,tela=document.getElementById('tela');
// Todo texto que vem de fora entra por textContent. Nunca innerHTML.
const h=(t,p={},...f)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(p)){if(v==null||v===false)continue;if(k==='c')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}e.append(...f.flat(9).filter(x=>x!=null&&x!==false));return e};
const din=(v,m)=>(m==='BRL'?'R$':'€')+'\u00a0'+Number(v).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const dia=d=>new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'});
const junta=(...x)=>x.filter(Boolean).join(' · ');
const FASES=['recebida','em conversa','fechada','cliente pagou','liberada'],TX={'recebida':'Recebida','em conversa':'Em conversa','fechada':'Fechou, falta pagar','cliente pagou':'Pago, em conferência','liberada':'Comissão liberada','nao fechou':'Não fechou'};
const CI='id,pessoa,negocio,cidade,contato,moeda,situacao,comissao,saque_id,criada_em',CS='id,pessoa,moeda,valor,situacao,pedido_em',CP='id,nome,email,canal,pais,cidade,recebe_emails,origem,bloqueado,apagado_em,criado_em';
const POR=50;let sb,aba='inicio',aviso=null,vez=0;

const porta=(t,l,...c)=>tela.replaceChildren(h('main',{c:'porta'},h('div',{},h('a',{href:A.site},h('img',{src:'logo-escuro.svg',alt:'Avante MKT',width:152,height:30})),h('h1',{},t),h('p',{c:'l'},l),...c)));
if(window.top!==window.self||location.origin!==A.casa&&A.url)return porta('Endereço errado','A conta só abre em '+A.casa.replace('https://','')+'.',h('a',{c:'bt',href:A.casa,target:'_top'},'Abrir o painel'));
if(!A.url||!A.chave)return porta('Em breve','O acesso à conta abre depois da revisão de segurança.',h('a',{c:'bt',href:A.site},'Voltar ao site'));

// Dados que a página pública manda depois do #. Eles não passam pelo servidor e saem do endereço na hora.
const vem=new URLSearchParams(location.hash.slice(1));if(location.hash)history.replaceState(null,'',location.pathname);

sb=window.supabase.createClient(A.url,A.chave,{auth:{detectSessionInUrl:false,autoRefreshToken:true,persistSession:true}});
const certo=r=>{if(r.error)throw Error(r.error.code==='P0001'?r.error.message:'Não deu certo agora. Tente de novo.');return r.data};
const f=(n,a)=>sb.rpc(n,a).then(certo);
const pagina=async(t,campos,filtro,de,velhas)=>{const r=await filtro(sb.from(t).select(campos,{count:'exact'})).order('id',{ascending:!!velhas}).range(de,de+POR-1);return{itens:certo(r),total:r.count}};

const campo=(r,id,p={})=>h('label',{for:id},r,h(p.op?'select':'input',{id,name:id,required:true,...p,op:null},(p.op||[]).map(([v,x])=>h('option',{value:v,selected:p.value===v},x))));
// Formulário com um lugar para erro e o botão travado enquanto envia.
function forma(corpo,botao,envia){const er=h('p',{c:'erro',role:'alert'}),bt=h('button',{c:'bt'},botao);
 return h('form',{novalidate:true,onsubmit:async e=>{e.preventDefault();er.textContent='';bt.disabled=true;try{await envia(e.target.elements)}catch(z){er.textContent=z.message;if(z.campo)z.campo.focus()}finally{bt.disabled=false}}},corpo,er,bt)}
const falta=(campo,m)=>{throw Object.assign(Error(m),{campo})};

// ===== Entrar =====
function entrar(){let robo;const cx=h('div',{id:'robo'});
 porta('Entrar','Você recebe um código no e-mail. É a mesma tela para criar a conta e para voltar.',forma([campo('Seu e-mail','email',{type:'email',autocomplete:'email',maxlength:120,value:vem.get('email')||''}),cx],'Receber código',async x=>{
  const email=x.email.value.trim();if(!email||!x.email.checkValidity())falta(x.email,'Escreva um e-mail válido.');
  const captchaToken=A.turnstile?window.turnstile?.getResponse(robo):undefined;if(A.turnstile&&!captchaToken)falta(null,'Confirme que você não é um robô.');
  const{error:e}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:true,captchaToken}});if(A.turnstile)window.turnstile.reset(robo);
  // A resposta é a mesma com ou sem conta, e também quando a pessoa pede rápido demais (M2).
  if(e?.code==='captcha_failed')falta(null,'A verificação contra robôs não passou. Tente de novo.');
  if(e&&!e.status)falta(null,'Sem conexão. Tente de novo.');
  codigo(email)}));
 if(A.turnstile){const pinta=()=>{robo=window.turnstile.render(cx,{sitekey:A.turnstile,language:'pt-br'})};if(window.turnstile)pinta();else document.head.append(h('script',{src:'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',onload:pinta}))}}
function codigo(email){porta('Veja seu e-mail','Se o endereço '+email+' estiver certo, o código chega em instantes. Olhe também o spam.',forma([campo('Código do e-mail','codigo',{inputmode:'numeric',autocomplete:'one-time-code',maxlength:10})],'Entrar',async x=>{
  const{error}=await sb.auth.verifyOtp({email,token:x.codigo.value.replace(/\D/g,''),type:'email'});if(error)falta(x.codigo,error.status===429?'Muitas tentativas. Espere alguns minutos.':'Código errado ou vencido.');mostra()}),
  h('button',{c:'volta',onclick:entrar},'Não chegou? Pedir outro em 1 minuto'))}

// ===== 2 etapas =====
const fator=async()=>(await sb.auth.mfa.listFactors()).data?.totp?.[0];
const confere=async(id,x)=>{const{error}=await sb.auth.mfa.challengeAndVerify({factorId:id,code:x.numeros.value.replace(/\D/g,'')});if(error)falta(x.numeros,error.status===429?'Muitas tentativas. Espere alguns minutos.':'Código errado ou vencido. Tente o próximo.')};
const seis=()=>campo('Código de 6 números','numeros',{inputmode:'numeric',autocomplete:'one-time-code',maxlength:7});
async function pedeCodigo(depois,sai){const v=await fator();if(!v)return sair();
 porta('Segunda etapa','Digite os 6 números do seu aplicativo autenticador.',forma([seis()],'Confirmar',async x=>{await confere(v.id,x);await depois()}),h('button',{c:'volta',onclick:sai||sair},sai?'Voltar':'Sair'))}
async function liga(){const m=sb.auth.mfa;for(const v of((await m.listFactors()).data?.all||[]).filter(v=>v.status!=='verified'))await m.unenroll({factorId:v.id});
 const{data,error}=await m.enroll({factorType:'totp',friendlyName:'Celular',issuer:'Avante MKT'});if(error){aviso=['Não deu certo agora. Tente de novo.',0];return mostra()}
 porta('Ligar as 2 etapas','Abra um aplicativo autenticador no celular, como Google Authenticator, e leia o código.',forma([h('img',{c:'qr',src:data.totp.qr_code,alt:'Código QR para o aplicativo autenticador'}),h('p',{c:'mu'},'Está no próprio celular? Copie esta chave no aplicativo:'),h('p',{c:'seg'},data.totp.secret),seis()],'Ligar',async x=>{await confere(data.id,x);aviso=['2 etapas ligadas. Por segurança, o saque abre daqui a 24 horas.',1];aba='inicio';mostra()}),h('button',{c:'volta',onclick:()=>mostra()},'Voltar'))}
const sair=async()=>{await sb.auth.signOut({scope:'local'});aba='inicio';mostra()};

// ===== Primeiro acesso =====
const regras=()=>h('span',{},'Li e aceito as ',h('a',{href:A.site+'/termos.html',target:'_blank',rel:'noopener'},'regras do programa'),' e a ',h('a',{href:A.site+'/privacidade.html',target:'_blank',rel:'noopener'},'política de privacidade'),'.');
const marca=(id,t)=>h('label',{c:'ok'},h('input',{type:'checkbox',id,name:id}),t);
function primeiro(s){porta('Falta pouco','Seu e-mail está confirmado. Complete a conta para começar.',forma([campo('Seu nome','nome',{autocomplete:'name',maxlength:80,value:vem.get('nome')||''}),h('div',{c:'lin'},campo('País','pais',{maxlength:60,autocomplete:'country-name',value:vem.get('pais')||''}),campo('Cidade','cidade',{maxlength:80,value:vem.get('cidade')||''})),marca('termos',regras()),marca('emails',h('span',{},s.texto_emails+' É opcional.'))],'Criar conta',async x=>{
  for(const[k,m]of[['nome','Escreva seu nome.'],['pais','Escreva o país.'],['cidade','Escreva a cidade.']])if(!x[k].value.trim())falta(x[k],m);if(!x.termos.checked)falta(x.termos,'Aceite as regras para participar.');
  await f('criar_perfil',{p_nome:x.nome.value,p_pais:x.pais.value,p_cidade:x.cidade.value,p_canal:vem.get('canal'),p_termos:s.versao_termos,p_emails:x.emails.checked,p_codigo_emails:s.codigo_emails,p_pagina:vem.get('pagina'),p_origem:vem.get('origem')});mostra()}),h('button',{c:'volta',onclick:sair},'Sair'))}
function denovo(s){porta('As regras mudaram','Leia e aceite de novo para continuar.',forma([marca('termos',regras())],'Continuar',async x=>{if(!x.termos.checked)falta(x.termos,'Aceite as regras para continuar.');await f('aceitar_termos',{p_termos:s.versao_termos});mostra()}),h('button',{c:'volta',onclick:sair},'Sair'))}

// ===== Peças =====
const faz=async(fn,msg)=>{try{await fn();aviso=[msg,1]}catch(e){aviso=[e.message,0]}await mostra()};
// Janela de confirmação. "le" devolve os dados do formulário ou reclama do que falta.
function pergunta(titulo,corpo,botao,le=()=>true){return new Promise(ok=>{let r=null;const d=h('dialog',{onclose:()=>{d.remove();ok(r)}},forma([h('h2',{},titulo),corpo],botao,async x=>{r=le(x);d.close()}));
 d.querySelector('.bt').before(h('button',{c:'volta',type:'button',onclick:()=>d.close()},'Cancelar'));document.body.append(d);d.showModal()})}
const vazio=t=>h('p',{c:'vz'},t);
// Lista em páginas: nada fica escondido depois do 50º item (M4).
async function lista(t,campos,filtro,vira,nada,velhas,junto=async()=>null){const cx=h('div',{}),mais=h('button',{c:'bt m',hidden:true,onclick:()=>traz()},'Mostrar mais');let n=0;
 const traz=async()=>{mais.disabled=true;const{itens,total}=await pagina(t,campos,filtro,n,velhas),j=await junto(itens);n+=itens.length;cx.append(...itens.map(i=>vira(i,j)));if(!n)cx.append(vazio(nada));mais.hidden=!itens.length||n>=total;mais.disabled=false;mais.textContent='Mostrar mais ('+(total-n)+')'};await traz();return[cx,mais]}
const trilho=i=>{const k=FASES.indexOf(i.situacao),fim=i.situacao==='liberada',nao=i.situacao==='nao fechou';return h('div',{},h('span',{c:'fase'+(fim?' sim':nao?' nao':'')},fim?'+ '+din(i.comissao,i.moeda):TX[i.situacao]),!nao&&h('div',{c:'trilho'+(fim?' fim':''),'aria-hidden':'true'},FASES.map((_,n)=>h('i',{c:n<=k?'on':null}))))};
const minha=i=>h('div',{c:'it'},h('div',{},h('b',{},i.negocio),h('small',{},junta(i.cidade,dia(i.criada_em)))),trilho(i));
const ST={pedido:'Pedido, a caminho',pago:'Pago',recusado:'Recusado, voltou ao saldo'};
const meuSaque=s=>h('div',{c:'it'},h('div',{},h('b',{},din(s.valor,s.moeda)),h('small',{},junta('Saque nº '+s.id,dia(s.pedido_em)))),h('span',{c:'fase'+(s.situacao==='pago'?' sim':'')},ST[s.situacao]));

// ===== Equipe =====
const QUEM='perfis(nome,email,bloqueado,canal)',eq=(k,v)=>q=>q.eq(k,v);
const confereJunto=async itens=>itens.length?Object.fromEntries((await f('admin_conferir',{p_ids:itens.map(i=>i.id)})).map(c=>[c.id,c])):{};
const LUGAR={EUR:'euro',BRL:'real'};
function daEquipe(i,C){const c=C[i.id]||{},rep=c.repetidas||[],p=i.perfis||{};
 const linhas=[junta('Indicação nº '+i.id,dia(i.criada_em),i.cidade),'Contato: '+(i.contato||'apagado'),'Indicado por '+junta(p.nome,p.email,p.canal==='motoboy'&&'motoboy'),'A pessoa escolheu: negócio pago em '+LUGAR[i.moeda]];
 if(c.valor_pago)linhas[3]='O cliente pagou '+din(c.valor_pago,i.moeda)+'. Comissão: '+din(c.comissao,i.moeda);
 const sit=(s,msg)=>()=>faz(()=>f('admin_situacao',{p_id:i.id,p_situacao:s}),msg);
 const pagou=async()=>{const r=await pergunta('Quanto o cliente pagou?',[h('p',{c:'mu'},'Confira no comprovante. É este valor que conta, não o que a pessoa escolheu.'),campo('Moeda do pagamento','moeda',{op:[['','Escolha'],['EUR','Euro (€)'],['BRL','Real (R$)']]}),campo('Valor pago','valor',{inputmode:'decimal',maxlength:12})],'Confirmar pagamento',x=>{
   if(!x.moeda.value)falta(x.moeda,'Escolha a moeda.');const t=x.valor.value.replace(/[^\d.,]/g,''),v=Number(/,/.test(t)?t.replace(/\./g,'').replace(',','.'):t.replace(/\.(?=\d{3}(\D|$))/g,''));if(!(v>0))falta(x.valor,'Escreva o valor pago.');return{p_moeda:x.moeda.value,p_valor:v}});if(r)faz(()=>f('admin_pagou',{p_id:i.id,...r}),'Pagamento anotado. Agora confira e libere a comissão.')};
 const libera=async()=>{if(await pergunta('Liberar '+din(c.comissao,i.moeda)+'?',h('ul',{c:'det'},h('li',{},'Para: '+junta(p.nome,p.email)),h('li',{},'Negócio: '+i.negocio),h('li',{},'O cliente pagou '+din(c.valor_pago,i.moeda))),'Liberar '+din(c.comissao,i.moeda)))faz(()=>f('admin_liberar',{p_id:i.id,p_moeda:i.moeda,p_comissao:c.comissao}),'Comissão liberada no saldo da pessoa.')};
 const nao=async()=>{if(await pergunta('Marcar como não fechou?',h('p',{},i.negocio+' sai das pendências. Dá para reabrir depois.'),'Não fechou'))sit('nao fechou','Marcada como não fechou.')()};
 const desfaz=async()=>{if(await pergunta('Desfazer a comissão?',h('p',{},din(i.comissao,i.moeda)+' sai do saldo de '+p.nome+'.'),'Desfazer'))faz(()=>f('admin_desfazer',{p_id:i.id}),'Comissão desfeita.')};
 const B={'recebida':[['Em conversa',sit('em conversa','Atualizado.')]],'em conversa':[['Fechou',sit('fechada','Atualizado.')]],'fechada':[['Cliente pagou',pagou]],'cliente pagou':[['Liberar '+din(c.comissao||0,i.moeda),libera,'sim'],['Corrigir pagamento',pagou]],'liberada':i.saque_id?[]:[['Desfazer',desfaz]],'nao fechou':[['Reabrir',sit('em conversa','Reaberta.')]]}[i.situacao];
 return h('div',{c:'it'},h('div',{},h('b',{},i.negocio),h('ul',{c:'det'},linhas.map(l=>h('li',{},l))),p.bloqueado&&h('p',{c:'alerta'},'A conta de quem indicou está bloqueada.'),
  rep.map(r=>h('p',{c:'alerta'},({contato:'Mesmo contato da',parecido:'Telefone parecido, com outro DDD ou código, na',nome:'Mesmo nome e cidade da'}[r.motivo])+' indicação nº '+r.id+' ('+junta(r.negocio,TX[r.situacao],dia(r.criada_em))+').')),h('div',{c:'fase'},TX[i.situacao])),
  h('div',{c:'ac'},B.map(([t,fn,k])=>h('button',{c:k,onclick:fn},t)),!['liberada','nao fechou'].includes(i.situacao)&&h('button',{onclick:nao},'Não fechou')))}
function saqueEquipe(s){const p=s.perfis||{},I=s.indicacoes||[];
 const corpo=()=>[h('ul',{c:'det'},h('li',{},'Saque nº '+s.id+', pedido em '+dia(s.pedido_em)),h('li',{},'Nome: '+p.nome),h('li',{},'E-mail: '+p.email),I.map(i=>h('li',{},'Indicação nº '+i.id+', '+junta(i.negocio,i.cidade)+': '+din(i.comissao,s.moeda)))),p.bloqueado&&h('p',{c:'alerta'},'Conta bloqueada. Não dá para marcar como pago enquanto ela estiver assim.')];
 const pago=async()=>{if(await pergunta('Você já transferiu '+din(s.valor,s.moeda)+'?',[h('p',{},'Confirme só depois de fazer a transferência para esta pessoa. Não dá para desfazer.'),corpo()],'Sim, já transferi'))faz(()=>f('admin_saque',{p_id:s.id,p_situacao:'pago'}),'Saque nº '+s.id+' marcado como pago.')};
 const recusa=async()=>{if(await pergunta('Recusar o saque nº '+s.id+'?',h('p',{},din(s.valor,s.moeda)+' volta ao saldo de '+p.nome+'.'),'Recusar'))faz(()=>f('admin_saque',{p_id:s.id,p_situacao:'recusado'}),'Saque recusado. O valor voltou ao saldo.')};
 return h('div',{c:'it'},h('div',{},h('b',{},din(s.valor,s.moeda)+' para '+p.nome),corpo()),h('div',{c:'ac'},h('button',{c:'sim',disabled:p.bloqueado,onclick:pago},'Já transferi'),h('button',{onclick:recusa},'Recusar')))}
function pessoa(p,eu){const apaga=async()=>{if(await pergunta('Apagar os dados de '+p.nome+'?',[h('p',{},'Saem nome, e-mail, cidade e os contatos que a pessoa indicou. Ficam só valores e datas. Não dá para desfazer.'),campo('Para confirmar, escreva o e-mail da pessoa','confirma',{autocomplete:'off'})],'Apagar',x=>x.confirma.value.trim().toLowerCase()===p.email.toLowerCase()||falta(x.confirma,'O e-mail não é igual.')))faz(()=>f('admin_apagar_pessoa',{p_id:p.id}),'Dados apagados.')};
 const bloqueia=async()=>{if(p.bloqueado||await pergunta('Bloquear '+p.nome+'?',h('p',{},p.email+' não vai poder indicar nem sacar.'),'Bloquear'))faz(()=>f('admin_bloquear',{p_id:p.id,p_sim:!p.bloqueado}),p.bloqueado?'Conta liberada.':'Conta bloqueada.')};
 return h('div',{c:'it'},h('div',{},h('b',{},p.nome),h('small',{},junta(p.email,[p.cidade,p.pais].filter(Boolean).join(', '),p.canal==='motoboy'&&'motoboy',p.origem&&'veio de '+p.origem,p.bloqueado&&!p.apagado_em&&'bloqueada'))),p.id!==eu&&!p.apagado_em&&h('div',{c:'ac'},h('button',{onclick:bloqueia},p.bloqueado?'Desbloquear':'Bloquear'),h('button',{onclick:apaga},'Apagar dados')))}

// ===== Telas =====
async function saca(m,s){if(!s.tem_fator){aviso=['Para sacar, ligue as 2 etapas. Leva um minuto.',0];aba='dados';return mostra()}
 const vai=()=>faz(()=>f('pedir_saque',{p_moeda:m}),'Saque pedido. Vamos combinar a transferência com você.');
 if(!s.segunda_etapa_em||Date.now()-Date.parse(s.segunda_etapa_em)>13*6e4)return pedeCodigo(vai,()=>mostra());vai()}
const V={
async inicio(u,s){const[P,R]=await Promise.all([sb.from('perfis').select('nome,pais').eq('id',u).single().then(certo),f('meu_resumo')]);let v=R.moedas.filter(x=>x.usada);if(!v.length)v=R.moedas.filter(x=>x.moeda===(/^brasil$/i.test(P.pais||'')?'BRL':'EUR'));
 const rec=R.moedas.filter(x=>x.recebido>0).map(x=>din(x.recebido,x.moeda)).join(' + ')||'0';
 return[h('h1',{},'Oi, '+P.nome.split(' ')[0]),h('div',{c:'saldos'+(v.length>1?' dois':'')},v.map(x=>h('section',{c:'sal'},h('div',{},'Seu saldo',h('strong',{},din(x.saldo,x.moeda)),x.a_caminho>0?'Saque de '+din(x.a_caminho,x.moeda)+' a caminho':'Disponível para saque'),h('button',{c:'bt',disabled:!(x.saldo>0)||x.a_caminho>0,onclick:e=>{e.target.disabled=true;saca(x.moeda,s)}},'Pedir saque')))),
 !s.tem_fator&&h('div',{c:'lem'},h('span',{},'Ligue as 2 etapas agora, para o saque estar aberto quando a comissão chegar.'),h('button',{c:'bt m',onclick:liga},'Ligar 2 etapas')),
 h('div',{c:'nums'},[[R.indicacoes,'indicações'],[R.andamento,'em andamento'],[rec,'já recebido']].map(([n,t])=>h('div',{},h('b',{},String(n)),h('span',{},t)))),
 h('h2',{},'Últimas indicações'),(await pagina('indicacoes',CI,eq('pessoa',u),0)).itens.slice(0,3).map(minha),!R.indicacoes&&vazio('Nenhuma ainda. Lembra de um lugar sem site, ou com um site bem antigo?'),h('button',{c:'bt m',onclick:()=>vai('indicar')},'Indicar um negócio')]},
async indicar(u,s){const P=await sb.from('perfis').select('pais,canal,sem_prazo').eq('id',u).single().then(certo),br=/^brasil$/i.test(P.pais||''),moto=P.canal==='motoboy';
 if(!P.sem_prazo&&Date.now()>=Date.parse(s.fim))return[h('h1',{},'Indicar um negócio'),vazio('O prazo para novas indicações terminou. O que você já indicou continua valendo.')];
 return[h('h1',{},'Indicar um negócio'),forma([campo('Nome do negócio','negocio',{maxlength:120}),h('div',{c:'lin'},campo('Onde fica','moeda',{op:moto?[['BRL','Brasil']]:br?[['BRL','Brasil'],['EUR','Europa']]:[['EUR','Europa'],['BRL','Brasil']]}),campo('Cidade','cidade',{maxlength:120})),campo('WhatsApp ou e-mail do dono','contato',{maxlength:160}),marca('ok',h('span',{},'O dono autorizou passar o contato e sabe que recebo comissão.'))],'Enviar indicação',async x=>{
  for(const[k,m]of[['negocio','Escreva o nome do negócio.'],['cidade','Escreva a cidade.'],['contato','Escreva o contato do dono.']])if(x[k].value.trim().length<2)falta(x[k],m);if(!x.ok.checked)falta(x.ok,'Confirme que o dono autorizou.');
  await f('indicar',{p_negocio:x.negocio.value,p_cidade:x.cidade.value,p_contato:x.contato.value,p_moeda:x.moeda.value,p_autorizou:true});aviso=['Indicação recebida. A gente fala com o dono.',1];aba='lista';mostra()})]},
async lista(u){return[h('h1',{},'Minhas indicações'),await lista('indicacoes',CI,eq('pessoa',u),minha,'Nenhuma indicação ainda.')]},
async saques(u){return[h('h1',{},'Meus saques'),await lista('saques',CS,eq('pessoa',u),meuSaque,'Nenhum saque ainda. Quando houver saldo, o pedido é feito na página inicial.')]},
async dados(u,s){const p=await sb.from('perfis').select(CP).eq('id',u).single().then(certo),on=p.recebe_emails;
 const troca=async()=>{if(await pergunta('Trocar de aparelho?',h('p',{},'As 2 etapas são desligadas e você liga de novo no aparelho novo. O saque fica fechado por 24 horas.'),'Trocar')){const v=await fator(),{error}=await sb.auth.mfa.unenroll({factorId:v.id});if(error){aviso=['Não deu certo agora. Tente de novo.',0];return mostra()}await sb.auth.refreshSession();liga()}};
 return[h('h1',{},'Meus dados'),h('dl',{c:'dl'},[['Nome',p.nome],['E-mail',p.email],['Local',[p.cidade,p.pais].filter(Boolean).join(', ')],['Conta criada em',dia(p.criado_em)],['2 etapas',s.tem_fator?'Ligadas':'Desligadas'],['E-mails da Avante',on?'Sim':'Não']].map(([a,b])=>h('div',{},h('dt',{},a),h('dd',{},b)))),
 h('div',{c:'ac'},!s.tem_fator?h('button',{c:'sim',onclick:liga},'Ligar 2 etapas'):!s.equipe&&h('button',{onclick:troca},'Trocar de aparelho'),h('button',{onclick:async()=>{if(on||await pergunta('Receber e-mails?',h('p',{},s.texto_emails),'Aceito'))faz(()=>f('receber_emails',{p_sim:!on,p_codigo:s.codigo_emails}),on?'Você saiu da lista de e-mails.':'Você entrou na lista de e-mails.')}},on?'Parar de receber e-mails':'Receber e-mails'),h('button',{onclick:async()=>{await sb.auth.signOut({scope:'global'});mostra()}},'Sair de todos os aparelhos')),
 h('p',{c:'nota'},'Perdeu o celular, ou quer corrigir, levar ou apagar seus dados? ',h('a',{href:'https://wa.me/'+A.zap},'Fale com a gente no WhatsApp'),'.')]},
async aprovar(){const I=CI+','+QUEM;return[h('h1',{},'Aprovações'),h('h2',{},'Saques para transferir'),await lista('saques',CS+','+QUEM+',indicacoes(id,negocio,cidade,comissao)',eq('situacao','pedido'),saqueEquipe,'Nenhum saque pedido.',1),
 h('h2',{},'Comissões para liberar'),await lista('indicacoes',I,eq('situacao','cliente pagou'),daEquipe,'Nenhum pagamento esperando.',1,confereJunto),
 h('h2',{},'Em andamento'),await lista('indicacoes',I,q=>q.in('situacao',['recebida','em conversa','fechada']),daEquipe,'Nada em andamento.',1,confereJunto)]},
async resolvidas(){return[h('h1',{},'Resolvidas'),await lista('indicacoes',CI+','+QUEM,q=>q.in('situacao',['liberada','nao fechou']),daEquipe,'Nada ainda.',0,confereJunto)]},
async pessoas(u){let n=0;const cx=h('div',{}),mais=h('button',{c:'bt m',hidden:true,onclick:()=>traz()},'Mostrar mais');const traz=async()=>{const r=await sb.from('perfis').select(CP,{count:'exact'}).order('criado_em',{ascending:false}).order('id').range(n,n+POR-1),l=certo(r);n+=l.length;cx.append(...l.map(p=>pessoa(p,u)));mais.hidden=!l.length||n>=r.count};await traz();return[h('h1',{},'Pessoas'),cx,mais]},
async registro(){const N={indicacoes:'Indicação',saques:'Saque',tarifas:'Tarifa',administradores:'Equipe',perfis:'Conta',programa:'Programa'};return[h('h1',{},'Registro'),h('p',{c:'mu'},'Tudo que mexe em indicação, saldo e saque fica aqui. Ninguém consegue editar.'),h('h2',{},'Mais recentes'),await lista('registro','*',q=>q,r=>h('div',{c:'it'},h('div',{},h('b',{},junta((N[r.tabela]||r.tabela)+' '+(r.depois?.id??''),r.depois?.situacao&&TX[r.depois.situacao]||r.depois?.situacao)),h('small',{},junta(new Date(r.quando).toLocaleString('pt-BR'),r.acao,r.depois?.valor&&din(r.depois.valor,r.depois.moeda),r.depois?.comissao>0&&din(r.depois.comissao,r.depois.moeda),r.quem?'por '+r.quem.slice(0,8):'direto no banco')))),'Vazio.')]}};
const vai=x=>{aba=x;mostra();scrollTo(0,0)};

async function mostra(){const eu=++vez;let s,u,corpo;
 try{u=(await sb.auth.getSession()).data.session?.user;if(!u)return entrar();s=await f('minha_situacao');if(eu!==vez)return;
  if(!s.sessao){await sb.auth.signOut({scope:'local'});return entrar()}
  if(!s.eu||s.equipe&&!s.admin)return await pedeCodigo(mostra);
  if(!s.perfil)return primeiro(s);if(!s.termos_em_dia)return denovo(s);
  if(!s.admin&&['aprovar','resolvidas','pessoas','registro'].includes(aba))aba='inicio';corpo=await V[aba](u.id,s);if(eu!==vez)return;
 }catch(e){return porta('Não carregou',e.message,h('button',{c:'bt',onclick:()=>mostra()},'Tentar de novo'),h('button',{c:'volta',onclick:sair},'Sair'))}
 const b=(x,t)=>h('button',{'aria-current':aba===x?'page':null,onclick:()=>vai(x)},t),av=h('p',{c:'aviso'+(aviso?.[1]?' bom':''),role:'status'},aviso?.[0]||'');aviso=null;
 tela.replaceChildren(h('div',{c:'app'},h('aside',{c:'lado'},h('div',{c:'t'},h('a',{href:A.site},h('img',{src:'logo-escuro.svg',alt:'Avante MKT',width:142,height:28}))),h('nav',{'aria-label':'Conta'},b('inicio','Início'),b('indicar','Indicar'),b('lista','Indicações'),b('saques','Saques'),b('dados','Meus dados'),s.admin&&[h('span',{c:'eq'},'Equipe'),b('aprovar','Aprovações'),b('resolvidas','Resolvidas'),b('pessoas','Pessoas'),b('registro','Registro')]),h('button',{c:'sair',onclick:sair},'Sair')),h('main',{c:'miolo'},av,corpo)))}
mostra()})();
