# Gera as páginas públicas. Rodar na raiz do repositório: python3 _fonte/gerar.py
import re,pathlib,sys
ZAP=pathlib.Path('_fonte/zap.svg').read_text().strip()
EMPRESA='CNPJ 63.200.319/0001-80'
CSP="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; frame-src 'none'; form-action 'self'; base-uri 'none'"
# Marcas fictícias, só para mostrar estilo. Não trocar por trabalho de cliente.
P=[('barbearia','Fio Rente','Barbearia'),('padaria','Côdea & Lume','Padaria'),('salao','Mecha Solta','Salão de beleza'),('oficina','Torque Nove','Oficina'),('florista','Caule Solto','Florista'),('grelha','Brasa Mansa','Churrascaria')]
PAISES=['Portugal','Irlanda','Reino Unido','França','Itália','Espanha','Alemanha','Holanda','Bélgica','Suíça','Luxemburgo','Outro país da Europa']
PG={
'geral':dict(arq='index.html',url='/',cls='',moeda='',canal='geral',titulo='Avante MKT | Indique um negócio sem site ou com site antigo',desc='A Avante MKT cria sites para pequenos negócios. Quem indica recebe comissão por site vendido e pago.',
 sup='Programa de indicação da Avante MKT',h1='por negócio que você indicar e virar cliente',sub='Vale para quem não tem site ou tem um site muito antigo. Você apresenta o dono, a gente cria o site e cobra. Ele pagou, a sua parte é liberada.',tels=['barbearia','salao'],lugar='o país',sel='eu'),
'pt':dict(arq='pt/index.html',url='/pt/',cls='pt',moeda='EUR',canal='geral',titulo='Avante MKT | Sites para pequenos negócios em Portugal',desc='Criamos sites para pequenos negócios. Quem nos apresenta um cliente em Portugal recebe uma comissão quando o site é vendido e pago.',
 sup='Para brasileiros que vivem em Portugal',h1='por negócio que indicar em Portugal',sub='Vale para quem não tem site ou tem um site muito antigo. Apresente-nos o dono e nós criamos o site. Quando ele pagar, os € 250 são seus.',tels=['padaria','florista'],lugar='Portugal',sel='pt'),
'fr':dict(arq='fr/brasileiros/index.html',url='/fr/brasileiros/',cls='fr',og='frbr',outra=('/fr/','fr','Français'),moeda='EUR',canal='geral',titulo='Avante MKT | Sites para pequenos negócios na França',desc='A gente cria sites para pequenos negócios. Quem apresenta um cliente na França recebe uma comissão quando o site é vendido e pago.',
 sup='Para brasileiros que moram na França',h1='por negócio que você indicar na França',sub='Vale para quem não tem site ou tem um site muito antigo. Você apresenta o dono, a gente cria o site e cobra. Ele pagou, os € 250 são seus.',tels=['salao','florista'],lugar='a França',sel='fr'),
'fra':dict(arq='fr/index.html',url='/fr/',cls='fr',lg='fr-FR',outra=('/fr/brasileiros/','pt-BR','Português'),moeda='EUR',canal='geral',titulo='Avante MKT | Sites pour petits commerces en France',desc='Nous créons des sites pour les petits commerces. Si vous nous présentez un client en France, vous recevez une commission quand le site est vendu et payé.',
 sup='Programme de recommandation en France',h1='par commerce recommandé qui devient client',sub='Sans site, ou avec un site très ancien ? Présentez-nous le patron. Il paie son site, vous recevez 250 €.',tels=['salao','florista'],lugar='la France',sel='fr'),
'eur':dict(arq='europa/index.html',url='/europa/',cls='',og='europa',moeda='EUR',canal='geral',titulo='Avante MKT | Sites para pequenos negócios na Europa',desc='A gente cria sites para pequenos negócios. Quem apresenta um cliente na Europa recebe uma comissão quando o site é vendido e pago.',
 sup='',h1='',sub='',tels=['barbearia','salao'],lugar='a Europa',sel='eu'),
'moto':dict(arq='motoboys/index.html',url='/motoboys/',cls='moto',moeda='BRL',canal='motoboy',titulo='Motoboys: indique negócios e receba R$ 375 | Avante MKT',desc='Você entrega em vários negócios por dia. Indique quem não tem site, ou tem um muito antigo, e receba comissão quando o site for vendido e pago.',
 sup='Para motoboys e entregadores',h1='por negócio que você indicar e virar cliente',sub='Você passa em vários balcões por dia. Viu um sem site ou com site muito antigo, apresenta o dono. A gente cria, atende e cobra.',tels=['grelha','oficina'],lugar='o Brasil',sel='br'),
'app':dict(arq='motoristas/index.html',url='/motoristas/',cls='app',moeda='BRL',canal='motorista',titulo='Motorista de aplicativo: indique negócios e receba R$ 375 | Avante MKT',desc='Conheceu um dono de negócio na corrida? Indique quem não tem site, ou tem um muito antigo, e receba R$ 375 quando o site for vendido e pago.',
 sup='Para motoristas de aplicativo',h1='por negócio que você indicar e virar cliente',sub='Dono de negócio também anda de aplicativo. Se ele não tem site, ou tem um muito antigo, você apresenta. A gente cria, atende e cobra.',tels=['padaria','barbearia'],lugar='o Brasil',sel='br')}
