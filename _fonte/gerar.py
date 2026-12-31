# Gera as páginas públicas. Rodar na raiz do repositório: python3 _fonte/gerar.py
import re,pathlib,sys
ZAP=pathlib.Path('_fonte/zap.svg').read_text().strip()
EMPRESA='CNPJ 63.200.319/0001-80'
CSP="default-src 'none'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://*.supabase.co; frame-src https://challenges.cloudflare.com; form-action 'self'; base-uri 'none'"
P=[('pecatto','Pecatto','Restaurante','https://hctoliv.github.io/hctoliv/pecatto/'),('hippos',"Hippo's Burger",'Hamburgueria','https://hctoliv.github.io/hctoliv/hippos-burger/'),('moria','Moriá Odontologia','Clínica odontológica','https://moriaodontologia.com.br/'),('alex','Alex Visagista','Barbearia','https://hctoliv.github.io/hctoliv/alex-visagista/'),('brothers','Brothers Tattoo','Estúdio de tatuagem','https://hctoliv.github.io/hctoliv/brothers-tattoo/'),('kiburguer','Kiburguer','Hamburgueria','https://hctoliv.github.io/hctoliv/kiburguer/')]
PAISES=['Portugal','Irlanda','Reino Unido','França','Itália','Espanha','Alemanha','Holanda','Bélgica','Suíça','Luxemburgo','Outro país da Europa','Brasil']
PG={
'geral':dict(arq='index.html',url='/',cls='',moeda='',canal='geral',titulo='Avante MKT | Indique um negócio sem site e receba por isso',desc='A Avante MKT cria sites para pequenos negócios. Quem indica recebe comissão por site vendido e pago.',
 sup='Programa de indicação da Avante MKT',h1='por negócio sem site que você indicar e virar cliente',sub='Você apresenta o dono. A gente cria o site, atende e cobra. Quando ele paga, a sua parte é liberada.',tels=['hippos','moria'],lugar='o país',sel='eu'),
'pt':dict(arq='pt/index.html',url='/pt/',cls='pt',moeda='EUR',canal='geral',titulo='Brasileiros em Portugal: € 250 por indicação | Avante MKT',desc='Mora em Portugal e conhece um negócio sem site? Indique e receba € 250 quando o site for vendido e pago.',
 sup='Para brasileiros que moram em Portugal',h1='por negócio sem site que você indicar em Portugal',sub='O café da esquina, o salão, a oficina. Você apresenta o dono, a gente cria o site. Ele pagou, os € 250 são seus.',tels=['kiburguer','moria'],lugar='Portugal',sel='pt'),
'moto':dict(arq='motoboys/index.html',url='/motoboys/',cls='moto',moeda='BRL',canal='motoboy',titulo='Motoboys: indique um negócio sem site | Avante MKT',desc='Você entrega em vários negócios por dia. Indique quem não tem site e receba comissão quando o site for vendido e pago.',
 sup='Para motoboys e entregadores',h1='por negócio sem site que você indicar e virar cliente',sub='Você passa em vários balcões por dia. Viu um que não tem site, apresenta o dono. A gente cria, atende e cobra.',tels=['hippos','nonna'],lugar='o Brasil',sel='br')}
def cab(t,d,url,cls,extra=''):
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}"><meta name="referrer" content="strict-origin-when-cross-origin">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="https://avantemkt.com.br{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:image" content="https://avantemkt.com.br/a/og-{cls or 'geral'}.jpg">
<link rel="icon" href="/a/icone.svg" type="image/svg+xml"><link rel="preload" href="/a/outfit-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/a/site.css?v=2">
</head>
'''
def rodape():
    e=f'<br>{EMPRESA}' if EMPRESA else ''
    return f'''<footer><div class="w"><div><img src="/a/logo-escuro.svg" alt="Avante MKT" width="152" height="30"><p>Criação de sites para pequenos negócios.<br>São Paulo, Brasil.{e}</p></div>
