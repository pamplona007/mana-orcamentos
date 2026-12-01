# Maná Pizzas & Eventos — Orçamentos

Aplicativo web interno que **monta orçamentos e os entrega em PDF** para a Maná Pizzas & Eventos. O atendente preenche os dados do evento, o app calcula os quatro planos comerciais e gera um PDF editorial — colorido ou preto e branco — pronto para ser enviado no WhatsApp.

> **Estado atual: aplicação funcional em uso interno.** O app roda de ponta a ponta no navegador, mas não tem backend, autenticação nem sincronização — o histórico vive no `localStorage` da máquina. A reorganização de código e a cobertura de testes do epic PAMP-221 foram concluídas: **31 arquivos / 360 casos** no Vitest, suíte E2E com Playwright e CI no GitHub Actions. Os débitos que restam estão em [débitos técnicos](docs/ARQUITETURA.md#débitos-técnicos-conhecidos).

## Quem usa

**Atendentes da pizzaria**, no balcão, durante o expediente — no celular ou no desktop. Não são designers nem programadores. O objetivo de cada atendimento é **sair do zero ao PDF em 1–2 minutos** e mandar o arquivo no WhatsApp para o cliente. Não há login: qualquer pessoa com acesso ao navegador usa o app e enxerga o histórico local.

## O que o app faz

- Monta o orçamento de **um cliente / um evento / uma data**: cliente, WhatsApp, data, cidade/bairro, observações, convidados e adicionais.
- Calcula **quatro planos** ao mesmo tempo (Premium com bebida, Rodízio Livre, Rodízio sem bebida, Pizzas por unidade) a partir dos preços configurados.
- Aplica **deslocamento**, **desconto manual** e a condição **à vista no Pix** sobre cada plano.
- Gera dois PDFs com o mesmo conteúdo: **colorido** e **preto e branco** (para impressão).
- Gera a **mensagem de WhatsApp** a partir de um template configurável.
- **Salva** o orçamento no histórico local, onde pode ser buscado, reaberto, duplicado, reenviado ou excluído.

## Stack

Bibliotecas em uso:

| Tecnologia | Versão | Onde aparece |
|---|---|---|
| React | 19.2 | toda a UI (`src/`) |
| Vite | 8.3 | dev server e build (`vite.config.ts`); o Vitest tem configuração própria em `vitest.config.ts` |
| TypeScript | ~6.0 | `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals/Parameters` |
| react-router-dom | 7 | rotas Editor / Preview / Histórico / Configurações (`src/App.tsx`) |
| Sass (SCSS Modules) | 1.105 | um `styles.module.scss` por componente/página; tokens em `src/styles/` |
| `@react-pdf/renderer` | 4.9 | geração dos PDFs (`src/pdf/`) |
| `@tabler/icons-react` | 3.48 | todos os ícones da UI |
| Vitest | 5.0 | testes unitários (`tests/unit/`) |
| `@testing-library/react` + `jest-dom` | 16.3 / 7.0 | testes de componente |
| jsdom | 30 | ambiente dos testes |
| oxlint | 1.86 | lint (`npm run lint`) |
| `@playwright/test` | 1.63 | E2E: specs em `e2e/`, configurado em `playwright.config.ts` e executado no CI |

### Validação de formulários

`react-hook-form`, `zod` e `@hookform/resolvers` são usados nos formulários do Editor e das Configurações: os componentes de campo usam `useForm` + `zodResolver`, e os schemas ficam em `src/schemas/` (`editorSchema.ts`, `configSchema.ts`).

### Não existem neste projeto

Sem **backend**, sem **API HTTP**, sem **banco de dados**, sem **autenticação**, sem **variáveis de ambiente** (nenhum `.env`, nenhum `import.meta.env`). Não há Tailwind, Redux, React Query nem CSS-in-JS. A persistência é 100% `localStorage` do navegador.

## Pré-requisitos

- **Node.js 22 ou superior** (verificado com Node 24.21).
- **npm 11** (o repositório tem `package-lock.json`; use `npm ci`).
- Nenhum serviço externo, conta ou chave de API.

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

## Scripts

| Script | Status | O que faz |
|---|---|---|
| `npm run dev` | ✅ funciona | Dev server na porta **5173** |
| `npm run build` | ✅ funciona | `tsc -b` (typecheck) + `vite build` para `dist/` |
| `npm run preview` | ✅ funciona | Serve o `dist/` na porta **4173** |
| `npm run lint` | ✅ funciona (com 1 aviso) | `oxlint`; sai com código 0 |
| `npm test` | ✅ funciona | `vitest run` — 31 arquivos, 360 casos |
| `npm run test:watch` | ✅ funciona | Vitest em modo watch |
| `npm run test:coverage` | ✅ funciona | Cobertura v8 com limiares por área (`vitest.config.ts`) |
| `npm run test:ui` | ✅ funciona | Vitest UI (`@vitest/ui`) |
| `npm run test:e2e` | ✅ funciona | Playwright/Chromium contra o dev server na porta **5180** (`playwright.config.ts`); specs em `e2e/` |
| `npm run test:e2e:headed` | ✅ funciona | Playwright com navegador visível |
| `npm run test:e2e:ui` | ✅ funciona | Playwright em modo UI |

## Testes

- **Unitários e de componente:** `tests/unit/` (`components/`, `contexts/`, `pages/`, `pdf/`, `services/`, `utils/` e arquivos na raiz), com setup compartilhado em `tests/setup.ts`. A configuração fica em `vitest.config.ts` (`jsdom`, `include: tests/**`, `exclude: e2e/`), separada do `vite.config.ts`.
- **Cobertura:** `npm run test:coverage` (provider v8) com limiares por área (`utils`, `services`, `schemas`, `contexts`).
- **E2E:** `@playwright/test` com `playwright.config.ts` (`testDir: e2e/`, porta 5180, Chromium). Specs: `e2e/{editor,preview,history,theme,mobile}.spec.ts`; o Vitest ignora `e2e/` e o Playwright ignora `tests/unit/`.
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
│   ├── components/        # componentes reutilizáveis, um por pasta (index.tsx + styles.module.scss)
│   ├── contexts/          # providers React, contextos e reducer (ConfigProvider, OrcamentoProvider)
│   ├── hooks/             # apenas hooks de consumo: useOrcamento, useConfig, useTheme
│   ├── pages/             # uma pasta por rota: Editor, Preview, History, Settings
│   ├── pdf/               # geração do PDF: documentos colorido e P&B, páginas e assets
│   │   ├── pages/         # as cinco páginas + os *.styles.ts de cada uma
│   │   └── assets/        # fontes (.ttf) e correção do fontkit consumidas pelo react-pdf
│   ├── schemas/           # validação com Zod (formulários do Editor e da configuração)
│   ├── services/          # dados comerciais e persistência: precos, planos, cardapio, config, orcamentos
│   ├── styles/            # tokens, fontes e estilos globais (SCSS)
│   ├── types/             # contratos de domínio: Config, Orcamento, Totais, State
│   └── utils/             # domínio puro: cálculo dos totais, datas, WhatsApp e moeda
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

1. **Editor** (`/`) — preenche cliente, data, cidade/bairro, convidados (adultos, crianças 0–4, crianças 5–9), deslocamento e desconto. O estado é mantido em memória pelo `useOrcamento`.
2. **Preview** (`/preview`) — revisa o resumo do orçamento, vê o PDF renderizado e escolhe:
   - **Baixar PDF** (colorido) ou **PDF preto e branco**;
   - **Enviar no WhatsApp** (link `wa.me` com a mensagem do template);
   - **Salvar** no histórico.
3. **Histórico** (`/history`) — lista os orçamentos salvos por mês, com status, busca por cliente e ações de abrir, reenviar no WhatsApp, duplicar e excluir.
4. **Configurações** (`/settings`) — empresa, validade, padrões do editor, template de WhatsApp, preços dos planos, adicionais/pagamento, textos da capa e cardápio do PDF; exportar/importar a configuração em JSON e restaurar o padrão.

O orçamento **só é persistido quando o atendente clica em "Salvar"** no Preview. Tudo o mais (dados do editor e config) vive em memória ou no `localStorage` conforme abaixo.

## Onde ficam os dados

| Chave de `localStorage` | Conteúdo | Escrita | Leitura |
|---|---|---|---|
| `mana-config:v1` | Configuração da pizzaria (empresa, validade, preços, textos, cardápio) | `src/services/config.ts`, a cada alteração em Configurações | ao abrir o app, sanitizada contra o schema (Zod) e regravada se preciso |
| `mana-orcamentos:v1` | Histórico de orçamentos salvos, com os totais calculados no momento do salvamento | `src/services/orcamentos.ts`, botão "Salvar" | telas de Histórico |
| `mana:theme` | Tema `dark` ou `light` | `src/hooks/useTheme.ts` | ao abrir o app |

Implicações práticas:

- O histórico **não é compartilhado entre atendentes nem entre navegadores**. Cada máquina tem o seu.
- Limpar os dados do site apaga config e histórico.
- A config é sanitizada na leitura contra `CONFIG_DEFAULT` e o schema Zod, então uma config antiga, parcial ou corrompida não quebra a tela.
- A config pode ser transportada manualmente via **Exportar/Importar JSON** na tela de Configurações.

## Documentação

- [docs/ARQUITETURA.md](docs/ARQUITETURA.md) — mapa de módulos, fluxo de dados e débitos técnicos.
- [docs/REGRAS-DE-NEGOCIO.md](docs/REGRAS-DE-NEGOCIO.md) — regras de cálculo, com fórmula e referência de código.
- [docs/GLOSSARIO.md](docs/GLOSSARIO.md) — vocabulário do domínio (plano, convidado equivalente, parcela etc.).
- [docs/PENDENCIAS-DE-PRODUTO.md](docs/PENDENCIAS-DE-PRODUTO.md) — decisões de produto ainda abertas com o cliente.
- [CLAUDE.md](CLAUDE.md) — convenções de código, comandos e regras que não devem ser alteradas sem o cliente.
- [PRODUCT.md](PRODUCT.md) — contexto de produto, usuários e princípios.

> Os documentos de `docs/` são mantidos junto do código. Se um link acima não resolver, abra um issue em vez de recriar o arquivo.

## Convenções de contribuição

Leia o [CLAUDE.md](CLAUDE.md) antes de mexer no código: ele registra os comandos, o padrão de pasta de componente, como adicionar teste e **as regras de negócio que não podem ser "melhoradas" sem o cliente** (multiplicadores infantis, desconto à vista e validade).