BRA={'moto','app'} # páginas só do Brasil, em reais
def cab(t,d,url,cls,extra='',lg='',og=''):
    lg=lg or ('pt-PT' if cls=='pt' else 'pt-BR')
    return f'''<!DOCTYPE html>
<html lang="{lg}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}"><meta name="referrer" content="strict-origin-when-cross-origin">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="https://avantemkt.com.br{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="{lg.replace("-","_")}"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:image" content="https://avantemkt.com.br/a/og-{og or cls or 'geral'}.jpg">
<link rel="icon" href="/a/icone.svg" type="image/svg+xml"><link rel="preload" href="/a/outfit-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/a/site.css?v=14">{extra}
</head>
'''
def rodape():
    e=f'<br>{EMPRESA}' if EMPRESA else ''
    return f'''<footer><div class="w"><div><img src="/a/logo-escuro.svg" alt="Avante MKT" width="152" height="30"><p>Criação de sites para pequenos negócios.<br>São Paulo, Brasil.{e}</p></div>
<div><b>Programa</b><a href="/">Página inicial</a><a href="/termos.html">Regras do programa</a><a href="/privacidade.html">Privacidade</a></div>
<div><b>Contato</b><p>Dúvidas? Fale com a gente.</p><a href="https://wa.me/5511933706936">WhatsApp +55 11 93370-6936</a></div></div></footer>'''
SCR='<script src="/a/config.js?v=14"></script><script src="/a/site.js?v=14"></script><script src="/a/chat.js?v=14"></script></body></html>\n'
def faixa(com,k):
    i=[('Só em janeiro',1),(f'<b data-com>{com}</b> por site vendido e pago',0),('Indique até 31 de janeiro',1),('Participar é grátis',0),('Receba em até 7 dias depois do pagamento do cliente',0)]
    g=''.join(f'<span{" data-promo" if p else ""}>{t}</span>' for t,p in i)
    return f'<div class="faixa"><div class="corre"><div>{g}</div><div aria-hidden="true">{g}</div></div><button type="button" id="pausa" aria-label="Pausar as frases" aria-pressed="false"><i></i></button></div>'
def nav(sel,home,outra=None):
    ln=f'<a class="lg" href="{outra[0]}" hreflang="{outra[1]}" lang="{outra[1]}">{outra[2]}</a>' if outra else ''
    return f'''<header class="nav"><div class="w"><a href="/" aria-label="Avante MKT, página inicial"><img src="/a/logo-claro.svg" alt="Avante MKT" width="142" height="28"></a>
<nav aria-label="Seções"><a href="{home}#projetos">Projetos</a><a href="{home}#como">Como funciona</a><a href="{home}#regras">Regras</a><a href="{home}#duvidas">Dúvidas</a></nav>
<div class="fim">{ln}<a data-entrar href="/painel/" hidden>Entrar</a><a class="bt m" href="{home}#cadastro">Quero indicar</a></div></div></header>'''
# Páginas com o trabalho em primeiro lugar, quem responde e como se paga. T: textos por página.
RECEITA='https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/cnpjreva_solicitacao.asp'
FOTO=pathlib.Path('a/hector.jpg').exists()
INSTA='<a href="https://www.instagram.com/oliveirvv/" target="_blank" rel="noopener">@oliveirvv</a>'
SER={
'pt':dict(faixa=['Sites para pequenos negócios','Preço fixo de € 500','Desenho próprio para cada negócio','Pensado para o telemóvel','Comissão para quem nos apresenta um cliente'],
 sup='Avante MKT, criação de sites',h1='Criamos sites para pequenos negócios',p='Conhece um negócio em Portugal sem site, ou com um site muito antigo? Apresente-nos o dono. Se ele ficar com o site, a sua comissão é de <b data-com>€ 250</b>.',cta='Apresentar um negócio',ass='<b>Hector</b>, da Avante MKT',
 qh='Quem está por trás',q=['Sou o Hector, da Avante MKT. Criamos sites para pequenos negócios, a partir de São Paulo, no Brasil, e trabalhamos à distância com clientes na Europa.','Quando nos apresenta um negócio, somos nós que falamos com o dono, criamos o site e cobramos. A sua parte é a apresentação.'],
 dl=[('Marca','Avante MKT'),('CNPJ, o NIF das empresas no Brasil','63.200.319/0001-80'),('WhatsApp','+55 11 93370-6936'),('Instagram',INSTA)],ver='Consultar o CNPJ na Receita Federal',fale='Falar no WhatsApp',foto='Hector, da Avante MKT',
 ph='Como é feito o pagamento',pl=[('Preço do site','<b data-site>€ 500</b>, pago pelo dono do negócio à Avante.'),('A sua comissão','<b data-com>€ 250</b> por site vendido e pago.'),('Quando recebe','Até 7 dias depois de o cliente pagar.'),('Como recebe','A forma de pagamento é combinada consigo no WhatsApp.'),('Sem venda','Se o dono não comprar ou não pagar, não há comissão.')],
 nh='O que nunca pedimos',n=['Dinheiro para participar.','Palavras-passe ou dados do cartão.','Que convide outras pessoas para indicar.','O contacto de alguém que não autorizou.'],
 prazo='Condições válidas para apresentações feitas até 31 de janeiro de 2027.',ch='Apresente-nos um negócio',cp='Preencha os seus dados e continue a conversa connosco no WhatsApp.',nav=['Quem somos','Projetos','Como funciona','Pagamento'],regras='Leia as regras completas'),
'fr':dict(faixa=['Sites para pequenos negócios','Preço fixo de € 500','Desenho próprio para cada negócio','Feito para abrir bem no celular','Comissão para quem apresenta um cliente'],
 sup='Avante MKT, criação de sites',h1='A gente cria sites para pequenos negócios',p='Conhece um negócio na França sem site, ou com um site muito antigo? Apresente o dono para a gente. Se ele fechar o site, a sua comissão é de <b data-com>€ 250</b>.',cta='Apresentar um negócio',ass='<b>Hector</b>, da Avante MKT',
 qh='Quem está por trás',q=['Sou o Hector, da Avante MKT. A gente cria sites para pequenos negócios, de São Paulo, no Brasil, e trabalha a distância com clientes na Europa.','Quando você apresenta um negócio, a gente fala com o dono, cria o site e cobra. A sua parte é a apresentação.'],
 dl=[('Marca','Avante MKT'),('CNPJ','63.200.319/0001-80'),('WhatsApp','+55 11 93370-6936'),('Instagram',INSTA)],ver='Consultar o CNPJ na Receita Federal',fale='Falar no WhatsApp',foto='Hector, da Avante MKT',
 ph='Como é o pagamento',pl=[('Preço do site','<b data-site>€ 500</b>, pago pelo dono do negócio para a Avante.'),('Sua comissão','<b data-com>€ 250</b> por site vendido e pago.'),('Quando você recebe','Em até 7 dias depois que o cliente pagar.'),('Como você recebe','A forma de pagamento é combinada com você no WhatsApp.'),('Sem venda','Se o dono não comprar ou não pagar, não há comissão.')],
 nh='O que a gente nunca pede',n=['Dinheiro para participar.','Senha ou dados do cartão.','Que você convide outras pessoas para indicar.','O contato de quem não autorizou.'],
 prazo='Condições válidas para apresentações feitas até 31 de janeiro de 2027.',ch='Apresente um negócio',cp='Preencha seus dados e continue a conversa com a gente no WhatsApp.',nav=['Quem somos','Projetos','Como funciona','Pagamento'],regras='Leia as regras completas'),
'fra':dict(faixa=['Des sites pour les petits commerces','Prix fixe de 500 €','Un design propre à chaque commerce','Pensé pour le mobile','Une commission si vous nous présentez un client'],
 sup='Avante MKT, création de sites',h1='Nous créons des sites pour les petits commerces',p='Vous connaissez un commerce en France sans site, ou avec un site très ancien ? Présentez-nous le patron. S’il achète le site, votre commission est de <b data-com>250 €</b>.',cta='Présenter un commerce',ass='<b>Hector</b>, d’Avante MKT',
 qh='Qui est derrière',q=['Je suis Hector, d’Avante MKT. Nous créons des sites pour les petits commerces depuis São Paulo, au Brésil, et nous travaillons à distance avec des clients en Europe.','Quand vous nous présentez un commerce, c’est nous qui échangeons avec le patron, créons le site et encaissons. Votre rôle, c’est la présentation.'],
 dl=[('Marque','Avante MKT'),('CNPJ, le numéro d’entreprise au Brésil','63.200.319/0001-80'),('WhatsApp','+55 11 93370-6936'),('Instagram',INSTA)],ver='Vérifier le CNPJ auprès du fisc brésilien',fale='Écrire sur WhatsApp',foto='Hector, d’Avante MKT',
 ph='Comment se passe le paiement',pl=[('Prix du site','<b data-site>500 €</b>, payés par le patron à Avante.'),('Votre commission','<b data-com>250 €</b> par site vendu et payé.'),('Quand','Sous 7 jours après le paiement du client.'),('Comment','Nous convenons du mode de versement avec vous sur WhatsApp.'),('Sans vente','Si le patron n’achète pas ou ne paie pas, il n’y a pas de commission.')],
 nh='Ce que nous ne demandons jamais',n=['De l’argent pour participer.','Un mot de passe ou des données de carte.','D’inviter d’autres personnes à recommander.','Le contact de quelqu’un qui n’a pas donné son accord.'],
 prazo='Conditions valables pour les présentations faites jusqu’au 31 janvier 2027.',ch='Présentez-nous un commerce',cp='Remplissez vos coordonnées et poursuivez la conversation avec nous sur WhatsApp.',nav=['Qui sommes-nous','Exemples','Comment ça marche','Paiement'],regras='Lire les règles complètes')}