<div><b>Programa</b><a href="/">Página inicial</a><a href="/pt/">Portugal</a><a href="/termos.html">Regras do programa</a><a href="/privacidade.html">Privacidade</a></div>
<div><b>Contato</b><a href="https://wa.me/5511933706936">WhatsApp +55 11 93370-6936</a><a href="/tatuape.html">Sites para negócios em São Paulo</a></div></div></footer>'''
SCR='<script src="/a/config.js?v=2"></script><script src="/a/site.js?v=2"></script></body></html>\n'
def nav(sel,home):
    o=''.join(f'<option value="{v}"{" selected" if v==sel else ""}>{n}</option>' for v,n in [('eu','Europa, €'),('pt','Portugal, €'),('br','Brasil, R$')])
    return f'''<header class="nav"><div class="w"><a href="/" aria-label="Avante MKT, página inicial"><img src="/a/logo-claro.svg" alt="Avante MKT" width="142" height="28"></a>
<nav aria-label="Seções"><a href="{home}#projetos">Projetos</a><a href="{home}#como">Como funciona</a><a href="{home}#regras">Regras</a><a href="{home}#duvidas">Dúvidas</a></nav>
<div class="fim"><select id="pais-topo" aria-label="Onde fica o negócio">{o}</select><a data-entrar href="/painel/" hidden>Entrar</a><a class="bt m" href="{home}#cadastro">Quero indicar</a></div></div></header>'''
def pagina(k):
    g=PG[k];com,site=('€\u00a0250','€\u00a0500') if k!='moto' else ('Comissão em reais','R$\u00a0897')
    N=lambda c='n':f'<span class="{c}" data-com>{com}</span>'
    promo='<div class="selo" data-promo>Só em janeiro</div>' if k!='moto' else ''
    prazo='<p class="prazo" data-promo>Vale para indicações feitas até 31 de janeiro de 2027.</p>' if k!='moto' else ''
    duvida='<details data-promo><summary>Até quando posso indicar?</summary><p>Até 31 de janeiro de 2027. Se você indicar no prazo e o cliente pagar em fevereiro, a comissão é sua do mesmo jeito.</p></details>\n' if k!='moto' else ''
    tels=''.join(f'<img src="/img/{t}.webp" alt="" width="540" height="1169">' for t in g['tels'])
    proj=''.join(f'<a href="{u}" target="_blank" rel="noopener"><img src="/img/d-{i}.webp" alt="Site {n}" width="720" height="450" loading="lazy"><span><b>{n}</b><span>{t}</span></span></a>' for i,n,t,u in P)
    ps={'pt':['Portugal'],'moto':['Brasil']}.get(k,PAISES)
    ops=('' if len(ps)==1 else '<option value="">Escolha</option>')+''.join(f'<option>{x}</option>' for x in ps)
    return cab(g['titulo'],g['desc'],g['url'],g['cls'])+f'''<body class="{g['cls']}" data-moeda="{g['moeda']}" data-canal="{g['canal']}">
{nav(g['sel'],g['url'])}
<main>
<section class="hero"><div class="w"><div class="txt"><div class="sup">{g['sup']}</div>{promo}
<h1>{N()}{g['h1']}</h1><p>{g['sub']}</p><a class="bt" href="#cadastro">Quero indicar</a>{prazo}</div>
<div class="tels" aria-hidden="true">{tels}</div></div></section>
<section class="sec pre"><div class="w"><div class="cab"><h2>Metade do valor do site é de quem indicou</h2></div>
<div class="conta"><div class="barra" data-so="valor"><div class="voce"><span>Fica com você</span><b data-com>{com}</b></div><div class="nos"><span>Fica com a Avante, que cria o site</span><b data-com>{com}</b></div></div>
<p><span data-so="valor">O cliente paga <b data-site>{site}</b> pelo site. A divisão é a mesma em toda venda.</span><span data-so="sem" hidden>O site custa <b data-site>{site}</b>. O valor da sua comissão em reais a gente confirma no WhatsApp antes da primeira indicação.</span></p></div></div></section>
<section class="sec" id="projetos"><div class="w"><div class="cab"><h2>Sites que a gente cria</h2><p class="mu">Abra qualquer um e veja funcionando. É este nível de trabalho que você vai indicar.</p></div><div class="proj">{proj}</div><p class="nota">A seleção inclui prévias que criamos para apresentar ao negócio.</p></div></section>
<section class="sec cz" id="como"><div class="w"><div class="cab"><h2>Como funciona</h2></div><ol class="passos">
<li><span class="q">Você</span><h3>Encontra o negócio</h3><p class="mu">Um lugar que você conhece e que ainda não tem site.</p></li>
<li><span class="q">Você</span><h3>Fala com o dono</h3><p class="mu">Ele autoriza o contato e sabe que você recebe comissão.</p></li>
<li><span class="q">Avante</span><h3>Cria e vende o site</h3><p class="mu">A gente conversa, apresenta, coloca no ar e cobra.</p></li>
<li><span class="q">Avante</span><h3>Paga a sua parte</h3><p class="mu">Em até 7 dias depois que o cliente pagar.</p></li></ol></div></section>
<section class="sec" id="regras"><div class="w"><div class="cab"><h2>Regras do programa</h2></div><div class="duas"><div><h3>Você recebe quando</h3><ul><li>O dono autorizou você a passar o contato.</li><li>O negócio fechou o site com a Avante.</li><li>O cliente pagou.</li></ul></div>
<div class="nao"><h3>Não existe comissão</h3><ul><li>Por negócio que não fechou ou não pagou.</li><li>Por convidar outras pessoas para indicar.</li><li>Por contato passado sem autorização do dono.</li></ul></div></div><p class="nota"><a href="/termos.html">Leia as regras completas</a></p></div></section>
<section class="sec cz" id="duvidas"><div class="w faq"><h2>Dúvidas</h2><div>
<details open><summary>Preciso pagar alguma coisa?</summary><p>Não. Participar é grátis, e você não compra nada.</p></details>
<details><summary>Quantos negócios posso indicar?</summary><p>Quantos você quiser. Cada site vendido e pago gera uma comissão.</p></details>
{duvida}<details><summary>Preciso entender de site?</summary><p>Não. Você faz a apresentação, e a gente responde às perguntas do dono.</p></details>
<details><summary>{"O dono precisa ser brasileiro?" if k!="moto" else "O negócio precisa ser de São Paulo?"}</summary><p>{"Não. O dono pode ser de qualquer país." if k!="moto" else "Não. O trabalho é todo feito a distância."} O valor da comissão é o do país onde fica o negócio.</p></details>
<details><summary>O que vocês fazem com os meus dados?</summary><p>Usamos só para cuidar das suas indicações. Não vendemos nem repassamos. <a href="/privacidade.html">Leia a política de privacidade</a>.</p></details></div></div></section>
<section class="sec cad" id="cadastro"><div class="w"><div><span class="gr" data-com>{com}</span><h2>por site vendido e pago</h2>{prazo}</div>
<form id="f" novalidate><h3>Quero indicar</h3>
<label for="nome">Seu nome<input id="nome" name="nome" autocomplete="name" required maxlength="80"></label>
<label for="email">Seu e-mail<input id="email" name="email" type="email" autocomplete="email" required maxlength="120"></label>
<div class="lin"><label for="pais">País do negócio<select id="pais" name="pais" required>{ops}</select></label><label for="cidade">Cidade do negócio<input id="cidade" name="cidade" required maxlength="80"></label></div>
<label class="ok"><input type="checkbox" id="termos" name="termos" required><span>Li e aceito as <a href="/termos.html" target="_blank">regras do programa</a> e a <a href="/privacidade.html" target="_blank">política de privacidade</a>.</span></label>
<label class="ok"><input type="checkbox" id="emails" name="emails"><span>Quero receber novidades por e-mail. É opcional, e posso sair quando quiser.</span></label>
<label class="mel" aria-hidden="true">Não preencha<input name="apelido" tabindex="-1" autocomplete="off"></label>
<p class="erro" id="erro" role="alert"></p><button class="bt" type="submit">{ZAP}Continuar no WhatsApp</button></form></div></section>
</main>
{rodape()}{SCR}'''
TERMOS='''<h1>Regras do programa</h1><p class="mu">Válidas desde 31 de dezembro de 2026.</p>
<h2>Quem pode participar</h2><p>Qualquer pessoa com 18 anos ou mais. Participar é grátis e não cria vínculo de emprego, sociedade ou exclusividade com a Avante MKT.</p>
<h2>Como indicar</h2><p>Você só passa o contato de um negócio depois que o dono autorizar. Ele também precisa saber que você recebe comissão se fechar o site.</p>
<h2>Quanto você recebe</h2><p>Na Europa, o site custa € 500 e a comissão é de € 250. No Brasil, o site custa R$ 897 e a comissão é paga em reais, no valor confirmado com você antes da primeira indicação. Vale o país onde fica o negócio.</p>
<h2>Até quando vale</h2><p>Esta oferta vale para indicações recebidas até 31 de janeiro de 2027. Quem indicar dentro do prazo recebe a comissão mesmo que o cliente feche ou pague depois dessa data.</p>
<h2>Quando você recebe</h2><p>A comissão é liberada depois que o cliente paga o site e a Avante MKT confere o pagamento. Você recebe em até 7 dias depois que o cliente pagar. Sem venda paga, não há comissão.</p>
<h2>O que não gera comissão</h2><ul><li>Convidar outras pessoas para participar.</li><li>Passar contato sem autorização do dono.</li></ul>
<h2>Se o mesmo negócio for indicado duas vezes</h2><p>Vale a primeira indicação recebida.</p>
<h2>Impostos</h2><p>Cada participante declara o que recebe conforme as regras do país onde mora.</p>
<h2>Mudanças</h2><p>Se uma regra mudar, avisamos aqui. O que você já indicou segue a regra do dia da indicação.</p>'''
PRIV='''<h1>Privacidade</h1><p class="mu">Atualizada em 31 de dezembro de 2026.</p>
<h2>Quem cuida dos seus dados</h2><p>A Avante MKT, em São Paulo, Brasil.'''+(' '+EMPRESA+'.' if EMPRESA else '')+''' Fale com a gente pelo <a href="https://wa.me/5511933706936">WhatsApp +55 11 93370-6936</a>.</p>
<h2>O que guardamos</h2><ul><li>De quem indica: nome, e-mail, país, cidade, a data em que aceitou as regras e o histórico de indicações.</li><li>Do negócio indicado: nome, cidade e o contato que o dono autorizou passar.</li></ul><p>Não pedimos senha, documento nem dados bancários por este site.</p>
<h2>Para que usamos</h2><ul><li>Cuidar das indicações e pagar as comissões, que é o combinado com você.</li><li>Mandar novidades por e-mail, só se você marcar essa opção. Você pode sair quando quiser.</li></ul>
<h2>Com quem compartilhamos</h2><p>Não vendemos dados. As mensagens passam pelo WhatsApp, e os dados podem ser tratados no Brasil e nos países dos serviços que usamos para manter o site.</p>
<h2>Por quanto tempo</h2><p>Enquanto você participar do programa. Depois, só o que a lei manda guardar sobre pagamentos.</p>
<h2>Seus direitos</h2><p>Você pode ver, corrigir, levar ou apagar seus dados, e retirar uma autorização. É só pedir pelo contato acima. Você também pode reclamar à autoridade de proteção de dados do seu país.</p>
<h2>Neste aparelho</h2><p>O site guarda só o país que você escolheu, para mostrar a moeda certa. Não usamos cookies de anúncio.</p>'''
def doc(t,c,u): return cab(t+' | Avante MKT',t+' da Avante MKT.',u,'')+f'<body data-moeda="EUR"><header class="nav"><div class="w"><a href="/"><img src="/a/logo-claro.svg" alt="Avante MKT" width="142" height="28"></a><div class="fim"><a href="/">Voltar</a></div></div></header><main class="w doc">{c}</main>{rodape()}</body></html>\n'
for k,g in PG.items():
    pathlib.Path(g['arq']).parent.mkdir(exist_ok=True);open(g['arq'],'w').write(pagina(k))
open('termos.html','w').write(doc('Regras do programa',TERMOS,'/termos.html'));open('privacidade.html','w').write(doc('Privacidade',PRIV,'/privacidade.html'))
