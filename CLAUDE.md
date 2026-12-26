# CLAUDE.md — Maná Pizzas & Eventos (Orçamentos)

Instruções específicas deste repositório. Complementa (e, onde a realidade divergir, prevalece sobre) as convenções gerais do workspace.

## O que é este projeto

SPA de orçamentos da Maná Pizzas & Eventos: React 19 + Vite 8 + TypeScript, sem backend próprio. O backend é o **Firebase** (Auth + Firestore), configurado em `src/lib/firebase.ts` pelas variáveis de ambiente `VITE_FIREBASE_*` (veja `.env.example`); o **Auth já está ligado** (`AuthProvider` + `RequireAuth`, login/cadastro/logout e rotas protegidas) e os **orçamentos do usuário autenticado são persistidos no Firestore** (`users/{uid}/orcamentos/{id}`) via React Query. O atendente monta o orçamento no Editor, revisa e baixa o PDF (colorido e P&B) na barra da própria página (OrcamentoToolbar), envia no WhatsApp e arquiva no Histórico — que agora é compartilhado entre navegadores do mesmo usuário. Leia o [README](README.md) para o onboarding e o [docs/ARQUITETURA.md](docs/ARQUITETURA.md) para o mapa de módulos e os débitos técnicos.

## Comandos

Use **npm** (há `package-lock.json`; instale com `npm ci`).

| Comando | Quando usar |
|---|---|
| `npm ci` | Instalação limpa, reproduzível. |
| `npm run dev` | Dev server em `http://localhost:5173`. |
| `npm run build` | `tsc -b` + `vite build` — é o typecheck + build de produção. |
| `npx tsc -b --noEmit` | Só o typecheck (funciona; `tsconfig` já é `noEmit`). |
| `npm run lint` | `oxlint` (não é ESLint). |
| `npm test` | Vitest, uma execução. |
| `npm run test:watch` | Vitest em watch. |
| `npm run test:coverage` | Vitest com cobertura (limiares por área). |
| `npm run test:ui` | Vitest UI. |
| `npm run test:e2e` | Playwright (Chromium) sobre o dev server na porta fixa `5180`. |
| `npm run test:e2e:headed` | Playwright com navegador visível. |
| `npm run test:e2e:ui` | Playwright em modo UI. |
| `npm run preview` | Serve `dist/` em `http://localhost:4173` (rode `build` antes). |

**E2E local:** na primeira vez (ou após atualizar o `@playwright/test`), rode `npx playwright install --with-deps chromium`. O `playwright.config.ts` sobe o dev server em `http://127.0.0.1:5180` e reaproveita um servidor já aberto nessa porta fora do CI. Os specs ficam em `e2e/` (`*.spec.ts`) e o Vitest os ignora (`include: tests/**`); o Playwright só coleta `e2e/`.

## Estrutura

```text
src/
├── components/   # reutilizáveis: uma pasta por componente (index.tsx + styles.module.scss); AppShell = sidebar + drawer
├── config/       # registros de navegação (navigation.ts) e de rotas (routes.ts)
├── contexts/     # providers React e contextos (ConfigProvider, OrcamentoProvider, IlhaProvider, reducers)
├── hooks/        # hooks de consumo: useOrcamento, useOrcamentos (React Query), useConfig, useTheme
├── pages/        # rotas: Editor, History, Ilha, Settings, Login (áreas usam o layout AreaShell)
├── pdf/          # documentos e páginas do PDF (páginas únicas, colorido/P&B via tema; assets/ = fontes)
├── schemas/      # validação Zod (formulários do Editor e da configuração)
├── services/     # dados comerciais e persistência: precos.ts (números canônicos), planos.ts, ilha.ts (catálogo do 2º tipo), cardapio.ts, config.ts, orcamentos.ts (legado), firestoreOrcamentos.ts (Firestore + stub E2E)
├── styles/       # tokens.scss, global.scss, fonts.scss
├── types/        # contratos (Config, Orcamento, Totais, State)
└── utils/        # domínio puro: calculo.ts, convidados.ts, validade.ts, money.ts, datas.ts, whatsapp.ts, orcamento.ts
tests/unit/       # testes Vitest
docs/             # documentação do projeto
```

