// Roda antes de a página aparecer: descobre onde a pessoa está, pelo fuso do aparelho, e escolhe a versão.
// Só a página inicial redireciona. Quem recebe o link de Portugal ou da França vê aquela página, de onde estiver.
// ?ver=br, ?ver=eu e ?ver=pt servem só para a equipe conferir. Quem decide o valor pago é a equipe, no painel.
(()=>{'use strict';
const BR=['Sao_Paulo','Bahia','Fortaleza','Recife','Belem','Manaus','Cuiaba','Campo_Grande','Porto_Velho','Boa_Vista','Rio_Branco','Porto_Acre','Maceio','Araguaina','Santarem','Noronha','Eirunepe'];
let z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(_){}
const ver=new URLSearchParams(location.search).get('ver'),h=document.documentElement,em=location.pathname.startsWith('/pt')?'pt':location.pathname.startsWith('/fr')?'fr':location.pathname.startsWith('/europa')?'europa':location.pathname.startsWith('/motoboys')||location.pathname.startsWith('/motoristas')?'moto':'geral';
const onde=['br','eu','pt'].includes(ver)?ver:/^(America|Brazil)\//.test(z)&&(BR.includes(z.split('/').pop())||z.startsWith('Brazil/'))?'br':['Europe/Lisbon','Atlantic/Madeira','Atlantic/Azores','Portugal'].includes(z)?'pt':'eu';
h.dataset.onde=onde;const fica=location.search+location.hash;
if(em==='geral'&&onde==='pt')location.replace('/pt/'+fica);
// Na França, a língua do aparelho escolhe: francês sem português abre /fr/; os demais, a página dos brasileiros.
else if(em==='geral'&&!ver&&z==='Europe/Paris'){const l=(navigator.languages||[navigator.language]).map(x=>String(x).slice(0,2));location.replace((l.includes('fr')&&!l.includes('pt')?'/fr/':'/fr/brasileiros/')+fica)}
else if(em==='geral'&&!ver&&onde==='eu'&&z.startsWith('Europe/'))location.replace('/europa/'+fica);
else if(em==='geral'&&onde==='br')h.classList.add('br');
})();
