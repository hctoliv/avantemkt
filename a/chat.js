// Mini chat das páginas públicas. Roteiro fixo: responde às dúvidas do programa e preenche o mesmo formulário da página.
// Não guarda nem envia nada sozinho; a pessoa manda a mensagem no WhatsApp ou segue para o painel.
(()=>{'use strict';
const P=window.AVANTE.pagina;if(!P)return;const {pt,x,el,parado,comissao:C,site:S,erros}=P,A=window.AVANTE,z='https://wa.me/'+A.zap;
const L=pt?{botao:'Quer indicar?',auto:'Assistente automático',fechar:'Fechar',dica:'Conhece um negócio sem site ou com site antigo?',pergunte:'Escreva a sua dúvida',env:'Enviar',volta:'Voltar',menu:'Outra dúvida',
  oi:'Olá! Sou o assistente da Avante MKT.',oi2:`Conhece um negócio sem site ou com site muito antigo? Por cada site vendido e pago, recebe ${C}.`,
  q:{ir:'Quero indicar',como:'Como funciona?',calc:'Quanto recebo?',dono:'O que digo ao dono?',conf:'É de confiança?'},
  antigo:'Conta, sim: site que não funciona bem no telemóvel, está desatualizado ou não abre como deve ser. Envie-nos o endereço e confirmamos se a indicação é válida.',
  como:'Fala com o dono e pede autorização para nos dar o contacto. Nós criamos o site, atendemos e cobramos.',quando:'Recebe até 7 dias depois de o cliente pagar. Sem venda paga, não há comissão.',prazo:'A oferta vale para indicações feitas até 31 de janeiro de 2027. Se o cliente pagar depois, a comissão é sua na mesma.',gratis:'Participar é grátis. Nunca pedimos dinheiro para entrar.',
  conf:'A Avante MKT é uma empresa brasileira, CNPJ 63.200.319/0001-80. Não paga nada para participar, e só há comissão por site vendido e pago, nunca por convidar pessoas.',paga:'A forma de receber é combinada consigo no WhatsApp. Por aqui não pedimos dados bancários.',onde:'O dono pode ser de qualquer país. Esta oferta é para negócios na Europa.',gente:'Claro. Fale com a equipa no WhatsApp.',nao:'Essa eu não sei responder. Pode perguntar à equipa no WhatsApp.',
  calc:'Escolha quantos sites e veja a conta. Só contam os que forem vendidos e pagos.',sites:n=>n===1?'1 site pago':n+' sites pagos',
  dono:'Pode copiar esta mensagem. Ela já diz que recebe comissão.',msg:`Olá, tudo bem? Conheço a Avante MKT, que cria sites para negócios sem site ou com site antigo, por ${S}. Posso dar-lhes o seu contacto? Se avançar, eu recebo uma comissão.`,copia:'Copiar mensagem',copiou:'Copiada',
  tipo:'Boa! Que tipo de negócio é?',tipos:['Café ou restaurante','Barbearia','Cabeleireiro','Oficina','Loja','Outro'],cidade:'Em que cidade fica?',pais:'Em que país fica?',nome:'Agora os seus dados. Como se chama?',email:'Qual é o seu e-mail?',termos:'Leu e aceita as regras do programa e a política de privacidade?',aceito:'Li e aceito',regras:'Regras',priv:'Privacidade',emails:'Aceita receber e-mails da Avante MKT sobre indicações? Pode cancelar quando quiser.',sim:'Sim',nn:'Não',
  confere:'Confirme se está tudo certo.',resumo:'A sua indicação',r:['Negócio','Local','Nome','E-mail','E-mails da Avante'],vai:'Enviar no WhatsApp',cria:'Criar a minha conta',corrige:'Corrigir',fim:'Falta só carregar em enviar no WhatsApp. Respondemos por lá.',fimp:'Falta confirmar o seu e-mail para criar a conta.',linha:'Tipo de negócio'}
 :{botao:'Quer indicar?',auto:'Assistente automático',fechar:'Fechar',dica:'Conhece um negócio sem site ou com site antigo?',pergunte:'Escreva sua dúvida',env:'Enviar',volta:'Voltar',menu:'Outra dúvida',
  oi:'Oi! Sou o assistente da Avante MKT.',oi2:`Conhece um negócio sem site ou com site muito antigo? A cada site vendido e pago, você recebe ${C}.`,
  q:{ir:'Quero indicar',como:'Como funciona?',calc:'Quanto eu recebo?',dono:'O que falo pro dono?',conf:'É confiável?'},
  antigo:'Conta, sim: site que não funciona bem no celular, está desatualizado ou não abre direito. Mande o endereço, e a gente confirma se a indicação vale.',
  como:'Você fala com o dono e pede para passar o contato dele. A gente cria o site, atende e cobra.',quando:'Você recebe em até 7 dias depois que o cliente pagar. Sem venda paga, não há comissão.',prazo:'A oferta vale para indicações feitas até 31 de janeiro de 2027. Se o cliente pagar depois, a comissão é sua do mesmo jeito.',gratis:'Participar é grátis. A gente nunca pede dinheiro para entrar.',
  conf:'A Avante MKT é uma empresa brasileira, CNPJ 63.200.319/0001-80. Você não paga nada para participar, e só há comissão por site vendido e pago, nunca por convidar pessoas.',paga:'A forma de receber é combinada com você no WhatsApp. Por aqui a gente não pede dados bancários.',onde:C.startsWith('R')?'O negócio pode ser de qualquer cidade do Brasil. O trabalho é feito a distância.':'O dono pode ser de qualquer país. Esta oferta é para negócios na Europa.',gente:'Claro. Fale com a equipe no WhatsApp.',nao:'Essa eu não sei responder. Pergunte para a equipe no WhatsApp.',
  calc:'Escolha quantos sites e veja a conta. Só contam os que forem vendidos e pagos.',sites:n=>n===1?'1 site pago':n+' sites pagos',
  dono:'Pode copiar esta mensagem. Ela já avisa que você recebe comissão.',msg:`Oi, tudo bem? Conheço a Avante MKT, que cria sites para negócios sem site ou com site antigo, por ${S}. Posso passar o seu contato para eles? Se você fechar, eu recebo uma comissão.`,copia:'Copiar mensagem',copiou:'Copiada',
  tipo:'Boa! Que tipo de negócio é?',tipos:['Restaurante ou café','Barbearia','Salão','Oficina','Loja','Outro'],cidade:'Em qual cidade fica?',pais:'Em que país fica?',nome:'Agora seus dados. Qual é o seu nome?',email:'Qual é o seu e-mail?',termos:'Você leu e aceita as regras do programa e a política de privacidade?',aceito:'Li e aceito',regras:'Regras',priv:'Privacidade',emails:'Aceita receber e-mails da Avante MKT sobre indicações? Você pode sair quando quiser.',sim:'Sim',nn:'Não',
  confere:'Confira se está tudo certo.',resumo:'Sua indicação',r:['Negócio','Local','Nome','E-mail','E-mails da Avante'],vai:'Enviar no WhatsApp',cria:'Criar minha conta',corrige:'Corrigir',fim:'Falta só tocar em enviar no WhatsApp. A gente responde por lá.',fimp:'Falta confirmar seu e-mail para criar a conta.',linha:'Tipo de negócio'};

const B=document.body,bt=(t,onclick,className='')=>el('button',{type:'button',textContent:t,onclick,className}),lk=(t,href,className='')=>el('a',{textContent:t,href,target:'_blank',rel:'noopener',className});
const chama=bt(L.botao,()=>mostra(true),'chama'),fecha=bt('×',()=>mostra(false)),falas=el('div',{className:'falas'}),resp=el('div',{className:'resp'}),barra=el('i');
chama.setAttribute('aria-expanded','false');fecha.setAttribute('aria-label',L.fechar);falas.setAttribute('role','log');
const papo=el('section',{className:'papo',hidden:true},el('header',{},el('div',{className:'rosto'},el('img',{src:'/a/icone.svg',alt:''})),el('div',{},el('b',{textContent:'Avante MKT'}),el('span',{textContent:L.auto})),fecha),el('div',{className:'passo',ariaHidden:'true'},barra),falas,resp);
papo.setAttribute('role','dialog');papo.setAttribute('aria-label','Avante MKT');B.append(chama,papo);
const fundo=()=>{falas.scrollTop=falas.scrollHeight},poe=e=>{falas.append(e);fundo()},eu=t=>poe(el('p',{textContent:t,className:'eu'}));
// Fala com os três pontinhos antes; os botões somem enquanto isso, para ninguém tocar duas vezes.
const diz=async(...l)=>{resp.replaceChildren();for(const t of l){if(!parado){const d=el('p',{className:'pontos',ariaHidden:'true'},el('i'),el('i'),el('i'));poe(d);await new Promise(r=>setTimeout(r,Math.min(850,320+t.length*4)));d.remove()}poe(el('p',{textContent:t}))}};
const controles=(...l)=>{resp.replaceChildren(...l);fundo();if(!papo.hidden){const p=resp.querySelector('input,select')||resp.querySelector('button,a');p?.focus({preventScroll:true})}};
const fichas=(...l)=>el('div',{className:'fichas'},...l),anda=p=>barra.style.setProperty('--p',p+'%');
const campo=(rotulo,ok,antes)=>{const i=antes||el('input',{type:'text',maxLength:160,placeholder:rotulo,autocomplete:'off'});i.setAttribute('aria-label',rotulo);i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok(i)}});return el('div',{className:'linha'},i,bt(L.env,()=>ok(i),'cheio'))};