SER['eur']={**SER['fr'],'p':SER['fr']['p'].replace('Conhece um negócio na França','Mora na Europa e conhece um negócio')}
assert 'Mora na Europa' in SER['eur']['p']
# Portugal e França só trocam para este modelo quando a foto existir (decisão do Hector em 31/12/2026).
NOVAS=set(SER) if FOTO else {'eur'}
def serio(k,h):
    t=SER[k];u=PG[k]['url'];sub=lambda a,b,x:re.sub(a,lambda _:b,x,count=1,flags=re.S)
    def troca(a,b):
        nonlocal h
        n=sub(a,b,h);assert n!=h,(k,a[:50]);h=n
    foto=lambda c:f'<img class="{c}" src="/a/hector.jpg" alt="{t["foto"]}" width="640" height="800">' if FOTO else ''
    g=''.join(f'<span>{x}</span>' for x in t['faixa'])
    troca(r'<div class="corre">.*?</div></div>',f'<div class="corre"><div>{g}</div><div aria-hidden="true">{g}</div></div>')
    a,b,c,d=t['nav']
    troca(r'(?<=<nav aria-label="Seções">).*?(?=</nav>)',f'<a href="{u}#quem">{a}</a><a href="{u}#projetos">{b}</a><a href="{u}#como">{c}</a><a href="{u}#regras">{d}</a>')
    troca(r'(?<=#cadastro">)Quero indicar',t['cta'])
    troca(r'<div class="txt">.*?(?=<div class="tels")',f'<div class="txt"><div class="sup">{t["sup"]}</div><h1 class="obra">{t["h1"]}</h1><p>{t["p"]}</p><a class="bt" href="#cadastro">{t["cta"]}</a><a class="ass" href="#quem">{foto("rostinho")}<span>{t["ass"]}<small>CNPJ 63.200.319/0001-80</small></span></a></div>\n')
    dl=lambda l:''.join(f'<div><dt>{x}</dt><dd>{y}</dd></div>' for x,y in l)
    troca(r'<section class="sec pre">.*?</section>',f'<section class="sec pre" id="quem"><div class="w quem{"" if FOTO else " semfoto"}">{foto("retrato")}<div><h2>{t["qh"]}</h2>{"".join(f"<p>{x}</p>" for x in t["q"])}<dl>{dl(t["dl"])}</dl><p class="links"><a href="https://wa.me/5511933706936">{t["fale"]}</a><a href="{RECEITA}" target="_blank" rel="noopener">{t["ver"]}</a></p></div></div></section>')
    troca(r'<section class="sec" id="regras">.*?</section>',f'<section class="sec" id="regras"><div class="w"><div class="cab"><h2>{t["ph"]}</h2></div><div class="duas"><dl>{dl(t["pl"])}</dl><div class="nao"><h3>{t["nh"]}</h3><ul>{"".join(f"<li>{x}</li>" for x in t["n"])}</ul></div></div><p class="nota">{t["prazo"]} <a href="/termos.html">{t["regras"]}</a></p></div></section>')
    troca(r'<span class="gr" data-com>.*?(?=</div>\n<form)',f'<h2 class="fecho">{t["ch"]}</h2><p>{t["cp"]}</p>')
    troca(r'<h3>Quero indicar</h3>',f'<h3>{t["cta"]}</h3>')
    return h.replace('€ ','€\u00a0').replace(' €','\u00a0€')
