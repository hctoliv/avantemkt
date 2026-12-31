(()=>{'use strict';
const A=window.AVANTE,B=document.body,fixa=B.dataset.moeda,$=s=>document.querySelector(s),pt=B.classList.contains('pt');
const q=new URLSearchParams(location.search),el=(t,o={},...f)=>{const e=Object.assign(document.createElement(t),o);e.append(...f);return e};
const parado=matchMedia('(prefers-reduced-motion:reduce)').matches;
const L=pt?{nome:'Escreva o seu nome.',email:'Escreva um e-mail válido.',pais:'Escolha o país.',cidade:'Escreva a cidade.',termos:'Aceite as regras do programa para participar.',fim:'A oferta de janeiro terminou',fimp:'Fale connosco para saber das próximas.',zap:'Falar no WhatsApp',conf:'Veja o seu e-mail',conf2:e=>'Enviámos uma ligação para '+e+'. É por ela que entra na sua conta.',falha:'Não foi possível enviar agora. Espere um minuto e tente de novo.',
  oi:'Olá! Conhece um negócio sem site? Posso tratar da sua indicação aqui.',q1:'Quero indicar',q2:'Como funciona?',q3:'Quando recebo?',r2:'Fala com o dono e pede autorização para nos dar o contacto. Nós criamos o site, atendemos e cobramos.',r3:v=>'Recebe '+v+' até 7 dias depois de o cliente pagar. Sem venda paga, não há comissão.',
  p1:'Boa! Como se chama?',p2:'Em que país fica o negócio?',p3:'E em que cidade?',p4:'Qual é o seu e-mail?',p5:'Leu e aceita as regras do programa e a política de privacidade?',p6:'Aceita receber e-mails da Avante MKT sobre indicações? Pode cancelar quando quiser.',p7:n=>'Está tudo pronto, '+n+'. Envie a mensagem no WhatsApp para concluir.',p7b:'Está tudo pronto. Vou enviar os seus dados pelo formulário.',
  aceito:'Li e aceito',regras:'Ver as regras',priv:'Ver a privacidade',sim:'Sim',nao:'Não',env:'Enviar',botao:'Quer indicar?',auto:'Respostas automáticas',fechar:'Fechar'}
 :{nome:'Escreva seu nome.',email:'Escreva um e-mail válido.',pais:'Escolha o país.',cidade:'Escreva a cidade.',termos:'Aceite as regras do programa para participar.',fim:'A oferta de janeiro terminou',fimp:'Fale com a gente para saber das próximas.',zap:'Chamar no WhatsApp',conf:'Confira seu e-mail',conf2:e=>'Mandamos um link para '+e+'. É por ele que você entra na sua conta.',falha:'Não deu para enviar agora. Espere um minuto e tente de novo.',
  oi:'Oi! Conhece um negócio sem site? Dá para começar sua indicação por aqui.',q1:'Quero indicar',q2:'Como funciona?',q3:'Quando recebo?',r2:'Você fala com o dono e pede para passar o contato dele. A gente cria o site, atende e cobra.',r3:v=>'Você recebe '+v+' em até 7 dias depois que o cliente pagar. Sem venda paga, não há comissão.',
  p1:'Boa! Qual é o seu nome?',p2:'Em que país fica o negócio?',p3:'E em qual cidade?',p4:'Qual é o seu e-mail?',p5:'Você leu e aceita as regras do programa e a política de privacidade?',p6:'Aceita receber e-mails da Avante MKT sobre indicações? Você pode sair quando quiser.',p7:n=>'Tudo pronto, '+n+'. Mande a mensagem no WhatsApp para concluir.',p7b:'Tudo pronto. Vou enviar seus dados pelo formulário.',
  aceito:'Li e aceito',regras:'Ver as regras',priv:'Ver a privacidade',sim:'Sim',nao:'Não',env:'Enviar',botao:'Quer indicar?',auto:'Respostas automáticas',fechar:'Fechar'};

// De onde a pessoa veio (?origem=...), só letras, números e hífen.
let origem='';try{const o=(q.get('origem')||sessionStorage.getItem('origem')||'').toLowerCase();if(/^[a-z0-9-]{1,40}$/.test(o)){origem=o;sessionStorage.setItem('origem',o)}}catch(_){}

// O lugar vem de lugar.js, que roda antes de a página aparecer. Não há escolha de moeda na tela.
const onde=document.documentElement.dataset.onde;
const moeda=fixa||(onde==='br'?'BRL':'EUR'),T=A.moedas[moeda];
document.querySelectorAll('[data-site]').forEach(e=>e.textContent=T.site);
document.querySelectorAll('[data-com]').forEach(e=>e.textContent=T.comissao);
document.documentElement.classList.add('ok');
if(A.url)document.querySelectorAll('[data-entrar]').forEach(e=>e.hidden=false);

const pausa=$('#pausa');if(pausa)pausa.onclick=()=>{const p=pausa.parentElement.classList.toggle('parada');pausa.setAttribute('aria-pressed',p)};
const n=$('h1 [data-com]');
if(n&&!parado){const [,s,v]=T.comissao.match(/^(\D+)(\d+)$/)||[];if(v){const t0=performance.now();let ok=false;const fim=()=>{ok=true;n.textContent=T.comissao};
  const anda=t=>{if(ok)return;const k=Math.min(1,(t-t0)/900);if(k>=1)return fim();n.textContent=s+Math.round(v*(1-(1-k)**3));requestAnimationFrame(anda)};requestAnimationFrame(anda);setTimeout(fim,1200)}}

const f=$('#f');if(!f)return;const erro=$('#erro'),x=f.elements;
// Acabou o prazo: o selo some e o cadastro fecha sozinho, para a oferta não mentir.
if(Date.now()>=Date.parse(A.fimPromo)){document.querySelectorAll('[data-promo]').forEach(e=>e.hidden=true);
  f.replaceChildren(el('h3',{textContent:L.fim}),el('p',{textContent:L.fimp}),el('a',{textContent:L.zap,className:'bt',href:'https://wa.me/'+A.zap}));return}
if(!fixa&&onde==='br')x.pais.replaceChildren(el('option',{textContent:'Brasil'}));

// Com o login ligado, carrega a biblioteca e a verificação contra robôs.
const traz=src=>new Promise((ok,no)=>document.head.append(el('script',{src,onload:ok,onerror:no})));
const pronto=A.url?Promise.all([traz('/a/supabase-2.121.0.js'),traz('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit')]).then(()=>window.turnstile.render('#robo',{sitekey:A.turnstile})):null;
if(pronto)pronto.catch(()=>erro.textContent=L.falha);

const TXT='Aceito receber e-mails da Avante MKT sobre indicações. Posso '+(pt?'cancelar':'sair')+' quando quiser.';
const dados=()=>({nome:x.nome.value.trim(),pais:x.pais.value,cidade:x.cidade.value.trim(),canal:B.dataset.canal,termos:'sim',versao:A.versaoTermos,pagina:location.pathname,origem,emails:x.emails.checked?'sim':'nao',emails_texto:x.emails.checked?TXT:''});
const zap=()=>{const d=dados();return 'https://wa.me/'+A.zap+'?text='+encodeURIComponent((pt?'Olá':'Oi')+', quero indicar negócios sem site.\n\nNome: '+d.nome+'\nE-mail: '+x.email.value.trim()+'\nLocal: '+d.cidade+', '+d.pais+'\nLi e aceito as regras do programa.\nAceito receber e-mails: '+(d.emails==='sim'?'sim':'não')+(origem?'\nOrigem: '+origem:''))};
f.addEventListener('submit',async e=>{e.preventDefault();erro.textContent='';if(x.apelido.value)return;
  const falta=['nome','email','pais','cidade','termos'].find(k=>!x[k].checkValidity()||(k!=='termos'&&!x[k].value.trim()));
  if(falta){erro.textContent=L[falta];x[falta].focus();return}
  if(!A.url){location.href=zap();return}
  const b=f.querySelector('button'),email=x.email.value.trim();b.disabled=true;
  try{await pronto;const captchaToken=window.turnstile.getResponse();if(!captchaToken)throw 0;
    const sb=window.supabase.createClient(A.url,A.chave,{auth:{flowType:'pkce'}});
    const r=await sb.auth.signInWithOtp({email,options:{data:dados(),emailRedirectTo:location.origin+'/painel/',captchaToken}});
    if(r.error)throw r.error;f.replaceChildren(el('h3',{textContent:L.conf}),el('p',{textContent:L.conf2(email)}));
  }catch(_){b.disabled=false;erro.textContent=L.falha;if(window.turnstile)window.turnstile.reset()}
});

// Mini chat: roteiro fixo que preenche o mesmo formulário da página.
const chama=el('button',{type:'button',className:'chama',textContent:L.botao});chama.setAttribute('aria-expanded','false');
const falas=el('div',{className:'falas'}),resp=el('div',{className:'resp'}),fecha=el('button',{type:'button',textContent:'×'});
falas.setAttribute('role','log');fecha.setAttribute('aria-label',L.fechar);
const papo=el('section',{className:'papo',hidden:true},el('header',{},el('div',{},el('b',{textContent:'Avante MKT'}),el('span',{textContent:L.auto})),fecha),falas,resp);
papo.setAttribute('role','dialog');papo.setAttribute('aria-label',L.botao);B.append(chama,papo);
const diz=(t,eu)=>{falas.append(el('p',{textContent:t,className:eu?'eu':''}));falas.scrollTop=falas.scrollHeight};
const botoes=(...l)=>{resp.replaceChildren(...l);const p=resp.querySelector('input,select,button,a');if(p&&!papo.hidden)p.focus({preventScroll:true})};
const bt=(t,fn,c='')=>el('button',{type:'button',textContent:t,className:c,onclick:fn});
const lk=(t,href)=>el('a',{textContent:t,href,target:'_blank',rel:'noopener'});
const pede=(k,fala,depois)=>{diz(fala);const c=x[k];let i;
  if(c.tagName==='SELECT'){i=el('select');[...c.options].forEach(o=>i.append(el('option',{textContent:o.text,value:o.value})))}
  else i=el('input',{type:c.type,maxLength:c.maxLength,autocomplete:c.autocomplete||'off'});
  i.setAttribute('aria-label',fala);const er=el('p',{className:'erro'});er.setAttribute('role','alert');
  const vai=()=>{c.value=i.value.trim();if(!c.value||!c.checkValidity()){er.textContent=L[k];i.focus();return}diz(c.value,true);depois()};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();vai()}};botoes(i,bt(L.env,vai,'cheio'),er)};