// Dúvidas
const limpa=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const temas=[['gente',/atendente|pessoa de verdade|humano|falar com (alguem|voces|a equipe|a equipa)|telefone|whats/],['conf',/golpe|confia|segur|piramide|cnpj|verdade|burla|fraude|empresa/],['antigo',/antig|velho|ja tem site|desatualiz|refazer/],['prazo',/ate quando|janeiro|prazo|acaba|termina|fevereiro/],['paga',/pix|banco|iban|mbway|mb way|transfer|sacar|saque|levant|como (eu )?recebo/],['quando',/quando|demora|dias/],['gratis',/gratis|gratuit|preciso pagar|tenho de pagar|pagar algo|taxa|custo/],['calc',/quanto|comissao|ganh|valor|preco|custa/],['dono',/dono|falo|digo|mensagem|abord/],['onde',/pais|cidade|brasileiro|portugues|onde/],['como',/como|funciona|faco|indic/]];
const ops=()=>controles(fichas(bt(L.q.ir,comeca,'cheio'),...['como','calc','dono','conf'].map(k=>bt(L.q[k],()=>{eu(L.q[k]);responde(k)}))),campo(L.pergunte,i=>{const t=i.value.trim();if(!t)return;eu(t);const n=limpa(t);responde((temas.find(([,r])=>r.test(n))||['nao'])[0],t)}));
const responde=async(k,t)=>{anda(0);
  if(k==='calc'){await diz(L.calc);poe(conta())}
  else if(k==='dono'){await diz(L.dono);const c=el('div',{className:'cartao'},el('span',{textContent:L.msg}));const b=bt(L.copia,async()=>{try{await navigator.clipboard.writeText(L.msg);b.textContent=L.copiou}catch(_){const s=getSelection();s.selectAllChildren(c.firstChild)}});c.append(b);poe(c)}
  else if(k==='como')await diz(L.como,L.quando);
  else if(k==='nao'||k==='gente'){await diz(L[k]);ops();resp.prepend(lk('WhatsApp',z+(k==='nao'?'?text='+encodeURIComponent(t):''),'zap'));return}
  else await diz(L[k]);
  ops()};
