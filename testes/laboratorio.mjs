// Cópia fechada da plataforma: Postgres, login (supabase/auth) e API (PostgREST) de verdade, só neste computador, com dados inventados.
// Precisa de: Postgres 15+ (PG_BIN), AUTH_BIN, AUTH_MIGRATIONS e POSTGREST_BIN. Nunca aponta para o projeto real.
import {spawn,spawnSync} from 'node:child_process';import http from 'node:http';import net from 'node:net';import crypto from 'node:crypto';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const E=process.env,RAIZ=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),PG=E.PG_BIN||'/usr/lib/postgresql/16/bin';
export const SEGREDO=crypto.randomBytes(32).toString('hex');
const B=Number(E.LAB_PORTA||54320),PT={pg:B,auth:B+1,rest:B+2,smtp:B+3,web:B+4}; // LAB_PORTA deixa rodar dois ao mesmo tempo
export const URL_LAB='http://127.0.0.1:'+PT.web;
const b64=x=>Buffer.from(x).toString('base64url');
export const assina=(c,seg=SEGREDO,alg='HS256')=>{const a=b64(JSON.stringify({alg,typ:'JWT'}))+'.'+b64(JSON.stringify(c));return a+'.'+(alg==='none'?'':crypto.createHmac('sha256',seg).update(a).digest('base64url'))};
export const abre=t=>JSON.parse(Buffer.from(t.split('.')[1],'base64url'));
export function totp(seg,t=Date.now()){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';for(const c of seg.replace(/=+$/,''))bits+=A.indexOf(c).toString(2).padStart(5,'0');
  const k=Buffer.from(bits.match(/.{8}/g).map(b=>parseInt(b,2))),m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(Math.floor(t/30000)));const h=crypto.createHmac('sha1',k).update(m).digest(),o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1e6).padStart(6,'0')}
export const dorme=ms=>new Promise(r=>setTimeout(r,ms));

const filhos=[];let dir;
const cartas=[];
export const carta=async(para,desde=0)=>{for(let i=0;i<60;i++){const c=cartas.findLast(c=>c.para===para&&c.em>=desde);if(c)return c;await dorme(50)}return null};
export const cartasDe=p=>cartas.filter(c=>c.para===p);
// Banco direto, como o dono do projeto no SQL Editor.
export function sql(q,quem='postgres'){const r=spawnSync(PG+'/psql',['-h','127.0.0.1','-p',PT.pg,'-U',quem,'-d','postgres','-XAtq','-v','ON_ERROR_STOP=1','-c',q],{encoding:'utf8'});if(r.status)throw Error(r.stderr.trim());return r.stdout.trim()}
const arquivo=(f,quem)=>{const r=spawnSync(PG+'/psql',['-h','127.0.0.1','-p',PT.pg,'-U',quem,'-d','postgres','-Xq','-v','ON_ERROR_STOP=1','-f',f],{encoding:'utf8'});if(r.status)throw Error(r.stderr)};

function correio(){return net.createServer(s=>{let b='',dados=false,para='';s.write('220 lab\r\n');s.on('error',()=>{});s.on('data',d=>{b+=d;for(;;){
  if(dados){const i=b.indexOf('\r\n.\r\n');if(i<0)return;const m=b.slice(0,i).replace(/=\r\n/g,'').replace(/(=[0-9A-F]{2})+/g,x=>Buffer.from(x.replaceAll('=',''),'hex').toString());b=b.slice(i+5);dados=false;cartas.push({para,em:Date.now(),texto:m,codigo:m.match(/>(\d{6,10})</)?.[1]});s.write('250 ok\r\n');continue}
  const i=b.indexOf('\r\n');if(i<0)return;const l=b.slice(0,i);b=b.slice(i+2);
  if(/^EHLO|^HELO/i.test(l))s.write('250 lab\r\n');else if(/^RCPT/i.test(l)){para=l.match(/<(.+?)>/)[1].toLowerCase();s.write('250 ok\r\n')}else if(/^DATA/i.test(l)){dados=true;s.write('354 vai\r\n')}else if(/^QUIT/i.test(l)){s.end('221 tchau\r\n')}else s.write('250 ok\r\n')}})}).listen(PT.smtp,'127.0.0.1')}

