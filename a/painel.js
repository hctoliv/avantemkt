(()=>{'use strict';
const A=window.AVANTE,q=new URLSearchParams(location.search),tela=document.getElementById('tela'),DEMO=q.has('demo')&&['localhost','127.0.0.1'].includes(location.hostname);
// Todo texto que vem de fora entra por textContent. Nunca innerHTML.
const h=(t,p={},...f)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(p)){if(v==null||v===false)continue;if(k==='c')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}e.append(...f.flat().filter(x=>x!=null&&x!==false));return e};
const din=(v,m)=>(m==='BRL'?'R$':'€')+'\u00a0'+Number(v).toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0});
const dia=d=>new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'});
const FASES=['recebida','em conversa','fechada','cliente pagou','liberada'],TX={'recebida':'Recebida','em conversa':'Em conversa','fechada':'Fechou, falta pagar','cliente pagou':'Pago, em conferência','nao fechou':'Não fechou'};
let api,aba='inicio',aviso=null;

function apiDemo(){const eq=q.get('demo')==='equipe';let on=true,n=10,
 I=[{id:4,negocio:'Padaria Exemplo',cidade:'Braga',contato:'dono@example.com',moeda:'EUR',situacao:'cliente pagou',comissao:0,criada_em:'2027-01-20'},{id:3,negocio:'Salão Exemplo',cidade:'Porto',contato:'912 000 000',moeda:'EUR',situacao:'liberada',comissao:250,criada_em:'2027-01-14'},{id:2,negocio:'Oficina Exemplo',cidade:'Lisboa',contato:'913 000 000',moeda:'EUR',situacao:'em conversa',comissao:0,criada_em:'2027-01-12'},{id:1,negocio:'Barbearia Exemplo',cidade:'Braga',contato:'914 000 000',moeda:'EUR',situacao:'liberada',comissao:250,criada_em:'2027-01-08'}].map(x=>({...x,pessoa:'a'})),
 S=[{id:1,pessoa:'a',moeda:'EUR',valor:250,situacao:'pago',pedido_em:'2027-01-10'}],R=[{id:1,quando:'2027-01-14T14:10:00Z',tabela:'indicacoes',acao:'UPDATE',depois:{id:3,situacao:'liberada'}}];
 const sal=m=>I.filter(i=>i.moeda===m).reduce((s,i)=>s+i.comissao,0)-S.filter(s=>s.moeda===m&&s.situacao!=='recusado').reduce((s,i)=>s+i.valor,0);
 return{conta:async()=>on?{id:'a'}:null,nivel:async()=>eq?'admin':'pessoa',sair:async()=>{on=false},entrar:async()=>{},
  dados:async()=>({P:[{id:'a',nome:'Juliana Exemplo',email:'juliana@example.com',pais:'Portugal',cidade:'Braga',canal:'geral',aceite_emails_em:'2027-01-05',criado_em:'2027-01-05'}],I,S,R,V:[{moeda:'EUR',saldo:sal('EUR')},{moeda:'BRL',saldo:sal('BRL')}]}),
  indicar:async d=>{I=[{...d,id:++n,pessoa:'a',situacao:'recebida',comissao:0,criada_em:new Date().toISOString()},...I]},
  sacar:async m=>{S=[{id:++n,pessoa:'a',moeda:m,valor:sal(m),situacao:'pedido',pedido_em:new Date().toISOString()},...S]},emails:async()=>{},bloquear:async()=>{},
  situacao:async(id,s)=>{I=I.map(i=>i.id===id?{...i,situacao:s,comissao:s==='liberada'?250:0}:i)},saque:async(id,s)=>{S=S.map(x=>x.id===id?{...x,situacao:s}:x)}}}

