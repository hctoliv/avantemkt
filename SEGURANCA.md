# Segurança da plataforma de indicações

O login fica fechado até a revisão. `a/config.js` está sem URL e sem chave, então nenhum dado real é guardado.

## Como funciona
A pessoa indica um negócio. A equipe acompanha: recebida, em conversa, fechada, cliente pagou, liberada. Só "liberada" soma no saldo. A pessoa pede o saque, a equipe transfere por fora e marca como pago. A plataforma não movimenta dinheiro.

## Camadas
| Camada | O que faz | Situação |
|---|---|---|
| Cloudflare | HTTPS, proteção contra ataques e robôs, cabeçalhos de `_headers` | Pronto para ligar |
| Página | Só roda script do próprio site e do Turnstile (CSP). Texto de fora nunca vira HTML. Biblioteca guardada aqui, sem CDN | Pronto |
| Login | Link por e-mail, sem senha. Turnstile e limite de envios | Código pronto, falta ligar no Supabase |
| Equipe | Segundo fator (TOTP) exigido pelo banco, não só pela tela | Pronto, falta testar no Supabase |
| Banco | Cada pessoa lê só as próprias linhas (RLS). Saldo, comissão e saque só mudam por função | Pronto, 48 testes locais |
| Registro | Toda mudança em indicação, saque, tarifa e equipe fica anotada. Edição e exclusão são barradas, também para o dono do banco, enquanto o gatilho existir | Pronto |
| Dados | Nada de senha, documento, IBAN ou Pix. Criptografia em trânsito e em repouso é a do Supabase | Decisão de projeto |

## O que atacar
1. Ler perfil, indicação ou saque de outra pessoa.
2. Aumentar saldo, comissão ou tarifa sem ser da equipe.
3. Sacar duas vezes com pedidos ao mesmo tempo (`pedir_saque` trava a linha do perfil).
4. Usar função de equipe com o segundo fator pendente (`aal1`).
5. Virar administrador, inclusive pelos metadados do cadastro.
6. Colocar script no nome, no negócio ou no contato e abrir na área da equipe.
7. Descobrir quais e-mails têm conta pela resposta do login.
8. Passar do limite de 20 indicações em 24 horas.

## Ligar no Supabase
1. Rodar `banco/001_plataforma.sql` num projeto novo. `banco/testes.sql` é só para um Postgres local vazio.
2. Autenticação: SMTP próprio, link com validade de até 1 hora, CAPTCHA com Turnstile, TOTP ligado, endereço de retorno só `https://avantemkt.com.br/painel/`.
3. Banco: exigir SSL. Conta do Supabase com dois fatores.
4. Pôr URL, chave publicável e chave de site do Turnstile em `a/config.js`. A chave secreta nunca entra no repositório.
5. Depois do primeiro login do responsável, incluir a conta em `administradores` pelo SQL Editor.

## Pontos conhecidos
- O GitHub Pages não envia os cabeçalhos de `_headers`. Eles só valem no Cloudflare Pages.
- O projeto grátis do Supabase pausa com pouca atividade em 7 dias.
- O histórico guarda nome do negócio e valores. Ao apagar uma pessoa, decidir o que a lei manda manter.
- Ninguém testou ainda o login real, o envio de e-mail e o segundo fator: dependem do projeto criado.