- Alias de import: `@/` → `src/`. Use-o em vez de caminhos relativos longos.
- Cada componente/página tem **pasta própria** com `index.tsx` e `styles.module.scss`. Nunca crie classes globais para estilo de componente.
- A camada de domínio (`utils/`) não deve importar de `pages/`, `components/`, `pdf/` nem `hooks/`. Estado via providers em `contexts/`; persistência e dados comerciais via `services/`.
- Números comerciais têm **uma** origem: `src/services/precos.ts` (`PRECOS_PLANOS` para o rodízio e `PRECOS_ILHA` para a Ilha). `CONFIG_DEFAULT` (`src/types/config.ts`) e `src/services/planos.ts` derivam dessas constantes — não duplique preço/adicional em outro lugar.
- PDF: cada tipo tem seu documento, mas as páginas do rodízio são uma só árvore (`src/pdf/pages/`) reaproveitada pelas variantes; `OrcamentoPDF` usa `PDF_THEME` e `OrcamentoPDFPrint` passa `theme={PRINT_THEME}`. A Ilha tem `OrcamentoIlhaPDF`/`OrcamentoIlhaPDFPrint` com `PageIlhaCapa`, `PageIlhaItens`, `PageIlhaPacotes` e reusa `PageCondicoes`. As fontes do PDF são os `.ttf` de `src/pdf/assets/fonts/` (importados com `?inline`), embutidos como data URL no chunk lazy do Preview pela build; `public/fonts/` só tem `.woff2` da web. O shim do fontkit é `corrigirFontkit()` em `src/pdf/assets/fontkit.ts` — não edite `node_modules`.

## TypeScript e estilo

- `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals` + `noUnusedParameters`: **nada de `any`**, nada de variável/param não usado, nada de acesso a índice sem tratar `undefined`.
- `verbatimModuleSyntax`: importe tipos com `import type`.
- SCSS Modules por componente; tokens de cor/espaçamento vêm de `src/styles/tokens.scss` (variáveis CSS), não de hex solto na UI.
- Ícones: `@tabler/icons-react`.
- Formulários: `react-hook-form` + `zod` + `@hookform/resolvers`. Os schemas ficam em `src/schemas/` (`editorSchema.ts`, `configSchema.ts`, `authSchema.ts`); valide no schema, não no handler. Não introduza outra biblioteca de formulário.
- O Firebase é inicializado **só** por `src/lib/firebase.ts` (`firebase.auth`/`firebase.db`). Não crie outra instância de `initializeApp` nem leia `import.meta.env.VITE_FIREBASE_*` fora desse módulo; nunca logue a config.
- Autenticação: fale com o SDK **só** por `src/services/auth.ts` e consuma pelo `useAuth`; rotas privadas ficam sob `RequireAuth`. Não use `firebase/auth` direto em páginas ou componentes. Erros do Auth são traduzidos por `src/utils/authErrors.ts`.
- **React Query** é a fonte do estado de servidor dos orçamentos. `QueryClientProvider` fica em `src/App.tsx`; as telas consomem pelos hooks de `src/hooks/useOrcamentos.ts` (`useOrcamentos`, `useSalvarOrcamento`, `useRemoverOrcamento`, `useDuplicarOrcamento`), nunca chamando o SDK do Firestore direto. Todo acesso é escopado por `uid` (`users/{uid}/orcamentos/**`) e cada mutação invalida a query key `['orcamentos', uid]`. O `localStorage` de `mana-orcamentos:v1` é legado: só é lido uma vez, pela migração do primeiro login no navegador.
- Evite comentários; quando forem necessários, explique **por que**, não o que o código faz. Não edite `node_modules`.

## Como adicionar uma página, um item de navegação ou uma área

- **Página nova:** crie `src/pages/NomeDaPagina/` (`index.tsx` + `styles.module.scss`) e registre a rota em `src/config/routes.ts`. Se a página for um módulo de navegação, adicione **um item** em `src/config/navigation.ts` (seção → item com `id`, `label`, `path`, ícone Tabler, `order`, `requiresAuth`). O `AppShell` renderiza a sidebar a partir do registro — **não** hardcode links no componente.
- **Novo tipo de orçamento:** crie uma **seção** (`eyebrow: 'Tipo de orçamento'`, `label` do tipo) com as etapas daquele tipo. A sidebar e o drawer leem o registro; não é preciso mexer no layout. O topo usa `encontrarItemAtivo` para mostrar seção → item.
- **Área aninhada:** adicione em `navigation.ts` um item com `description` e `children` (a subnavegação) e registre em `routes.ts` uma rota com `element: createElement(AreaShell, { areaId: '<id do item>' })` e as rotas filhas. O `AreaShell` monta o cabeçalho, a subnavegação e o `Outlet`; o item ativo recebe `aria-current` do `NavLink`.
- **Compatibilidade:** URLs antigas (`/`, `/preview`, `/history`, `/settings`, `/orcamentos/novo`) não podem quebrar. Hoje `/` → `/rodizio`, `/preview` → `/rodizio?preview=1`, `/rodizio/preview` → `/rodizio?preview=1`, `/ilha/preview` → `/ilha?preview=1` e `/history` → `/rodizio/historico`; `/orcamentos/novo` continua abrindo o editor do rodízio. Ao mover uma rota, mantenha a antiga (rota ou redirecionamento) e atualize o E2E.