const conta=()=>{const [,m,v]=C.match(/^(\D+)(\d+)$/);let n=1;const tot=el('strong'),leg=el('span'),q=el('span',{},tot,leg);q.setAttribute('aria-live','polite');
  const pinta=()=>{tot.textContent=m+(n*v).toLocaleString('pt-BR');leg.textContent=L.sites(n);menos.disabled=n<2;mais.disabled=n>9},menos=bt('−',()=>{n--;pinta()}),mais=bt('+',()=>{n++;pinta()});
  menos.setAttribute('aria-label','Menos um site');mais.setAttribute('aria-label','Mais um site');pinta();return el('div',{className:'cartao'},el('div',{className:'conto'},menos,q,mais))};

// Indicação, um passo por vez
let tipo='',i=0;
const passos=()=>['tipo',...(x.pais.options.length>1?['pais']:[]),'cidade','nome','email','termos','emails','resumo'];
const comeca=()=>{eu(L.q.ir);i=0;passo()},segue=()=>{i++;passo()},volta=()=>{if(i){i--;passo()}else{anda(0);ops()}};
const passo=async()=>{const l=passos(),k=l[i],v=bt(L.volta,volta);anda(Math.round(100*(i+1)/l.length));
  if(k==='resumo')return resumo(v);await diz(L[k]);
  if(k==='tipo')controles(fichas(...L.tipos.map(t=>bt(t,()=>{tipo=t;eu(t);segue()})),v));
  else if(k==='termos')controles(fichas(bt(L.aceito,()=>{x.termos.checked=true;eu(L.aceito);segue()},'cheio'),lk(L.regras,'/termos.html'),lk(L.priv,'/privacidade.html'),v));
  else if(k==='emails')controles(fichas(...[[L.sim,true],[L.nn,false]].map(([t,s])=>bt(t,()=>{x.emails.checked=s;eu(t);segue()})),v));
  else{const c=x[k],e=c.tagName==='SELECT'?el('select',{},...[...c.options].map(o=>el('option',{textContent:o.text,value:o.value}))):el('input',{type:c.type,maxLength:c.maxLength,autocomplete:c.autocomplete||'off'});e.value=c.value;
    const er=el('p',{className:'erro'});er.setAttribute('role','alert');controles(campo(L[k],()=>{c.value=e.value.trim();if(!c.value||!c.checkValidity()){er.textContent=erros[k];e.focus();return}eu(c.value);segue()},e),er,fichas(v))}};