function apiReal(){const sb=supabase.createClient(A.url,A.chave,{auth:{flowType:'pkce',autoRefreshToken:true,persistSession:true}}),ok=r=>{if(r.error)throw Error(r.error.code==='P0001'?r.error.message:'Não deu certo agora. Tente de novo.');return r.data},f=(n,a)=>sb.rpc(n,a).then(ok);
 const lista=(t,o)=>sb.from(t).select('*').order(o,{ascending:false}).limit(200).then(ok);
 return{sb,conta:async()=>(await sb.auth.getUser()).data.user,nivel:async()=>!(await f('sou_equipe'))?'pessoa':(await f('sou_admin'))?'admin':'falta2',sair:()=>sb.auth.signOut(),
  entrar:async(email,t)=>{const r=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.origin+'/painel/',captchaToken:t}});if(r.error&&r.error.status===429)throw Error('Muitos pedidos seguidos. Espere um minuto.')},
  dados:async adm=>{const[P,I,S,V,R]=await Promise.all([lista('perfis','criado_em'),lista('indicacoes','criada_em'),lista('saques','pedido_em'),f('meus_saldos'),adm?lista('registro','id'):[]]);return{P,I,S,V,R}},
  indicar:async d=>ok(await sb.from('indicacoes').insert(d)),sacar:m=>f('pedir_saque',{p_moeda:m}),emails:v=>f('receber_emails',{p_sim:v}),bloquear:(id,v)=>f('admin_bloquear',{p_id:id,p_sim:v}),
  situacao:(id,s)=>f('admin_situacao',{p_id:id,p_situacao:s}),saque:(id,s)=>f('admin_saque',{p_id:id,p_situacao:s})}}

const porta=(t,l,...c)=>tela.replaceChildren(h('main',{c:'porta'},h('div',{},h('a',{href:'/'},h('img',{src:'/a/logo-escuro.svg',alt:'Avante MKT',width:152,height:30})),h('h1',{},t),h('p',{c:'l'},l),...c)));
const campo=(r,id,p={})=>h('label',{for:id},r,h(p.op?'select':'input',{id,name:id,required:true,...p,op:null},...(p.op||[]).map(([v,x])=>h('option',{value:v},x))));
function login(){const er=h('p',{c:'erro',role:'alert'}),cx=h('div',{});
 const fm=h('form',{novalidate:true,onsubmit:async e=>{e.preventDefault();er.textContent='';const x=fm.elements.email;if(!x.checkValidity()){er.textContent='Escreva um e-mail válido.';x.focus();return}
  if(A.turnstile&&!turnstile.getResponse()){er.textContent='Confirme que você não é um robô.';return}
  bt.disabled=true;try{await api.entrar(x.value.trim(),A.turnstile?turnstile.getResponse():undefined);fm.replaceChildren(h('h3',{},'Confira seu e-mail'),h('p',{},'Se este e-mail tem conta, o link de acesso chega em instantes.'))}catch(z){er.textContent=z.message;bt.disabled=false;if(A.turnstile)turnstile.reset()}}},campo('Seu e-mail','email',{type:'email',autocomplete:'email'}),cx,er);
 const bt=h('button',{c:'bt'},'Receber link de acesso');fm.append(bt,h('p',{c:'mu'},'Ainda não tem conta? ',h('a',{href:'/#cadastro'},'Cadastre-se')));
 porta('Entrar','Você recebe um link no e-mail. Sem senha para lembrar ou vazar.',fm);
 if(A.turnstile){const s=h('script',{src:'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'});s.onload=()=>turnstile.render(cx,{sitekey:A.turnstile,language:'pt-br'});document.head.append(s)}}
async function dois(){const m=api.sb.auth.mfa,l=(await m.listFactors()).data;let id=l?.totp?.[0]?.id,qr;
 if(!id){for(const v of(l?.all||[]).filter(x=>x.status!=='verified'))await m.unenroll({factorId:v.id});const r=await m.enroll({factorType:'totp',friendlyName:'Celular'});if(r.error)return porta('Não deu certo','Saia e entre de novo.',h('button',{c:'bt',onclick:sair},'Sair'));id=r.data.id;qr=h('img',{c:'qr',src:r.data.totp.qr_code,alt:'Código QR para o aplicativo autenticador'})}
 const er=h('p',{c:'erro',role:'alert'}),fm=h('form',{novalidate:true,onsubmit:async e=>{e.preventDefault();const r=await m.challengeAndVerify({factorId:id,code:fm.elements.codigo.value.trim()});if(r.error)er.textContent='Código errado ou vencido. Tente o próximo.';else mostra()}},qr,campo('Código de 6 números','codigo',{inputmode:'numeric',autocomplete:'one-time-code',maxlength:6}),er,h('button',{c:'bt'},'Confirmar'));
 porta('Segundo passo',qr?'Leia o código com um aplicativo autenticador e digite os 6 números.':'Digite os 6 números do seu aplicativo autenticador.',fm)}