const fim=()=>{if(A.url){diz(L.p7b);resp.replaceChildren();mostra(false);$('#cadastro').scrollIntoView();x.termos.focus({preventScroll:true});return}
  diz(L.p7(x.nome.value.trim().split(' ')[0]));const a=lk(L.zap,zap());a.className='zap';botoes(a)};
const aceite=()=>{diz(L.p5);botoes(bt(L.aceito,()=>{x.termos.checked=true;diz(L.aceito,true);diz(L.p6);const r=v=>()=>{x.emails.checked=v;diz(v?L.sim:L.nao,true);fim()};botoes(bt(L.sim,r(true)),bt(L.nao,r(false)))},'cheio'),lk(L.regras,'/termos.html'),lk(L.priv,'/privacidade.html'))};
const comeca=()=>{diz(L.q1,true);const c=()=>pede('cidade',L.p3,()=>pede('email',L.p4,aceite));pede('nome',L.p1,()=>x.pais.options.length>1?pede('pais',L.p2,c):c())};
const menu=()=>botoes(bt(L.q1,comeca,'cheio'),bt(L.q2,()=>{diz(L.q2,true);diz(L.r2);menu()}),bt(L.q3,()=>{diz(L.q3,true);diz(L.r3(T.comissao));menu()}));
const mostra=v=>{papo.hidden=!v;chama.hidden=v;chama.setAttribute('aria-expanded',v);if(v&&!falas.children.length){diz(L.oi);menu()}else if(v)(resp.querySelector('input,select,button,a')||fecha).focus();else chama.focus({preventScroll:true})};
chama.onclick=()=>mostra(true);fecha.onclick=()=>mostra(false);papo.addEventListener('keydown',e=>{if(e.key==='Escape')mostra(false)});
new IntersectionObserver(([i])=>chama.classList.toggle('some',i.isIntersecting),{threshold:.15}).observe($('#cadastro'));
})();
