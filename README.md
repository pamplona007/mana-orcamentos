# Maná Pizzas & Eventos — Orçamentos

Aplicativo web interno que **monta orçamentos e os entrega em PDF** para a Maná Pizzas & Eventos. O atendente preenche os dados do evento, o app calcula os quatro planos comerciais e gera um PDF editorial — colorido ou preto e branco — pronto para ser enviado no WhatsApp.

> **Estado atual: aplicação funcional em uso interno, com login e orçamentos na nuvem.** O app roda de ponta a ponta no navegador; o **Firebase Auth** protege as rotas (login, cadastro, logout e sessão persistente) e os orçamentos do usuário autenticado são persistidos no **Firestore**, lidos via **React Query**. A cobertura de testes está em **67 arquivos / 625 casos** no Vitest, com suíte E2E Playwright (sem Firebase real) e CI no GitHub Actions. Os débitos que restam estão em [débitos técnicos](docs/ARQUITETURA.md#débitos-técnicos-conhecidos).

## Quem usa

**Atendentes da pizzaria**, no balcão, durante o expediente — no celular ou no desktop. Não são designers nem programadores. O objetivo de cada atendimento é **sair do zero ao PDF em 1–2 minutos** e mandar o arquivo no WhatsApp para o cliente. O acesso é restrito à equipe por **login com e-mail e senha** (Firebase Auth); sem sessão, o app redireciona para `/login`.

## O que o app faz

- Monta o orçamento de **um cliente / um evento / uma data**: cliente, WhatsApp, data, cidade/bairro, observações, convidados e adicionais.
- Calcula **quatro planos** ao mesmo tempo (Premium com bebida, Rodízio Livre, Rodízio sem bebida, Pizzas por unidade) a partir dos preços configurados.
- Aplica **deslocamento** e **desconto manual** e exibe o total como **valor à vista no Pix** em cada plano (o app não calcula nem exibe valor parcelado — o atendente informa).
- Gera dois PDFs com o mesmo conteúdo: **colorido** e **preto e branco** (para impressão).
- Gera a **mensagem de WhatsApp** a partir de um template configurável.
- **Salva** o orçamento no histórico do usuário (Firestore), onde pode ser buscado, reaberto, duplicado, reenviado ou excluído.

## Stack

Bibliotecas em uso:

| Tecnologia | Versão | Onde aparece |
|---|---|---|
| React | 19.2 | toda a UI (`src/`) |
| Vite | 8.3 | dev server e build (`vite.config.ts`); o Vitest tem configuração própria em `vitest.config.ts` |
| TypeScript | ~6.0 | `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals/Parameters` |
| react-router-dom | 7 | rotas em `src/config/routes.ts` (URLs legadas + áreas aninhadas) e navegação em `src/config/navigation.ts` |
| Sass (SCSS Modules) | 1.105 | um `styles.module.scss` por componente/página; tokens em `src/styles/` |
| `firebase` | 13.4 | SDK modular: configuração em `src/lib/firebase.ts` (Auth + Firestore) |
| `@react-pdf/renderer` | 4.9 | geração dos PDFs (`src/pdf/`) |
| `@tabler/icons-react` | 3.48 | todos os ícones da UI |
| Vitest | 5.0 | testes unitários (`tests/unit/`) |
| `@testing-library/react` + `jest-dom` | 16.3 / 7.0 | testes de componente |
| jsdom | 30 | ambiente dos testes |
| oxlint | 1.86 | lint (`npm run lint`) |
| `@playwright/test` | 1.63 | E2E: specs em `e2e/`, configurado em `playwright.config.ts` e executado no CI |

### Validação de formulários

`react-hook-form`, `zod` e `@hookform/resolvers` são usados nos formulários do Editor, das Configurações e do Login: os componentes de campo usam `useForm` + `zodResolver`, e os schemas ficam em `src/schemas/` (`editorSchema.ts`, `configSchema.ts`, `authSchema.ts`).

### Não existem neste projeto

Sem **backend próprio** nem **API HTTP**: o app usa **Firebase** (Authentication + Firestore) como backend. O SDK é inicializado em `src/lib/firebase.ts`, configurado por **variáveis de ambiente** (`VITE_FIREBASE_*`). O **Auth já está ligado** (`AuthProvider` + `RequireAuth`) e os **orçamentos são persistidos no Firestore** por usuário (React Query), com migração única do `localStorage` legado. Não há Tailwind, Redux nem CSS-in-JS.

## Pré-requisitos

- **Node.js 22 ou superior** (verificado com Node 24.21).
- **npm 11** (o repositório tem `package-lock.json`; use `npm ci`).
- Um **projeto Firebase** com Authentication (Email/Password) e Firestore (Native mode) ativos — veja [Firebase](#firebase) abaixo.
- As variáveis `VITE_FIREBASE_*` em `.env.local`.

## Rodando localmente

```bash
npm ci          # instala exatamente o que está no lockfile
npm run dev     # Vite em http://localhost:5173
```

Para conferir a versão de produção localmente:

```bash
npm run build
npm run preview # Vite preview em http://localhost:4173
```

## Firebase

O app usa o SDK modular do Firebase (`firebase/app`, `firebase/auth`, `firebase/firestore` e `firebase/storage`). A inicialização vive em **`src/lib/firebase.ts`**: ela lê as variáveis `VITE_FIREBASE_*`, valida se todas existem (falhando com uma mensagem em pt-BR que diz o que falta) e expõe o app, o `auth`, o Firestore (`db`) e o Storage como um singleton preguiçoso — importar o módulo não quebra o build/testes antes de o projeto estar configurado; o primeiro acesso a `firebase.auth`/`firebase.db`/`firebase.storage` é que valida as variáveis.

### Configurar as variáveis de ambiente

1. No [console do Firebase](https://console.firebase.google.com/), abra o projeto do Maná Orçamentos.
2. **Project settings → Your apps → SDK setup and configuration** e copie os valores do app Web.
3. Copie `.env.example` para `.env.local` e preencha:

   ```bash
   cp .env.example .env.local
   ```

   ```dotenv
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```

`vite` recarrega as variáveis ao reiniciar o `npm run dev`. `.env` e `.env.local` estão no `.gitignore`; só o `.env.example` (sem valores) é versionado.

### Storage das imagens dos pacotes

As imagens dos pacotes extras da Ilha são enviadas pelo cliente para o **Firebase Storage**, no caminho `users/{uid}/pacotes/{pacoteId}`. Para habilitar:

1. No console do Firebase, abra **Storage** e crie o bucket (o mesmo projeto do Auth/Firestore). O nome do bucket vai em `VITE_FIREBASE_STORAGE_BUCKET`.
2. As regras versionadas ficam em [`storage.rules`](storage.rules): cada usuário autenticado só lê/escreve/apaga as próprias imagens; o resto é negado. Elas espelham os limites do app (JPG/PNG/WebP, até **5 MB**).
3. Publique as regras junto com as do Firestore:

   ```bash
   npx firebase-tools deploy --only firestore:rules,storage --project <project-id>
   ```

   O `firebase.json` já aponta para `firestore.rules` e `storage.rules`.

Sem uma imagem enviada (ou se a URL configurada falhar ao carregar), o editor e o PDF usam a **arte temporária** empacotada em `src/pdf/assets/pacotes/`. O preço é **sempre** desenhado pelo app a partir da configuração — nunca o valor impresso na arte.

No PDF, as URLs configuradas são baixadas e convertidas em **data URL** antes de renderizar (`prepararImagensPacotesParaPdf`). Se o download falhar — objeto apagado, sem CORS ou resposta que não é imagem — a chave é removida e a arte padrão entra no lugar, sem abortar a geração do documento.

Para o PDF usar a imagem enviada (e não a arte padrão), o bucket precisa permitir **CORS** — o download é feito por `fetch` antes de embutir a imagem. Sem CORS o app continua funcionando, mas cai no fallback. O bucket `mana-orcamentos.firebasestorage.app` já tem CORS aplicado (origem `*`, métodos `GET`/`HEAD`, `maxAgeSeconds` 3600), porque o app roda em domínios diferentes (dev, E2E e o ambiente interno). Para restringir a um domínio só, atualize o bucket:

```bash
gcloud storage buckets update gs://<bucket> --cors-file=cors.json
```

com `cors.json` no formato:

```json
[{ "origin": ["https://exemplo.com"], "method": ["GET", "HEAD"], "responseHeader": ["Content-Type"], "maxAgeSeconds": 3600 }]
```

### Contas e autenticação

O app exige login para acessar orçamentos. A autenticação é **e-mail + senha** pelo Firebase Auth (sem provedor social e **sem verificação de e-mail** no MVP — registre a pendência em [PENDENCIAS-DE-PRODUTO.md](docs/PENDENCIAS-DE-PRODUTO.md) se isso mudar).

- **Criar conta:** abra `/login`, escolha **Criar conta**, informe e-mail, senha (mínimo de 6 caracteres) e confirme a senha. O cadastro já entra no app (sem etapa de verificação).
- **Entrar:** use o mesmo e-mail e senha na aba **Entrar**. Depois do login o app volta para a rota que você tentou abrir (por exemplo `/rodizio/historico`).
- **Sair:** o botão **Sair** no cabeçalho encerra a sessão e limpa o rascunho do orçamento em memória.
- **Sessão persistente:** usamos `browserLocalPersistence` — a sessão sobrevive ao fechar a aba/navegador, o que combina com o uso no balcão. Em aparelho compartilhado, use **Sair**.
- **Erros:** credenciais inválidas, e-mail já em uso, senha fraca, e-mail inválido, excesso de tentativas e falha de rede aparecem em pt-BR na própria tela.
- **Rotas protegidas:** `/rodizio*`, `/ilha*`, `/settings` e a área `/orcamentos/**` exigem usuário; `/login` fica fora do shell. As URLs legadas (`/`, `/preview`, `/history`) redirecionam para as rotas do rodízio.

### Serviços e regras no Firebase

No console, habilite:

- **Authentication → Sign-in method → Email/Password**;
- **Firestore Database → Create database → Native mode**.

As regras de segurança ficam versionadas em [`firestore.rules`](firestore.rules) e isolam cada usuário em `users/{uid}/...` (cada um só lê e escreve os próprios documentos). Publique-as pelo console (Firestore → Rules) ou pela CLI:

```bash
npm i -g firebase-tools   # uma vez
firebase login
firebase deploy --only firestore:rules --project <project-id>
```

O `firebase.json` já aponta para o `firestore.rules`. Se o repositório tiver um `.firebaserc`, o `--project` é opcional.

As regras **publicadas no projeto são o que protege os dados** — o arquivo no repositório sozinho não protege nada. As regras do `mana-orcamentos` foram publicadas em **2026-12-02**; confira depois de qualquer mudança:

```bash
curl -o /dev/null -w '%{http_code}\n' \
  "https://firestore.googleapis.com/v1/projects/<project-id>/databases/(default)/documents/users/probe"
```

- **403** = regras publicadas (o acesso anônimo está bloqueado) — é o estado esperado;
- **404** = o documento não existe **e** o acesso foi permitido: as regras **não** estão publicadas, e quem tiver o `projectId` (público por design) lê e escreve o banco inteiro.

A mesma checagem vale para o Storage: com as regras publicadas, um envio anônimo para `users/{uid}/pacotes/...` devolve **403**.

## Scripts

| Script | Status | O que faz |
|---|---|---|
| `npm run dev` | ✅ funciona | Dev server na porta **5173** |
| `npm run build` | ✅ funciona | `tsc -b` (typecheck) + `vite build` para `dist/` |
| `npm run preview` | ✅ funciona | Serve o `dist/` na porta **4173** |
| `npm run lint` | ✅ funciona | `oxlint`; sai com código 0 |
| `npm test` | ✅ funciona | `vitest run` — 67 arquivos, 625 casos |
| `npm run test:watch` | ✅ funciona | Vitest em modo watch |
| `npm run test:coverage` | ✅ funciona | Cobertura v8 com limiares por área (`vitest.config.ts`) |
| `npm run test:ui` | ✅ funciona | Vitest UI (`@vitest/ui`) |
| `npm run test:e2e` | ✅ funciona | Playwright/Chromium contra o dev server na porta **5180** (`playwright.config.ts`); specs em `e2e/` |
| `npm run test:e2e:headed` | ✅ funciona | Playwright com navegador visível |
| `npm run test:e2e:ui` | ✅ funciona | Playwright em modo UI |

## Testes

- **Unitários e de componente:** `tests/unit/` (`components/`, `contexts/`, `pages/`, `pdf/`, `services/`, `utils/` e arquivos na raiz), com setup compartilhado em `tests/setup.ts`. A configuração fica em `vitest.config.ts` (`jsdom`, `include: tests/**`, `exclude: e2e/`), separada do `vite.config.ts`.
- **Cobertura:** `npm run test:coverage` (provider v8) com limiares por área (`utils`, `services`, `schemas`, `contexts`).
- **E2E:** `@playwright/test` com `playwright.config.ts` (`testDir: e2e/`, porta 5180, Chromium). Specs: `e2e/{auth,editor,preview,history,required-fields,theme,mobile,navigation,ilha,pacotesImagens}.spec.ts`; o Vitest ignora `e2e/` e o Playwright ignora `tests/unit/`. O E2E roda sem projeto Firebase real: o `playwright.config.ts` liga `VITE_AUTH_E2E=true`, `VITE_FIRESTORE_E2E=true` e `VITE_STORAGE_E2E=true`, e o app usa auth, persistência e Storage em stubs (nunca ativos em produção). **Localmente** o Playwright reaproveita um dev server já aberto na porta 5180; se outro projeto estiver nela, o teste falha de forma confusa — rode em porta limpa com `PLAYWRIGHT_PORT=5181 npm run test:e2e` (ou `CI=1`). No CI não há reaproveitamento.
- **CI:** `.github/workflows/ci.yml` roda `npm ci` → typecheck → lint → `npm test` → cobertura → instalação do Chromium → `test:e2e` → build.

```bash
npm test                                  # unitários (Vitest)
npm run test:watch                        # unitários em watch
npm run test:coverage                     # unitários + cobertura
npm run test:e2e                          # E2E (Playwright)
npx playwright install --with-deps chromium  # primeira execução local do E2E
```

## Estrutura de pastas

```text
mana-orcamentos/
├── .github/workflows/     # CI (typecheck, lint, unit, cobertura, E2E e build)
├── .impeccable/           # configuração e briefing do processo de design (Impeccable)
├── docs/                  # documentação do projeto (arquitetura, regras, glossário)
├── design/                # decisões de design (commit sheet da direção visual)
├── public/                # assets estáticos web: fontes (.woff2), imagens e logo
├── src/
│   ├── components/        # componentes reutilizáveis, um por pasta (inclui AppShell com sidebar, AreaShell, RequireAuth, SessionLoading e LoginBrandPanel)
│   ├── config/            # registros de navegação e de rotas (áreas aninhadas)
│   ├── contexts/          # providers React: ConfigProvider, OrcamentoProvider, IlhaProvider, AuthProvider
│   ├── hooks/             # apenas hooks de consumo: useOrcamento, useConfig, useTheme, useAuth
│   ├── lib/               # inicialização de serviços externos: firebase (app, auth, firestore)
│   ├── pages/             # uma pasta por rota: Editor, History, Ilha, Settings, Login
│   ├── pdf/               # geração do PDF: documentos colorido e P&B, páginas e assets
│   │   ├── pages/         # páginas do rodízio + páginas da Ilha, com os *.styles.ts de cada uma
│   │   └── assets/        # fontes (.ttf), correção do fontkit e artes temporárias dos pacotes
│   ├── schemas/           # validação com Zod (Editor, configuração e login/cadastro)
│   ├── services/          # dados comerciais, persistência e auth: precos, planos, ilha, cardapio, config, orcamentos, auth
│   ├── styles/            # tokens, fontes e estilos globais (SCSS)
│   ├── types/             # contratos de domínio: Config, Orcamento, Totais, State
│   └── utils/             # domínio puro: cálculo (rodízio e Ilha), datas, WhatsApp, histórico e moeda
├── tests/
│   ├── setup.ts           # setup do Vitest
│   └── unit/              # testes unitários e de componente (components, pages, contexts, services, utils, pdf)
├── e2e/                   # specs Playwright do fluxo do atendente
├── coverage/              # relatório gerado por test:coverage (não versionado)
├── index.html             # entrada do Vite
├── vite.config.ts         # Vite (plugin React, alias @, CORS)
├── vitest.config.ts       # Vitest (jsdom, setup, include/exclude e cobertura)
├── playwright.config.ts   # Playwright E2E (testDir e2e/, porta 5180)
└── tsconfig*.json         # TypeScript em modo project references
```

Detalhamento de cada camada, fluxo de dados e dívidas técnicas: **[docs/ARQUITETURA.md](docs/ARQUITETURA.md)**.

## Fluxo do atendente

O app tem **dois tipos de orçamento**, cada um com **uma página única de edição** (formulário + preview do PDF + ações, sem sair da tela) e um Histórico próprio.

**Rodízio em casa** (4 planos, por convidado):

1. **Editor** (`/rodizio`) — preenche cliente, data, cidade/bairro, convidados (adultos, crianças 0–4, crianças 5–9), deslocamento e desconto. O estado é mantido em memória pelo `useOrcamento`.
2. **Preview e PDF na mesma página** — o botão **Abrir preview** mostra o PDF real em um painel modal (com resumo, **Salvar**, **Enviar no WhatsApp**, **Baixar PDF** colorido e **PDF preto e branco**); fechar devolve ao formulário com os dados intactos. Os downloads também ficam na barra de ações, sem abrir o preview e sem navegar.
3. **Histórico** (`/rodizio/historico`) — lista os orçamentos **do usuário autenticado, lidos do Firestore**, por mês, com status, busca por cliente e ações de abrir, reenviar, duplicar e excluir.

**Ilha de pizzas** (orçamento por item + pacotes extras):

4. **Editor** (`/ilha`) — monta o evento item a item (pizzas, entrada, bebida livre, barracas de açaí, bebidas, equipe), escolhe os pacotes extras (Lanchinhos Maná, Açaí Essencial e Premium) e o **deslocamento** (ligado/desligado, com valor editável). Um resumo ao lado mostra o total recalculado a cada mudança.
5. **Preview e PDF na mesma página** — o mesmo painel de preview, com o **PDF próprio da Ilha** (capa, tabela de itens e página de pacotes); salvar, WhatsApp e os dois PDFs ficam na própria página.
6. **Histórico** (`/ilha/historico`) — restrito aos orçamentos da Ilha.

7. **Configurações** (`/settings`) — empresa, validade, padrões do editor, template de WhatsApp, preços dos planos do rodízio, preços da Ilha (itens, deslocamento e pacotes), **imagens dos pacotes** (upload no Storage, com reset para a arte padrão), adicionais/pagamento, textos da capa e cardápio do PDF; exportar/importar a configuração em JSON e restaurar o padrão.

A área **Orçamentos** (`/orcamentos`) reúne a **lista global** dos dois tipos, com **filtro por tipo** e o tipo visível em cada item; a subnavegação mantém **Lista** e **Novo orçamento** (abre o editor do rodízio). As URLs antigas (`/`, `/preview`, `/history`) redirecionam para as rotas do rodízio; `/rodizio/preview` e `/ilha/preview` continuam respondendo e abrem a página única com o preview já aberto.

## Navegação e layout

O app usa uma **barra lateral fixa no desktop** e um **drawer off-canvas no celular/tablet** (abaixo de 1024px), aberto pelo botão de menu. Tudo é gerado a partir de `src/config/navigation.ts`: seções com `eyebrow` + `label` e itens (ícone, path, ordem, `requiresAuth`). As etapas ficam agrupadas por **tipo de orçamento** — **Rodízio em casa** e **Ilha de pizzas** —, cada uma com Editor e Histórico (o preview virou um painel dentro do Editor, não um item de navegação). Um terceiro tipo é só mais uma seção do registro, sem inchar uma barra horizontal.

- **Adicionar um item:** um objeto no registro. O `AppShell` renderiza, não há link hardcoded.
- **Área aninhada:** o item pode ter `children`, e a rota usa `AreaShell` para o cabeçalho + subnavegação.
- **Ativo:** `aria-current="page"` no `NavLink`; o topo mostra a seção e o item atual.
- **Drawer:** abre com foco no primeiro item, fecha com **Esc** (devolvendo o foco ao botão), com clique fora ou ao navegar; `aria-expanded`/`aria-controls` e fundo bloqueado enquanto aberto.

O orçamento **só é persistido quando o atendente clica em "Salvar"** na barra da página única, e vai para o **Firestore** do usuário logado. Os orçamentos são lidos do servidor via **React Query**; a configuração da pizzaria e o tema continuam no `localStorage` conforme abaixo.

## Onde ficam os dados

| Chave / local | Conteúdo | Escrita | Leitura |
|---|---|---|---|
| `mana-config:v1` | Configuração da pizzaria (empresa, validade, preços, textos, cardápio) e as URLs das imagens dos pacotes (`config.pdf.ilha.imagens`) | `src/services/config.ts`, a cada alteração em Configurações | ao abrir o app, sanitizada contra o schema (Zod) e regravada se preciso |
| `mana-orcamentos:v1` | **Legado** — orçamentos salvos antes da migração | `src/services/orcamentos.ts` (só leitura posterior) | importado uma vez para o Firestore no primeiro login deste navegador |
| `mana-orcamentos:migrado` | Marca que os orçamentos locais já foram importados | migração de `src/services/firestoreOrcamentos.ts` | verificação antes de importar |
| `mana:theme` | Tema `dark` ou `light` | `src/hooks/useTheme.ts` | ao abrir o app |
| sessão do Firebase Auth | Usuário autenticado (UID + e-mail) | SDK do Firebase, no login | `AuthProvider`, via `onAuthStateChanged` (persistência local) |
| `users/{uid}/orcamentos/{id}` (Firestore) | Histórico de orçamentos do usuário, com os totais calculados no momento do salvamento | `src/services/firestoreOrcamentos.ts`, botão "Salvar" | telas de Histórico, via React Query |
| `users/{uid}/pacotes/{pacoteId}` (Storage) | Imagem enviada pelo cliente para cada pacote extra da Ilha | `src/services/pacotesImagens.ts`, tela de Configurações | editor da Ilha e PDF, por URL (`config.pdf.ilha.imagens`) |

Implicações práticas:

- O histórico é **do usuário autenticado e vive na nuvem**: o mesmo atendente vê os mesmos orçamentos em qualquer navegador, e cada usuário só acessa os próprios (regras do Firestore em `firestore.rules`).
- Limpar os dados do site apaga config, tema e o rascunho local, mas **não apaga o histórico** (que está no Firestore).
- Os orçamentos que estavam no `localStorage` antes desta versão são **importados uma única vez** para o Firestore do primeiro usuário que entrar naquele navegador. A chave antiga é preservada (nada se perde), mas deixa de ser lida.
- A config é sanitizada na leitura contra `CONFIG_DEFAULT` e o schema Zod, então uma config antiga, parcial ou corrompida não quebra a tela.
- A config pode ser transportada manualmente via **Exportar/Importar JSON** na tela de Configurações — inclusive as URLs das imagens dos pacotes.
- As imagens ficam no Storage (nuvem), mas a **referência** de qual imagem usar vive na config local (`localStorage`). Enviar uma imagem em um navegador não a seleciona automaticamente em outro; o arquivo continua no bucket e pode ser reenviado/selecionado. Levar a config (e a escolha da imagem) para o Firestore é uma issue própria.
- A sessão fica no armazenamento do Firebase Auth (persistência local). O **Sair** no cabeçalho remove a sessão do aparelho e zera o rascunho em memória; a config e o tema continuam no `localStorage` do navegador.

## Documentação

- [docs/ARQUITETURA.md](docs/ARQUITETURA.md) — mapa de módulos, fluxo de dados e débitos técnicos.
- [docs/REGRAS-DE-NEGOCIO.md](docs/REGRAS-DE-NEGOCIO.md) — regras de cálculo, com fórmula e referência de código.
- [docs/GLOSSARIO.md](docs/GLOSSARIO.md) — vocabulário do domínio (plano, convidado equivalente, valor à vista etc.).
- [docs/PENDENCIAS-DE-PRODUTO.md](docs/PENDENCIAS-DE-PRODUTO.md) — decisões de produto ainda abertas com o cliente.
- [CLAUDE.md](CLAUDE.md) — convenções de código, comandos e regras que não devem ser alteradas sem o cliente.
- [PRODUCT.md](PRODUCT.md) — contexto de produto, usuários e princípios.

> Os documentos de `docs/` são mantidos junto do código. Se um link acima não resolver, abra um issue em vez de recriar o arquivo.

## Convenções de contribuição

Leia o [CLAUDE.md](CLAUDE.md) antes de mexer no código: ele registra os comandos, o padrão de pasta de componente, como adicionar teste e **as regras de negócio que não podem ser "melhoradas" sem o cliente** (multiplicadores infantis, valor à vista e validade).