def pagina(k):
    g=PG[k];com,site=('€\u00a0250','€\u00a0500') if k not in BRA else ('R$\u00a0375','R$\u00a0897')
    resto='€\u00a0250' if k not in BRA else 'R$\u00a0522'
    H={'EUR':'<h2 data-m="EUR">Metade do valor do site é de quem indicou</h2>','BRL':'<h2 data-m="BRL"%s>De cada site de R$\u00a0897, R$\u00a0375 são seus</h2>'%('' if k in BRA else ' hidden')}
    meio=H['BRL'] if k in BRA else H['EUR'] if k in ('pt','fr','fra') else H['EUR']+H['BRL']
    N=lambda c='n':f'<span class="{c}" data-com>{com}</span>'
    promo='<div class="selo" data-promo>Só em janeiro</div>' 
    prazo='<p class="prazo" data-promo>Vale para indicações feitas até 31 de janeiro de 2027.</p>'
    duvida='<details data-promo><summary>Até quando posso indicar?</summary><p>Até 31 de janeiro de 2027. Se você indicar no prazo e o cliente pagar em fevereiro, a comissão é sua do mesmo jeito.</p></details>\n'
    europa='<details><summary>Vale em qualquer país da Europa?</summary><p>Vale. Os valores são em euros em todos os países, também no Reino Unido e na Suíça.</p></details>\n' if k=='eur' else ''
    uber='<details><summary>Isso é da Uber ou da 99?</summary><p>Não. É um programa da Avante MKT, sem ligação com nenhum aplicativo de transporte.</p></details>\n' if k=='app' else ''
    tels=''.join(f'<img src="/img/ex/{t}.webp" alt="" width="540" height="1169">' for t in g['tels'])
    proj=''.join(f'<figure><img src="/img/ex/d-{i}.webp" alt="Exemplo de site para {t.lower()}" width="1080" height="675" loading="lazy"><figcaption><b>{n}</b><span>{t} · Exemplo</span></figcaption></figure>' for i,n,t in P)
    ps={'pt':['Portugal'],'fr':['França'],'fra':['França'],'moto':['Brasil'],'app':['Brasil']}.get(k,PAISES)
    ops=('' if len(ps)==1 else '<option value="">Escolha</option>')+''.join(f'<option>{x}</option>' for x in ps)
    h=cab(g['titulo'],g['desc'],g['url'],g['cls'],'<script src="/a/lugar.js?v=14"></script>',g.get('lg',''),g.get('og',''))+f'''<body class="{g['cls']}" data-moeda="{g['moeda']}" data-canal="{g['canal']}">
{faixa(com,k)}{nav(g['sel'],g['url'],g.get('outra'))}
<main>
<section class="hero"><div class="w"><div class="txt"><div class="sup">{g['sup']}</div>{promo}
<h1>{N()}{g['h1']}</h1><p>{g['sub']}</p><a class="bt" href="#cadastro">Quero indicar</a>{prazo}</div>
<div class="tels" aria-hidden="true">{tels}</div></div></section>
<section class="sec pre"><div class="w"><div class="cab">{meio}</div>
<div class="conta"><div class="barra"><div class="voce"><span>Fica com você</span><b data-com>{com}</b></div><div class="nos"><span>Fica com a Avante, que cria o site</span><b data-resto>{resto}</b></div></div>
<p><span>O cliente paga <b data-site>{site}</b> pelo site. A divisão é a mesma em toda venda.</span></p></div></div></section>
<section class="sec" id="projetos"><div class="w"><div class="cab"><h2>Sites que a gente cria</h2><p class="mu">Cada negócio ganha um desenho próprio, feito para abrir bem no celular.</p></div><div class="proj">{proj}</div><p class="nota">Marcas fictícias, criadas para mostrar o estilo dos sites. As fotos foram geradas por computador.</p></div></section>
<section class="sec cz" id="como"><div class="w"><div class="cab"><h2>Como funciona</h2></div><ol class="passos">
<li><span class="q">Você</span><h3>Encontra o negócio</h3><p class="mu">Um lugar que você conhece, sem site ou com site muito antigo.</p></li>
<li><span class="q">Você</span><h3>Fala com o dono</h3><p class="mu">Ele autoriza o contato e sabe que você recebe comissão.</p></li>
<li><span class="q">Avante</span><h3>Cria e vende o site</h3><p class="mu">A gente conversa, apresenta, coloca no ar e cobra.</p></li>
<li><span class="q">Avante</span><h3>Paga a sua parte</h3><p class="mu">Em até 7 dias depois que o cliente pagar.</p></li></ol></div></section>
<section class="sec" id="regras"><div class="w"><div class="cab"><h2>Regras do programa</h2></div><div class="duas"><div><h3>Você recebe quando</h3><ul><li>O dono autorizou você a passar o contato.</li><li>O negócio fechou o site com a Avante.</li><li>O cliente pagou.</li></ul></div>
<div class="nao"><h3>Não existe comissão</h3><ul><li>Por negócio que não fechou ou não pagou.</li><li>Por convidar outras pessoas para indicar.</li><li>Por contato passado sem autorização do dono.</li></ul></div></div><p class="nota"><a href="/termos.html">Leia as regras completas</a></p></div></section>
<section class="sec cz" id="duvidas"><div class="w faq"><h2>Dúvidas</h2><div>
<details open><summary>Preciso pagar alguma coisa?</summary><p>Não. Participar é grátis, e você não compra nada.</p></details>
<details><summary>Quantos negócios posso indicar?</summary><p>Quantos você quiser. Cada site vendido e pago gera uma comissão.</p></details>
{duvida}{europa}{uber}<details><summary>O que conta como site muito antigo?</summary><p>Aquele que não funciona bem no celular, está desatualizado ou não abre direito. Mande o endereço, e a gente confirma se a indicação vale.</p></details>
<details><summary>Preciso entender de site?</summary><p>Não. Você faz a apresentação, e a gente responde às perguntas do dono.</p></details>
<details><summary>{"O dono precisa ser brasileiro?" if k not in BRA else "O negócio precisa ser de São Paulo?"}</summary><p>{"Não. O dono pode ser de qualquer país." if k not in BRA else "Não. O trabalho é todo feito a distância."}</p></details>
<details><summary>O que vocês fazem com os meus dados?</summary><p>Usamos só para cuidar das suas indicações. Não vendemos nem repassamos. <a href="/privacidade.html">Leia a política de privacidade</a>.</p></details></div></div></section>
<section class="sec cad" id="cadastro"><div class="w"><div><span class="gr" data-com>{com}</span><h2>por site vendido e pago</h2>{prazo}</div>
<form id="f" novalidate><h3>Quero indicar</h3>
<label for="nome">Seu nome<input id="nome" name="nome" autocomplete="name" required maxlength="80"></label>
<label for="email">Seu e-mail<input id="email" name="email" type="email" autocomplete="email" required maxlength="120"></label>
<div class="lin"><label for="pais">País do negócio<select id="pais" name="pais" required>{ops}</select></label><label for="cidade">Cidade do negócio<input id="cidade" name="cidade" required maxlength="80"></label></div>
<label class="ok"><input type="checkbox" id="termos" name="termos" required><span>Li e aceito as <a href="/termos.html" target="_blank">regras do programa</a> e a <a href="/privacidade.html" target="_blank">política de privacidade</a>.</span></label>
<label class="ok"><input type="checkbox" id="emails" name="emails"><span>Aceito receber e-mails da Avante MKT sobre indicações. Posso sair quando quiser.</span></label>
<label class="mel" aria-hidden="true">Não preencha<input name="apelido" tabindex="-1" autocomplete="off"></label>
<p class="erro" id="erro" role="alert"></p><button class="bt" type="submit">{ZAP}Continuar no WhatsApp</button></form></div></section>
</main>
{rodape()}{SCR}'''
    if k in NOVAS: h=serio(k,h)
    return luso(h) if k=='pt' else frances(h) if k=='fra' else h
