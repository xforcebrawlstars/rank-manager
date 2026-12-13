# Clube Manager — gestão de clubes, membros e temporadas

Sistema full-stack para gerenciar clubes, membros e pontuações por temporada, com **área pública somente leitura** (rankings, patentes, evolução) e **painel administrativo protegido** por login.

- **Backend:** C# / ASP.NET Core (.NET 10), EF Core + PostgreSQL (Supabase), JWT
- **Frontend:** React + TypeScript (Vite), tema escuro, sem framework de UI
- **Deploy:** Render (API em Docker) + Cloudflare Pages/Workers (frontend estático)

---

## Índice

1. [Estrutura do projeto](#estrutura-do-projeto)
2. [Regras de negócio](#regras-de-negócio)
3. [Rodando localmente](#rodando-localmente)
4. [Configuração do banco (Supabase)](#configuração-do-banco-supabase)
5. [Variáveis de ambiente](#variáveis-de-ambiente)
6. [Deploy no Render (backend)](#deploy-no-render-backend)
7. [Deploy no Cloudflare Pages/Workers (frontend)](#deploy-no-cloudflare-pagesworkers-frontend)
8. [API — endpoints](#api--endpoints)
9. [Verificação rápida](#verificação-rápida)

---

## Estrutura do projeto

```
clube-manager/
├── backend/
│   ├── ClubeManager.Api/
│   │   ├── Controllers/        # REST (auth, clubs, members, seasons, scores, rankings)
│   │   ├── Contracts/          # DTOs de entrada e saída
│   │   ├── Data/               # AppDbContext + migrations EF Core
│   │   ├── Domain/Entities/    # Club, Member, Season, Score
│   │   ├── Services/           # Ranking, Member, Auth, Seed, normalização de conexão
│   │   ├── Program.cs          # startup, JWT, CORS, migrations, health
│   │   └── appsettings.json    # connection string + config (comentada)
│   ├── Dockerfile              # imagem de produção (Render)
│   └── env.example             # variáveis de ambiente de referência
├── frontend/
│   ├── src/
│   │   ├── admin/              # painel: clubes, membros, temporadas, pontuações
│   │   ├── pages/              # área pública: home, temporadas, membros, clubes
│   │   ├── components/         # layout, tabelas, badges, estados
│   │   ├── api/                # client + tipos TypeScript
│   │   ├── auth/               # contexto de sessão do admin
│   │   └── lib/                # formatação e cálculo de patente
│   ├── public/_redirects       # fallback SPA (Cloudflare Pages)
│   ├── wrangler.jsonc          # deploy via Worker com assets
│   └── .env.example            # VITE_API_URL
└── render.yaml                 # blueprint do backend no Render
```

---

## Regras de negócio

### Temporadas
- Numeração **sequencial automática**: 1, 2, 3…
- Nome **opcional**. Sem nome (ou vazio), usa o padrão `Temporada N`.
- Excluir uma temporada remove **em cascata** as pontuações dela.
- Existe **índice único** em `Number`; duas criações simultâneas não geram números duplicados (a segunda recebe `409`).

### Membros e clubes
- Todo membro pertence a **um clube atual**.
- O membro pode **trocar de clube** a qualquer momento.
- Cada lançamento de pontuação guarda o **clube no momento do lançamento** (`Score.ClubId`).
  - Novo lançamento: usa o clube atual do membro (ou o clube enviado explicitamente).
  - Edição de lançamento existente: **mantém o clube já registrado**, a menos que `clubId` seja enviado.
- Assim o histórico e os rankings de clubes por temporada permanecem corretos mesmo após trocas de clube.
- Clube **não pode ser excluído** se tiver membros atuais ou histórico de pontuações (`409`).

### Patentes (22 faixas)

Intervalos com início **inclusivo** (`>=`) e fim **exclusivo** (`<`), exceto a última (PRO):

| Pontos | Patente | Pontos | Patente |
|---|---|---|---|
| 0 – 249 | Bronze I | 4.500 – 4.999 | Mítico I |
| 250 – 499 | Bronze II | 5.000 – 5.499 | Mítico II |
| 500 – 749 | Bronze III | 5.500 – 5.999 | Mítico III |
| 750 – 999 | Prata I | 6.000 – 6.749 | Lendário I |
| 1.000 – 1.249 | Prata II | 6.750 – 7.499 | Lendário II |
| 1.250 – 1.499 | Prata III | 7.500 – 8.249 | Lendário III |
| 1.500 – 1.999 | Ouro I | 8.250 – 9.249 | Mestre I |
| 2.000 – 2.499 | Ouro II | 9.250 – 10.249 | Mestre II |
| 2.500 – 2.999 | Ouro III | 10.250 – 11.249 | Mestre III |
| 3.000 – 3.499 | Diamante I | 11.250 + | **PRO** |
| 3.500 – 3.999 | Diamante II | | |
| 4.000 – 4.499 | Diamante III | | |

> A fonte de verdade é `backend/ClubeManager.Api/Domain/RankCalculator.cs`.
> O frontend espelha a mesma tabela em `frontend/src/lib/patente.ts` apenas para
> pré-visualização em tempo real no painel administrativo.

### Rankings
- **Temporada:** pontos da temporada selecionada, com posição, patente, clube e tendência.
- **Acumulado (all-time):** soma de todas as temporadas, temporadas jogadas, média e patente atual.
- **Clubes:** por temporada ou acumulado (todos os clubes aparecem; sem lançamentos = 0 pontos).
- **Maior evolução:** diferença de pontos em relação à **temporada imediatamente anterior** (não necessariamente a última do membro), com indicação de subida/queda de patente.

---

## Rodando localmente

### Pré-requisitos
- .NET SDK **10**
- Node.js **20+**
- Um PostgreSQL acessível (Supabase ou local)

### 1. Backend

```powershell
cd backend/ClubeManager.Api
dotnet restore
dotnet run
```

A API sobe em **http://localhost:5100** (perfil `http` do `launchSettings.json`).

Na primeira execução ela:
1. Conecta ao banco (com até 5 tentativas).
2. Aplica as migrations automaticamente.
3. Em `Development` **e** com `Seed:Demo=true`, cria dados de demonstração **somente se o banco estiver vazio** (3 clubes, 12 membros, 3 temporadas, trocas de clube e histórico).

> O seed de demo já vem habilitado em `appsettings.Development.json`.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Abre em **http://localhost:5173**. Em desenvolvimento, o Vite faz proxy de `/api` para `http://localhost:5100` — não é preciso configurar `VITE_API_URL`.

### 3. Login do painel

Acesse `/admin` e entre com as credenciais padrão de desenvolvimento:

- usuário: **admin**
- senha: **admin123**

> Troque em produção via `Admin__Username` / `Admin__Password`.

---

## Configuração do banco (Supabase)

1. No painel do Supabase, abra **Project Settings → Database → Connection string**.
2. Prefira **Session pooler** (IPv4, mais compatível) ou **Direct connection**.
3. Cole a string em `backend/ClubeManager.Api/appsettings.json` na chave:

```jsonc
"ConnectionStrings": {
  "Supabase": "Host=aws-0-sa-east-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.SEU_REF;Password=SUA_SENHA;SSL Mode=Require;Trust Server Certificate=true"
}
```

Formatos aceitos:
- **Chave/valor:** `Host=...;Port=5432;Database=postgres;Username=...;Password=...;SSL Mode=Require`
- **URI:** `postgresql://usuario:senha@host:5432/postgres`

A API detecta e converte a URI automaticamente. Para produção **não** edite o arquivo: use a variável `ConnectionStrings__Supabase` (ou `DATABASE_URL`).

> Placeholders (`SEU-PROJETO`, `SUA-SENHA`, `COLE_AQUI`) são recusados com mensagem clara para evitar subir com configuração inválida.

### Migrations

As migrations são aplicadas no startup. Se precisar rodar manualmente:

```powershell
cd backend/ClubeManager.Api
dotnet tool restore
dotnet ef database update
```

Para criar uma nova migration após mudar entidades:

```powershell
dotnet ef migrations add NomeDaMigration
```

---

## Variáveis de ambiente

### Backend

| Variável | Obrigatória | Descrição |
|---|---|---|
| `ConnectionStrings__Supabase` | sim* | Connection string do PostgreSQL/Supabase |
| `DATABASE_URL` | sim* | Alternativa (URI do Supabase) |
| `Admin__Username` | recomendado | Usuário do painel (padrão `admin`) |
| `Admin__Password` | recomendado | Senha do painel (padrão `admin123`) |
| `Jwt__Key` | **sim em produção** | Segredo do token, ≥ 32 caracteres |
| `Jwt__Issuer` / `Jwt__Audience` | não | Padrões `clube-manager-api` / `clube-manager-web` |
| `Jwt__ExpireMinutes` | não | Validade do token (padrão 480) |
| `Cors__AllowedOrigins` | sim em produção | Origens do frontend, separadas por vírgula |
| `Seed__Demo` | não | `true` cria dados de demonstração se o banco estiver vazio |
| `PORT` | não | Porta HTTP; o Render injeta automaticamente |

\* Pelo menos uma entre `ConnectionStrings__Supabase` e `DATABASE_URL`.

### Frontend

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL pública da API **sem barra no final** (ex.: `https://clube-manager-api.onrender.com`). Vazia em dev (usa proxy do Vite). |

---

## Deploy no Render (backend)

O repositório já inclui `render.yaml` e `backend/Dockerfile`.

1. Suba o projeto para um repositório Git (GitHub/GitLab).
2. No Render, escolha **New → Blueprint** e aponte para o repositório.
3. O Render lê o `render.yaml` e cria o serviço `clube-manager-api` (Docker, health check em `/health`).
4. Preencha os segredos marcados como `sync: false`:
   - `ConnectionStrings__Supabase`
   - `Admin__Password`
   - `Cors__AllowedOrigins` → URL do frontend (ex.: `https://seu-projeto.pages.dev`)
5. `Jwt__Key` é gerado automaticamente pelo Render.
6. Aguarde o deploy e confirme `GET https://SEU-SERVICO.onrender.com/health` → `{"status":"ok"}`.

> No plano free o serviço hiberna após inatividade; a primeira requisição pode demorar.
> As migrations são aplicadas automaticamente no primeiro start.

### Alternativa: deploy manual (sem blueprint)

- **Environment:** Docker
- **Dockerfile Path:** `backend/Dockerfile`
- **Docker Context:** `backend`
- **Health Check Path:** `/health`
- Configure as mesmas variáveis acima.

---

## Deploy no Cloudflare Pages/Workers (frontend)

### Opção A — Pages (build via Git)

1. No Cloudflare, **Workers & Pages → Create → Pages → Connect to Git**.
2. Configurações de build:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. **Environment variables:** `VITE_API_URL=https://SEU-SERVICO.onrender.com`
4. O arquivo `public/_redirects` (`/* /index.html 200`) cuida das rotas do SPA.
5. Após o deploy, volte ao Render e inclua a URL do Pages em `Cors__AllowedOrigins`.

### Opção B — Workers (Wrangler)

O `wrangler.jsonc` publica `./dist` como assets com fallback de SPA.

```powershell
cd frontend
npm run build
npx wrangler login
npm run deploy:cloudflare
```

O script `deploy:cloudflare` executa `npm run build` e `npx wrangler deploy`.

> Defina `VITE_API_URL` **antes** do build (arquivo `.env`, `.env.production` ou variável de ambiente do CI).
> Valores `VITE_*` são embutidos no bundle em tempo de build.

---

## API — endpoints

Leitura é **pública**. Escrita exige `Authorization: Bearer <token>` obtido em `/api/auth/login`.

### Autenticação

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/login` | `{ "username", "password" }` → `{ token, username, expiresAt }` |
| GET | `/api/auth/me` | Dados do token atual (autenticado) |

### Clubes

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/clubs` | Lista clubes com membros atuais e pontos |
| POST | `/api/clubs` | Cria clube `{ "name" }` *(auth)* |
| PUT | `/api/clubs/{id}` | Renomeia `{ "name" }` *(auth)* |
| DELETE | `/api/clubs/{id}` | Exclui se não houver vínculos *(auth)* |

### Membros

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/members?clubId=&search=` | Lista/filtra membros |
| GET | `/api/members/{id}` | Detalhe + histórico por temporada (com deltas) |
| POST | `/api/members` | `{ "name", "clubId" }` *(auth)* |
| PUT | `/api/members/{id}` | `{ "name", "clubId" }` — troca de clube *(auth)* |
| DELETE | `/api/members/{id}` | Exclui membro e histórico *(auth)* |

### Temporadas

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/seasons` | Lista temporadas |
| GET | `/api/seasons/{id}` | Temporada |
| POST | `/api/seasons` | `{ "name": null }` cria `Temporada N` *(auth)* |
| PUT | `/api/seasons/{id}` | Renomeia *(auth)* |
| DELETE | `/api/seasons/{id}` | Exclui temporada + pontuações *(auth)* |

### Pontuações

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/seasons/{seasonId}/scores` | Lançamentos da temporada |
| PUT | `/api/seasons/{seasonId}/scores/{memberId}` | Cria/atualiza lançamento `{ "points", "clubId"? }` *(auth)* |
| DELETE | `/api/seasons/{seasonId}/scores/{memberId}` | Remove lançamento *(auth)* |
| DELETE | `/api/scores/{id}` | Remove lançamento por id *(auth)* |

### Rankings (público)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/rankings/season/{seasonId}` | Ranking da temporada |
| GET | `/api/rankings/overall` | Ranking acumulado |
| GET | `/api/rankings/clubs?seasonId=` | Ranking de clubes (temporada ou acumulado) |
| GET | `/api/rankings/evolution?seasonId=` | Maior evolução vs temporada anterior |
| GET | `/api/rankings/tiers?seasonId=` | Distribuição de patentes (22 faixas) |

### Infra

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/` | Índice com links úteis da API |

---

## Verificação rápida

Com a API rodando:

```powershell
# health
curl http://localhost:5100/health

# login
curl -X POST http://localhost:5100/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{"username":"admin","password":"admin123"}'

# ranking acumulado (público)
curl http://localhost:5100/api/rankings/overall
```

Checklist de build:

```powershell
cd backend/ClubeManager.Api; dotnet build -c Release
cd ..\..\frontend; npm run build
```

---

## Notas de manutenção

- **Troque** `Admin__Password` e `Jwt__Key` antes de qualquer deploy público.
- `Cors__AllowedOrigins` não aceita `*` com credenciais; informe as origens exatas.
- O painel guarda o token em `localStorage` até expirar (padrão 8h). O botão **Sair** limpa a sessão.
- Para evoluir o modelo (ex.: múltiplos administradores, auditoria, importação de planilhas), os pontos naturais são:
  - `Domain/Entities` + migration para novas tabelas;
  - `Services` para regras;
  - `Contracts` + `api/types.ts` para o contrato;
  - novas rotas em `frontend/src/pages` e `frontend/src/admin`.