## Como adicionar um componente

1. Crie `src/components/NomeDoComponente/index.tsx` exportando o componente com nome (`export function NomeDoComponente`), tipando as props com um `type` local.
2. Crie `src/components/NomeDoComponente/styles.module.scss` e importe como `styles`.
3. Use os tokens de `src/styles/tokens.scss` e os ícones Tabler.
4. Acessibilidade mínima: elemento semântico correto, `aria-label` em botões de ícone, `aria-pressed` em toggles, foco visível.
5. Se for reutilizável em mais de uma página, coloque em `components/`; se for específico de uma rota, mantenha dentro da pasta da página.

## Como adicionar um teste

- Testes unitários/de componente em `tests/unit/`, espelhando o módulo (`money.test.ts`, `calculo.test.ts`, `AppShell.test.tsx`).
- Use Vitest (`describe`/`it`/`expect`) e Testing Library (`render`, `screen`). Prefira queries por papel/texto acessível (`getByRole`, `getByLabelText`) — não por classe CSS.
- O DOM é `jsdom` (configurado em `vite.config.ts`) e `tests/setup.ts` carrega o `jest-dom`.
- Para data/hora, use `vi.setSystemTime`/`vi.useFakeTimers`; não dependa do relógio real.
- `localStorage` é real no jsdom: limpe entre os testes do seu bloco para não vazar estado.
- Um teste novo deve falhar se o comportamento esperado for removido — evite asserção só de "renderizou".
- Se o teste revelar um bug, **não conserte o código de produção na mesma issue de teste**: registre o bug e crie a sub-issue de correção conforme o processo do epic.

## Regras de negócio — NÃO "melhore" sem o cliente

Estas regras são contrato comercial. Mudá-las altera o valor cobrado ou o que o cliente lê no PDF. Confirme com o Lucas antes de qualquer alteração de fórmula, percentual ou texto comercial. O histórico das pendências e das decisões fechadas está em [docs/PENDENCIAS-DE-PRODUTO.md](docs/PENDENCIAS-DE-PRODUTO.md).