// Entrega o painel com os cabeçalhos do _headers, como o Cloudflare Pages, e repassa /auth/v1 e /rest/v1.
function portaria(){const pasta=path.join(dir,'painel'),TP={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
  const cab=fs.readFileSync(path.join(pasta,'_headers'),'utf8').split('\n').filter(l=>/^\s+\S+:/.test(l)).map(l=>{const i=l.indexOf(':');return[l.slice(0,i).trim(),l.slice(i+1).trim()]});
  return http.createServer((q,r)=>{const u=new URL(q.url,URL_LAB),alvo=u.pathname.startsWith('/auth/v1/')?[PT.auth,8]:u.pathname.startsWith('/rest/v1/')?[PT.rest,8]:null;
    if(alvo){const p=http.request({host:'127.0.0.1',port:alvo[0],path:q.url.slice(alvo[1]),method:q.method,headers:{...q.headers,'x-forwarded-for':q.headers['x-lab-ip']||'10.0.0.1'}},s=>{r.writeHead(s.statusCode,s.headers);s.pipe(r)});p.on('error',()=>{r.writeHead(502);r.end()});q.pipe(p);return}
    const f=path.join(pasta,u.pathname==='/'?'index.html':path.normalize(u.pathname));for(const[k,v]of cab)if(k!=='Strict-Transport-Security')r.setHeader(k,v);
    if(!f.startsWith(pasta+'/')||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TP[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(PT.web,'127.0.0.1')}

export async function liga(){
  for(const k of['AUTH_BIN','AUTH_MIGRATIONS','POSTGREST_BIN'])if(!E[k])throw Error('Falta '+k);
  dir=fs.mkdtempSync(path.join(os.tmpdir(),'avante-lab-'));const root=process.getuid?.()===0,dados=path.join(dir,'pg');
  if(root){fs.chmodSync(dir,0o755);fs.mkdirSync(dados);spawnSync('chown',['postgres',dados])}
  const pg=(c,a,o={})=>root?spawn('setpriv',['--reuid=postgres','--regid=postgres','--clear-groups',PG+'/'+c,...a],o):spawn(PG+'/'+c,a,o);
  await new Promise((ok,no)=>pg('initdb',['-D',dados,'-U','supabase_admin','-E','UTF8','--locale=C.UTF-8','--auth=trust'],{stdio:'ignore'}).on('exit',c=>c?no(Error('initdb')):ok()));
  const log=n=>['ignore',fs.openSync(path.join(dir,n+'.log'),'w'),fs.openSync(path.join(dir,n+'.log'),'a')];
  filhos.push(pg('postgres',['-D',dados,'-p',PT.pg,'-h','127.0.0.1','-k','','-c','fsync=off'],{stdio:log('postgres')}));
  for(let i=0;;i++){try{sql('select 1','supabase_admin');break}catch(e){if(i>100)throw e;await dorme(100)}}
  // Os papéis imitam o Supabase: "postgres" não é superusuário e o login tem dono próprio.
  sql(`create role postgres login createrole createdb bypassrls; create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create role authenticator login noinherit; grant anon,authenticated,service_role to authenticator; grant anon,authenticated,service_role to postgres; create role supabase_auth_admin login createrole noinherit;
    grant create on database postgres to postgres, supabase_auth_admin; create schema auth authorization supabase_auth_admin; alter role supabase_auth_admin set search_path=auth;
    alter schema public owner to postgres; grant usage on schema public to anon,authenticated,service_role; grant usage on schema auth to anon,authenticated,service_role,postgres;
    alter default privileges for role postgres in schema public grant all on tables to anon,authenticated,service_role; alter default privileges for role postgres in schema public grant all on functions to anon,authenticated,service_role;`,'supabase_admin');
  const mod=n=>URL_LAB+'/emails/'+n;fs.cpSync(path.join(RAIZ,'painel'),path.join(dir,'painel'),{recursive:true});fs.cpSync(path.join(RAIZ,'banco/emails'),path.join(dir,'painel/emails'),{recursive:true});
  const m=spawnSync('python3',['-I',path.join(RAIZ,'_fonte/montar-painel.py'),'--lab',URL_LAB,path.join(dir,'painel')],{encoding:'utf8'});if(m.status)throw Error(m.stderr);
  correio();portaria();
  const env={PATH:E.PATH,GOTRUE_JWT_SECRET:SEGREDO,GOTRUE_JWT_EXP:'3600',GOTRUE_JWT_AUD:'authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME:'authenticated',GOTRUE_JWT_ADMIN_ROLES:'service_role',GOTRUE_DB_DRIVER:'postgres',DB_NAMESPACE:'auth',
    DATABASE_URL:`postgres://supabase_auth_admin@127.0.0.1:${PT.pg}/postgres?sslmode=disable`,GOTRUE_DB_MIGRATIONS_PATH:E.AUTH_MIGRATIONS,API_EXTERNAL_URL:URL_LAB+'/auth/v1',GOTRUE_API_HOST:'127.0.0.1',PORT:String(PT.auth),GOTRUE_SITE_URL:URL_LAB,GOTRUE_URI_ALLOW_LIST:URL_LAB,
    GOTRUE_DISABLE_SIGNUP:'false',GOTRUE_EXTERNAL_EMAIL_ENABLED:'true',GOTRUE_EXTERNAL_PHONE_ENABLED:'false',GOTRUE_MAILER_AUTOCONFIRM:'false',GOTRUE_MAILER_OTP_EXP:'600',GOTRUE_MAILER_OTP_LENGTH:'8',GOTRUE_MAILER_SECURE_EMAIL_CHANGE_ENABLED:'true',
    GOTRUE_SMTP_HOST:'127.0.0.1',GOTRUE_SMTP_PORT:String(PT.smtp),GOTRUE_SMTP_ADMIN_EMAIL:'lab@example.com',GOTRUE_SMTP_MAX_FREQUENCY:E.LAB_FREQ||'1s',GOTRUE_RATE_LIMIT_EMAIL_SENT:'10000',GOTRUE_RATE_LIMIT_HEADER:'X-Forwarded-For',GOTRUE_RATE_LIMIT_VERIFY:'30',GOTRUE_RATE_LIMIT_OTP:'1000',GOTRUE_RATE_LIMIT_TOKEN_REFRESH:'1000',
    GOTRUE_MFA_ENABLED:'true',GOTRUE_MFA_TOTP_ENROLL_ENABLED:'true',GOTRUE_MFA_TOTP_VERIFY_ENABLED:'true',GOTRUE_MFA_RATE_LIMIT_CHALLENGE_AND_VERIFY:'1000',GOTRUE_SECURITY_REFRESH_TOKEN_ROTATION_ENABLED:'true',
    GOTRUE_MAILER_TEMPLATES_CONFIRMATION:mod('codigo.html'),GOTRUE_MAILER_TEMPLATES_MAGIC_LINK:mod('codigo.html'),GOTRUE_MAILER_SUBJECTS_CONFIRMATION:'Seu código da Avante MKT',GOTRUE_MAILER_SUBJECTS_MAGIC_LINK:'Seu código da Avante MKT',
    ...Object.fromEntries(['RECOVERY','EMAIL_CHANGE','INVITE','REAUTHENTICATION'].flatMap(k=>[['GOTRUE_MAILER_TEMPLATES_'+k,mod('nao-usado.html')],['GOTRUE_MAILER_SUBJECTS_'+k,'Você não precisa fazer nada']])),
    GOTRUE_MAILER_NOTIFICATIONS_MFA_FACTOR_ENROLLED_ENABLED:'true',GOTRUE_MAILER_TEMPLATES_MFA_FACTOR_ENROLLED_NOTIFICATION:mod('duas-etapas-ligadas.html'),GOTRUE_MAILER_SUBJECTS_MFA_FACTOR_ENROLLED_NOTIFICATION:'As 2 etapas foram ligadas na sua conta'};
  filhos.push(spawn(E.AUTH_BIN,['serve'],{env,stdio:log('auth'),cwd:dir}));
  const r=spawnSync(E.AUTH_BIN,['migrate'],{env,cwd:dir,encoding:'utf8'});if(r.status)throw Error('migrate: '+r.stderr.slice(-800));
  for(let i=0;;i++){try{if((await fetch(URL_LAB+'/auth/v1/health')).ok)break}catch(_){}if(i>100)throw Error('auth não subiu: '+dir);await dorme(100)}
  sql('grant all on all tables in schema auth to postgres; grant execute on all functions in schema auth to postgres,anon,authenticated','supabase_auth_admin');
  arquivo(path.join(RAIZ,'banco/001_plataforma.sql'),'postgres');
  filhos.push(spawn(E.POSTGREST_BIN,[],{env:{PATH:E.PATH,PGRST_DB_URI:`postgres://authenticator@127.0.0.1:${PT.pg}/postgres`,PGRST_DB_SCHEMAS:'public',PGRST_DB_ANON_ROLE:'anon',PGRST_JWT_SECRET:SEGREDO,PGRST_JWT_AUD:'authenticated',PGRST_SERVER_HOST:'127.0.0.1',PGRST_SERVER_PORT:String(PT.rest),PGRST_DB_MAX_ROWS:'1000'},stdio:log('postgrest')}));
  for(let i=0;;i++){try{if((await fetch(URL_LAB+'/rest/v1/')).status<500)break}catch(_){}if(i>100)throw Error('API não subiu: '+dir);await dorme(100)}
  return dir}
export function desliga(){for(const f of filhos.reverse())f.kill('SIGINT');setTimeout(()=>{if(dir&&!E.LAB_GUARDA)fs.rmSync(dir,{recursive:true,force:true});process.exit(process.exitCode)},600)}
