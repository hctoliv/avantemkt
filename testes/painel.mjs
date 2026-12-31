// Percorre o painel num navegador de verdade, contra a cópia fechada. PLAYWRIGHT = pasta do pacote playwright. FOTOS = pasta para as telas (opcional).
import * as L from './laboratorio.mjs';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright');
const R=[],ok=(t,c,d='')=>{R.push(!!c);console.log((c?'ok     ':'FALHA  ')+t+(c?'':'  -> '+JSON.stringify(d)))};
const foto=async(p,n)=>process.env.FOTOS&&p.screenshot({path:process.env.FOTOS+'/'+n+'.png',fullPage:true});
let nav;const queixas=[];
async function aparelho(op={}){const c=await nav.newContext({viewport:{width:1280,height:850},locale:'pt-BR',...op});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('console',m=>['error','warning'].includes(m.type())&&queixas.push(m.text()));p.on('pageerror',e=>queixas.push(String(e)));p.on('dialog',d=>{queixas.push('alerta: '+d.message());d.dismiss()});return p}
async function entra(p,email,hash=''){await p.goto(L.URL_LAB+'/'+hash);const t0=Date.now();if(!hash)await p.fill('#email',email);await p.click('text=Receber código');await p.waitForSelector('#codigo');const c=await L.carta(email,t0);await p.fill('#codigo',c.codigo);await p.click('button.bt')}
const seis=async(p,seg)=>{await p.fill('#numeros',L.totp(seg));await p.click('form .bt')};
const espera=(p,t)=>p.waitForSelector('text='+t);
try{await L.liga();nav=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
const XSS='<img src=x onerror=alert(1)>';
const ana=await aparelho({viewport:{width:390,height:844},deviceScaleFactor:2});
await entra(ana,'ana@example.com','#'+new URLSearchParams({email:'ana@example.com',nome:'Ana Exemplo',pais:'Portugal',cidade:'Braga',canal:'geral',origem:'teste',pagina:'/pt/'}));
await espera(ana,'Falta pouco');ok('Os dados da página pública já vêm preenchidos',await ana.inputValue('#nome')==='Ana Exemplo');ok('E saem do endereço',!ana.url().includes('#'),ana.url());await foto(ana,'1-primeiro-acesso');
await ana.click('text=Criar conta');await espera(ana,'Aceite as regras para participar.');await ana.check('#termos');await ana.click('text=Criar conta');await espera(ana,'Oi, Ana');
await ana.click('nav >> text=Indicar');await ana.fill('#negocio',XSS);await ana.fill('#cidade','Braga');await ana.fill('#contato','912 345 678');await ana.check('#ok');await ana.click('text=Enviar indicação');await espera(ana,'Indicação recebida');ok('Script no nome do negócio vira texto',await ana.locator('.it img').count()===0&&await ana.locator('.it b').first().textContent()===XSS);
await ana.click('nav >> text=Início');await ana.click('text=Ligar 2 etapas');const segA=await ana.textContent('.seg');await foto(ana,'2-ligar-2-etapas');await ana.fill('#numeros','000000');await ana.click('form .bt');await espera(ana,'Código errado');await seis(ana,segA);await espera(ana,'2 etapas ligadas');
const idA=L.sql("select id from perfis where nome='Ana Exemplo'");

const eq=await aparelho();await entra(eq,'equipe@example.com');await eq.fill('#nome','Equipe Teste');await eq.fill('#pais','Brasil');await eq.fill('#cidade','São Paulo');await eq.check('#termos');await eq.click('text=Criar conta');await espera(eq,'Oi, Equipe');ok('Conta comum não vê o menu da equipe',await eq.locator('text=Aprovações').count()===0);
await eq.click('nav >> text=Meus dados');await eq.click('text=Ligar 2 etapas');const segE=await eq.textContent('.seg');await seis(eq,segE);await espera(eq,'2 etapas ligadas');L.sql("insert into administradores(id) select id from perfis where nome='Equipe Teste'");
await eq.reload();await eq.click('text=Aprovações');await espera(eq,'Contato: 912 345 678');await eq.click('text=Em conversa >> nth=0');await espera(eq,'Atualizado.');await eq.click('button:has-text("Fechou")');await espera(eq,'Fechou, falta pagar');
await eq.click('button:has-text("Cliente pagou")');await espera(eq,'Quanto o cliente pagou?');await foto(eq,'3-confirmar-pagamento');await eq.click('dialog .bt');await espera(eq,'Escolha a moeda.');await eq.selectOption('dialog select','EUR');await eq.fill('dialog #valor','500,00');await eq.click('dialog .bt');await espera(eq,'Liberar € 250');ok('A1: o botão mostra o valor',true);
await eq.click('button:has-text("Liberar € 250")');await espera(eq,'Liberar € 250?');await eq.click('dialog .bt');await espera(eq,'Comissão liberada no saldo');
L.sql("update public.fatores set confirmado_em=now()-interval '2 days'");
await ana.reload();await espera(ana,'Disponível para saque');await foto(ana,'4-saldo');await ana.click('text=Pedir saque');await Promise.race([espera(ana,'Saque pedido'),espera(ana,'Segunda etapa')]);if(await ana.locator('#numeros').count())await seis(ana,segA);await espera(ana,'Saque pedido');ok('Ana pede o saque com 2 etapas',true);
await eq.click('nav >> text=Aprovações');await espera(eq,'€ 250 para Ana Exemplo');const cartao=await eq.locator('.it').first().innerText();ok('A3: o saque mostra e-mail, número e indicação',/ana@example\.com/.test(cartao)&&/Saque nº 1/.test(cartao)&&/Indicação nº 1/.test(cartao),cartao);
await foto(eq,'5-aprovacoes');await eq.click('text=Já transferi');await espera(eq,'Você já transferiu');await foto(eq,'6-confirmar-saque');await eq.click('text=Cancelar');ok('Cancelar não paga',L.sql('select situacao from saques')==='pedido');await eq.click('text=Já transferi');await eq.click('dialog .bt');await espera(eq,'marcado como pago');
const so=await aparelho();await entra(so,'ana@example.com');await espera(so,'Segunda etapa');ok('Com 2 etapas ligadas, o e-mail sozinho não abre a conta',true);await seis(so,segA);await espera(so,'Oi, Ana');
// M4: 130 pendências, todas ao alcance
L.sql(`insert into indicacoes(pessoa,negocio,cidade,contato,moeda,dono_autorizou) select '${idA}','Loja '||g,'Braga','9130'||(10000+g),'EUR',true from generate_series(1,130) g`);
await eq.click('nav >> text=Aprovações');await espera(eq,'Loja 1');for(let i=0;i<2;i++){await eq.click('text=Mostrar mais >> visible=true');await eq.waitForFunction(n=>document.querySelectorAll('.it').length>=n,i?130:100)}ok('M4: as 130 pendências aparecem',await eq.locator('.it').count()===130,await eq.locator('.it').count());
for(const a of['Resolvidas','Pessoas','Registro','Saques','Meus dados']){await eq.click('nav >> text='+a);await eq.waitForSelector('nav [aria-current]:has-text("'+a+'")')}ok('Todas as telas abrem',await eq.locator('text=Não carregou').count()===0);
const fora=await aparelho();await fora.goto('about:blank');await fora.setContent(`<iframe src="${L.URL_LAB}/"></iframe>`);await fora.waitForTimeout(500);ok('M5: não abre dentro de outra página',!(await fora.frames()[1]?.locator('#email').count().catch(()=>0)));
const graves=queixas.filter(q=>!/status of 4\d\d|frame-ancestors|X-Frame|chrome-error/i.test(q));ok('Console sem erro nem script bloqueado',!graves.length,graves);
}catch(e){ok('O percurso foi até o fim',false,e.stack);for(const c of nav?.contexts()||[])for(const p of c.pages())console.log('  tela:',(await p.innerText('body').catch(()=>'')).slice(0,300).replace(/\n+/g,' | '))}
const n=R.filter(x=>!x).length;if(n)console.log('  console:',queixas.slice(0,8));console.log(`\n${R.length-n} de ${R.length} como esperado`);process.exitCode=n?1:0;await nav?.close();L.desliga();
