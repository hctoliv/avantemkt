(()=>{'use strict';
const A=window.AVANTE,B=document.body,fixa=B.dataset.moeda,$=s=>document.querySelector(s);
const BR=['Sao_Paulo','Bahia','Fortaleza','Recife','Belem','Manaus','Cuiaba','Campo_Grande','Porto_Velho','Boa_Vista','Rio_Branco','Maceio','Araguaina','Santarem','Noronha','Eirunepe'];
const guarda=v=>{try{if(v)localStorage.setItem('pais',v);return localStorage.getItem('pais')}catch(_){return null}};
const fuso=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(_){return''}};
const lugar=()=>{const z=fuso(),[r,c]=[z.split('/')[0],z.split('/').pop()];return r==='America'&&BR.includes(c)?'br':['Europe/Lisbon','Atlantic/Madeira','Atlantic/Azores'].includes(z)?'pt':'eu'};
function pinta(m){const t=A.moedas[m];
  document.querySelectorAll('[data-site]').forEach(e=>e.textContent=t.site);
  document.querySelectorAll('[data-com]').forEach(e=>{e.textContent=t.comissao||'Comissão em reais';e.classList.toggle('txtn',!t.comissao)});
  document.querySelectorAll('[data-com-frase]').forEach(e=>e.textContent=t.comissao||'comissão em reais');
  document.querySelectorAll('[data-so]').forEach(e=>e.hidden=(e.dataset.so==='valor')!==!!t.comissao);
}
const sel=$('#pais-topo');
if(!fixa){let p=guarda();const forca=new URLSearchParams(location.search).get('pais');if(['br','pt','eu'].includes(forca))p=forca;p=p||lugar();
  if(p==='pt'){location.replace('/pt/'+location.hash);return}
  sel.value=p;pinta(p==='br'?'BRL':'EUR');
}else pinta(fixa);
if(sel)sel.onchange=()=>{const v=guarda(sel.value)||sel.value;if(v==='pt')location.href='/pt/';else if(fixa)location.href='/?pais='+v;else pinta(v==='br'?'BRL':'EUR')};
if(A.url)document.querySelectorAll('[data-entrar]').forEach(e=>e.hidden=false);
const f=$('#f');if(!f)return;const erro=$('#erro');
// Acabou o prazo: o selo some e o cadastro fecha sozinho, para a oferta não mentir.
if($('[data-promo]')&&Date.now()>=Date.parse(A.fimPromo)){document.querySelectorAll('[data-promo]').forEach(e=>e.hidden=true);
  const fim=document.createElement('h3'),p=document.createElement('p'),z=document.createElement('a');fim.textContent='A oferta de janeiro terminou';p.textContent='Fale com a gente para saber das próximas.';z.textContent='Chamar no WhatsApp';z.className='bt';z.href='https://wa.me/'+A.zap;f.replaceChildren(fim,p,z);return}
if(!fixa){const fp=f.elements.pais;const ajusta=()=>{if(fp.value)pinta(fp.value==='Brasil'?'BRL':'EUR')};fp.onchange=ajusta}
f.addEventListener('submit',async e=>{e.preventDefault();erro.textContent='';const x=f.elements;if(x.apelido.value)return;
  const falta=[['nome','Escreva seu nome.'],['email','Escreva um e-mail válido.'],['pais','Escolha o país.'],['cidade','Escreva a cidade.'],['termos','Aceite as regras do programa para participar.']].find(([n])=>!x[n].checkValidity()||(n!=='termos'&&!x[n].value.trim()));
  if(falta){erro.textContent=falta[1];x[falta[0]].focus();return}
  const d={nome:x.nome.value.trim(),pais:x.pais.value,cidade:x.cidade.value.trim(),canal:B.dataset.canal,termos:'sim',versao:A.versaoTermos,emails:x.emails.checked?'sim':'nao'},email=x.email.value.trim();
  if(!A.url){location.href='https://wa.me/'+A.zap+'?text='+encodeURIComponent('Oi, quero indicar negócios sem site.\n\nNome: '+d.nome+'\nE-mail: '+email+'\nLocal: '+d.cidade+', '+d.pais+'\nLi e aceito as regras do programa.'+(x.emails.checked?'\nAceito receber novidades por e-mail.':''));return}
  const b=f.querySelector('button');b.disabled=true;
  try{const sb=supabase.createClient(A.url,A.chave,{auth:{flowType:'pkce'}});
    const r=await sb.auth.signInWithOtp({email,options:{data:d,emailRedirectTo:location.origin+'/painel/',captchaToken:window.turnstile?turnstile.getResponse():undefined}});
    if(r.error)throw r.error;f.replaceChildren(Object.assign(document.createElement('h3'),{textContent:'Confira seu e-mail'}),Object.assign(document.createElement('p'),{textContent:'Mandamos um link para '+email+'. É por ele que você entra na sua conta.'}));
  }catch(_){b.disabled=false;erro.textContent='Não deu para enviar agora. Espere um minuto e tente de novo.';if(window.turnstile)turnstile.reset()}
});
})();
