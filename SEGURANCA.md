# Segurança da plataforma de indicações

O painel está fechado: `painel/config.js` não tem URL nem chave, e nenhum dado real é guardado. Ele só abre depois da segunda revisão e com tudo pronto.

## Como funciona
A pessoa indica um negócio. A equipe acompanha: recebida, em conversa, fechada, cliente pagou, liberada. Só "liberada" soma no saldo. A pessoa pede o saque, a equipe transfere por fora e marca como pago. A plataforma não movimenta dinheiro.

## Camadas
| Camada | O que faz |
|---|---|
| Endereço | Painel em `painel.avantemkt.com.br`, separado do site público. Em outro endereço ou dentro de outra página, ele não abre |
| Cloudflare | HTTPS, proteção contra robôs (Turnstile) e os cabeçalhos de `painel/_headers` |
| Página | Só roda script do próprio painel e do Turnstile, e só fala com o projeto certo do Supabase. Texto de fora nunca vira HTML |
| E-mail confirmado | Entrada por código de 8 números. Cadastro e entrada são a mesma tela e respondem igual. O perfil só nasce depois da confirmação |
| 2 etapas | Aplicativo autenticador. Quem ligou não entra só com o e-mail. Saque: obrigatório para todos, código dos últimos 15 minutos e 24 horas de espera, contadas da confirmação do aplicativo. Equipe: obrigatório, renovado a cada 12 horas e preso ao aplicativo conferido |
| Sem senha | O banco descarta qualquer senha, para ninguém plantar conta com o e-mail de outra pessoa |
| Banco | Cada um lê só as próprias linhas. Ninguém escreve direto em tabela: tudo passa por função que confere permissão, prazo, regras aceitas e valor |
| Dinheiro | A equipe confirma moeda e valor pago. Vale a tarifa do dia da indicação. Um contato paga uma comissão só. Ninguém da equipe cuida da própria indicação |
| Registro | Toda mudança em indicação, saque, tarifa, prazo e equipe fica anotada, sem nome nem contato. Ninguém edita |
| Dados | Nada de senha, documento, IBAN ou Pix. Dá para apagar uma pessoa e manter só valores e datas |

## Testes
`testes/laboratorio.mjs` sobe uma cópia fechada com o Postgres, o login do Supabase (supabase/auth) e a API (PostgREST) de verdade, mais um correio de mentira. `testes/ataques.mjs` ataca essa cópia, e `testes/painel.mjs` percorre as telas num navegador. O GitHub roda os dois a cada mudança (`.github/workflows/ataques.yml`). Eles nunca apontam para o projeto real.

O laboratório não cobre: Turnstile, o serviço de e-mail, as telas de configuração do Supabase e os cabeçalhos servidos pelo Cloudflare. Isso se testa no projeto real, ainda sem dados de verdade.

## Ligar no Supabase
Chaves secretas e senhas são digitadas pelo responsável direto nos sites. Nunca em conversa, nunca neste repositório.

1. Conta do Supabase com 2 etapas ligadas. Criar um projeto novo só para a plataforma.
2. SQL Editor: colar `banco/001_plataforma.sql` inteiro e rodar uma vez.
3. Authentication, provedores: só Email ligado, com "Confirm email" ligado e novos cadastros permitidos. Código de e-mail com 8 números e validade de 600 segundos. "Secure email change" ligado. Telefone, anônimo e os outros desligados.
4. Authentication, SMTP próprio: sem ele, o Supabase não deixa trocar o texto do e-mail em projeto novo grátis e quase não envia.
5. Authentication, modelos de e-mail: colar `banco/emails/codigo.html` em "Confirm sign up" **e** em "Magic link or OTP", com o mesmo assunto nos dois. Se forem diferentes, o texto revela quem já tem conta. Colar `banco/emails/nao-usado.html` em todos os outros modelos (recuperar senha, trocar e-mail, convite e reautenticação): eles não são usados e não podem levar link nem código. Ligar o aviso de fator adicionado com `banco/emails/duas-etapas-ligadas.html`.
6. Authentication, multi-factor: TOTP ligado para cadastrar e conferir, no máximo 1 aplicativo por conta.
7. Cloudflare Turnstile: criar um widget só para `painel.avantemkt.com.br`. A chave secreta vai no Supabase, em Attack Protection. Limites de envio e de tentativas: deixar os de fábrica.
8. Site URL: `https://painel.avantemkt.com.br`. Nenhum outro endereço de retorno.
9. Banco: exigir SSL. Authentication, Audit Logs: desligar a gravação no banco, para o e-mail de quem pediu para sair não ficar guardado lá.
10. Na raiz do repositório: `python3 _fonte/montar-painel.py URL CHAVE_PUBLICAVEL CHAVE_DE_SITE`. Ele recusa chave secreta.
11. Cloudflare Pages: projeto próprio, pasta `painel`, sem comando de build, domínio `painel.avantemkt.com.br`. Conferir os cabeçalhos com `curl -I`.
12. Responsável: entrar no painel, criar a conta e ligar as 2 etapas em "Meus dados". Só depois, no SQL Editor: `insert into public.administradores (id) select id from auth.users where email = 'E-MAIL';`. O banco recusa quem ainda não ligou.
13. Repetir a revisão no projeto real, sem dados reais: Turnstile, entrega dos e-mails, 2 etapas, cabeçalhos, e se a tabela `public.fatores` ganha uma linha quando alguém confirma o aplicativo. Sem essa linha, ninguém saca. Testar também "Apagar dados" com uma pessoa de teste. Só então preencher `painel` em `a/config.js` e abrir.

## Dia a dia
- Perdeu o celular: conferir quem é a pessoa por outro caminho, apagar o fator em Authentication, Users, e ela liga de novo. O saque espera 24 horas. Para a equipe, apagar também a linha em `administradores` e incluir de novo.
- Mudou a tarifa: `insert into public.tarifas (moeda, preco, comissao) values (...)`. A linha velha fica e vale para as indicações antigas.
- Mudaram as regras: trocar `versaoTermos` em `a/config.js`, a versão em `banco/001_plataforma.sql` e, no projeto real, `versao_termos` em `programa`. Todos aceitam de novo antes de indicar.
- Mudou o texto do aceite de e-mails: linha nova em `textos` e o código dela em `texto_emails`, de `programa`.
- Prazo: `fim` em `programa`, igual a `fimPromo` em `a/config.js`. Quem recebeu convite antigo, sem data: `update public.perfis set sem_prazo = true where email = '...';`.

## Pontos conhecidos
- Pela API do Supabase dá para descobrir, um por vez, se um e-mail tem conta. A tela não mostra, e o Turnstile dificulta fazer isso em massa. O responsável decide se aceita antes de abrir.
- O mesmo negócio indicado uma vez pelo telefone e outra pelo e-mail, com nomes diferentes, não é percebido sozinho. A equipe confere ao anotar o pagamento.
- O projeto grátis do Supabase pausa depois de cerca de 7 dias com pouca atividade.
- Quem tem duas lojas com o mesmo contato recebe uma comissão só. Para a segunda, é preciso outro contato.
- Depois de apagar uma pessoa, os contatos que ela indicou somem, então a repetição deles não é mais percebida.