TERMOS='''<h1>Regras do programa</h1><p class="mu">Válidas desde 31 de dezembro de 2026.</p>
<h2>Quem pode participar</h2><p>Qualquer pessoa com 18 anos ou mais. Participar é grátis e não cria vínculo de emprego, sociedade ou exclusividade com a Avante MKT.</p>
<h2>Que negócios contam</h2><p>Negócios sem site ou com um site muito antigo: que não funciona bem no celular, está desatualizado ou não abre direito. O preço e a comissão são os mesmos. A Avante MKT olha o site atual e confirma se a indicação vale.</p>
<h2>Como indicar</h2><p>Você só passa o contato de um negócio depois que o dono autorizar. Ele também precisa saber que você recebe comissão se fechar o site.</p>
<h2>Quanto você recebe</h2><p>Na Europa, o site custa € 500 e a comissão é de € 250. No Brasil, o site custa R$ 897 e a comissão é de R$ 375. A oferta em euro é para quem está na Europa e indica um negócio de lá. No Brasil, vale a oferta em reais.</p>
<h2>Até quando vale</h2><p>Esta oferta vale para indicações recebidas até 31 de janeiro de 2027. Quem indicar dentro do prazo recebe a comissão mesmo que o cliente feche ou pague depois dessa data. Convites enviados antes, sem data para acabar, continuam valendo.</p>
<h2>Quando você recebe</h2><p>A comissão é liberada depois que o cliente paga o site e a Avante MKT confere o pagamento. Você recebe em até 7 dias depois que o cliente pagar. Sem venda paga, não há comissão.</p>
<h2>O que não gera comissão</h2><ul><li>Convidar outras pessoas para participar.</li><li>Passar contato sem autorização do dono.</li></ul>
<h2>Se o mesmo negócio for indicado duas vezes</h2><p>Vale a primeira indicação recebida.</p>
<h2>Impostos</h2><p>Cada participante declara o que recebe conforme as regras do país onde mora.</p>
<h2>Mudanças</h2><p>Se uma regra mudar, avisamos aqui. O que você já indicou segue a regra do dia da indicação.</p>'''
# Página de Portugal: troca cada trecho pelo português de lá. Falha se um texto mudar e a troca sumir.
LUSO=[('Dúvidas? Fale com a gente.','Dúvidas? Fale connosco.'),('Aquele que não funciona bem no celular, está desatualizado ou não abre direito. Mande o endereço, e a gente confirma se a indicação vale.','Um site que não funciona bem no telemóvel, está desatualizado ou não abre como deve ser. Envie-nos o endereço e confirmamos se a indicação é válida.'),('Metade do valor do site é de quem indicou','Metade do valor do site é de quem indica'),('Fica com você','Fica para si'),('Fica com a Avante, que cria o site','Fica para a Avante, que cria o site'),
('Sites que a gente cria','Os sites que criamos'),('Cada negócio ganha um desenho próprio, feito para abrir bem no celular.','Cada negócio tem um desenho próprio, pensado para o telemóvel.'),('Salão de beleza · Exemplo','Cabeleireiro · Exemplo'),('site para salão de beleza','site para cabeleireiro'),('Churrascaria · Exemplo','Churrasqueira · Exemplo'),('site para churrascaria','site para churrasqueira'),
('<span class="q">Você</span>','<span class="q">O seu papel</span>'),('Um lugar que você conhece, sem site ou com site muito antigo.','Um sítio que conhece, sem site ou com um site muito antigo.'),('Ele autoriza o contato e sabe que você recebe comissão.','Ele autoriza o contacto e sabe que vai receber comissão.'),
('A gente conversa, apresenta, coloca no ar e cobra.','Nós falamos com o dono, apresentamos a proposta, pomos o site online e cobramos.'),('<h3>Paga a sua parte</h3><p class="mu">Em até 7 dias depois que o cliente pagar.','<h3>Paga a sua parte</h3><p class="mu">Até 7 dias depois de o cliente pagar.'),
('Você recebe quando','Recebe quando'),('O dono autorizou você a passar o contato.','O dono autorizou que nos desse o contacto.'),('Por contato passado sem autorização do dono.','Por contactos dados sem autorização do dono.'),('Preciso pagar alguma coisa?','Tenho de pagar alguma coisa?'),('Participar é grátis, e você não compra nada.','Participar é grátis e não compra nada.'),
('Quantos você quiser. Cada','Quantos quiser. Cada'),('Se você indicar no prazo e o cliente pagar em fevereiro, a comissão é sua do mesmo jeito.','Se indicar dentro do prazo e o cliente pagar em fevereiro, a comissão é sua na mesma.'),('Preciso entender de site?','Preciso de perceber de sites?'),('Não. Você faz a apresentação, e a gente responde às perguntas do dono.','Não. Faz a apresentação e nós respondemos às perguntas do dono.'),
('O que vocês fazem com os meus dados?','O que fazem com os meus dados?'),('Usamos só para cuidar das suas indicações. Não vendemos nem repassamos.','Usamos os dados só para tratar das suas indicações. Não os vendemos nem os passamos a terceiros.'),('>Seu nome<','>O seu nome<'),('>Seu e-mail<','>O seu e-mail<'),('Posso sair quando quiser.','Posso cancelar quando quiser.'),
('<b>Contato</b>','<b>Contacto</b>'),('Receba em até 7 dias depois do pagamento do cliente','Receba até 7 dias depois de o cliente pagar'),('Pausar as frases','Parar as frases')]
def luso(h):
    for a,b in LUSO:
        h=h.replace(a,b)
    return h