const sair=async()=>{await api.sair();aba='inicio';mostra()};
const faz=async(f,msg)=>{try{await f();aviso=[msg,1]}catch(e){aviso=[e.message,0]}await mostra()};

function cartao(i,D,adm){const fim=i.situacao==='liberada',nao=i.situacao==='nao fechou',k=FASES.indexOf(i.situacao);
 const quem=adm&&D.P.find(p=>p.id===i.pessoa)?.nome,info=h('div',{},h('b',{},i.negocio),h('small',{},[i.cidade,dia(i.criada_em),quem&&'indicado por '+quem,adm&&i.contato].filter(Boolean).join(' · ')));
 const st=h('div',{},h('span',{c:'fase'+(fim?' sim':nao?' nao':'')},fim?'+ '+din(i.comissao,i.moeda):TX[i.situacao]),!nao&&h('div',{c:'trilho'+(fim?' fim':''),'aria-hidden':'true'},FASES.map((_,n)=>h('i',{c:n<=k?'on':null}))));
 if(!adm)return h('div',{c:'it'},info,st);
 const px={'recebida':['Em conversa','em conversa'],'em conversa':['Fechou','fechada'],'fechada':['Cliente pagou','cliente pagou'],'cliente pagou':['Liberar comissão','liberada','sim']}[i.situacao];
 return h('div',{c:'it'},h('div',{},info,h('div',{c:'fase'},TX[i.situacao])),h('div',{c:'ac'},h('button',{c:px[2],onclick:()=>faz(()=>api.situacao(i.id,px[1]),px[2]?'Comissão liberada no saldo da pessoa.':'Atualizado.')},px[0]),h('button',{onclick:()=>faz(()=>api.situacao(i.id,'nao fechou'),'Marcada como não fechou.')},'Não fechou')))}
const lista=(x,v)=>x.length?x:[h('p',{c:'vz'},v)];
const ST={pedido:'Pedido, a caminho',pago:'Pago',recusado:'Recusado'};
const saque=(s,D,adm)=>h('div',{c:'it'},h('div',{},h('b',{},din(s.valor,s.moeda)),h('small',{},[dia(s.pedido_em),adm&&D.P.find(p=>p.id===s.pessoa)?.nome].filter(Boolean).join(' · '))),adm?h('div',{c:'ac'},h('button',{c:'sim',onclick:()=>faz(()=>api.saque(s.id,'pago'),'Saque marcado como pago.')},'Já transferi'),h('button',{onclick:()=>faz(()=>api.saque(s.id,'recusado'),'Saque recusado. O valor voltou ao saldo.')},'Recusar')):h('span',{c:'fase'+(s.situacao==='pago'?' sim':'')},ST[s.situacao]));

