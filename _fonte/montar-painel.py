# Monta painel/config.js, painel/_headers e a CSP de painel/index.html. Rodar na raiz do repositório.
#   python3 _fonte/montar-painel.py                                        painel fechado
#   python3 _fonte/montar-painel.py URL_DO_SUPABASE CHAVE_PUBLICAVEL CHAVE_DE_SITE_DO_TURNSTILE
# Só entram chaves públicas. A chave secreta do Supabase e a do Turnstile nunca passam por aqui.
import sys,re,json,base64,pathlib
CASA='https://painel.avantemkt.com.br'
def erro(m): sys.exit('Parei: '+m)
a=sys.argv[1:];lab=a[:1]==['--lab'];pasta=pathlib.Path('painel');url=chave=site='';casa=CASA
if lab: url=casa=a[1];pasta=pathlib.Path(a[2]);chave='lab'
elif a:
    if len(a)!=3: erro('preciso da URL, da chave publicável e da chave de site do Turnstile, as três.')
    url,chave,site=a[0].rstrip('/'),a[1],a[2]
    if not re.fullmatch(r'https://[a-z0-9]{20}\.supabase\.co',url): erro('a URL precisa ser https://CODIGO.supabase.co')
    if chave.startswith('eyJ'):
        c=chave.split('.')[1];papel=json.loads(base64.urlsafe_b64decode(c+'='*(-len(c)%4))).get('role')
        if papel!='anon': erro('esta chave é secreta. Troque essa chave no Supabase e use a publicável.')
    elif not re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]+',chave): erro('esta não é a chave publicável (sb_publishable_...). Se for a secreta, troque no Supabase.')
    if not re.fullmatch(r'[0-9]x[A-Za-z0-9_-]{10,60}',site): erro('a chave de site do Turnstile não parece certa.')
    if site[1:].startswith('x0000000000'): erro('esta é a chave de teste do Turnstile, que deixa qualquer robô passar.')
T=' https://challenges.cloudflare.com' if site else ''
csp=f"default-src 'none'; script-src 'self'{T}; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src {url or chr(39)+'none'+chr(39)}; frame-src{T or ' '+chr(39)+'none'+chr(39)}; form-action 'none'; base-uri 'none'"
(pasta/'config.js').write_text('// Gerado por _fonte/montar-painel.py. Só chaves públicas. Vazio: o painel fica fechado.\nwindow.PAINEL='+json.dumps(dict(url=url,chave=chave,turnstile=site,casa=casa,site='https://avantemkt.com.br',zap='5511933706936'))+';\n')
(pasta/'_headers').write_text(f'''# Gerado por _fonte/montar-painel.py. Cabeçalhos do Cloudflare Pages para {CASA}.
/*
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: {csp}; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Cache-Control: no-store
  X-Robots-Tag: noindex
''')
i=pasta/'index.html';s=i.read_text();n=re.sub(r'(Content-Security-Policy" content=")[^"]*',lambda m:m[1]+csp,s)
i.write_text(n);print('Painel '+('aberto para '+url if url else 'fechado')+'.')
