(()=>{'use strict';
const A=window.AVANTE,B=document.body,fixa=B.dataset.moeda,$=s=>document.querySelector(s),pt=B.classList.contains('pt');
const q=new URLSearchParams(location.search),el=(t,o={},...f)=>{const e=Object.assign(document.createElement(t),o);e.append(...f);return e};
const parado=matchMedia('(prefers-reduced-motion:reduce)').matches;
const L=pt?{nome:'Escreva o seu nome.',email:'Escreva um e-mail válido.',pais:'Escolha o país.',cidade:'Escreva a cidade.',termos:'Aceite as regras do programa para participar.',fim:'A oferta de janeiro terminou',fimp:'Fale connosco para saber das próximas.',zap:'Falar no WhatsApp',}
 :{nome:'Escreva seu nome.',email:'Escreva um e-mail válido.',pais:'Escolha o país.',cidade:'Escreva a cidade.',termos:'Aceite as regras do programa para participar.',fim:'A oferta de janeiro terminou',fimp:'Fale com a gente para saber das próximas.',zap:'Chamar no WhatsApp',};

// De onde a pessoa veio (?origem=...), só letras, números e hífen.
let origem='';try{const o=(q.get('origem')||sessionStorage.getItem('origem')||'').toLowerCase();if(/^[a-z0-9-]{1,40}$/.test(o)){origem=o;sessionStorage.setItem('origem',o)}}catch(_){}

// O lugar vem de lugar.js, que roda antes de a página aparecer. Não há escolha de moeda na tela.
const onde=document.documentElement.dataset.onde;
const moeda=fixa||(onde==='br'?'BRL':'EUR'),T=A.moedas[moeda];
document.querySelectorAll('[data-site]').forEach(e=>e.textContent=T.site);
document.querySelectorAll('[data-com]').forEach(e=>e.textContent=T.comissao);
document.querySelectorAll('[data-resto]').forEach(e=>e.textContent=T.resto);
document.querySelectorAll('[data-m]').forEach(e=>e.hidden=e.dataset.m!==moeda);
document.documentElement.classList.add('pintado');
if(A.painel)document.querySelectorAll('[data-entrar]').forEach(e=>{e.href=A.painel;e.hidden=false});

const pausa=$('#pausa');if(pausa)pausa.onclick=()=>{const p=pausa.parentElement.classList.toggle('parada');pausa.setAttribute('aria-pressed',p)};
const n=$('h1 [data-com]');
if(n&&!parado){const [,s,v]=T.comissao.match(/^(\D+)(\d+)$/)||[];if(v){const t0=performance.now();let ok=false;const fim=()=>{ok=true;n.textContent=T.comissao};
  const anda=t=>{if(ok)return;const k=Math.min(1,(t-t0)/900);if(k>=1)return fim();n.textContent=s+Math.round(v*(1-(1-k)**3));requestAnimationFrame(anda)};requestAnimationFrame(anda);setTimeout(fim,1200)}}

const f=$('#f');if(!f)return;const erro=$('#erro'),x=f.elements;
// Acabou o prazo: o selo some e o cadastro fecha sozinho, para a oferta não mentir.
if(Date.now()>=Date.parse(A.fimPromo)){document.querySelectorAll('[data-promo]').forEach(e=>e.hidden=true);
  f.replaceChildren(el('h3',{textContent:L.fim}),el('p',{textContent:L.fimp}),el('a',{textContent:L.zap,className:'bt',href:'https://wa.me/'+A.zap}));return}
if(!fixa&&onde==='br')x.pais.replaceChildren(el('option',{textContent:'Brasil'}));

const TXT='Aceito receber e-mails da Avante MKT sobre indicações. Posso '+(pt?'cancelar':'sair')+' quando quiser.';
const dados=()=>({nome:x.nome.value.trim(),pais:x.pais.value,cidade:x.cidade.value.trim(),canal:B.dataset.canal,termos:'sim',versao:A.versaoTermos,pagina:location.pathname,origem,emails:x.emails.checked?'sim':'nao',emails_texto:x.emails.checked?TXT:''});
const zap=(mais='')=>{const d=dados();return 'https://wa.me/'+A.zap+'?text='+encodeURIComponent((pt?'Olá':'Oi')+', quero indicar um negócio.\n\nNome: '+d.nome+'\nE-mail: '+x.email.value.trim()+'\nLocal: '+d.cidade+', '+d.pais+mais+'\nLi e aceito as regras do programa.\nAceito receber e-mails: '+(d.emails==='sim'?'sim':'não')+(origem?'\nOrigem: '+origem:''))};
const painel=()=>{const d=dados();return A.painel+'/#'+new URLSearchParams({email:x.email.value.trim(),nome:d.nome,pais:d.pais,cidade:d.cidade,canal:d.canal,origem:d.origem,pagina:d.pagina})};
f.addEventListener('submit',e=>{e.preventDefault();erro.textContent='';if(x.apelido.value)return;
  const falta=['nome','email','pais','cidade','termos'].find(k=>!x[k].checkValidity()||(k!=='termos'&&!x[k].value.trim()));
  if(falta){erro.textContent=L[falta];x[falta].focus();return}
  // Painel aberto: leva os campos no fragmento, que não vai para o servidor. Os aceites são pedidos de novo lá.
  location.href=A.painel?painel():zap();
});

window.AVANTE.pagina={pt,x,zap,painel,comissao:T.comissao,site:T.site,erros:L,el,parado};
})();