const V={
inicio(D,u){const mi=D.I.filter(i=>i.pessoa===u.id),ms=D.S.filter(s=>s.pessoa===u.id),p=D.P.find(x=>x.id===u.id);let v=D.V.filter(x=>x.saldo>0||mi.some(i=>i.moeda===x.moeda));if(!v.length)v=D.V.filter(x=>x.moeda===(p?.pais==='Brasil'?'BRL':'EUR'));
 const rec=['EUR','BRL'].map(m=>[m,ms.filter(s=>s.moeda===m&&s.situacao==='pago').reduce((a,s)=>a+Number(s.valor),0)]).filter(x=>x[1]).map(x=>din(x[1],x[0])).join(' + ')||'0';
 return[h('h1',{},'Oi, '+(p?.nome||'').split(' ')[0]),h('div',{c:'saldos'+(v.length>1?' dois':'')},v.map(x=>{const ab=ms.find(s=>s.moeda===x.moeda&&s.situacao==='pedido');return h('section',{c:'sal'},h('div',{},'Seu saldo',h('strong',{},din(x.saldo,x.moeda)),ab?'Saque de '+din(ab.valor,ab.moeda)+' a caminho':'Disponível para saque'),h('button',{c:'bt',disabled:!(x.saldo>0)||!!ab,onclick:e=>{e.target.disabled=true;faz(()=>api.sacar(x.moeda),'Saque pedido. Vamos combinar a transferência com você.')}},'Pedir saque'))})),
 h('div',{c:'nums'},[[mi.length,'indicações'],[mi.filter(i=>!['liberada','nao fechou'].includes(i.situacao)).length,'em andamento'],[rec,'já recebido']].map(([n,t])=>h('div',{},h('b',{},String(n)),h('span',{},t)))),
 h('h2',{},'Últimas indicações'),...lista(mi.slice(0,3).map(i=>cartao(i,D)),'Nenhuma ainda. Lembra de um lugar que você frequenta e que não tem site?'),h('button',{c:'bt m',onclick:()=>vai('indicar')},'Indicar um negócio')]},
indicar(D,u){const er=h('p',{c:'erro',role:'alert'}),br=D.P.find(x=>x.id===u.id)?.pais==='Brasil',fm=h('form',{novalidate:true,onsubmit:async e=>{e.preventDefault();const x=fm.elements,r=[['negocio','Escreva o nome do negócio.',2],['cidade','Escreva a cidade.',2],['contato','Escreva o contato do dono.',3]].find(([n,,k])=>x[n].value.trim().length<k);if(r){er.textContent=r[1];x[r[0]].focus();return}if(!x.ok.checked){er.textContent='Confirme que o dono autorizou.';x.ok.focus();return}
  bt.disabled=true;try{await api.indicar({negocio:x.negocio.value.trim(),cidade:x.cidade.value.trim(),contato:x.contato.value.trim(),moeda:x.moeda.value,dono_autorizou:true});aviso=['Indicação recebida. A gente fala com o dono.',1];aba='lista';mostra()}catch(z){er.textContent=z.message;bt.disabled=false}}},
  campo('Nome do negócio','negocio',{maxlength:120}),h('div',{c:'lin'},campo('Onde fica','moeda',{op:br?[['BRL','Brasil'],['EUR','Europa']]:[['EUR','Europa'],['BRL','Brasil']]}),campo('Cidade','cidade',{maxlength:120})),campo('WhatsApp ou e-mail do dono','contato',{maxlength:160}),h('label',{c:'ok'},h('input',{type:'checkbox',name:'ok',id:'ok'}),h('span',{},'O dono autorizou passar o contato e sabe que recebo comissão.')),er),bt=h('button',{c:'bt'},'Enviar indicação');fm.append(bt);return[h('h1',{},'Indicar um negócio'),fm]},
lista(D,u){return[h('h1',{},'Minhas indicações'),...lista(D.I.filter(i=>i.pessoa===u.id).map(i=>cartao(i,D)),'Nenhuma indicação ainda.')]},
saques(D,u){return[h('h1',{},'Meus saques'),...lista(D.S.filter(s=>s.pessoa===u.id).map(s=>saque(s,D)),'Nenhum saque ainda. Quando houver saldo, o pedido é feito na página inicial.')]},
dados(D,u){const p=D.P.find(x=>x.id===u.id)||{},on=!!p.aceite_emails_em;return[h('h1',{},'Meus dados'),h('dl',{c:'dl'},[['Nome',p.nome],['E-mail',p.email],['Local',[p.cidade,p.pais].filter(Boolean).join(', ')],['Conta criada em',p.criado_em&&dia(p.criado_em)],['Novidades por e-mail',on?'Sim':'Não']].map(([a,b])=>h('div',{},h('dt',{},a),h('dd',{},b||'')))),h('div',{c:'ac'},h('button',{onclick:()=>faz(()=>api.emails(!on),on?'Você saiu da lista de e-mails.':'Você entrou na lista de e-mails.')},on?'Parar de receber e-mails':'Receber novidades por e-mail')),h('p',{c:'nota'},'Para corrigir, levar ou apagar seus dados, ',h('a',{href:'https://wa.me/'+A.zap},'fale com a gente no WhatsApp'),'.')]},
aprovar(D){const a=D.I.filter(i=>i.situacao==='cliente pagou'),s=D.S.filter(x=>x.situacao==='pedido'),r=D.I.filter(i=>['recebida','em conversa','fechada'].includes(i.situacao));return[h('h1',{},'Aprovações'),h('h2',{},'Comissões para liberar'),...lista(a.map(i=>cartao(i,D,1)),'Nenhum pagamento esperando.'),h('h2',{},'Saques para transferir'),...lista(s.map(x=>saque(x,D,1)),'Nenhum saque pedido.'),h('h2',{},'Em andamento'),...lista(r.map(i=>cartao(i,D,1)),'Nada em andamento.')]},
pessoas(D,u){return[h('h1',{},'Pessoas'),...lista(D.P.map(p=>h('div',{c:'it'},h('div',{},h('b',{},p.nome),h('small',{},[p.email,[p.cidade,p.pais].filter(Boolean).join(', '),p.canal==='motoboy'&&'motoboy',D.I.filter(i=>i.pessoa===p.id).length+' indicações',p.bloqueado&&'bloqueada'].filter(Boolean).join(' · '))),p.id!==u.id&&h('div',{c:'ac'},h('button',{onclick:()=>faz(()=>api.bloquear(p.id,!p.bloqueado),p.bloqueado?'Conta liberada.':'Conta bloqueada.')},p.bloqueado?'Desbloquear':'Bloquear')))),'Ninguém ainda.')]},
registro(D){return[h('h1',{},'Registro'),h('p',{c:'mu'},'Tudo que mexe em indicação, saldo e saque fica aqui. Ninguém consegue editar.'),h('h2',{},'Mais recentes'),...lista(D.R.map(r=>h('div',{c:'it'},h('div',{},h('b',{},({indicacoes:'Indicação',saques:'Saque',tarifas:'Tarifa',administradores:'Equipe',perfis:'Conta'}[r.tabela]||r.tabela)+' '+(r.depois?.id??'')+(r.depois?.situacao?': '+r.depois.situacao:'')),h('small',{},new Date(r.quando).toLocaleString('pt-BR')+' · '+r.acao)))),'Vazio.')]}};
const vai=x=>{aba=x;mostra();scrollTo(0,0)};
async function mostra(){let u,n,D;
 try{u=await api.conta();if(!u)return login();n=await api.nivel();if(n==='falta2')return await dois();D=await api.dados(n==='admin')}catch(e){return porta('Não carregou',e.message,h('button',{c:'bt',onclick:()=>location.reload()},'Tentar de novo'))}
 const b=(x,t)=>h('button',{'aria-current':aba===x?'page':null,onclick:()=>vai(x)},t),av=h('p',{c:'aviso'+(aviso?.[1]?' bom':''),role:'status'},aviso?.[0]||'');aviso=null;
 tela.replaceChildren(h('div',{c:'app'},h('aside',{c:'lado'},h('div',{c:'t'},h('a',{href:'/'},h('img',{src:'/a/logo-escuro.svg',alt:'Avante MKT',width:142,height:28}))),h('nav',{'aria-label':'Conta'},b('inicio','Início'),b('indicar','Indicar'),b('lista','Indicações'),b('saques','Saques'),b('dados','Meus dados'),n==='admin'&&[h('span',{c:'eq'},'Equipe'),b('aprovar','Aprovações'),b('pessoas','Pessoas'),b('registro','Registro')]),h('button',{c:'sair',onclick:sair},'Sair')),h('main',{c:'miolo'},av,...V[aba](D,u).flat())))}
if(DEMO){document.getElementById('demo').hidden=false;api=apiDemo();if(q.get('aba') in V)aba=q.get('aba');mostra()}
else if(!A.url||!A.chave)porta('Em breve','O acesso à conta abre depois da revisão de segurança.',h('a',{c:'bt',href:'/'},'Voltar ao site'));
else{api=apiReal();mostra()}
})();
