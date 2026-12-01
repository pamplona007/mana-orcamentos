# Arquitetura

Mapa de como o app de orçamentos da Maná Pizzas & Eventos está organizado **hoje**. Descreve o que existe no código, não o que seria ideal — os pontos em que a implementação atual se afasta do desejável estão listados, como tal, em [Débitos técnicos conhecidos](#débitos-técnicos-conhecidos).

Para regras de cálculo com fórmula e exemplos, ver [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md). Para comandos e convenções, ver o [README](../README.md) e o [CLAUDE.md](../CLAUDE.md).

## Visão em 30 segundos

- **100% client-side.** Vite + React 19 + TypeScript servem uma SPA com quatro rotas. Não há servidor de aplicação, API, banco nem autenticação.
- **Todo o estado é local.** O orçamento em edição vive em um `useReducer`; a configuração e o histórico vivem no `localStorage`.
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
    O -->|state + totais| P[Preview<br/>src/pages/Preview]
    P -->|botão Salvar| S[(localStorage<br/>mana-orcamentos:v1)]
    P --> PC[OrcamentoPDF<br/>colorido]
    P --> PP[OrcamentoPDFPrint<br/>preto e branco]
    PC --> D1[Download .pdf]
    PP --> D2[Download -pb.pdf]
    P -->|template + dados| W[Link wa.me]
    S --> H[Histórico]
    H -->|load| O
    H -->|reenviar| W
    CFG[ConfigProvider<br/>src/contexts] -->|preços · adicionais · validade · textos| O
    CFG -->|preços · textos · cardápio| P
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
| `src/App.tsx` | Compõe `ConfigProvider` → `OrcamentoProvider` → `RouterProvider` e declara as rotas: `/` (Editor), `/preview` (lazy), `/history`, `/settings`. |
| `vite.config.ts` | Plugin React, alias `@ → ./src`, CORS em dev/preview e configuração do Vitest (jsdom, `tests/setup.ts`). |

O `Preview` é o único carregamento lazy; é ele quem puxa `@react-pdf/renderer` para um chunk separado.

### 2. Páginas

| Página | Arquivo | Papel |
|---|---|---|
| Editor | `src/pages/Editor/index.tsx` (34 linhas) | Compõe as seções (`EditorSection`) e delega cada bloco aos componentes `Editor*`. Não exibe totais. |
| Preview | `src/pages/Preview/index.tsx` (127 linhas) | Resumo, viewer do PDF, download colorido e P&B, link do WhatsApp e "Salvar". |
| Histórico | `src/pages/History/index.tsx` (111 linhas) | Agrupa por mês, busca por cliente, e delega cada item a `HistoryItem`. |
| Configurações | `src/pages/Settings/index.tsx` (38 linhas) | Compõe as nove seções `Settings*`; a sanitização da config na leitura também acontece aqui. |

As páginas conversam com o domínio **apenas** por `useOrcamento` e `useConfig` (e por `src/services/orcamentos` no caso de Histórico, que lê a lista diretamente).

### 3. Estado da aplicação (`src/contexts/` e `src/hooks/`)

| Módulo | Responsabilidade |
|---|---|
| `src/contexts/OrcamentoProvider.tsx` | Provider do orçamento em edição. `useReducer` com ações `setCliente`, `setEvento`, `setConvidados`, `setPagamento`, `setDesconto`, `setDeslocamento`, `reset`, `load`. Expõe `TotaisPorPlano` memoizado e `toOrcamento(id?)`. Lê a config via `ConfigContext` (não via `useConfig`, para não exigir o provider na ordem). |
| `src/contexts/orcamentoReducer.ts` | `Action`, `buildInitialState(config)` (`:23-39`) e `reducer` — a lógica de estado, separada do componente React. |
| `src/contexts/orcamentoContext.ts` | `OrcamentoContext` e o tipo `OrcamentoCtx` (a superfície exposta às páginas). |
| `src/contexts/ConfigProvider.tsx` | Provider da configuração da pizzaria. Estado espelhado no `localStorage`, setters por seção, `reset`, `exportar`, `importar`, e sincronização entre abas pelo evento `storage`. |
| `src/contexts/configContext.ts` | `ConfigContext`, o tipo `ConfigCtx` e a chave `CONFIG_STORAGE_KEY`. |
| `src/hooks/useOrcamento.ts` | Hook de consumo do `OrcamentoContext`. Reexporta os tipos `State`/`LoadableState` de `src/types/orcamento.ts` (`:4`). |
| `src/hooks/useConfig.ts` | Hook de consumo do `ConfigContext`. |
| `src/hooks/useTheme.ts` | Tema claro/escuro persistido em `mana:theme`, aplicado como `data-theme` e `colorScheme` no `<html>`. |

**Estado versus derivado:** só `state` é armazenado. `totais` é derivado por `useMemo` a partir de `state`, `config.pdf.precos` e `config.pdf.adicionais` (`src/contexts/OrcamentoProvider.tsx:19-27`). Não existe cache de cálculo.

**Ciclo de vida do orçamento:** `buildInitialState(config)` define convidados, forma de pagamento e deslocamento a partir dos padrões do editor. `reset` volta a esse estado. `load` substitui o estado inteiro (usado pelo Histórico). Salvar não altera o estado em edição — apenas grava uma cópia em `src/services/orcamentos.ts`.

### 4. Domínio (`src/utils/`)

| Módulo | Responsabilidade |
|---|---|
| `src/utils/calculo.ts` | `precoPlano` (`:19-31`), `calcularSubtotal` por plano (`:41-63`), `calcularTotais` (`:65-97`) e `validarDeslocamento` (`:108-123`). Reexporta `calcularConvidados`, `calcularPizzasSugeridas` e `dataValidade` (`:14-15`) para manter a API pública. |
| `src/utils/convidados.ts` | `calcularConvidados` (`:7-12`), `calcularPizzasSugeridas` (`:14-16`) e os multiplicadores `MULTIPLICADOR_CRIANCA_5A9`/`MULTIPLICADOR_CRIANCA_0A4` (`:4-5`). |
| `src/utils/validade.ts` | `dataValidade` (`:1-5`), data + horas de validade. |
| `src/utils/datas.ts` | `MESES` (`:1-4`), `formatarMes` (`:6-9`) e `formatarData` (`:11-21`, data por extenso em pt-BR). |
| `src/utils/whatsapp.ts` | `mensagemWhatsApp` (`:11-27`, interpolação parametrizada do template) e `linkWhatsApp` (`:29-34`, link `wa.me`). |
| `src/utils/orcamento.ts` | `statusDoOrcamento` (`:6-17`, Rascunho / Válido / Expirado). |
| `src/utils/money.ts` | Formatação BRL (`formatBRL` `:4-11`, `formatBRLCompact` `:13-18`, `formatCentavos` `:20-24`), parsing (`parseBRL` `:26-30`), `roundParcela` (`:32-34`) e `applyDescontoAvista` (`:36-37`). É a implementação canônica de moeda do app. |

`calcularTotais` é a **única** fonte dos totais que alimentam o PDF e o Histórico (o `salvarOrcamento` grava os `totais` calculados por ele). Ainda assim, há números recalculados dentro do PDF fora desse caminho (ver débito 7). A ordem das operações é: subtotal → + deslocamento → − desconto manual → total; o total à vista aplica o desconto percentual configurado sobre esse total; a parcela é o total dividido pelo número de parcelas.

**O domínio não depende da camada de estado.** O tipo `State` vive em `src/types/orcamento.ts`, e `utils/` importa apenas tipos de `src/types/` e constantes de `src/services/`. O ciclo `utils ↔ hooks` foi eliminado no estágio 2 do epic PAMP-221.

**Os utilitários canônicos têm consumidores.** Desde o estágio 3, Preview e Histórico usam `mensagemWhatsApp`/`linkWhatsApp` e `formatarData`/`formatarMes`; `HistoryItem` usa `statusDoOrcamento`. `pdfData` em `src/pdf/utils.ts` reexporta `formatarData` de `datas.ts`.

### 5. Dados comerciais (`src/services/`)

| Módulo | Responsabilidade |
|---|---|
| `src/services/precos.ts` | **Origem única dos números comerciais** (preços, adicionais, desconto à vista, parcelas, limite de km e fator de pizzas): `PRECOS_PLANOS` (4 planos × parcelado/à vista), `ADICIONAL_ENTRADA`, `ADICIONAL_SALGADO_EXTRA`, `DESCONTO_AVISTA`, `PARCELAS`, `LIMITE_KM_DESLOCAMENTO`, `BATE_LIMITE_HORAS` e `PIZZAS_POR_CONVIDADO`. |
| `src/services/planos.ts` | Os quatro planos: id, nome, tagline, descrição, ícone, cor, preços parcelado/à vista (derivados de `precos.ts`), inclusos, bônus e (no Premium) destaques. Também exporta `PLANO_POR_ID` e `OPCIONAIS` (rótulos/valores exibidos no Editor). |
| `src/services/cardapio.ts` | **Origem única dos sabores**: `SABORES` (21 salgados, 6 doces e 8 premium) e as listas derivadas `SABORES_SALGADOS`, `SABORES_DOCES` e `SABORES_PREMIUM`. Consumido pelo PDF e por `planos.ts`. |

Os preços **efetivos** vêm de `Config.pdf.precos`; os valores de `planos.ts` são fallback quando `calcularTotais` é chamada sem `precos`. Como `CONFIG_DEFAULT.pdf.precos` e `CONFIG_DEFAULT.pdf.adicionais` derivam das constantes de `precos.ts`, cada número comercial tem uma origem única — exceto o rótulo fixo `~R$ 150,00` do toggle de deslocamento (`OPCIONAIS.deslocamento.valor` em `src/services/planos.ts:182`), que continua sendo um literal (ver débito 26).

### 6. Persistência (`src/services/`)

| Módulo | Chave | Responsabilidade |
|---|---|---|
| `src/services/config.ts` | `mana-config:v1` | `obterConfig` (`:22-29`, lê e sanitiza), `salvarConfig` (`:31-33`), `restaurarConfig` (`:35-37`), `exportarConfig` (`:39-41`), `importarConfig` (`:43-47`). |
| `src/services/orcamentos.ts` | `mana-orcamentos:v1` | `listarOrcamentos` (`:38-42`, ordem decrescente por `criadoEm`), `obterOrcamento` (`:44-46`), `salvarOrcamento` (`:48-59`, upsert por id), `removerOrcamento` (`:61-63`), `duplicarOrcamento` (`:65-78`, novo id e sufixo "(cópia)"), `isOrcamentoSalvo` (validação estrutural mínima). |

`OrcamentoSalvo = Orcamento & { totais: TotaisPorPlano }` (`:3-5`): o histórico guarda **um retrato dos totais** no momento em que foi salvo, não recalcula ao abrir. Reabrir carrega o `Orcamento` (sem os totais) no provider e o cálculo é refeito com a config atual — por isso um orçamento antigo pode exibir números diferentes dos gravados.

### 7. Camada PDF (`src/pdf/`)

| Módulo | Responsabilidade |
|---|---|
| `src/pdf/fonts.ts` | Registra Fraunces e Inter para o react-pdf e o callback de hifenização; aplica a correção do fontkit (`src/pdf/assets/fontkit.ts`). As fontes são empacotadas do bundle (`src/pdf/assets/fonts/index.ts`, `.ttf?inline`), não de `public/`. |
| `src/pdf/styles.ts` | Tokens de cor (`PDF_COLORS`, `PRINT_COLORS`) e `StyleSheet` por tema (`PDF_THEME` colorido, `PRINT_THEME` P&B). |
| `src/pdf/utils.ts` | `pdfFormatBRL` (`:11-14`, monta `cifrao`/`inteiro`/`centavos` a partir de `formatBRLCompact`) e `pdfData` (reexporta `formatarData` de `src/utils/datas.ts`). |
| `src/pdf/OrcamentoPDF.tsx` | Documento colorido: Capa → Cardápio → Comparativo → Unidade → Condições. |
| `src/pdf/OrcamentoPDFPrint.tsx` | Documento P&B: as **mesmas** páginas, recebendo `theme={PRINT_THEME}`. |
| `src/pdf/pages/*.tsx` | As cinco páginas únicas, compartilhadas pelas duas variantes via prop `theme`: Capa 362, Cardápio 359, Comparativo 354, Unidade 268, Condições 277 linhas. |

Cada página recebe `{ orcamento, totais, validadeISO, config, theme? }`. O tema decide cores e se imagens aparecem (`showImages`); não há mais uma árvore duplicada para o P&B (unificada no estágio 5, PAMP-241).

As fontes do PDF são os `.ttf` de `src/pdf/assets/fonts/`, importados com `?inline` em `src/pdf/assets/fonts/index.ts`; no build o Vite embute cada uma como `data:font/ttf;base64`. Como o `Preview` é o único módulo lazy, esses data URLs entram no chunk do Preview (onde o PDF é gerado) e nenhum `.ttf` é publicado em `dist/`.

### 8. Tipos (`src/types/`)

| Módulo | Conteúdo |
|---|---|
| `types/orcamento.ts` | `PlanoId`, `Cliente`, `Evento`, `Convidado`, `Deslocamento`, `Pagamento`, `Desconto`, `Orcamento` (`:32`), `State`/`LoadableState` (`:43-52`), `Totais` (`:54`), `TotaisPorPlano` (`:67`), `MensagemWhatsApp`. |
| `types/config.ts` | `Config` (`:79-85`) e suas seções (`empresa`, `validade` `:23-25`, `editor` `:27-38`, `whatsapp` `:40-42`, `pdf.precos` `:44-50`, `pdf.adicionais` `:51-57`, `pdf.capa`, `pdf.cardapio`) e o valor `CONFIG_DEFAULT` (`:87`, derivado das constantes de `src/services/precos.ts`). |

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

### 10. Componentes

| Componente | Consumido por | Papel |
|---|---|---|
| `AppShell` | `App.tsx` | Shell com header, navegação, badge "Salvo" e toggle de tema (ícones `IconSun`/`IconMoon`); provê `showSavedBadge` via outlet context. |
| `NumberStepper` | `GuestBreakdown` | Stepper acessível com `min`/`max`/`step`, `aria-live` e tamanhos `md`/`lg`. |
| `GuestBreakdown` | `EditorConvidados` | Três steppers (adultos, 0–4, 5–9) e total de convidados/pizzas. |
| `AddonToggle` | `EditorDeslocamento` | Botão de adicional com `aria-pressed` e valor formatado. |
| `EditorSection` | `Editor` | Seção do formulário com título e `aria-label`. |
| `EditorField` | `EditorCliente`, `EditorEvento`, `EditorDesconto`, `EditorDeslocamento` | Rótulo, campo e mensagem de erro. |
| `EditorCliente`, `EditorEvento`, `EditorConvidados`, `EditorDeslocamento`, `EditorDesconto` | `Editor` | Blocos do formulário (RHF + Zod). |
| `PreviewSummary`, `PreviewPdfViewer`, `PreviewActions` | `Preview` | Resumo, viewer do PDF e ações (download/WhatsApp/salvar). |
| `HistoryHeader`, `HistoryItem`, `HistoryEmpty` | `History` | Cabeçalho/busca, item com status/ações e estado vazio. |
| `SettingsHeader`, `SettingsEmpresa`, `SettingsValidade`, `SettingsPadroes`, `SettingsMensagem`, `SettingsPrecos`, `SettingsAdicionais`, `SettingsCapa`, `SettingsCardapio` | `Settings` | As nove seções de configuração (RHF + Zod). |
| `SettingsSection`, `SettingsField`, `SettingsGrid`, `SettingsCheckbox`, `PriceField` | seções `Settings*` | Primitivos de layout e campo das Configurações. |

### 11. Testes e configuração de projeto

| Caminho | Conteúdo |
|---|---|
| `tests/setup.ts` | Importa `@testing-library/jest-dom/vitest`. |
| `tests/unit/money.test.ts` | Formatação/parsing de dinheiro e arredondamentos. |
| `tests/unit/calculo.test.ts` | Convidados, pizzas, subtotais, totais, validade e deslocamento. |
| `tests/unit/AppShell.test.tsx` | Renderização do shell, navegação e badge. |
| `tests/unit/config.test.ts` | Leitura sanitizada e importação de config. |
| `tests/unit/schemas.test.ts` | Schemas Zod do Editor e da configuração. |
| `tests/unit/pdfFonts.test.ts` | Fontes empacotadas do PDF e favicon. |
| `tsconfig.app.json` | `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, alias `@/*`. Inclui `src` e `tests`. |
| `.oxlintrc.json` | Plugins React/TypeScript/oxc e regras de hooks. |
| `test-preview.mjs` | Script avulso de Playwright, não referenciado por nenhum script npm. |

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
  total, totalParcelado, totalAvista, parcela10x, precoPessoaUsado
}
```

## Onde cada número nasce

| Número exibido | Origem | Observação |
|---|---|---|
| Convidados equivalentes | `calcularConvidados` (`utils/convidados.ts`) | 0–4 = 0; 5–9 = 0,5. |
| Pizzas sugeridas | `calcularPizzasSugeridas` (`utils/convidados.ts`) | `ceil(equivalentes × 0,6)`; fator `PIZZAS_POR_CONVIDADO` em `services/precos.ts`. |
| Total por plano | `calcularTotais` | Preço unitário de `config.pdf.precos` (fallback: `services/planos.ts`); deslocamento antes do desconto. |
| Parcela | `roundParcela(total, config.pdf.adicionais.parcelas)` | Arredonda a parcela; o produto das parcelas pode não fechar o total. |
| Total à vista | `applyDescontoAvista(total, config.pdf.adicionais.descontoAvista)` | Percentual de desconto, não o preço "à vista" da config. |
| Validade | Preview: agora + `config.validade.horas`; Histórico: `criadoEm` + `config.validade.horas` | Duas origens diferentes. |
| Mensagem de WhatsApp | Template de `config.whatsapp.template` | Renderizada por `utils/whatsapp.ts` em Preview, Histórico e na prévia de Configurações. |

## Débitos técnicos conhecidos

Lista de problemas **já verificados** no código atual. Não é backlog deste documento e não traz proposta de implementação — apenas o fato, o impacto e a referência. A correção pertence aos estágios de reorganização/correções do epic PAMP-221 (ver [PENDENCIAS-DE-PRODUTO.md](PENDENCIAS-DE-PRODUTO.md) para as decisões que dependem do cliente).

### Camada PDF

1. ✅ **Resolvido no estágio 5 (PAMP-241).** As árvores colorido e P&B foram unificadas em `src/pdf/pages/`; não há mais árvore separada para o P&B.
2. ✅ **Resolvido no estágio 5.** O P&B deixou de ter lista de sabores própria: a única `PageCardapio` lê `config.pdf.cardapio` nas duas variantes.
3. ✅ **Resolvido no estágio 5.** Os sabores têm uma única origem em `src/services/cardapio.ts`; `src/services/planos.ts` importa `SABORES_PREMIUM` de lá.
4. ✅ **Resolvido no estágio 5 (PAMP-242).** Os `.ttf` saíram de `public/fonts/` e são empacotados de `src/pdf/assets/fonts/`; `public/fonts/` só tem `.woff2` para a web.
5. ✅ **Resolvido no estágio 5.** A matriz de pesos foi alinhada (Fraunces 400 normal/itálico e 700 normal/itálico no PDF).
6. ✅ **Resolvido no estágio 5.** A correção do fontkit agora existe como código (`src/pdf/assets/fontkit.ts`) e é aplicada em `src/pdf/fonts.ts`.
7. **O PDF do plano "Por unidade" recalcula com pessoas brutas.** `src/pdf/pages/PageUnidade.tsx:179-183` usa `adultos + criancas0a4 + criancas5a9` e `Math.ceil(pessoas × 0,6)`, ignorando os multiplicadores infantis; o texto do PDF contradiz o total impresso. Na linha 185 usa o preço estático `PLANO_POR_ID.unidade.precoPizzaAvista`, ignorando `config.pdf.precos.unidade`.
8. **`PLANO_TOTAL_KEY` mapeia o plano 4 para `premium`.** `src/pdf/pages/PageComparativo.tsx:252-257` (`unidade: 'premium'`): se o comparativo passar a incluir o plano 4, ele exibirá o total do Premium.
9. **Copy do PDF divergente dos números do app.** `src/pdf/pages/PageCardapio.tsx:290` diz "26 sabores" (as listas têm 27); `src/pdf/pages/PageCondicoes.tsx:239` diz "30% do valor no Pix" (o app usa 15%); `src/pdf/pages/PageUnidade.tsx:238,244` dizem "1 pizza a cada 1,6 pessoa" e "30 sabores" (a regra é 0,6 pizza/pessoa e a lista tem 27). A divergência de conteúdo comercial está detalhada em [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md).

### Cálculo e dinheiro

10. **Os preços "à vista" da configuração não têm efeito.** `src/utils/calculo.ts` lê apenas `precos[plano].parcelado` (`:46`); `totalAvista` é derivado aplicando `adicionais.descontoAvista` sobre o total (`:80`). Os oito campos "à vista" da tela de Preços são write-only.
11. **Deslocamento e desconto manual entram nos quatro planos ao mesmo tempo.** O Editor (`src/components/EditorDesconto/index.tsx:27-30`) diz que o desconto é "sobre o total do plano Premium (referência)" e que "aparece no PDF", mas `calcularTotais` aplica a mesma base a qualquer plano e nenhuma página do PDF renderiza linha de desconto.
12. ✅ **Resolvido no estágio 10 (PAMP-262).** `formatCentavos` trabalha em centavos inteiros com sinal próprio: `-1,5` formata como `"-1,50"`.
13. ✅ **Resolvido no estágio 10 (PAMP-262).** `parseBRL` trata ponto único com 1–2 casas como decimal (`"12.5"` → `12.5`) e mantém `"1.000"` como milhar. Entrada não numérica continua virando `0`.
14. **`roundParcela` perde centavos.** `src/utils/money.ts:32-34`: um total de 10 em 3× gera 3,33 por parcela (9,99 no total), sem linha de ajuste no PDF.
15. ✅ **Resolvido no estágio 10 (PAMP-262).** `dataValidade` soma em tempo absoluto (`getTime() + horas * 3_600_000`); 48h continuam 48h em transições de DST.
16. **`validarDeslocamento` é código morto.** `src/utils/calculo.ts:108-123` não é chamado por nada em `src/`; só os testes o usam. `BATE_LIMITE_HORAS` (`src/services/precos.ts:18`) também não tem consumidor.

### Estado e persistência

17. **A validade tem duas origens.** Preview calcula `agora + validade.horas` (`src/pages/Preview/index.tsx:23-26`); Histórico calcula `criadoEm + validade.horas` (`src/components/HistoryItem/index.tsx:39-42`). O mesmo orçamento pode aparecer válido em uma tela e expirado em outra.
18. **O estado "Salvo" do Preview fica obsoleto.** `src/pages/Preview/index.tsx:30-35` só invalida o selo quando nome do cliente ou data mudam; alterações de convidados, desconto ou deslocamento mantêm o badge "Salvo" com totais antigos.
19. ✅ **Resolvido no estágio 10 (PAMP-262).** `importarConfig` devolve `ResultadoImportacaoConfig` (`{ ok: true, config }` ou `{ ok: false, erro }`); JSON malformado não lança, não grava e mantém a config atual. `SettingsHeader` mostra o toast de erro.
20. ✅ **Resolvido no estágio 10 (PAMP-262).** `removerOrcamento` só grava quando o filtro removeu algum item; id inexistente não toca no `localStorage`.
21. **`exportarFn` tem dependência desnecessária em `config`.** `src/contexts/ConfigProvider.tsx:88` (avisado pelo oxlint). O export lê do `localStorage`; a dependência só recria a função.
22. **"Rascunho" é uma janela arbitrária de 5 minutos.** `src/utils/orcamento.ts:10`: qualquer orçamento criado há menos de 5 minutos é "Rascunho", independentemente de validade ou de ter sido salvo.
23. **A condição de pagamento da mensagem de WhatsApp ainda diverge.** As três telas usam `mensagemWhatsApp` desde o estágio 3, mas Preview (`src/pages/Preview/index.tsx:44-47`) e Histórico (`src/pages/History/index.tsx:65-68`) fixam "15%" e "10x" em vez de derivar da config, e o Histórico acrescenta "total a partir de". A prévia de Configurações (`src/components/SettingsMensagem/index.tsx:16,35-38`) já deriva o percentual.

### UI e produto

25. **O Editor não mostra total ao vivo.** O provider calcula os quatro planos, mas nenhuma tela do Editor/Preview exibe os totais em texto; eles só existem dentro do PDF. Contraria o `PRODUCT.md` ("o cálculo aparece ao vivo", "comparação lado a lado é obrigatória").
26. **O valor do deslocamento no Editor é fixo.** `src/services/planos.ts:182` define `OPCIONAIS.deslocamento.valor = '~R$ 150,00'`, exibido pelo `AddonToggle`, ignorando `config.editor.deslocamentoPadrao.valor`.
27. ✅ **Resolvido no estágio 3.** `src/pages/Settings/index.tsx` foi reduzido a 38 linhas e as seções foram extraídas para `src/components/Settings*`.
28. ✅ **Resolvido no estágio 3.** Dois componentes mortos sem consumidor (um exibidor de preço e um badge) foram removidos.
29. **`GuestBreakdown` recalcula pizzas inline.** `src/components/GuestBreakdown/index.tsx:13` repete `Math.ceil(total * 0.6)` em vez de chamar `calcularPizzasSugeridas`.
30. **`toOrcamento` recria o objeto a cada render.** `src/contexts/OrcamentoProvider.tsx:29-38`, usado em `useMemo` do Preview com dependência da função; o documento do PDF re-renderiza mais do que o necessário.
31. ✅ **Resolvido no estágio 3.** O toggle de tema usa `IconSun`/`IconMoon` de `@tabler/icons-react` (`src/components/AppShell/index.tsx:2,96-98`).
32. ✅ **Resolvido no estágio 5.** O favicon aponta para `/logo-mana.png` (`index.html:9`), que existe.

### Ferramental e processo

33. **Não há CI.** Não existe `.github/`; typecheck, lint, testes e build não são executados automaticamente.
34. **Scripts de teste quebrados.** `test:ui` falha por falta de `@vitest/ui`; `test:e2e`/`test:e2e:ui` falham por falta de `playwright.config.ts` e por o Playwright coletar `tests/unit/`. `npx vitest run --coverage` falha por falta de `@vitest/coverage-v8`.
35. **Lint com cinco avisos.** `npm run lint` sai com código 0, mas acusa: variável não usada em `test-preview.mjs`, `Date.now()` em render e `setState` síncrono em efeito no Preview, dependência desnecessária em `ConfigProvider` e `setState` síncrono em efeito no `AppShell`.
36. **Cobertura de testes restrita.** Seis arquivos / 82 casos, cobrindo `money`, `calculo`, `AppShell`, `config`, `schemas` e `pdfFonts`. Sem teste de página/PDF renderizado.
37. **O chunk do Preview é o maior da aplicação**, por causa de `@react-pdf/renderer`. Só a rota é separada; não há outros cortes.
38. **Sem backend, auth, sync ou variáveis de ambiente.** Por design no MVP, mas significa que histórico e config são por navegador e se perdem ao limpar os dados do site.
39. ✅ **Resolvido no estágio 3.** `src/utils/whatsapp.ts`, `src/utils/datas.ts` e `src/utils/orcamento.ts` passaram a ser consumidos por Preview, Histórico e Configurações.

### Nota sobre o inventário do épico

O inventário do epic PAMP-221 previa `src/services/`, `src/contexts/`, `src/utils/whatsapp.ts` e `src/utils/orcamento.ts`. Tudo isso **existe** desde o estágio 2 (PR #3): a persistência e os dados comerciais estão em `src/services/` (com `precos.ts` como origem única dos números e `cardapio.ts` dos sabores), o estado está em `src/contexts/` (providers) e `src/hooks/` (apenas hooks de consumo), e WhatsApp, datas e status têm implementação canônica em `src/utils/`. Os estágios 3–5 concluíram a extração de componentes, o enxugamento das páginas e a unificação do PDF; este documento e os caminhos citados foram atualizados depois disso.

## Documentos relacionados

- [README](../README.md) — o que é, como rodar, scripts e estrutura.
- [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md) — regras com fórmula e referência de código.
- [GLOSSARIO.md](GLOSSARIO.md) — vocabulário do domínio.
- [PENDENCIAS-DE-PRODUTO.md](PENDENCIAS-DE-PRODUTO.md) — decisões abertas com o cliente.
- [CLAUDE.md](../CLAUDE.md) — convenções de código e regras que não devem mudar sem o cliente.
- [PRODUCT.md](../PRODUCT.md) — contexto de produto e princípios.