# Página em francês: mesma regra da de Portugal. PE vale também para as regras e a privacidade em francês.
PE=[('Criação de sites para pequenos negócios.<br>São Paulo, Brasil.','Création de sites pour petits commerces.<br>São Paulo, Brésil.'),
('<b>Programa</b>','<b>Programme</b>'),
('<a href="/">Página inicial</a>','<a href="/fr/">Accueil</a>'),
('>Regras do programa</a>','>Règles du programme</a>'),
('>Privacidade</a>','>Confidentialité</a>'),
('<b>Contato</b>','<b>Contact</b>'),
('Dúvidas? Fale com a gente.','Une question\xa0? Écrivez-nous.'),
('href="/termos.html"','href="/fr/regles.html"'),
('href="/privacidade.html"','href="/fr/confidentialite.html"')]
FRA=[('Avante MKT, página inicial','Avante MKT, page d’accueil'),
('href="/" aria-label','href="/fr/" aria-label'),
('aria-label="Seções"','aria-label="Rubriques"'),
('>Projetos</a>','>Exemples</a>'),
('>Como funciona</a>','>Comment ça marche</a>'),
('>Regras</a>','>Règles</a>'),
('>Dúvidas</a>','>Questions</a>'),
('<a data-entrar href="/painel/" hidden>Entrar</a>','<a data-entrar href="/painel/" hidden>Connexion</a>'),
('>Só em janeiro<','>Uniquement en janvier<'),
('</b> por site vendido e pago','</b> par site vendu et payé'),
('Indique até 31 de janeiro','Recommandez jusqu’au 31 janvier'),
('>Participar é grátis<','>Participation gratuite<'),
('Receba em até 7 dias depois do pagamento do cliente','Versement sous 7 jours après le paiement du client'),
('Pausar as frases','Arrêter le défilement'),
('#cadastro">Quero indicar</a></div></div></header>','#cadastro">Recommander</a></div></div></header>'),
('Quero indicar</a>','Recommander un commerce</a>'),
('<h3>Quero indicar</h3>','<h3>Recommander un commerce</h3>'),
('Vale para indicações feitas até 31 de janeiro de 2027.','Offre valable jusqu’au 31 janvier 2027.'),
('Metade do valor do site é de quem indicou','La moitié du prix du site est pour vous'),
('Fica com você','Pour vous'),
('Fica com a Avante, que cria o site','Pour Avante, qui crée le site'),
('O cliente paga <b data-site>','Le client paie <b data-site>'),
('</b> pelo site. A divisão é a mesma em toda venda.','</b> pour son site. Le partage est le même à chaque vente.'),
('Sites que a gente cria','Les sites que nous créons'),
('Cada negócio ganha um desenho próprio, feito para abrir bem no celular.','Chaque commerce a son propre design, pensé pour le mobile.'),
('/img/ex/','/img/ex/fr/'),
('Exemplo de site para barbearia','Exemple de site pour barbier'),
('Exemplo de site para padaria','Exemple de site pour boulangerie'),
('Exemplo de site para salão de beleza','Exemple de site pour salon de coiffure'),
('Exemplo de site para oficina','Exemple de site pour garage'),
('Exemplo de site para florista','Exemple de site pour fleuriste'),
('Exemplo de site para churrascaria','Exemple de site pour grill'),
('Barbearia · Exemplo','Barbier · Exemple'),
('Padaria · Exemplo','Boulangerie · Exemple'),
('Salão de beleza · Exemplo','Salon de coiffure · Exemple'),
('Oficina · Exemplo','Garage · Exemple'),
('Florista · Exemplo','Fleuriste · Exemple'),
('Churrascaria · Exemplo','Grill · Exemple'),
('<b>Fio Rente</b>','<b>Le Fil Net</b>'),
('<b>Côdea & Lume</b>','<b>Croûte & Braise</b>'),
('<b>Mecha Solta</b>','<b>Mèche Libre</b>'),
('<b>Torque Nove</b>','<b>Clé de Neuf</b>'),
('<b>Caule Solto</b>','<b>Tige Folle</b>'),
('<b>Brasa Mansa</b>','<b>Braise Douce</b>'),
('Marcas fictícias, criadas para mostrar o estilo dos sites. As fotos foram geradas por computador.','Marques fictives, créées pour montrer le style des sites. Les photos ont été générées par ordinateur.'),
('<h2>Como funciona</h2>','<h2>Comment ça marche</h2>'),
('<span class="q">Você</span>','<span class="q">Vous</span>'),
('Encontra o negócio','Vous repérez le commerce'),
('Um lugar que você conhece, sem site ou com site muito antigo.','Un lieu que vous connaissez, sans site ou avec un site très ancien.'),
('Fala com o dono','Vous parlez au patron'),
('Ele autoriza o contato e sabe que você recebe comissão.','Il accepte d’être contacté et sait que vous touchez une commission.'),
('Cria e vende o site','Nous créons et vendons le site'),
('A gente conversa, apresenta, coloca no ar e cobra.','Nous échangeons avec lui, présentons, mettons en ligne et encaissons.'),
('Paga a sua parte','Nous versons votre part'),
('Em até 7 dias depois que o cliente pagar.','Sous 7 jours après le paiement du client.'),
('<h2>Regras do programa</h2>','<h2>Règles du programme</h2>'),
('Você recebe quando','Vous êtes payé quand'),
('O dono autorizou você a passar o contato.','Le patron vous a autorisé à donner son contact.'),
('O negócio fechou o site com a Avante.','Le commerce a acheté le site à Avante.'),
('<li>O cliente pagou.','<li>Le client a payé.'),
('Não existe comissão','Pas de commission'),
('Por negócio que não fechou ou não pagou.','Pour un commerce qui n’a pas acheté ou pas payé.'),
('Por convidar outras pessoas para indicar.','Pour avoir invité d’autres personnes à recommander.'),
('Por contato passado sem autorização do dono.','Pour un contact donné sans l’accord du patron.'),
('Leia as regras completas','Lire les règles complètes'),
('<h2>Dúvidas</h2>','<h2>Questions</h2>'),
('Preciso pagar alguma coisa?','Dois-je payer quelque chose\xa0?'),
('Não. Participar é grátis, e você não compra nada.','Non. La participation est gratuite et vous n’achetez rien.'),
('Quantos negócios posso indicar?','Combien de commerces puis-je recommander\xa0?'),
('Quantos você quiser. Cada site vendido e pago gera uma comissão.','Autant que vous voulez. Chaque site vendu et payé donne droit à une commission.'),
('Até quando posso indicar?','Jusqu’à quand puis-je recommander\xa0?'),
('Até 31 de janeiro de 2027. Se você indicar no prazo e o cliente pagar em fevereiro, a comissão é sua do mesmo jeito.','Jusqu’au 31 janvier 2027. Si vous recommandez dans les délais et que le client paie en février, la commission est bien à vous.'),
('O que conta como site muito antigo?','Qu’est-ce qu’un site très ancien\xa0?'),
('Aquele que não funciona bem no celular, está desatualizado ou não abre direito. Mande o endereço, e a gente confirma se a indicação vale.','Un site qui marche mal sur mobile, qui n’est plus à jour ou qui s’affiche mal. Envoyez-nous l’adresse et nous confirmons si la recommandation est valable.'),
('Preciso entender de site?','Faut-il s’y connaître en sites\xa0?'),
('Não. Você faz a apresentação, e a gente responde às perguntas do dono.','Non. Vous faites les présentations, nous répondons aux questions du patron.'),
('O dono precisa ser brasileiro?','Le commerce doit-il être à Paris\xa0?'),
('Não. O dono pode ser de qualquer país.','Non. Nous travaillons à distance, partout en France.'),
('O que vocês fazem com os meus dados?','Que faites-vous de mes données\xa0?'),
('Usamos só para cuidar das suas indicações. Não vendemos nem repassamos.','Elles servent uniquement à suivre vos recommandations. Nous ne les vendons pas et ne les cédons pas.'),
('Leia a política de privacidade','Lire la politique de confidentialité'),
('<h2>por site vendido e pago</h2>','<h2>par site vendu et payé</h2>'),
('>Seu nome<','>Votre nom<'),
('>Seu e-mail<','>Votre e-mail<'),
('País do negócio','Pays du commerce'),
('<option>França</option>','<option value="França">France</option>'),
('Cidade do negócio','Ville du commerce'),
('Li e aceito as <a href="/termos.html" target="_blank">regras do programa</a> e a <a href="/privacidade.html" target="_blank">política de privacidade</a>.','J’ai lu et j’accepte les <a href="/termos.html" target="_blank">règles du programme</a> et la <a href="/privacidade.html" target="_blank">politique de confidentialité</a>.'),
('Aceito receber e-mails da Avante MKT sobre indicações. Posso sair quando quiser.','J’accepte de recevoir des e-mails d’Avante MKT sur les recommandations. Je peux me désinscrire à tout moment.'),
('Não preencha','Ne pas remplir'),
('Continuar no WhatsApp','Continuer sur WhatsApp')]
def frances(h,l=None):
    for a,b in (l or FRA+PE):
        h=h.replace(a,b)
    return h.replace('€\u00a0250','250\u00a0€').replace('€\u00a0500','500\u00a0€')
