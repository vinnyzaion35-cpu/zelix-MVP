# Zelix — MVP

**Sua cidade, mais conectada.** O cidadão aponta um problema urbano, a prefeitura organiza, encaminha e resolve, e todo mundo acompanha o andamento.

| Frente | Rota | O que faz |
| --- | --- | --- |
| **App do cidadão** | `#/app` | Cadastro com confirmação de e-mail, login, recuperação de senha, início com mapa, nova denúncia em 3 etapas, histórico, detalhe com linha do tempo, apoios, curtidas e comentários, perfil, ranking e conquistas. Funciona no celular, tablet e computador. |
| **Painel da prefeitura** | `#/admin` | Visão geral com indicadores e SLA, lista com filtros e CSV, detalhe com histórico, observações internas, atribuição, prioridade, status, encaminhamento e resolução com fotos, mapa. |

## Arquitetura

- **Site:** React 19 + TypeScript + Vite. É estático e pode ser hospedado na Vercel, Netlify etc.
- **Backend:** Supabase (login, banco Postgres e armazenamento de fotos). Toda a regra de negócio e de permissão fica no banco: `supabase/migrations/20261205000000_zelix.sql`.

## Colocar no ar: passo a passo

### 1. Supabase

1. Crie um projeto em supabase.com (região **South America (São Paulo)**).
2. **SQL Editor → New query**: cole todo o conteúdo de `supabase/migrations/20261205000000_zelix.sql` e clique em **Run**.
   - Se quiser exemplos para demonstração, rode também `supabase/seed_demo.sql`.
3. **Authentication → Sign In / Providers → Email**:
   - **Confirm email**: ligado.
   - **Secure password change**: ligado.
   - **Minimum password length**: 8. **Password requirements**: letras e dígitos.
   - (Plano Pro) **Leaked password protection**: ligado.
4. **Authentication → URL Configuration**:
   - **Site URL**: o endereço do site (ex.: `https://zelix.vercel.app`).
   - **Redirect URLs**: adicione `https://zelix.vercel.app/**` (e depois o domínio próprio, se tiver).
5. **E-mails (importante):** o envio de e-mail padrão do Supabase só entrega para os membros da equipe do projeto e tem limite muito baixo. Para cidadãos receberem a confirmação e a recuperação de senha, configure um SMTP próprio em **Authentication → Emails → SMTP Settings** (Resend, Brevo, Amazon SES, ou o e-mail da prefeitura). Opcionalmente, traduza os modelos de e-mail para português em **Email Templates**.
6. **Project Settings → API Keys**: copie a **URL do projeto** e a chave **publishable** (ou "anon"). **Nunca** use a chave secret/service_role no site.
7. **Project Settings → Data API**: confira que só o schema `public` está exposto (é o padrão). O schema `private` **não** pode estar na lista.

### 2. Site (Vercel)

1. Suba este projeto para um repositório no GitHub.
2. Na Vercel: **Add New → Project →** escolha o repositório (o framework Vite é detectado).
3. Em **Environment Variables**, cadastre:
   - `VITE_SUPABASE_URL` = URL do projeto
   - `VITE_SUPABASE_KEY` = chave publishable/anon
4. **Deploy**. Os cabeçalhos de segurança já vêm do `vercel.json`.
5. Volte ao passo 1.4 e confirme que a URL final da Vercel está em Site URL e Redirect URLs.

### 3. Primeiro gestor da prefeitura

1. Crie uma conta normal pelo app (`/#/app/cadastro`) com o e-mail do gestor e confirme o e-mail.
2. No **SQL Editor**, rode `supabase/make_admin.sql` trocando o e-mail.
3. Entre em `/#/admin/login`.

Não existe cadastro público de gestor: o papel de prefeitura só é dado por esse comando.

## Rodar no computador

```bash
cp .env.example .env.local   # preencha com a URL e a chave publishable
npm install
npm run dev                  # http://localhost:5173
```

Adicione `http://localhost:5173/**` em Redirect URLs se for testar e-mails localmente.

## Segurança

- **Contas:** Supabase Auth com senha (hash bcrypt no servidor), confirmação de e-mail, recuperação de senha por link (fluxo PKCE) e limites de tentativas do próprio Supabase. Trocar a senha pede a senha atual e desconecta os outros aparelhos.
- **Banco fechado:** nenhuma tabela pode ser lida ou alterada diretamente pelo navegador (RLS ligado, sem políticas, privilégios revogados). O site só chama funções da API, e cada uma confere quem está logado e o papel, valida e limita os dados e grava o histórico com o nome de quem agiu.
- **Papéis:** toda conta nova nasce como cidadão, mesmo que alguém tente se cadastrar como "admin". Funções da prefeitura exigem o papel admin, que só o dono do projeto concede via SQL.
- **Privacidade (LGPD):** cidadãos não recebem e-mails nem IDs de outras pessoas, e nomes de terceiros aparecem abreviados ("Ana S."). Observações internas nunca saem do banco para o cidadão. A foto de perfil só é vista pelo dono e pela prefeitura.
- **Fotos:** bucket privado, só JPEG até 3 MB, links temporários (1 h) apenas para usuários logados. O app regrava a imagem no aparelho, o que remove a localização GPS. Cada foto só pode ser usada por quem a enviou, uma única vez.
- **Anti-abuso:** no máximo 10 denúncias e 30 comentários por hora por pessoa. Pontos fora do município são recusados.
- **Navegador:** Content-Security-Policy estrita (só o próprio site, Supabase e OpenStreetMap), HSTS, proteção contra iframes, `nosniff`, fontes servidas localmente. O app se recusa a iniciar se receber a chave secreta do Supabase por engano.
- **Painel:** desconecta após 30 minutos sem uso.
- **CSV:** exportação protegida contra injeção de fórmulas.

Próximos passos recomendados:

- CAPTCHA no cadastro (Cloudflare Turnstile ou hCaptcha). Exige uma pequena mudança no código: **não ative no painel do Supabase antes disso**, ou o cadastro para de funcionar.
- Autenticação em dois fatores (MFA) para gestores.
- Para volume alto de acessos aos mapas, contratar um provedor de mapas, porque os servidores públicos do OpenStreetMap têm limites de uso.

## Estrutura

```
supabase/migrations/  esquema, regras de acesso, funções da API e Storage
supabase/seed_demo.sql dados de demonstração (opcional)
supabase/make_admin.sql dar acesso de prefeitura a uma conta
src/data/             tipos, constantes e camada que conversa com o Supabase
src/components/       ícones, logo, badges, mapa, formatação
src/citizen/          telas do app do cidadão
src/admin/            telas do painel da prefeitura
vercel.json           cabeçalhos de segurança da hospedagem
```