1. **Multiplicadores infantis** (`src/utils/convidados.ts:4-5`): crianças **0–4 anos = grátis** (`0`); crianças **5–9 anos = meia entrada** (`0,5`). Adultos = 1. O convidado equivalente é `adultos + 0,5 × crianças5a9`. Regra **confirmada em 2026-12-01 (PAMP-274)**: mantemos 0–4 grátis e 5–9 meia. Não mude sem o Lucas.
2. **Pizzas sugeridas**: `ceil(convidadosEquivalentes × 0,6)`. O plano "Por unidade" usa esse número (`src/utils/convidados.ts:14-16`, `src/utils/calculo.ts:35-42`).
3. **Ordem do cálculo** (`src/utils/calculo.ts:53-79`): subtotal = unidades × preço do plano; **deslocamento entra antes do desconto**; desconto manual percentual (0–100) ou absoluto (limitado à base), em `calcularDesconto` (`src/utils/calculo.ts:81-88`); total nunca abaixo de zero.
4. **Valor à vista**: é o próprio total — o preço de tabela (`config.pdf.precos[plano].parcelado`) **já é** o preço à vista e nenhum desconto é aplicado sobre ele. O desconto à vista de 15% e o campo `config.pdf.adicionais.descontoAvista` **não existem mais** (PAMP-328/PAMP-330): o total já nasce à vista e o app não modela valor parcelado. A mensagem "à vista no Pix" continua nos dois orçamentos.
5. **Deslocamento**: valor fixo por evento (`config.editor.deslocamentoPadrao.valor`, padrão R$ 150), somado quando ativo. Não é por km. O texto "deslocamento até 25 km" é bônus comercial e **é impresso no comparativo** a partir de `config.pdf.adicionais.limiteKmDeslocamento` (padrão 25), sem nenhum cálculo por km. **Confirmado em 2026-12-01 (PAMP-276)**: valor único, somado a todos os planos, com o toggle do Editor. Desde a PAMP-298 (PR #33) nenhum "25 km" está escrito à mão — o número vem da config.
6. **Parcelamento**: o app **não calcula** parcela nem valor parcelado — o valor parcelado é informado pelo atendente. `config.pdf.adicionais.parcelas` (padrão 10) alimenta apenas o texto da condição de pagamento ("parcelado em 10x no cartão", em `src/utils/whatsapp.ts:9-14`).
7. **Validade**: padrão 48 h (`config.validade.horas`), contada a partir da **data do orçamento** (`criadoEm`) — fonte única (`dataValidade`) no Preview/PDF e no Histórico. A data do orçamento é editável no Editor para renovar o prazo. (Resolvido na PAMP-267.)
8. **Preços**: no rodízio, os valores efetivos vêm de `config.pdf.precos` (4 planos × `parcelado`; o nome da chave é **legado** — o valor é o preço **à vista**, e a chave não foi renomeada para não apagar listas de preços já salvas); na Ilha, de `config.pdf.ilha` (itens, valor padrão do deslocamento, tabela de referência por região e pacotes). `src/services/planos.ts` é fallback e fonte dos textos; `src/services/precos.ts` é a **origem única** dos números comerciais. Não edite preço "no código" para mudar o app: o caminho é a configuração.
9. **Campos obrigatórios para o download**: decisão tomada na PAMP-282 (#15) — **nome do cliente, data do evento e local (cidade/bairro) são obrigatórios para baixar o PDF**. WhatsApp e observações seguem opcionais. A obrigatoriedade vale **só para o download**: o formulário do Editor aceita campos vazios, e "Salvar"/"Enviar no WhatsApp" continuam liberados. A regra vive em `orcamentoParaDownloadSchema` (`src/schemas/editorSchema.ts`) + `verificarDownload` (`src/utils/orcamento.ts`). Não afrouxe essa trava sem nova decisão do cliente.
10. **Ilha de pizzas (PAMP-294 v2 / PAMP-295)**: `total = Σ (quantidade × valor unitário)` de itens + pacotes + **deslocamento do evento, uma vez** (ligado/desligado e valor digitado no orçamento, como no rodízio; ao ativar, sugere `config.pdf.ilha.deslocamentoPadrao.valor`, padrão R$ 60) − desconto manual, nunca abaixo de zero; o total **já é o valor à vista** e não há desconto em cima nem parcelamento calculado pelo app — o valor parcelado é informado pelo atendente. A **bebida livre** é R$ 300,00 até 20 convidados e R$ 8,00 por convidado a mais (21 convidados = R$ 308,00; 50 = R$ 540,00). **Lanchinhos Maná tem um preço só (R$ 900)** — o garçom é o item de R$ 150, não um segundo preço do pacote. A tabela por região (Fortaleza/Messejana R$ 60 · Eusébio/Caucaia R$ 100) só aparece como referência no catálogo do PDF e **não define a cobrança**; se ela sai do PDF, é decisão a confirmar com o Lucas (PAMP-346). O motor é `src/utils/calculoIlha.ts`; as imagens dos pacotes são temporárias (PAMP-299) e o preço é sempre renderizado da config.

## Documentação que precisa acompanhar o código

Se você mudar estrutura, comandos, contratos ou regras, mantenha em sincronia:

- [README.md](README.md) — onboarding, scripts, estrutura, persistência.
- [docs/ARQUITETURA.md](docs/ARQUITETURA.md) — mapa de módulos, diagrama e débitos; ao mover/renomear módulos, atualize os caminhos citados.
- `docs/REGRAS-DE-NEGOCIO.md`, `docs/GLOSSARIO.md`, `docs/PENDENCIAS-DE-PRODUTO.md` — domínio e decisões de produto.
- Este arquivo, se mudar comandos ou convenções.

## Fluxo de trabalho

- Uma issue = uma branch = um PR atômico. Não misture reorganização, correção e documentação no mesmo PR.
- Commits no padrão do workspace: `feat: <descrição>` e `test: <descrição>`. PRs só de documentação podem usar um único `feat: docs ...`.
- Linke o PR à issue para fechamento automático. **Não faça merge** — a revisão é de outro agente.
- Não altere arquivos fora do escopo da issue atual; se precisar de algo de outra área, crie uma sub-issue em vez de "resolver de leve".