REGLES='''<h1>Règles du programme</h1><p class="mu">En vigueur depuis le 31 décembre 2026.</p>
<h2>Qui peut participer</h2><p>Toute personne de 18 ans ou plus. La participation est gratuite et ne crée aucun lien de travail, de société ou d’exclusivité avec Avante MKT.</p>
<h2>Quels commerces comptent</h2><p>Les commerces sans site ou avec un site très ancien : qui marche mal sur mobile, qui n’est plus à jour ou qui s’affiche mal. Le prix et la commission sont les mêmes. Avante MKT regarde le site actuel et confirme si la recommandation est valable.</p>
<h2>Comment recommander</h2><p>Vous ne donnez le contact d’un commerce qu’avec l’accord du patron. Il doit aussi savoir que vous recevez une commission s’il achète le site.</p>
<h2>Combien vous recevez</h2><p>En Europe, le site coûte 500 € et la commission est de 250 €. Au Brésil, le site coûte R$ 897 et la commission est de R$ 375. L’offre en euros s’adresse aux personnes qui sont en Europe et recommandent un commerce situé en Europe. Au Brésil, c’est l’offre en réaux qui s’applique.</p>
<h2>Jusqu’à quand</h2><p>Cette offre vaut pour les recommandations reçues jusqu’au 31 janvier 2027. Si vous recommandez dans les délais, vous recevez la commission même si le client achète ou paie après cette date. Les invitations envoyées auparavant sans date de fin restent valables.</p>
<h2>Quand vous êtes payé</h2><p>La commission est débloquée une fois que le client a payé le site et qu’Avante MKT a vérifié le paiement. Vous la recevez dans les 7 jours qui suivent le paiement du client. Sans vente payée, il n’y a pas de commission.</p>
<h2>Ce qui ne donne pas de commission</h2><ul><li>Inviter d’autres personnes à participer.</li><li>Donner un contact sans l’accord du patron.</li></ul>
<h2>Si le même commerce est recommandé deux fois</h2><p>La première recommandation reçue compte.</p>
<h2>Impôts</h2><p>Chaque participant déclare ce qu’il reçoit selon les règles du pays où il habite.</p>
<h2>Modifications</h2><p>Si une règle change, nous l’indiquons ici. Vos recommandations déjà faites suivent la règle du jour où vous les avez faites.</p>'''
CONF='''<h1>Confidentialité</h1><p class="mu">Mise à jour le 31 décembre 2026.</p>
<h2>Qui s’occupe de vos données</h2><p>Avante MKT, à São Paulo, Brésil. CNPJ 63.200.319/0001-80. Écrivez-nous sur <a href="https://wa.me/5511933706936">WhatsApp +55 11 93370-6936</a>.</p>
<h2>Ce que nous gardons</h2><ul><li>De la personne qui recommande : nom, e-mail, pays, ville, date d’acceptation des règles, page ou lien d’arrivée et historique des recommandations.</li><li>Du commerce recommandé : nom, ville et le contact que le patron a autorisé à donner.</li></ul><p>Nous ne demandons ni mot de passe, ni pièce d’identité, ni coordonnées bancaires sur ce site.</p>
<h2>À quoi elles servent</h2><ul><li>Suivre les recommandations et payer les commissions, comme convenu avec vous.</li><li>Envoyer des nouvelles par e-mail, seulement si vous cochez cette option. Vous pouvez vous désinscrire à tout moment.</li></ul>
<h2>Avec qui nous les partageons</h2><p>Nous ne vendons pas de données. Les messages passent par WhatsApp, et les données peuvent être traitées au Brésil et dans les pays des services que nous utilisons pour faire fonctionner le site.</p>
<h2>Pendant combien de temps</h2><p>Tant que vous participez au programme. Ensuite, seulement ce que la loi oblige à garder sur les paiements.</p>
<h2>Vos droits</h2><p>Vous pouvez consulter, corriger, récupérer ou effacer vos données, et retirer une autorisation. Il suffit de le demander au contact ci-dessus. Vous pouvez aussi saisir l’autorité de protection des données de votre pays. En France, c’est la CNIL.</p>
<h2>Sur cet appareil</h2><p>Le site utilise le fuseau horaire et la langue de l’appareil pour afficher la version de votre région. Si vous êtes arrivé par un lien de diffusion, il retient d’où vous venez jusqu’à la fermeture de la page. Nous n’utilisons pas de cookies publicitaires.</p>'''
PRIV='''<h1>Privacidade</h1><p class="mu">Atualizada em 31 de dezembro de 2026.</p>
<h2>Quem cuida dos seus dados</h2><p>A Avante MKT, em São Paulo, Brasil.'''+(' '+EMPRESA+'.' if EMPRESA else '')+''' Fale com a gente pelo <a href="https://wa.me/5511933706936">WhatsApp +55 11 93370-6936</a>.</p>
<h2>O que guardamos</h2><ul><li>De quem indica: nome, e-mail, país, cidade, a data em que aceitou as regras, por qual página ou link chegou e o histórico de indicações.</li><li>Do negócio indicado: nome, cidade e o contato que o dono autorizou passar.</li></ul><p>Não pedimos senha, documento nem dados bancários por este site.</p>
<h2>Para que usamos</h2><ul><li>Cuidar das indicações e pagar as comissões, que é o combinado com você.</li><li>Mandar novidades por e-mail, só se você marcar essa opção. Você pode sair quando quiser.</li></ul>
<h2>Com quem compartilhamos</h2><p>Não vendemos dados. As mensagens passam pelo WhatsApp, e os dados podem ser tratados no Brasil e nos países dos serviços que usamos para manter o site.</p>
<h2>Por quanto tempo</h2><p>Enquanto você participar do programa. Depois, só o que a lei manda guardar sobre pagamentos.</p>
<h2>Seus direitos</h2><p>Você pode ver, corrigir, levar ou apagar seus dados, e retirar uma autorização. É só pedir pelo contato acima. Você também pode reclamar à autoridade de proteção de dados do seu país.</p>
<h2>Neste aparelho</h2><p>O site usa o fuso horário e o idioma do aparelho para mostrar a versão da sua região. Se você chegou por um link de divulgação, guarda de onde veio até você fechar a página. Não usamos cookies de anúncio.</p>'''
def doc(t,c,u): return cab(t+' | Avante MKT',t+' da Avante MKT.',u,'')+f'<body data-moeda="EUR"><header class="nav"><div class="w"><a href="/"><img src="/a/logo-claro.svg" alt="Avante MKT" width="142" height="28"></a><div class="fim"><a href="/">Voltar</a></div></div></header><main class="w doc">{c}</main>{rodape()}</body></html>\n'
for k,g in PG.items():
    pathlib.Path(g['arq']).parent.mkdir(parents=True,exist_ok=True);open(g['arq'],'w').write(pagina(k))
open('termos.html','w').write(doc('Regras do programa',TERMOS,'/termos.html'));open('privacidade.html','w').write(doc('Privacidade',PRIV,'/privacidade.html'))
for t,c,u in (('Règles du programme',REGLES,'/fr/regles.html'),('Confidentialité',CONF,'/fr/confidentialite.html')):
    h=cab(t+' | Avante MKT',t+' d’Avante MKT.',u,'fr',lg='fr-FR')+f'<body class="fr" data-moeda="EUR"><header class="nav"><div class="w"><a href="/fr/"><img src="/a/logo-claro.svg" alt="Avante MKT" width="142" height="28"></a><div class="fim"><a href="/fr/">Retour</a></div></div></header><main class="w doc">{c}</main>{rodape()}</body></html>\n'
    open(u[1:],'w').write(frances(h,PE))