const resumo=async v=>{await diz(L.confere);const d=[tipo,x.cidade.value+', '+x.pais.value,x.nome.value,x.email.value,x.emails.checked?L.sim:L.nn];
  poe(el('div',{className:'cartao'},el('b',{textContent:L.resumo}),el('dl',{},...d.map((t,n)=>el('div',{},el('dt',{textContent:L.r[n]}),el('dd',{textContent:t}))))));poe(el('p',{textContent:A.painel?L.fimp:L.fim}));
  const a=A.painel?el('a',{textContent:L.cria,href:P.painel(),className:'cheio'}):lk(L.vai,P.zap('\n'+L.linha+': '+tipo),'zap');controles(a,fichas(bt(L.corrige,()=>{i=0;passo()}),bt(L.menu,()=>{anda(0);ops()})))};

let aberto=false;const dica=el('div',{className:'dica',hidden:true},bt(L.dica,()=>mostra(true)),bt('×',()=>{dica.hidden=true}));dica.lastChild.setAttribute('aria-label',L.fechar);B.append(dica);
const mostra=async v=>{papo.hidden=!v;chama.hidden=v;dica.hidden=true;chama.setAttribute('aria-expanded',v);if(!v){chama.focus({preventScroll:true});return}
  if(!aberto){aberto=true;fecha.focus();await diz(L.oi,L.oi2);ops()}else(resp.querySelector('input,select,button,a')||fecha).focus()};
papo.addEventListener('keydown',e=>{if(e.key==='Escape')mostra(false)});
const peq=matchMedia('(max-width:640px)'),vis=new Map();let noForm=true;const ve=()=>{noForm=vis.get('cadastro')||(peq.matches&&vis.get('hero'));chama.classList.toggle('some',!!noForm);if(noForm)dica.hidden=true};
const obs=new IntersectionObserver(l=>{l.forEach(o=>vis.set(o.target.id||'hero',o.isIntersecting));ve()},{threshold:.12});obs.observe(document.querySelector('#cadastro'));obs.observe(document.querySelector('.hero'));
let ja=false;try{ja=sessionStorage.getItem('dica')}catch(_){}
if(!ja)setTimeout(()=>{if(aberto||noForm)return;dica.hidden=false;try{sessionStorage.setItem('dica','1')}catch(_){}},7000);
})();
