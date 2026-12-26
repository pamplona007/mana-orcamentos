# Arquitetura

Mapa de como o app de orçamentos da Maná Pizzas & Eventos está organizado **hoje**. Descreve o que existe no código, não o que seria ideal — os pontos em que a implementação atual se afasta do desejável estão listados, como tal, em [Débitos técnicos conhecidos](#débitos-técnicos-conhecidos).

Para regras de cálculo com fórmula e exemplos, ver [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md). Para comandos e convenções, ver o [README](../README.md) e o [CLAUDE.md](../CLAUDE.md).

## Visão em 30 segundos

- **100% client-side.** Vite + React 19 + TypeScript servem uma SPA com dois tipos de orçamento — **Rodízio em casa** (`/rodizio`, `/rodizio/historico`) e **Ilha de pizzas** (`/ilha`, `/ilha/historico`) —, a área aninhada `/orcamentos/**` e `/settings`. Cada tipo tem **uma única página** de edição, que concentra o formulário, o preview do PDF e as ações (salvar, baixar e WhatsApp). As URLs legadas (`/`, `/preview`, `/history`) seguem redirecionando para o rodízio, e `/rodizio/preview`/`/ilha/preview` redirecionam para a página do editor com o preview aberto (`?preview=1`). Não há servidor de aplicação nem API própria; o **Firebase** é o backend: o **Auth** protege as rotas e o **Firestore** guarda os orçamentos do usuário.
- **Servidor no Firestore e imagens no Storage; o rascunho é local.** O orçamento em edição vive em um `useReducer`; o histórico é **estado de servidor**, lido do Firestore via **React Query** (escopado por `uid` e invalidado a cada mutação). As imagens dos pacotes da Ilha vão para o **Firebase Storage** (`users/{uid}/pacotes/{pacoteId}`), mas a escolha de qual imagem usar é uma URL em `config.pdf.ilha.imagens`. A sessão é resolvida pelo `AuthProvider` (`onAuthStateChanged` + persistência local); só a configuração e o tema continuam no `localStorage`.
- **O número é calculado no cliente**, em `src/utils/calculo.ts`, a partir dos preços da configuração.
- **O PDF é o produto.** `@react-pdf/renderer` monta um documento colorido e outro preto e branco a partir das mesmas páginas e dos mesmos totais.
- **A entrega é o WhatsApp** (link `wa.me` com texto gerado por template).

## Fluxo de dados

```mermaid
flowchart TD
    U([Atendente]) -->|preenche| E[Editor<br/>src/pages/Editor]
    E -->|setCliente · setEvento · setConvidados · setDesconto · setDeslocamento| O[OrcamentoProvider<br/>useReducer + Context]
    O -->|state| C[calcularTotais<br/>src/utils/calculo.ts]
    C -->|TotaisPorPlano| O
    E -->|Abrir preview| PP[PreviewPanel<br/>lazy · src/components/PreviewPanel]
    E -->|Baixar PDF · Salvar| D[useRodizioAcoes / useIlhaAcoes]
    PP --> PC[OrcamentoPDF / OrcamentoIlhaPDF]
    D --> DB[baixarPdf<br/>lazy · src/pdf/baixarPdf.tsx]
    DB --> PC
    D -->|botão Salvar (React Query)| S[(Firestore<br/>users/{uid}/orcamentos/{id})]
    D -->|template + dados| W[Link wa.me]
    S -->|useOrcamentos| H[Histórico]
    H -->|load| O
    LS[(localStorage legado<br/>mana-orcamentos:v1)] -->|migra 1x no login| S
    H -->|reenviar| W
    CFG[ConfigProvider<br/>src/contexts] -->|preços · adicionais · validade · textos| O
    CFG -->|preços · textos · cardápio| PP
    CFG <--> CS[(localStorage<br/>mana-config:v1)]
    Ajustes[Configurações<br/>src/pages/Settings] -->|setEmpresa · setPdf · setEditor · ...| CFG
    U --> Ajustes
    U --> H
    T[useTheme] <--> TS[(localStorage<br/>mana:theme)]
```

O detalhe importante: **o Editor só alimenta o estado**. Ele não calcula nem exibe totais. O cálculo acontece no provider (`OrcamentoProvider`, consumido por `useOrcamento`) e os números aparecem no PDF; o Histórico grava uma cópia dos totais no momento do "Salvar".

## Camadas e mapa de módulos

### 1. Bootstrap e rotas

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Documento HTML, tema escuro inicial, título e favicon (`/logo-mana.png`). |
| `src/main.tsx` | Cria a raiz React e importa os estilos globais (`fonts.scss`, `tokens.scss`, `global.scss`). |
| `src/App.tsx` | Compõe `QueryClientProvider` → `ConfigProvider` → `AuthProvider` → `OrcamentoProvider` → `RouterProvider`, monta o `QueryClient` (staleTime, `refetchOnWindowFocus: false`, retry com backoff) e o componente de migração do `localStorage` legado para o Firestore. A árvore de rotas vem de `src/config/routes.ts`. |
| `src/config/routes.ts` | **Registro de rotas.** Declara `/login` fora do shell e, sob `RequireAuth` + `AppShell`, `/rodizio` (Editor único do rodízio), `/rodizio/historico`, `/ilha` (Editor único da Ilha), `/ilha/historico`, `/settings` e a área `/orcamentos` (índice = Histórico global; `novo` = Editor do rodízio) sob `AreaShell`. `/rodizio/preview` e `/ilha/preview` redirecionam para a página única com `?preview=1`; `/`, `/preview` e `/history` também são redirecionamentos. |
| `src/config/navigation.ts` | **Registro de navegação.** Seções (`id`, `label`, `eyebrow`, `order`) → itens (`id`, `label`, `path`, ícone Tabler, `order`, `requiresAuth`, `end`, `description`, `children`). As etapas ficam agrupadas por tipo de orçamento — **Rodízio em casa** (`tipo-rodizio`) e **Ilha de pizzas** (`tipo-ilha`) —; adicionar um terceiro tipo é acrescentar outra seção, sem alterar o layout. O `AppShell` renderiza a sidebar a partir daqui, filtra por `requiresAuth` e usa `encontrarItemAtivo` no contexto do topo; o `AreaShell` lê `children` para a subnavegação. Adicionar um módulo é adicionar um item. |
| `src/components/AreaShell/` | Layout de área aninhada: cabeçalho (eyebrow, título e descrição), subnavegação acessível (`aria-label`, `aria-current` via `NavLink`) e `Outlet`. Repassa o outlet context do `AppShell` (`showSavedBadge`) e marca a página como "área ativa" (`AreaAtivaContext`), para o filho rebaixar o próprio título a `h2` e manter um único `h1`. Usado por `/orcamentos`. |
| `vite.config.ts` | Plugin React, alias `@ → ./src` e CORS em dev/preview. |
| `vitest.config.ts` | Testes unitários: `jsdom`, `tests/setup.ts`, `include: tests/**`, `exclude: e2e/` e cobertura v8 com limiares por área. |
| `playwright.config.ts` | E2E: `testDir: e2e/`, porta 5180 (sobrescrevível por `PLAYWRIGHT_PORT`), Chromium e `webServer` próprio com `VITE_AUTH_E2E=true` e `VITE_FIRESTORE_E2E=true` (auth e persistência em stubs, sem Firebase real). Localmente `reuseExistingServer` reaproveita um dev server já aberto na porta — se ele não tiver a flag, rode em outra porta (`PLAYWRIGHT_PORT=5199 npm run test:e2e`). |
| `src/lib/firebase.ts` | Inicialização única do Firebase: valida as variáveis `VITE_FIREBASE_*` (erro `FirebaseConfigError` em pt-BR quando faltam) e expõe `firebase.app` / `firebase.auth` / `firebase.db` como singleton preguiçoso (`initializeApp`, `getAuth`, `getFirestore`). |
| `src/services/auth.ts` | Serviço de Auth: `observarAuth` (`onAuthStateChanged`), `configurarPersistencia` (`browserLocalPersistence`), `entrar`, `cadastrar` e `sair`. O stub `criarServicoAuthE2E` entra no lugar do SDK quando `VITE_AUTH_E2E=true` em desenvolvimento — nunca em produção. |
| `src/contexts/AuthProvider.tsx` / `authContext.ts` | Provider que resolve a sessão ao montar, expõe `user`, `loading`, `signIn`, `signUp` e `signOut`; o consumo é pelo hook `useAuth`. |
| `src/components/RequireAuth/` | Guard das rotas privadas: `loading` → `SessionLoading`; sem usuário → `Navigate` para `/login` com `state.from` (path + busca + hash) para voltar após o login. |
| `src/pages/Login/` / `src/components/LoginBrandPanel/` | Tela única de entrar/criar conta (React Hook Form + `authSchema`), com erros do Firebase traduzidos por `src/utils/authErrors.ts`, botão em estado de envio e redirecionamento para o destino guardado. |
| `src/components/SessionLoading/` | Estado de carregamento da sessão, compartilhado entre o guard e o login. |
| `src/vite-env.d.ts` | Tipagem das variáveis de ambiente do Vite (`ImportMetaEnv`), incluindo `VITE_FIREBASE_*` e as flags de E2E `VITE_AUTH_E2E` / `VITE_FIRESTORE_E2E`. |
| `firestore.rules` | Regras de segurança do Firestore: cada usuário só acessa `users/{uid}/**`; o resto é negado. Publicadas via console ou `firebase deploy --only firestore:rules`. |
| `firebase.json` | Configuração da Firebase CLI, apontando o deploy das regras para `firestore.rules`. |
| `.env.example` | Modelo das variáveis de ambiente do Firebase (sem valores); `.env` e `.env.local` ficam fora do git. |

**Carregamento preguiçoso do PDF.** O `PreviewPanel` (painel de preview, aberto pelo botão) e `src/pdf/baixarPdf.tsx` (download sob demanda) são os únicos módulos que importam `@react-pdf/renderer`. Ambos entram no bundle por `import()`: o chunk do editor não carrega o renderer, e o painel só é buscado quando o atendente abre o preview ou clica em baixar. `tests/unit/bundleSplit.test.ts` trava esse grafo.

**Layout (estágio 4 do epic PAMP-288).** O `AppShell` é uma grade `--sidebar-width + 1fr`: a sidebar rola sozinha, mantém a identidade da marca e as seções do registro, e o conteúdo ocupa o restante. Abaixo de **1024px** a sidebar vira drawer fixed (`translateX`), com `visibility` para tirar os links do foco quando fechado, scrim, bloqueio do scroll do body, `inert` no conteúdo, trap de Tab (`useDrawerFocus`), foco no primeiro item ao abrir e devolução do foco ao toggle no Esc. O topo mostra `seção → item` atual via `encontrarItemAtivo(location.pathname)`. As URLs legadas e a área aninhada continuam nas mesmas rotas.

**Firebase (estágio 1 do epic PAMP-288).** O módulo `src/lib/firebase.ts` é a **única** porta de entrada do SDK. Ele não inicializa no import: `lerConfigFirebase` valida as seis variáveis e `obterFirebase` cria `app`/`auth`/`db` no primeiro acesso, de modo que build, testes e o próprio app não quebram antes de o projeto Firebase estar configurado. Nenhuma config é logada. Os estágios 2 (Auth) e 3 (Firestore) consomem `firebase.auth` e `firebase.db`.

**Autenticação (estágio 2 do epic PAMP-288).** O `AuthProvider` configura `browserLocalPersistence` e assina `onAuthStateChanged` uma vez; `signIn`/`signUp` devolvem o usuário e atualizam o estado, e `signOut` limpa a sessão. O `AppShell` mostra o e-mail logado e o botão **Sair**; o `OrcamentoProvider` observa a transição usuário → nulo e reseta o rascunho — inclusive num logout externo (sessão revogada, troca de senha ou outra aba). Se o Firebase não estiver configurado, o provider sai do estado de carregamento e a rota protegida manda para `/login`, sem tela presa. Nenhum teste unitário fala com a rede: o serviço é mockado e o E2E usa o stub `VITE_AUTH_E2E`.

### 2. Páginas

| Página | Arquivo | Papel |
|---|---|---|
| Editor (rodízio) | `src/pages/Editor/index.tsx` | Página única: barra de ações (`OrcamentoToolbar` — abrir preview, salvar, WhatsApp, PDF colorido e P&B), as seções do formulário e o `PreviewPanel` em modal (lazy, com `?preview=1`). Não exibe totais no formulário; os números aparecem no preview/PDF. |
| Histórico | `src/pages/History/index.tsx` | Agrupa por mês, busca por cliente, filtra por tipo (na lista global) e delega cada item a `HistoryItem`. As variantes `HistoryRodizio`/`HistoryIlha` fixam o tipo nas seções da navegação. |
| Ilha de pizzas | `src/pages/Ilha/index.tsx` + `Catalogo.tsx`, `CamposBasicos.tsx`, `Resumo.tsx`, `PreviewResumo.tsx` | Página única: barra de ações, edição item a item (quantidade por item, pacotes com imagem, região de deslocamento) com resumo ao vivo e preview do PDF da Ilha em modal, sem sair da página. |
| Configurações | `src/pages/Settings/index.tsx` (38 linhas) | Compõe as nove seções `Settings*`; a sanitização da config na leitura também acontece aqui. |
| Área de orçamentos | `/orcamentos` (`AreaShell`) | Área aninhada com subnavegação: **Lista** (o `History`) e **Novo orçamento** (o `Editor`). É o ponto de entrada para o segundo tipo de orçamento (estágio 6 do epic PAMP-288), que entra como novo item no registro. |

As páginas conversam com o domínio por `useOrcamento`/`useConfig` (rodízio) e `useIlha`/`useConfig` (Ilha) — e por `useOrcamentos` (`src/hooks/useOrcamentos.ts`, React Query) no caso do Histórico, que lê a lista do Firestore.

### 3. Estado da aplicação (`src/contexts/` e `src/hooks/`)

| Módulo | Responsabilidade |
|---|---|
| `src/contexts/OrcamentoProvider.tsx` | Provider do orçamento em edição. `useReducer` com ações `setCliente`, `setEvento`, `setConvidados`, `setPagamento`, `setDesconto`, `setDeslocamento`, `reset`, `load`. Expõe `TotaisPorPlano` memoizado e `toOrcamento(id?)`. Lê a config via `ConfigContext` (não via `useConfig`, para não exigir o provider na ordem). |
| `src/contexts/orcamentoReducer.ts` | `Action`, `buildInitialState(config)` (`:23-39`) e `reducer` — a lógica de estado, separada do componente React. |
| `src/contexts/orcamentoContext.ts` | `OrcamentoContext` e o tipo `OrcamentoCtx` (a superfície exposta às páginas). |
| `src/contexts/ConfigProvider.tsx` | Provider da configuração da pizzaria. Estado espelhado no `localStorage`, setters por seção, `reset`, `exportar`, `importar`, e sincronização entre abas pelo evento `storage`. |
| `src/contexts/configContext.ts` | `ConfigContext`, o tipo `ConfigCtx` e a chave `CONFIG_STORAGE_KEY`. |
| `src/hooks/useOrcamento.ts` | Hook de consumo do `OrcamentoContext`. Reexporta os tipos `State`/`LoadableState` de `src/types/orcamento.ts` (`:4`). |
| `src/contexts/IlhaProvider.tsx` / `ilhaReducer.ts` / `ilhaContext.ts` | Provider do editor da Ilha: `useReducer` com `setItemQtd`, `setPacoteQtd`, `setDeslocamento` além dos campos comuns; expõe `TotaisIlha` memoizado (de `calcularTotaisIlha`) e `toOrcamento(id?)` → `OrcamentoIlha`. Reseta o rascunho no logout externo. |
| `src/hooks/useIlha.ts` | Hook de consumo do `IlhaContext`. |
| `src/hooks/useConfig.ts` | Hook de consumo do `ConfigContext`. |
| `src/hooks/useTheme.ts` | Tema claro/escuro persistido em `mana:theme`, aplicado como `data-theme` e `colorScheme` no `<html>`. |
| `src/hooks/useDrawerFocus.ts` | Foco do drawer: bloqueia o scroll, foca o primeiro item no frame seguinte (quando o drawer já está visível), contém o Tab com wrap dentro da sidebar e devolve o foco ao botão no Esc. Combinado com `inert` no conteúdo enquanto aberto. |
| `src/hooks/useOrcamentos.ts` | Hooks do React Query para o estado de servidor: `useOrcamentos` (query key `['orcamentos', uid]`, `enabled` só com usuário) e as mutations `useSalvarOrcamento`, `useRemoverOrcamento` e `useDuplicarOrcamento`, que invalidam a lista após cada escrita. |
| `src/hooks/useRodizioAcoes.ts` / `useIlhaAcoes.ts` | Fonte única das ações do orçamento (salvar, validade, WhatsApp, `verificarDownload` e o documento do PDF), compartilhada pela página única e pelo `PreviewPanel`. |
| `src/hooks/useDownloadOrcamento.ts` | Baixa o PDF sob demanda: importa `src/pdf/baixarPdf.tsx` no clique e mantém o renderer fora do chunk do editor. |

**Estado versus derivado:** só `state` é armazenado. `totais` é derivado por `useMemo` a partir de `state` e `config.pdf.precos` (`src/contexts/OrcamentoProvider.tsx:42-50`). Não existe cache de cálculo.

**Ciclo de vida do orçamento:** `buildInitialState(config)` define convidados, forma de pagamento e deslocamento a partir dos padrões do editor. `reset` volta a esse estado. `load` substitui o estado inteiro (usado pelo Histórico). Salvar não altera o estado em edição — apenas grava uma cópia no Firestore via `useSalvarOrcamento`.

### 4. Domínio (`src/utils/`)

| Módulo | Responsabilidade |
|---|---|
| `src/utils/calculo.ts` | `precoPlano`, `calcularSubtotal` por plano e `calcularTotais` (subtotal → + deslocamento → − desconto → total, com `totalAvista = total`). Reexporta `calcularConvidados`, `calcularPizzasSugeridas` e `dataValidade` para manter a API pública. |
| `src/utils/calculoIlha.ts` | Motor do tipo Ilha: soma `quantidade × valor unitário` dos itens e pacotes, aplica a bebida livre (valor fixo até o limite de convidados e valor por convidado a mais), soma o deslocamento do evento (`ativo`/`valor`) **antes** do desconto e devolve `totalAvista = total`. Puro, independente do motor do rodízio. |
| `src/utils/historico.ts` | `totalAvistaDoOrcamento` (lê o total certo conforme o `tipo`) e `ROTULO_TIPO`. |
| `src/utils/convidados.ts` | `calcularConvidados` (`:7-12`), `calcularPizzasSugeridas` (`:14-16`) e os multiplicadores `MULTIPLICADOR_CRIANCA_5A9`/`MULTIPLICADOR_CRIANCA_0A4` (`:4-5`). |
| `src/utils/validade.ts` | `dataValidade` (`:1-5`), data + horas de validade. |
| `src/utils/datas.ts` | `MESES` (`:1-4`), `formatarMes` (`:6-9`) e `formatarData` (`:11-21`, data por extenso em pt-BR). |
| `src/utils/whatsapp.ts` | `condicaoPagamento` (fonte única da frase Pix/cartão, derivando o número de parcelas da config), `condicaoComTotalAvista` (condição + "total à vista a partir de", usada pela Ilha e pelo Histórico), `mensagemWhatsApp` (interpolação do template) e `linkWhatsApp` (link `wa.me`). |
| `src/utils/orcamento.ts` | `statusDoOrcamento` (Válido / Expirado), `assinaturaOrcamento` (detecta se o snapshot salvo ainda representa o estado do editor) e `verificarDownload` (campos obrigatórios para baixar o PDF, consumindo `orcamentoParaDownloadSchema`). |
| `src/utils/money.ts` | Formatação BRL (`formatBRL`, `formatBRLCompact`, `formatCentavos`), arredondamento a centavos (`arredondarCentavos`, pela representação decimal, meio centavo para cima, usado no desconto e no total do rodízio) e parsing (`parseBRL`, que devolve `null` para entrada inválida). É a implementação canônica de moeda do app. |

`calcularTotais` é a **única** fonte dos totais que alimentam o PDF e o Histórico (o `salvarOrcamento` grava os `totais` calculados por ele). Ainda assim, há números recalculados dentro do PDF fora desse caminho (ver débito 7). A ordem das operações é: subtotal → + deslocamento → − desconto manual → total; o valor à vista é o próprio total (`totalAvista = total`) — o app não calcula desconto em cima nem parcela (PAMP-330).

**O domínio não depende da camada de estado.** O tipo `State` vive em `src/types/orcamento.ts`, e `utils/` importa apenas tipos de `src/types/` e constantes de `src/services/`. O ciclo `utils ↔ hooks` foi eliminado no estágio 2 do epic PAMP-221.

**Os utilitários canônicos têm consumidores.** Desde o estágio 3, Preview e Histórico usam `mensagemWhatsApp`/`linkWhatsApp` e `formatarData`/`formatarMes`; `HistoryItem` usa `statusDoOrcamento`. `pdfData` em `src/pdf/utils.ts` reexporta `formatarData` de `datas.ts`.

### 5. Dados comerciais (`src/services/`)

| Módulo | Responsabilidade |
|---|---|
| `src/services/precos.ts` | **Origem única dos números comerciais** (preços, adicionais, parcelas, limite de km e fator de pizzas): `PRECOS_PLANOS` (4 planos × `parcelado` — nome legado; o valor é o preço à vista), `PRECOS_ILHA` (itens, deslocamento e pacotes do segundo tipo), `ADICIONAL_ENTRADA`, `ADICIONAL_SALGADO_EXTRA`, `PARCELAS`, `LIMITE_KM_DESLOCAMENTO`, `BATE_LIMITE_HORAS` e `PIZZAS_POR_CONVIDADO`. |
| `src/services/ilha.ts` | Catálogo do tipo Ilha: `ITENS_ILHA` (rótulos, descrições, unidade e grupo), `PACOTES_ILHA` (composição e imagem temporária), `REGIOES_ILHA` (referência do PDF), `ILHA_VAZIA`, `precoItemIlha` e `normalizarIlha` (leitura tolerante de documentos antigos/parciais). |
| `src/services/ilhaCatalogo.ts` | Apresentação compartilhada do catálogo da Ilha: `GRUPOS_ILHA` (títulos dos grupos), `precoTextoItemIlha` (preço com unidade), `regraBebidaLivreTexto` (até o mínimo de convidados e o adicional por convidado da bebida livre), `linhasDeslocamentoIlha` (valor por região) e `NOTA_DESLOCAMENTO_ILHA`. Usado pelo catálogo da Ilha e pela página do plano 4. |
| `src/services/planos.ts` | Os quatro planos: id, nome, tagline, descrição, ícone, cor, preços de tabela **à vista** (derivados de `precos.ts`; os campos mantêm o nome legado `precoPessoaParcelado`/`precoPizzaParcelado`), inclusos e (no Premium) destaques. Também exporta `PLANO_POR_ID`, `descricaoDeslocamento` (texto do toggle derivado de `config.pdf.adicionais.limiteKmDeslocamento`) e `OPCIONAIS` (rótulos e descrições exibidos no Editor; o valor do deslocamento vem da config). O bônus de deslocamento é **global**, não é campo do plano. |
| `src/services/cardapio.ts` | **Origem única dos sabores**: `SABORES` (21 salgados, 6 doces e 8 premium) e as listas derivadas `SABORES_SALGADOS`, `SABORES_DOCES` e `SABORES_PREMIUM`. Consumido pelo PDF e por `planos.ts`. |

Os preços **efetivos** vêm de `Config.pdf.precos`; os valores de `planos.ts` são fallback quando `calcularTotais` é chamada sem `precos`. Como `CONFIG_DEFAULT.pdf.precos` e `CONFIG_DEFAULT.pdf.adicionais` derivam das constantes de `precos.ts`, cada número comercial tem uma origem única. O rótulo do toggle de deslocamento deriva de `config.editor.deslocamentoPadrao.valor`.

### 6. Persistência (`src/services/`)

| Módulo | Chave | Responsabilidade |
|---|---|---|
| `src/services/config.ts` | `mana-config:v1` | `obterConfig` (`:22-29`, lê, sanitiza e regrava se divergir), `salvarConfig` (`:31-33`), `restaurarConfig` (`:35-37`), `exportarConfig` (`:39-41`), `importarConfig` (`:47-57`). |
| `src/services/firestoreOrcamentos.ts` | Firestore `users/{uid}/orcamentos/{id}` | Implementação real com `getDocs`/`getDoc`/`setDoc`/`deleteDoc`, sempre escopada pelo `uid`. Expõe `ServicoOrcamentos` (listar, obter, salvar, remover, duplicar, migrarLocais) e escolhe o stub `criarServicoOrcamentosE2E` (localStorage, escopado por `uid`) quando `VITE_FIRESTORE_E2E=true` em dev. A migração importa o legado uma vez por navegador e marca `mana-orcamentos:migrado`. |
| `src/services/pacotesImagens.ts` | Firebase Storage `users/{uid}/pacotes/{pacoteId}` | `validarImagemPacote` (JPG/PNG/WebP, até 5 MB), `caminhoImagemPacote`, `ServicoPacotesImagens` (`enviar` → `uploadBytes` + `getDownloadURL`; `remover` → `deleteObject`, ignorando `storage/object-not-found`). Escolhe o stub `criarServicoPacotesImagensE2E` (data URL em memória) quando `VITE_STORAGE_E2E=true` em dev. As regras ficam em `storage.rules`. |
| `src/services/ilhaImagens.ts` | — | `imagemPacotePadrao` (arte temporária empacotada), `resolverImagemPacote` (URL da config com fallback) e `prepararImagensPacotesParaPdf` (baixa as URLs configuradas e as converte em data URL; falha remove a chave e cai na arte padrão). O hook `useConfigParaPdfIlha` garante que o primeiro render do PDF já não receba URL remota não validada. Consumido pelo editor, pelo PDF e pela tela de Configurações. |
| `src/services/orcamentos.ts` | `mana-orcamentos:v1` | **Legado** (localStorage): `listarOrcamentos`, `obterOrcamento`, `salvarOrcamento`, `removerOrcamento` e `duplicarOrcamento`. Só é lido pela migração; nenhuma tela escreve mais aqui. `OrcamentoSalvo` continua definido neste módulo e é importado pela camada do Firestore. |

`OrcamentoSalvo` é uma união discriminada por `tipo`: `OrcamentoSalvoRodizio` (totais = `TotaisPorPlano`) ou `OrcamentoSalvoIlha` (totais = `TotaisIlha`). `normalizarOrcamentoSalvo` valida o documento e lê documentos antigos **sem `tipo`** como `'rodizio'`. O histórico guarda **um retrato dos totais** no momento em que foi salvo, não recalcula ao abrir. Reabrir carrega o `Orcamento` (sem os totais) no provider e o cálculo é refeito com a config atual — por isso um orçamento antigo pode exibir números diferentes dos gravados.

### 7. Camada PDF (`src/pdf/`)

| Módulo | Responsabilidade |
|---|---|
| `src/pdf/fonts.ts` | Registra Fraunces e Inter para o react-pdf e o callback de hifenização; aplica a correção do fontkit (`src/pdf/assets/fontkit.ts`). As fontes são empacotadas do bundle (`src/pdf/assets/fonts/index.ts`, `.ttf?inline`), não de `public/`. |
| `src/pdf/styles.ts` | Tokens de cor (`PDF_COLORS`, `PRINT_COLORS`) e `StyleSheet` por tema (`PDF_THEME` colorido, `PRINT_THEME` P&B). |
| `src/pdf/utils.ts` | Helpers do PDF: `PLANO_TOTAL_KEY` (`:10-15`), `contarSabores`, `linhaDesconto`, `textoBonusDeslocamento`, `textoCondicaoReserva`, `pdfFormatBRL` (`:51-54`, monta `cifrao`/`inteiro`/`centavos` a partir de `formatBRLCompact`) e `pdfData` (`:8`, reexporta `formatarData` de `src/utils/datas.ts`). |
| `src/pdf/OrcamentoPDF.tsx` | Documento colorido: Capa → Cardápio → Comparativo → Unidade → Condições. |
| `src/pdf/OrcamentoPDFPrint.tsx` | Documento P&B: as **mesmas** páginas, recebendo `theme={PRINT_THEME}`. |
| `src/pdf/OrcamentoIlhaPDF.tsx` / `OrcamentoIlhaPDFPrint.tsx` | Documento próprio do tipo Ilha: Capa → Tabela de itens contratados (itens + pacotes) → Catálogo de itens → Catálogo de pacotes (todos, com contratados destacados) → Condições (página compartilhada). Variante P&B recebe `PRINT_THEME`. |
| `src/pdf/pages/PageIlhaCapa.tsx`, `PageIlhaItens.tsx`, `PageIlhaCatalogo.tsx`, `PageIlhaPacotes.tsx` (+ `.styles.ts`) | Capa adaptada; tabela `Item / Qtd. / Valor indiv. / Total` com itens + pacotes contratados e totais; catálogo de todos os itens/faixas/deslocamento; catálogo dos três pacotes (contratados com selo e total, demais como oferta) com a imagem resolvida da config (upload do cliente ou arte padrão) e o preço renderizado da config. |
| `src/pdf/pages/*.tsx` | As cinco páginas únicas, compartilhadas pelas duas variantes via prop `theme`: Capa 127, Cardápio 103, Comparativo 138, Unidade 134, Condições 88 linhas. |
| `src/pdf/pages/*.styles.ts` | As fábricas de `StyleSheet` de cada página, separadas em módulo irmão (`PageCapa.styles.ts`, etc.) e resolvidas por tema (`color`/`print`). `PageCardapio.detalhe.styles.ts` isola os estilos do bloco Premium + Entrada para manter os arquivos pequenos. |

Cada página recebe `{ orcamento, totais, validadeISO, config, theme? }`. O tema decide cores e se imagens aparecem (`showImages`); não há mais uma árvore duplicada para o P&B (unificada no estágio 5, PAMP-241).

As fontes do PDF são os `.ttf` de `src/pdf/assets/fonts/`, importados com `?inline` em `src/pdf/assets/fonts/index.ts`; no build o Vite embute cada uma como `data:font/ttf;base64`. Como o `PreviewPanel` e o `baixarPdf` são os únicos módulos lazy que geram PDF, esses data URLs entram nos chunks do preview/download e nenhum `.ttf` é publicado em `dist/`.

### 8. Tipos (`src/types/`)

| Módulo | Conteúdo |
|---|---|
| `types/orcamento.ts` | `PlanoId`, `Cliente`, `Evento`, `Convidado`, `Deslocamento`, `Pagamento`, `Desconto`, `Orcamento` (`:96`), `State`/`LoadableState` (`:102-112`), `Totais` (`:114-123`), `TotaisPorPlano` (`:125-130`), `TotaisIlha` (`:140-151`), `MensagemWhatsApp`. |
| `types/config.ts` | `Config` (`:119-125`) e suas seções (`empresa`, `validade` `:23-25`, `editor` `:27-38`, `whatsapp` `:40-42`, `pdf.precos` `:44-49`, `pdf.adicionais` `:51-56`, `pdf.capa`, `pdf.cardapio`) e o valor `CONFIG_DEFAULT` (`:127`, derivado das constantes de `src/services/precos.ts`). |

Os tipos são a única fonte de verdade dos contratos. A validação em runtime da config e dos formulários fica em `src/schemas/` (Zod).

### 9. Estilos e assets

| Caminho | Conteúdo |
|---|---|
| `src/styles/tokens.scss` | Variáveis de design (cores, espaçamento, tipografia) usadas pela UI. |
| `src/styles/global.scss` | Reset, fundo, tipografia base. |
| `src/styles/fonts.scss` | `@font-face` das fontes web (`woff2`). |
| `src/components/*/styles.module.scss` | Estilos escopados por componente (SCSS Modules). |
| `public/fonts/` | 8 `.woff2` (web). Os `.ttf` do react-pdf ficam em `src/pdf/assets/fonts/` e são empacotados no bundle. |
| `public/images/`, `public/logo-mana.png` | Fotos (`pizza-artesao`, `pizza-premium`, `pizza-queijo`) e logo usados pela UI/PDF. |
| `src/pdf/assets/pacotes/` | As três artes **padrão** dos pacotes da Ilha (Lanchinhos Maná, Açaí Essencial, Açaí Premium), usadas como fallback quando o cliente não enviou imagem. O upload fica em Configurações → Imagens dos pacotes e a referência em `config.pdf.ilha.imagens`. |

### 10. Componentes

| Componente | Consumido por | Papel |
|---|---|---|
| `AppShell` | `App.tsx` | Shell com **sidebar fixa no desktop** (seções/itens do registro, conta, tema e contexto da página no topo), **drawer off-canvas abaixo de 1024px** (abre pelo botão, fecha com Esc/clique fora/navegação, foco contido com `inert` no conteúdo + trap de Tab via `useDrawerFocus`), badge "Salvo" com `role="status"`/`aria-live`, skip link e tema. Provê `showSavedBadge` via outlet context. |
| `AreaShell` | rota `/orcamentos` | Cabeçalho + subnavegação da área, lidos do registro de navegação, e `Outlet` para a página filha. |
| `AuthActions` | `AppShell` | E-mail do usuário e botão Sair; pasta própria com `styles.module.scss`. |
| `NumberStepper` | `GuestBreakdown` | Stepper acessível com `min`/`max`/`step`, `aria-live` e tamanhos `md`/`lg`. |
| `GuestBreakdown` | `EditorConvidados` | Três steppers (adultos, 0–4, 5–9) e total de convidados/pizzas. |
| `AddonToggle` | `EditorDeslocamento` | Botão de adicional com `aria-pressed` e valor formatado. |
| `EditorSection` | `Editor` | Seção do formulário com título e `aria-label`. |
| `EditorField` | `EditorCliente`, `EditorEvento`, `EditorDesconto`, `EditorDeslocamento` | Rótulo, campo e mensagem de erro. |
| `EditorCliente`, `EditorEvento`, `EditorConvidados`, `EditorDeslocamento`, `EditorDesconto` | `Editor` | Blocos do formulário (RHF + Zod). |
| `OrcamentoToolbar` | `Editor`, `Ilha` | Barra de ações da página única: abrir/fechar preview, salvar, WhatsApp e os dois PDFs. O download carrega `baixarPdf` no clique. |
| `PreviewPanel` | `Editor`, `Ilha` (lazy) | Modal de preview: resumo, `PDFViewer` real e `PreviewActions`. Carrega o renderer só quando abre. |
| `PreviewSummary`, `PreviewPdfViewer`, `PreviewActions` | `PreviewPanel` | Resumo, viewer do PDF e ações (download/WhatsApp/salvar). São a fonte da lógica reaproveitada no painel. |
| `HistoryHeader`, `HistoryItem`, `HistoryEmpty` | `History` | Cabeçalho/busca, item com status/ações e estado vazio. |
| `SettingsHeader`, `SettingsEmpresa`, `SettingsValidade`, `SettingsPadroes`, `SettingsMensagem`, `SettingsPrecos`, `SettingsAdicionais`, `SettingsIlha`, `SettingsPacotesImagens`, `SettingsCapa`, `SettingsCardapio` | `Settings` | As seções de configuração (RHF + Zod). `SettingsIlha` edita os preços de itens, deslocamento e pacotes da Ilha; `SettingsPacotesImagens` envia/remove a imagem de cada pacote no Storage, com validação, loading, erro e fallback para a arte padrão. |
| `SettingsSection`, `SettingsField`, `SettingsGrid`, `SettingsCheckbox`, `PriceField` | seções `Settings*` | Primitivos de layout e campo das Configurações. |

**Isenção da convenção de pastas (componentes de composição).** A convenção do workspace pede `index.tsx` + `styles.module.scss` por componente. As seções `SettingsAdicionais`, `SettingsCardapio`, `SettingsEmpresa`, `SettingsPadroes`, `SettingsPrecos`, `SettingsIlha` e `SettingsValidade` são **isentas**: elas apenas compõem `SettingsSection`/`SettingsGrid`/`SettingsField`/`SettingsCheckbox`/`PriceField` e não têm estilo próprio — criar um `styles.module.scss` vazio seria ruído. Se alguma delas passar a ter estilo próprio, crie o módulo e remova-a desta lista.

### 11. Testes e configuração de projeto

| Caminho | Conteúdo |
|---|---|
| `tests/setup.ts` | Importa `@testing-library/jest-dom/vitest`. |
| `tests/unit/` | **67 arquivos / 625 casos** com Vitest: domínio (`money`, `calculo`, `calculoIlha`, `convidados`, `validade`, `datas`, `orcamento`, `whatsapp`), serviços (`config`, `orcamentos`, `orcamentosTipo`, `planos`, `firestoreOrcamentos`), schemas, PDF (`consistencia`, `pdfFonts`), componentes (`components/`, incluindo `AreaShell`, `AppShell` e o menu responsivo), páginas (`pages/`, incluindo `Ilha` e `HistoryIlha`), providers (`contexts/`), registros (`config/navigation`, `config/redirects`), além do smoke de `App` e do teste de estrutura. |
| `e2e/` | Specs Playwright do fluxo do atendente: `auth.spec.ts`, `editor.spec.ts`, `preview.spec.ts`, `history.spec.ts`, `required-fields.spec.ts`, `theme.spec.ts`, `mobile.spec.ts`, `navigation.spec.ts` (área aninhada, sidebar desktop, drawer em 900px, breakpoint 1024/1180 e URLs antigas), `ilha.spec.ts` (fluxo completo do segundo tipo + redirecionamentos legados), `pacotesImagens.spec.ts` (upload/remoção das imagens dos pacotes no Storage stub) e `helpers.ts`. |
| `vitest.config.ts` | Configuração do Vitest: `jsdom`, setup, `include: tests/**`, `exclude: e2e/` e cobertura v8 com limiares por área. |
| `playwright.config.ts` | Configuração do E2E: `testDir: e2e/`, porta 5180 (ou `PLAYWRIGHT_PORT`), Chromium, trace/screenshot em falha e `webServer` próprio. |
| `.github/workflows/ci.yml` | CI: `npm ci` → typecheck → lint → `npm test` → cobertura → Chromium → `test:e2e` → build. |
| `tsconfig.app.json` | `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, alias `@/*`. Inclui `src` e `tests`. |
| `.oxlintrc.json` | Plugins React/TypeScript/oxc e regras de hooks. |

#### 11.1 Cobertura das Configurações e dos módulos render-only

Todas as seções de Configurações têm teste de comportamento em
`tests/unit/pages/Settings.test.tsx`: o teste edita o campo, confere que a `Config`
persistida mudou e que o valor aparece na tela. Valores barrados pelo Zod também
são exercitados (e-mail inválido não é gravado; números respeitam o `min` do
schema, como a validade mínima de 1 h). Nenhum limiar de cobertura foi alterado.

| Módulo | Situação | Justificativa |
|---|---|---|
| `src/components/SettingsEmpresa`, `SettingsValidade`, `SettingsPadroes`, `SettingsPrecos`, `SettingsAdicionais`, `SettingsIlha`, `SettingsCapa`, `SettingsCardapio`, `SettingsMensagem` | Cobertos por teste de comportamento | Cada seção tem caso de edição → persistência → reflexo na tela em `tests/unit/pages/Settings.test.tsx`. |
| `src/App.tsx` | Smoke de render | `tests/unit/App.test.tsx` monta providers e rotas e confirma o Editor na rota raiz; o fluxo real também roda no E2E. |
| `src/pdf/OrcamentoPDF.tsx`, `src/pdf/OrcamentoPDFPrint.tsx` | Render-only, cobertos pelo E2E | São documentos `@react-pdf/renderer`; o jsdom não monta o layout (exige Yoga/canvas). O E2E `e2e/preview.spec.ts` renderiza o PDF real no painel de preview e valida os dois downloads (colorido e P&B). |
| `src/pdf/pages/PageCapa.tsx`, `PageCardapio.tsx`, `PageCondicoes.tsx` | Render-only, cobertos pelo E2E | Mesmo motivo acima. A copy e os números que mudam são derivados de `src/pdf/utils.ts` e das listas de `src/services/cardapio.ts`, cobertos por `tests/unit/pdf/consistencia.test.ts`. |
| `src/pdf/pages/PageComparativo.tsx`, `PageUnidade.tsx` | Lógica testada, layout no E2E | `consistencia.test.ts` importa o texto-fonte para travar o wiring (`PLANO_TOTAL_KEY`) e exercita os helpers usados pelas páginas; o layout é render-only e verificado no E2E. |
| `src/pdf/fonts.ts`, `src/pdf/styles.ts` | Render-only, cobertos pelo E2E | Só executam quando um documento PDF é montado. Os assets de fonte (8 faces, data URL, shim do fontkit) são verificados em `tests/unit/pdfFonts.test.ts`; o E2E confirma que o PDF real renderiza com essas fontes. |

## Contratos de dados principais

```ts
// Estado em edição (src/types/orcamento.ts)
type State = {
  cliente: Cliente          // nome, whatsapp
  evento: Evento            // data, cidadeBairro, observacoes
  convidados: Convidado     // adultos, criancas0a4, criancas5a9
  pagamento: Pagamento      // 'pix' | 'parcelado'
  desconto: Desconto        // 'nenhum' | 'percentual' | 'absoluto'
  deslocamento: Deslocamento
}

// Resultado por plano (src/utils/calculo.ts)
type Totais = {
  adultosEquivalentes, pizzas, subtotal, deslocamento, descontoAplicado,
  total, totalAvista, precoPessoaUsado
}

// Segundo tipo (src/types/orcamento.ts)
type IlhaState = {
  cliente, evento, pagamento, desconto,
  ilha: {
    itens: Record<IlhaItemId, number>   // quantidade por item
    pacotes: Record<IlhaPacoteId, number>
    deslocamento: Deslocamento          // { ativo, valor }, como no rodízio
  }
}
type TotaisIlha = {
  itens: { rotulo, quantidade, valorUnitario, total }[],   // só itens
  pacotes: { rotulo, quantidade, valorUnitario, total }[], // pacotes extras
  subtotal, deslocamento, descontoAplicado, total,
  totalAvista
}
```

## Onde cada número nasce

| Número exibido | Origem | Observação |
|---|---|---|
| Convidados equivalentes | `calcularConvidados` (`utils/convidados.ts`) | 0–4 = 0; 5–9 = 0,5. |
| Pizzas sugeridas | `calcularPizzasSugeridas` (`utils/convidados.ts`) | `ceil(equivalentes × 0,6)`; fator `PIZZAS_POR_CONVIDADO` em `services/precos.ts`. |
| Total por plano | `calcularTotais` | Preço unitário de `config.pdf.precos` (fallback: `services/planos.ts`); deslocamento antes do desconto. |
| Total da Ilha | `calcularTotaisIlha` | Σ `qtd × valor unitário` de itens + pacotes (`config.pdf.ilha`), + deslocamento do evento (`ativo`/`valor`), − desconto manual; `totalAvista = total`. Os itens e os pacotes ficam em listas separadas (`itens`/`pacotes`), mas o `subtotal` soma os dois. |
| Valor parcelado | Informado pelo atendente | O app **não** calcula nem exibe parcela (PAMP-330); `config.pdf.adicionais.parcelas` só alimenta a frase da condição de pagamento. |
| Total à vista | `totalAvista = total` | O preço de tabela já é o valor à vista; não há desconto em cima (PAMP-330). |
| Validade | Preview: agora + `config.validade.horas`; Histórico: `criadoEm` + `config.validade.horas` | Duas origens diferentes. |
| Mensagem de WhatsApp | Template de `config.whatsapp.template` + `condicaoPagamento` | Renderizada por `utils/whatsapp.ts` em Preview, Histórico e na prévia de Configurações; o número de parcelas do texto vem da config. |

## Débitos técnicos conhecidos

Lista de problemas **já verificados** no código atual. Não é backlog deste documento e não traz proposta de implementação — apenas o fato, o impacto e a referência. A correção pertence aos estágios de reorganização/correções do epic PAMP-221 (ver [PENDENCIAS-DE-PRODUTO.md](PENDENCIAS-DE-PRODUTO.md) para as decisões que dependem do cliente).

### Camada PDF

1. ✅ **Resolvido no estágio 5 (PAMP-241).** As árvores colorido e P&B foram unificadas em `src/pdf/pages/`; não há mais árvore separada para o P&B.
2. ✅ **Resolvido no estágio 5.** O P&B deixou de ter lista de sabores própria: a única `PageCardapio` lê `config.pdf.cardapio` nas duas variantes.
3. ✅ **Resolvido no estágio 5.** Os sabores têm uma única origem em `src/services/cardapio.ts`; `src/services/planos.ts` importa `SABORES_PREMIUM` de lá.
4. ✅ **Resolvido no estágio 5 (PAMP-242).** Os `.ttf` saíram de `public/fonts/` e são empacotados de `src/pdf/assets/fonts/`; `public/fonts/` só tem `.woff2` para a web.
5. ✅ **Resolvido no estágio 5.** A matriz de pesos foi alinhada (Fraunces 400 normal/itálico e 700 normal/itálico no PDF).
6. ✅ **Resolvido no estágio 5.** A correção do fontkit agora existe como código (`src/pdf/assets/fontkit.ts`) e é aplicada em `src/pdf/fonts.ts`.
7. **PDF do plano "Por unidade".** ✅ Na PAMP-339 a página virou amostra da tabela de preços por item (`PageUnidade` usa os helpers de `src/services/ilhaCatalogo.ts`, o mesmo catálogo da Ilha), sem total nem pizzas estimadas.
8. ✅ **Resolvido no estágio 10 (PAMP-232).** `PLANO_TOTAL_KEY` vive em `src/pdf/utils.ts` e mapeia `unidade → 'unidade'`.
9. **Copy do PDF divergente dos números do app.** ✅ Contagem de sabores derivada das listas/config (`contarSabores` em `src/pdf/utils.ts`); a frase "1 pizza a cada X" saiu com `pessoasPorPizzaTexto` na PAMP-339. ✅ "30% no Pix" resolvido: `textoCondicaoReserva` separa o sinal de 30% da condição à vista; o desconto à vista saiu do app na PAMP-330.

### Cálculo e dinheiro

10. ✅ **Resolvido na PAMP-330.** O preço de tabela (`config.pdf.precos[plano].parcelado`, nome legado) é o valor à vista; não há desconto em cima, preço de cartão nem parcela calculada (`src/utils/calculo.ts:66`). O campo `descontoAvista` saiu da config, e configs antigas com `avista` continuam sendo ignoradas na leitura.
11. **Deslocamento e desconto manual entram nos quatro planos ao mesmo tempo.** ✅ A copy do Editor foi alinhada (desconto em cada plano) e o PDF imprime a linha de desconto negociado. O **escopo** comercial foi confirmado pelo cliente em 2026-12-01 (PAMP-275): o desconto vale para todos os planos.
12. ✅ **Resolvido no estágio 10 (PAMP-262).** `formatCentavos` trabalha em centavos inteiros com sinal próprio: `-1,5` formata como `"-1,50"`.
13. ✅ **Resolvido no estágio 10 (PAMP-262/PAMP-232).** `parseBRL` trata ponto único com 1–2 casas como decimal (`"12.5"` → `12.5`), mantém `"1.000"` como milhar e devolve `null` para entrada inválida.
14. ✅ **Obsoleto na PAMP-330.** O app não calcula mais parcelas: `distribuirParcelas`, `roundParcela`, `ultimaParcela` e os demais campos de parcelamento saíram de `money.ts` e de `Totais`/`TotaisIlha`.
15. ✅ **Resolvido no estágio 10 (PAMP-262).** `dataValidade` soma em tempo absoluto (`getTime() + horas * 3_600_000`); 48h continuam 48h em transições de DST.
16. ✅ **Resolvido no estágio 10 (PAMP-232).** `validarDeslocamento` (código morto) foi removido; o bônus de deslocamento é renderizado a partir de `limiteKmDeslocamento`, que deixou de ser write-only. `BATE_LIMITE_HORAS` (`src/services/precos.ts`) também não tem consumidor — mantido assim por decisão do cliente (PAMP-278: a hora extra é apenas informativa).

### Estado e persistência

17. **Validade.** ✅ Fonte única desde a PAMP-267: `dataValidade(criadoEm, horas)` no Preview/PDF e no Histórico. A data do orçamento é editável para renovar.
18. ✅ **Resolvido no estágio 10 (PAMP-232).** O "Salvo" é derivado de `assinaturaOrcamento(salvo) === assinaturaOrcamento(state)`; qualquer mudança em convidados, desconto, deslocamento, cliente ou data invalida o selo.
19. ✅ **Resolvido no estágio 10 (PAMP-262).** `importarConfig` devolve `ResultadoImportacaoConfig` (`{ ok: true, config }` ou `{ ok: false, erro }`); JSON malformado não lança, não grava e mantém a config atual. `SettingsHeader` mostra o toast de erro.
20. ✅ **Resolvido no estágio 10 (PAMP-262).** `removerOrcamento` só grava quando o filtro removeu algum item; id inexistente não toca no `localStorage`.
21. ✅ **Resolvido no estágio 10 (PAMP-232).** `exportarFn` usa `useCallback(..., [])`; o export lê do `localStorage` já persistido.
22. **"Rascunho".** ✅ Removido na PAMP-267; o Histórico mostra só Válido/Expirado.
23. ✅ **Resolvido no estágio 10 (PAMP-232).** Preview, Histórico e a prévia das Configurações usam `condicaoPagamento`, derivando o número de parcelas do texto da config; o Histórico e o Preview da Ilha acrescentam "total à vista a partir de" como parâmetro explícito (PAMP-334). O percentual saiu da frase na PAMP-305 e o desconto à vista saiu do app na PAMP-330.

### UI e produto

25. **O Editor não mostra total ao vivo.** ✅ Resolvido na PAMP-267: não faremos; a promessa foi removida do `PRODUCT.md` e os totais continuam disponíveis apenas no Preview/PDF.
26. ✅ **Resolvido no estágio 10 (PAMP-232).** O rótulo do deslocamento deriva de `config.editor.deslocamentoPadrao.valor`; `OPCIONAIS.deslocamento` guarda só rótulo/descrição. ✅ **PAMP-298 (PR #33)**: a descrição ("acima de 25 km") passou a derivar de `limiteKmDeslocamento` (`descricaoDeslocamento` em `src/services/planos.ts`), eliminando o literal duplicado.
27. ✅ **Resolvido no estágio 3.** `src/pages/Settings/index.tsx` foi reduzido a 38 linhas e as seções foram extraídas para `src/components/Settings*`.
28. ✅ **Resolvido no estágio 3.** Dois componentes mortos sem consumidor (um exibidor de preço e um badge) foram removidos.
29. ✅ **Resolvido no estágio 10 (PAMP-232).** `GuestBreakdown` usa `calcularPizzasSugeridas`.
30. ✅ **Resolvido no estágio 10 (PAMP-232).** `toOrcamento` usa `useCallback([state])` e mantém identidade estável entre renders sem mudança de estado.
31. ✅ **Resolvido no estágio 3.** O toggle de tema usa `IconSun`/`IconMoon` de `@tabler/icons-react` (`src/components/AppShell/index.tsx:2,96-98`).
32. ✅ **Resolvido no estágio 5.** O favicon aponta para `/logo-mana.png` (`index.html:9`), que existe.

### Ferramental e processo

33. ✅ **Resolvido no estágio 9 (PAMP-231).** `.github/workflows/ci.yml` executa typecheck, lint, testes com cobertura, E2E e build.
34. ✅ **Resolvido nos estágios 7 e 9 (PAMP-229/PAMP-231).** `vitest.config.ts`, `playwright.config.ts`, `test:e2e`, `test:e2e:headed`, `test:e2e:ui` e `test:coverage` funcionam.
35. ✅ **Resolvido na PAMP-284.** A descrição antiga estava desatualizada: o projeto usa **oxlint** (`.oxlintrc.json` com `react/rules-of-hooks` e `react/only-export-components`), não ESLint, e a regra `react/set-state-in-effect` nunca fez parte do linter configurado. O padrão real — `setState` síncrono em `useEffect` no badge de "Salvo" de `src/components/AppShell/index.tsx` — foi eliminado: o badge agora nasce do valor inicial e o timeout de 1,6 s é agendado no callback (não em efeito). `npm run lint` sai limpo.
36. ✅ **Resolvido na PAMP-285.** Cobertura ampla, mas não total: 44 arquivos / 470 casos; `npm run test:coverage` fecha em **97,76% statements, 90,22% branches, 98,03% functions e 99,14% lines**. O `vitest.config.ts` agora impõe limiar por área também para `src/components/**` (90/75/90/90), `src/pages/**` (90/85/90/90) e `src/pdf/**` (90/85/90/90), somados aos de `src/utils/**`, `src/services/**`, `src/schemas/**` e `src/contexts/**`; medição de referência: components 98,22/85,21/98,68/98,74, pages 100/95/100/100 e pdf 97,92/93,75/100/100 (statements/branches/functions/lines). O limiar de `src/pdf/**` mede a lógica do PDF (`utils.ts`, `fontkit.ts`, fontes), levada a 100% de linhas na PAMP-285 com testes de `pdfFormatBRL` e do fallback do fontkit; as páginas do documento (`src/pdf/pages/**`) seguem validadas por E2E e o V8 as reporta como 0/0 por serem lidas como `?raw` em `tests/unit/estrutura.test.ts` — o teste de consistência trava os textos/números derivados.
37. ✅ **Resolvido na PAMP-286.** `vite.config.ts` passou a declarar `build.rolldownOptions.output.codeSplitting` (Vite 8/Rolldown) com dois grupos: `pdf-renderer` isola `@react-pdf/**` e suas dependências exclusivas de PDF (`pdfkit`, `fontkit`, `yoga-layout`, `linebreak`, `jay-peg`, `png-js`, `brotli`, `restructure`, `unicode-*`, `abs-svg-path`); `react-vendor` (`react`, `react-dom`, `scheduler`) fica com prioridade maior para o React compartilhado não ser arrastado para o chunk do PDF — sem isso o Rolldown o colocava no renderer e a entrada passava a baixá-lo. Resultado do `npm run build`: o chunk do Preview caiu de **1.819,55 kB (gzip 729,84 kB)** para **618,63 kB (gzip 285,08 kB)** e o renderer virou um chunk lazy de **1.197,24 kB (gzip 442,81 kB)**. Desde a PAMP-306 ele é importado só por `PreviewPanel` e `src/pdf/baixarPdf.tsx`, ambos carregados sob demanda a partir da página única. A carga inicial atual é **index 384,09 kB (gzip 114,86 kB) + react-vendor 222,51 kB (gzip 69,61 kB) + firebase-vendor 609,58 kB (gzip 186,09 kB) + runtime 0,71 kB (gzip 0,42 kB) = 1.216,89 kB (gzip 370,98 kB)** — e o `index.html` não pré-carrega o `pdf-renderer`. `tests/unit/bundleSplit.test.ts` garante esse grafo rodando o build e checando que a entrada não importa o chunk de PDF.
38. ✅ **Resolvido no estágio 3 do epic PAMP-288 (PAMP-292).** O SDK (PAMP-290), o Auth (PAMP-291) e a persistência no Firestore (PAMP-292) estão ligados: os orçamentos do usuário autenticado vão para `users/{uid}/orcamentos/{id}`, lidos via React Query e isolados pelas regras do Firestore. O `localStorage` legado é importado uma vez por navegador. Só a **configuração da pizzaria** e o **tema** continuam locais — decisão mantida neste estágio (config ir para a nuvem seria outra issue).
39. ✅ **Resolvido no estágio 3.** `src/utils/whatsapp.ts`, `src/utils/datas.ts` e `src/utils/orcamento.ts` passaram a ser consumidos por Preview, Histórico e Configurações.
40. **Auth eager e stub de E2E no bundle — follow-up.** O `firebase-vendor` (609,58 kB, gzip 186,09 kB) é carregado na entrada porque o `AuthProvider` resolve a sessão antes de renderizar; avaliar inicialização do Auth por `import()` dinâmico para encurtar o first paint do `/login`. O `criarServicoAuthE2E` também viaja no bundle (gate `!PROD && DEV && VITE_AUTH_E2E`; produção nunca ativa) — isolá-lo num módulo carregado só em dev é melhoria de arrumação. Nenhum dos dois afeta o gate de produção e o `pdf-renderer` segue lazy.

### Nota sobre o inventário do épico

O inventário do epic PAMP-221 previa `src/services/`, `src/contexts/`, `src/utils/whatsapp.ts` e `src/utils/orcamento.ts`. Tudo isso **existe** desde o estágio 2 (PR #3): a persistência e os dados comerciais estão em `src/services/` (com `precos.ts` como origem única dos números e `cardapio.ts` dos sabores), o estado está em `src/contexts/` (providers) e `src/hooks/` (apenas hooks de consumo), e WhatsApp, datas e status têm implementação canônica em `src/utils/`. Os estágios 3–5 concluíram a extração de componentes, o enxugamento das páginas e a unificação do PDF; este documento e os caminhos citados foram atualizados depois disso.

## Documentos relacionados

- [README](../README.md) — o que é, como rodar, scripts e estrutura.
- [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md) — regras com fórmula e referência de código.
- [GLOSSARIO.md](GLOSSARIO.md) — vocabulário do domínio.
- [PENDENCIAS-DE-PRODUTO.md](PENDENCIAS-DE-PRODUTO.md) — pendências de produto e o registro das decisões fechadas com o cliente.
- [CLAUDE.md](../CLAUDE.md) — convenções de código e regras que não devem mudar sem o cliente.
- [PRODUCT.md](../PRODUCT.md) — contexto de produto e princípios.
