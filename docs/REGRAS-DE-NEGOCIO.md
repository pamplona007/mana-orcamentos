# Regras de negócio — Maná Orçamentos

Este documento descreve **o que o app realmente faz hoje**, em termos de negócio: cada
regra que o código implementa, com a fórmula exata, um exemplo numérico e a referência
`arquivo:linha` do código que a implementa. O objetivo é que ninguém precise ler `src/`
para saber como um orçamento é calculado.

> **Fonte de verdade:** o código na branch deste documento (epic PAMP-221, após os
> estágios 3–5).
> Onde o texto do PDF, o texto da tela ou o `PRODUCT.md` divergem do código, a divergência
> está registrada aqui e em [`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md).
>
> **Observação sobre caminhos:** a estrutura real do repositório usa `src/services/` (dados
> comerciais e persistência), `src/contexts/` (providers, contexto e reducer), `src/hooks/`
> (apenas hooks de consumo) e `src/components/` (componentes extraídos das páginas). As
> referências abaixo apontam para os caminhos reais.

## Legenda de status

| Símbolo | Significado |
|---|---|
| ✅ **Implementada** | O código aplica a regra em todos os fluxos que deveriam usá-la. |
| ⚠️ **Divergente** | O código implementa algo, mas de forma diferente do que a tela/PDF/promessa diz — ou de forma inconsistente entre telas. |
| 📄 **Apenas textual no PDF** | A regra existe só como frase impressa no PDF; não há código que a calcule ou valide. |
| ☠️ **Código morto** | Existe no repositório, mas nenhum fluxo o consome. |

---

## Índice

1. [Entrada de dados do orçamento](#1-entrada-de-dados-do-orçamento)
2. [Equivalência de convidados](#2-equivalência-de-convidados)
3. [Pizzas sugeridas](#3-pizzas-sugeridas)
4. [Origem dos preços por plano](#4-origem-dos-preços-por-plano)
5. [Subtotal por plano](#5-subtotal-por-plano)
6. [Ordem das operações do total](#6-ordem-das-operações-do-total)
7. [Deslocamento](#7-deslocamento)
8. [Desconto manual](#8-desconto-manual)
9. [Total à vista (Pix)](#9-total-à-vista-pix)
10. [Parcelamento](#10-parcelamento)
11. [Tabela dos 4 planos](#11-tabela-dos-4-planos)
12. [Validade do orçamento](#12-validade-do-orçamento)
13. [Quitação 1 dia antes](#13-quitação-1-dia-antes-do-evento-)
14. [Hora extra após 22h](#14-hora-extra-após-22h-)
15. [Bônus de deslocamento até 25 km](#15-bônus-de-deslocamento-até-25-km-)
16. [Adicionais: entrada e cento extra](#16-adicionais-entrada-e-cento-extra-)
17. [Cardápio, sabores e maturação da massa](#17-cardápio-sabores-e-maturação-da-massa)
18. [Condição de pagamento no PDF](#18-condição-de-pagamento-no-pdf-)
19. [Mensagem de WhatsApp](#19-mensagem-de-whatsapp-)
20. [Status do orçamento no histórico](#20-status-do-orçamento-no-histórico)
21. [Persistência (localStorage)](#21-persistência-localstorage)
22. [Campos opcionais e fallbacks](#22-campos-opcionais-e-fallbacks)
23. [Formatação de valores e datas](#23-formatação-de-valores-e-datas)
24. [Código morto e divergências consolidadas](#24-código-morto-e-divergências-consolidadas)

---

## 1. Entrada de dados do orçamento

✅ **Implementada**

Um orçamento é montado no Editor sobre um estado (`State`) com seis blocos:

| Bloco | Campos | Origem do valor inicial |
|---|---|---|
| `cliente` | `nome`, `whatsapp` | vazio |
| `evento` | `data` (ISO `YYYY-MM-DD`), `cidadeBairro`, `observacoes` | vazio |
| `convidados` | `adultos`, `criancas0a4`, `criancas5a9` | `config.editor.convidadosPadrao` |
| `pagamento` | `'pix'` ou `'parcelado'` | `config.editor.pagamentoPadrao` |
| `desconto` | `tipo` (`nenhum`/`percentual`/`absoluto`), `valor` | `nenhum` / `0` |
| `deslocamento` | `ativo`, `valor` | `config.editor.deslocamentoPadrao` |

- Estado inicial: `src/contexts/orcamentoReducer.ts:23-39` (`buildInitialState`).
- Tipos: `src/types/orcamento.ts:43-52` (`State` em `:52`).
- O padrão de convidados vem de `CONFIG_DEFAULT.editor.convidadosPadrao` = 25 adultos
  (`src/types/config.ts:104-108`).
- O `pagamento` não altera nenhum total: ele só muda o texto da condição e a mensagem
  de WhatsApp. Todos os 4 planos sempre têm total à vista **e** total parcelado calculados.

---

## 2. Equivalência de convidados

✅ **Implementada**

O número que entra em todos os cálculos por pessoa não é o número de convidados, e sim o
de **adultos equivalentes**:

```
adultosEquivalentes = max(0, adultos)
                    + max(0, criancas0a4) × 0   // crianças de 0 a 4 anos são grátis
                    + max(0, criancas5a9) × 0,5 // crianças de 5 a 9 anos pagam meia
```

- Constantes: `MULTIPLICADOR_CRIANCA_5A9 = 0,5` e `MULTIPLICADOR_CRIANCA_0A4 = 0`
  em `src/utils/convidados.ts:4-5`.
- Função: `calcularConvidados` em `src/utils/convidados.ts:7-12`.
- Valores negativos são zerados por `Math.max(0, …)` (mesma função).

**Exemplo:** 20 adultos + 10 crianças de 5–9 + 5 crianças de 0–4
→ `20 + 10×0,5 + 5×0 = 25` adultos equivalentes.

**Status:** implementada, mas os multiplicadores são **constantes literais** e o
`PRODUCT.md` os marca como "a confirmar com Lucas" (`PRODUCT.md:48-49`). Ver pendência 1.

---

## 3. Pizzas sugeridas

✅ **Implementada** (com uma segunda implementação divergente na UI, ver abaixo)

```
pizzasSugeridas = ceil(adultosEquivalentes × 0,6)
```

- `src/utils/convidados.ts:14-16` (`calcularPizzasSugeridas`), com o fator
  `PIZZAS_POR_CONVIDADO = 0,6` em `src/services/precos.ts:19`.
- O fator 0,6 significa **1 pizza a cada 1,67 pessoa** (o PDF diz "1,6 pessoa" — ver §17).

**Exemplo:** 25 equivalentes → `ceil(25 × 0,6) = ceil(15) = 15` pizzas.

A função só é usada em dois lugares que importam para dinheiro:
`calcularSubtotal` do plano por unidade (`src/utils/calculo.ts:48-55`) e o PDF
(`src/pdf/pages/PageUnidade.tsx:183`).

⚠️ **Divergente na UI:** o componente `GuestBreakdown` recalcula o mesmo número inline
(`Math.ceil(total * 0.6)`) em vez de chamar `calcularPizzasSugeridas`
(`src/components/GuestBreakdown/index.tsx:13`). Hoje os dois dão o mesmo resultado, mas
são duas fontes para o mesmo número.

---

## 4. Origem dos preços por plano

✅ **Implementada** — com um campo ignorado (o preço "à vista", ver pendência 2)

Há **duas** tabelas de preço no repositório:

1. `src/services/planos.ts:48-162` — tabela comercial fixa (`precoPessoaParcelado`,
   `precoPessoaAvista`, e no plano 4 `precoPizzaParcelado`/`precoPizzaAvista`), com os
   valores vindos das constantes de `src/services/precos.ts:6-12`.
2. `config.pdf.precos` — os 8 campos da tela "Preços dos planos"
   (`src/components/SettingsPrecos/index.tsx:14-57`, tipo em `src/types/config.ts:44-50`,
   padrão em `src/types/config.ts:128-133`).

O cálculo usa `config.pdf.precos` quando ele existe e cai na tabela de `planos.ts` quando
não existe:

```
precoPlano(planoId) = config.pdf.precos[planoId]  se config existir
                    = planos.ts[planoId]          caso contrário
```

- `src/utils/calculo.ts:19-31` (`precoPlano`), usado em `:46` (subtotal) e `:83`
  (`precoPessoaUsado`, só informativo).

⚠️ **Divergente:** de cada par de preços, o código lê **apenas `parcelado`**; o campo
`avista` devolvido por `precoPlano` nunca é consumido. O "à vista" exibido é sempre
derivado do total pelo percentual de `config.pdf.adicionais.descontoAvista` (§9), e os
valores `precoPessoaAvista`/`precoPizzaAvista` de `planos.ts`
(`src/services/planos.ts:61,104,128,151`) só servem de referência. Consequência: **os 4
campos "à vista" da tela de preços são inúteis**; os 4 campos "parcelado" são os únicos
preços da tela que entram no cálculo.

No plano 4, `precoPlano` devolve `precoPessoaParcelado` (R$ 78,50) — e **não**
`precoPizzaParcelado` (`src/services/planos.ts:38,152`), que é declarado mas nunca lido.
Hoje os dois valores são iguais, então a conta fecha; se um dia divergirem, o cálculo
continua usando `precoPessoaParcelado`.

---

## 5. Subtotal por plano

✅ **Implementada**

```
Planos 1, 2 e 3 (por pessoa):
    subtotal = adultosEquivalentes × precoParcelado(plano)

Plano 4 (por unidade/pizza):
    subtotal = pizzasSugeridas × precoParcelado(plano 4)
```

- `src/utils/calculo.ts:41-63` (`calcularSubtotal`); o desvio do plano 4 está em
  `:48-55`, os demais em `:57-62`.
- No plano 4, o preço unitário usado é `precoPessoaParcelado` do plano (via
  `precoPlano`, `src/utils/calculo.ts:46`) — não `precoPizzaParcelado` (ver §4).
- O campo `tipoUnidade` retornado (`'pessoas'` ou `'pizzas'`) é o que decide, em
  `calcularTotais`, qual número vai para `adultosEquivalentes` e qual vai para `pizzas`
  (`src/utils/calculo.ts:86-87`).

**Exemplos (25 adultos, preços padrão):**

| Plano | Conta | Subtotal |
|---|---|---|
| Premium | `25 × 117,60` | **R$ 2.940,00** |
| Rodízio Livre | `25 × 66,00` | **R$ 1.650,00** |
| Rodízio sem bebida | `25 × 58,80` | **R$ 1.470,00** |
| Pizzas por unidade | `15 × 78,50` | **R$ 1.177,50** |

---

## 6. Ordem das operações do total

✅ **Implementada** (mas vale para os 4 planos — divergência de copy, pendência 3)

A ordem é fixa e igual para todos os planos:

```
1. subtotal          = (§5)
2. base              = subtotal + deslocamento            (deslocamento só se ativo)
3. descontoAplicado  = (§8), calculado sobre a base
4. total             = max(0, base − descontoAplicado)
5. totalParcelado    = total
6. totalAvista       = round(total × (1 − descontoAvista)) (§9)
7. parcela           = round(total / parcelas)             (§10)
```

- `src/utils/calculo.ts:65-97` (`calcularTotais`). Ordem visível em `:74-82`.
- O deslocamento entra **antes** do desconto (`:74-77`), então um desconto percentual
  também incide sobre o deslocamento.
- Os totais dos **4 planos** são calculados a cada mudança de estado:
  `src/contexts/OrcamentoProvider.tsx:19-27`.

---

## 7. Deslocamento

✅ **Implementada** / ⚠️ **Divergente quanto ao escopo**

```
valorDeslocamento = ativo ? max(0, valor) : 0
base              = subtotal + valorDeslocamento
```

- `src/utils/calculo.ts:74-75`.
- Entra no total dos **4 planos**, e entra **antes** do desconto.
- O valor é digitado livremente no Editor (`src/components/EditorDeslocamento/index.tsx:46-64`,
  campo `min={0}`); o toggle usa `OPCIONAIS.deslocamento` (`src/services/planos.ts:180-183`),
  cujo rótulo mostra `'~R$ 150,00'` **fixo**, ignorando `config.editor.deslocamentoPadrao.valor`.

**Exemplo:** Premium (25 adultos) + deslocamento R$ 150,00 → base R$ 3.090,00.

**Divergência:** o Editor descreve o deslocamento como adicional e o PDF diz que ele está
"já incluído nos valores abaixo" de todos os planos
(`src/pdf/pages/PageComparativo.tsx:282-285`), o que é coerente com o código; o problema é
que o bônus "até 25 km" (§15) nunca é aplicado. Ver pendência 4.

---

## 8. Desconto manual

✅ **Implementada** / ⚠️ **Divergente quanto ao escopo e à exibição**

```
se tipo == 'nenhum' ou valor <= 0:  descontoAplicado = 0
se tipo == 'percentual':
    pct               = min(100, max(0, valor))            // clampado a 0–100
    descontoAplicado  = round(base × (pct/100) × 100)/100  // 2 casas
se tipo == 'absoluto':
    descontoAplicado  = min(base, max(0, valor))           // limitado à base
```

- `src/utils/calculo.ts:99-106` (`calcularDesconto`), chamado em `:77`.
- A base é `subtotal + deslocamento` (§6). O total nunca fica negativo (`:78`).

**Exemplos (Premium, 25 adultos):**

| Desconto | Base | Desconto aplicado | Total |
|---|---|---|---|
| 5% com deslocamento R$ 150 | 3.090,00 | 154,50 | **2.935,50** |
| R$ 500 absoluto, sem deslocamento | 2.940,00 | 500,00 | **2.440,00** |
| R$ 9.999 absoluto, 1 adulto no Livre | 66,00 | 66,00 (limitado) | **0,00** |

**Divergências:**
- O Editor diz que o desconto é "aplicado sobre o total do plano Premium (referência) e
  aparece no PDF" (`src/components/EditorDesconto/index.tsx:27-30`). Na prática o código
  aplica o desconto a **todos os 4 planos** (`src/contexts/OrcamentoProvider.tsx:19-27`) e o
  desconto **nunca é impresso no PDF** (nenhuma página lê `descontoAplicado`). Ver
  pendência 3.

---

## 9. Total à vista (Pix)

✅ **Implementada**

```
totalAvista = round(total × (1 − descontoAvista) × 100) / 100
```

- `src/utils/money.ts:36-37` (`applyDescontoAvista`), chamado em `src/utils/calculo.ts:80`.
- `descontoAvista` vem de `config.pdf.adicionais.descontoAvista` (padrão **0,15 = 15%**,
  `src/types/config.ts:137`), com fallback para `DESCONTO_AVISTA = 0,15`
  (`src/services/precos.ts:15`, `src/utils/calculo.ts:33-35`).

**Exemplos:** 2.940,00 → **2.499,00**; 1.650,00 → **1.402,50**; 1.177,50 → **1.000,88**
(1.177,50 × 0,85 = 1.000,875, arredondado para cima no centavo).

**Divergências (todas de copy, ver §17):**
- O plano 4 mantém o rótulo "15%" **fixo** (`src/pdf/pages/PageUnidade.tsx:257`) em vez de
  derivar de `descontoAvista`; o comparativo usa o valor derivado
  (`src/pdf/pages/PageComparativo.tsx:273,319`).
- A tela de preços promete que o campo "à vista" define esse valor, mas ele é ignorado
  (§4, pendência 2).
- O PDF do plano 4 mostra o preço "Pix por pizza" a partir de `src/services/planos.ts`
  (`src/pdf/pages/PageUnidade.tsx:185`), ignorando `config.pdf.precos.unidade` — o número
  exibido pode não bater com o total.

---

## 10. Parcelamento

✅ **Implementada**

```
parcela = round(total / parcelas × 100) / 100
```

- `src/utils/money.ts:32-34` (`roundParcela`), chamado em `src/utils/calculo.ts:82`.
- `parcelas` vem de `config.pdf.adicionais.parcelas` (padrão **10**,
  `src/types/config.ts:138`; fallback em `src/services/precos.ts:16`).
- O total parcelado (`totalParcelado`) é o próprio total: o parcelamento **não** acrescenta
  juros.

**Exemplo:** 2.940,00 em 10x → **R$ 294,00** por parcela.

⚠️ **Divergente (arredondamento):** quando o total não é divisível, a soma das parcelas
não reproduz o total (ex.: 10,00 em 3x → 3,33; 3 × 3,33 = 9,99). Não existe linha de
ajuste no PDF.

---

## 11. Tabela dos 4 planos

✅ **Implementada** — os dados comerciais vivem em `src/services/planos.ts:48-162` (valores
comuns em `src/services/precos.ts`)

| # | Plano (`PlanoId`) | Preço parcelado | Preço "à vista" de tabela* | Unidade | Duração | Bônus | O que inclui (resumo) |
|---|---|---|---|---|---|---|---|
| 1 | **Premium** (`premium`) | R$ 117,60 / pessoa | R$ 99,90 (não usado) | pessoa | 3h | Deslocamento até 25 km | Garçom para pizzas e bebidas; refrigerante, suco e água; serviço livre 3h; 1 pizzaiolo dedicado; 1 garçom a cada 40 convidados; descartáveis; sabores tradicionais, especiais, doces e salgados. Badge **RECOMENDADO**; 8 sabores premium com búfala; 4 "destaques Premium". |
| 2 | **Rodízio Livre** (`livre-bebida`) | R$ 66,00 / pessoa | R$ 55,92 (não usado) | pessoa | 3h | Deslocamento até 25 km | Garçom para pizzas e bebidas; bebidas liberadas; 3h de serviço; 1 pizzaiolo; 1 garçom a cada 40; descartáveis; 30 sabores. |
| 3 | **Rodízio sem bebida** (`livre-sem-bebida`) | R$ 58,80 / pessoa | R$ 49,92 (não usado) | pessoa | 3h | Deslocamento até 25 km | Garçom só para pizzas; 3h de serviço; 1 pizzaiolo; 1 garçom a cada 40; descartáveis; 30 sabores. Bebidas por conta do cliente. |
| 4 | **Pizzas por unidade** (`unidade`) | R$ 78,50 / pizza | R$ 66,67 (não usado) | pizza | 3h | Deslocamento até 25 km | Mesa fixa de self service; luvas e guardanapos; 30 sabores. Estimativa de 0,6 pizza por adulto equivalente. |

\* Os preços "à vista" da tabela são apenas referenciais (ver §4) e já embutem um desconto
de ~15,05–15,27% (arredondado), não os 15% exatos aplicados pelo cálculo.

**Exemplo — os 4 planos para 25 adultos, sem deslocamento nem desconto:**

| Plano | Total (`total`) | À vista (15%) | Parcela 10x |
|---|---|---|---|
| Premium | R$ 2.940,00 | R$ 2.499,00 | R$ 294,00 |
| Rodízio Livre | R$ 1.650,00 | R$ 1.402,50 | R$ 165,00 |
| Rodízio sem bebida | R$ 1.470,00 | R$ 1.249,50 | R$ 147,00 |
| Por unidade (15 pizzas) | R$ 1.177,50 | R$ 1.000,88 | R$ 117,75 |

**Onde os 4 planos aparecem:**
- Cálculo: `src/contexts/OrcamentoProvider.tsx:19-27`.
- Comparativo no PDF: apenas os planos 1, 2 e 3 (`src/pdf/pages/PageComparativo.tsx:8`).
- Página própria do plano 4: `src/pdf/pages/PageUnidade.tsx`.
- **No app (telas), nenhum plano é exibido com total** — ver pendência 14.

⚠️ **Armadilha:** `PLANO_TOTAL_KEY` mapeia `unidade → 'premium'`
(`src/pdf/pages/PageComparativo.tsx:252-257`). Hoje é inofensivo porque o plano 4 não está
no comparativo, mas mostra o total do Premium se alguém incluir o plano 4 na lista.

---

## 12. Validade do orçamento

⚠️ **Divergente — calculada de duas origens diferentes**

Regra de negócio: o orçamento é válido por `config.validade.horas` (padrão **48h**,
`src/types/config.ts:100-102`).

| Onde | Fórmula | Referência |
|---|---|---|
| PDF / Preview | `agora + validade.horas` — recalculado a cada render | `src/pages/Preview/index.tsx:23-26`; impresso em `src/pdf/pages/PageCapa.tsx:254` e `src/pdf/pages/PageCondicoes.tsx:265` |
| Histórico (status) | `criadoEm + validade.horas` | `src/components/HistoryItem/index.tsx:39-42` |

**Exemplo do problema:** orçamento criado em 01/11 às 10:00, validade 48h. O Histórico
considera válido até **03/11 às 10:00** (`criadoEm + 48h`). Se o atendente reabrir esse
orçamento e gerar o PDF em 02/11 às 10:00, a capa imprime **"Válido até 04/11"**
(`agora + 48h`). No dia 03/11 às 11:00, o Histórico já marca **"Expirado"**, embora o PDF
entregue ao cliente diga que vale até 04/11. É o mesmo orçamento com duas validades.

`dataValidade(criadoEm, horas)` existe em `src/utils/validade.ts` (reexportada por
`src/utils/calculo.ts:15`) mas **não é chamada por nenhum fluxo** — é código morto (só
usada em teste). A aritmética já soma em tempo absoluto desde o PAMP-262 (não perde mais
1h em transições de DST). Ver pendência 5.

---

## 13. Quitação 1 dia antes do evento 📄

📄 **Apenas textual no PDF**

O PDF imprime: *"A quitação do serviço deverá ser realizada 1 dia antes da data do
evento."*

- `src/pdf/pages/PageCondicoes.tsx:250` (página única, compartilhada pelas variantes colorida e P&B).

Não há nenhuma validação de data, cobrança, lembrete ou campo que implemente essa regra.
O app aceita qualquer data (inclusive passada) e não bloqueia a geração. Ver pendência 10.

---

## 14. Hora extra após 22h 📄

📄 **Apenas textual no PDF** (e há código morto relacionado)

O PDF imprime: *"A finalização do evento acontece até 22h. Após esse horário, o valor
poderá sofrer alteração."*

- `src/pdf/pages/PageCondicoes.tsx:257`.

- `BATE_LIMITE_HORAS = 22` existe em `src/services/precos.ts:18` e **não é lido por ninguém**.
- O app **não tem campo de horário do evento** — só a data (`src/components/EditorEvento/index.tsx`).
- Não existe cálculo de hora extra nem adicional por horário.

Ver pendência 9.

---

## 15. Bônus de deslocamento até 25 km 📄

📄 **Apenas textual** (e nem chega a ser impresso)

Os 4 planos declaram o bônus `'Deslocamento até 25 km'` (`src/services/planos.ts:91,115,138,161`),
mas a palavra `bonus` **não é referenciada em nenhuma página do PDF** (`src/pdf/`) nem em
nenhuma tela. Ou seja: o bônus existe só no array de dados.

- `config.pdf.adicionais.limiteKmDeslocamento` (padrão 25) é configurável em
  `src/components/SettingsAdicionais/index.tsx:116-134`, mas é **write-only**: nenhum
  cálculo o lê.
- `validarDeslocamento(cidadeBairro)` em `src/utils/calculo.ts:108-123` sabe dizer se a
  cidade está na área (Fortaleza, Caucaia, Maracanaú, Eusébio, Aquiraz, Pacatuba,
  Itaitinga), mas **não é chamada por nenhum fluxo** (só teste).
- O valor do deslocamento é digitado manualmente e cobrado de todos os planos (§7), sem
  qualquer consideração de km ou de bônus.

Ver pendência 12.

---

## 16. Adicionais: entrada e cento extra 📄

📄 **Apenas textual no PDF**

Dois adicionais opcionais existem no cardápio:

| Adicional | Valor padrão | Chave de config | O que é |
|---|---|---|---|
| Entrada | **R$ 350,00** | `pdf.adicionais.entrada` | 2 centos de salgados + 2 kg de batata |
| Cento extra | **R$ 75,00** | `pdf.adicionais.salgadoExtra` | cada cento de salgados adicional |

- Padrões em `src/types/config.ts:134-140`; constantes em `src/services/precos.ts:13-14`.
- Impressos no cardápio: `src/pdf/pages/PageCardapio.tsx:342-346`.
- **Não existe toggle** no Editor para incluí-los (o Editor só tem deslocamento e desconto).
- **Nunca são somados a nenhum total**: `calcularTotais` (`src/utils/calculo.ts:65-97`)
  não os menciona. O PDF ainda diz "Adicionais opcionais não estão incluídos neste total"
  (`src/pdf/pages/PageUnidade.tsx:263`).

Ver pendência 11.

---

## 17. Cardápio, sabores e maturação da massa

⚠️ **Divergente — números que não fecham entre telas/PDF** (as fontes, porém, foram unificadas no estágio 5)

### 17.1 Sabores

A lista canônica é `src/services/cardapio.ts:8-37` (`SABORES`), com as listas derivadas
`SABORES_SALGADOS` (21), `SABORES_DOCES` (6) e `SABORES_PREMIUM` (8) em `:52-54`. O PDF e
`src/services/planos.ts` importam dessa origem única.

| Fonte | Salgados | Doces | Total | Referência |
|---|---|---|---|---|
| Lista canônica | 21 | 6 | **27** | `src/services/cardapio.ts:8-37,52-54` |
| Título do cardápio | — | — | **"26 sabores"** | `src/pdf/pages/PageCardapio.tsx:290` |
| Página do plano 4 | — | — | **"30 sabores"** | `src/pdf/pages/PageUnidade.tsx:244` |
| `planos.ts` (inclusos) | — | — | **"30 sabores"** | `src/services/planos.ts:112,135,146,158` |
| Tela de Configurações (placeholders) | **21** | **6** | 27 | `src/components/SettingsCardapio/index.tsx:56,81` |

Além disso:
- O cardápio respeita `config.pdf.cardapio.salgadosCustomizados` /
  `docesCustomizados` (`src/pdf/pages/PageCardapio.tsx:278-282`) nas duas variantes — a
  configuração passou a valer também no P&B no estágio 5.
- A lista de sabores premium é única em `src/services/cardapio.ts` e essa mesma lista
  alimenta `Plano.saboresPremium` (`src/services/planos.ts:71`), embora o campo
  `Plano.saboresPremium` ainda não seja lido por nenhuma tela (o cardápio usa
  `SABORES_PREMIUM` diretamente).

### 17.2 Maturação da massa

| Texto | Referência |
|---|---|
| "Massa maturada por **48h**" | `src/services/planos.ts:55` |
| "maturada por **48 horas**" | `src/services/planos.ts:75` |
| "massa maturada **12h**" | `src/pdf/pages/PageCardapio.tsx:290` |
| "**12 horas** de fermentação natural" | `src/types/config.ts` (capa padrão) |

### 17.3 Estimativa de pizza no plano 4

"**uma pizza a cada 1,6 pessoa**" (`src/pdf/pages/PageUnidade.tsx:238`) vs o fator real de
0,6 por equivalente (`calcularPizzasSugeridas`, §3), que é 1 pizza a cada **1,67** pessoa —
e, pior, o texto do PDF usa **pessoas brutas** (§ abaixo).

⚠️ **Divergência de cálculo no PDF do plano 4:** `src/pdf/pages/PageUnidade.tsx:179-183`
recalcula `pizzasSugeridas` com `adultos + criancas0a4 + criancas5a9` — **ignorando os
multiplicadores infantis** — e usa esse número no texto e no rótulo "Total estimado". O
**valor** impresso (`total.totalAvista`) vem de `totais.unidade`, que foi calculado
corretamente. Resultado: o texto ("X pizzas p/ Y pessoas") contradiz o total impresso.

**Exemplo:** 20 adultos + 10 crianças de 5–9 → equivalentes 25 → 15 pizzas no cálculo;
o PDF do plano 4 imprime **30 pessoas → 18 pizzas**, mas cobra o total de 15 pizzas.

Ver pendências 6 e 8.

---

## 18. Condição de pagamento no PDF 📄

⚠️ **Divergente**

O PDF de condições imprime: *"Pagamento parcelado ou **30% do valor no Pix**."*
(`src/pdf/pages/PageCondicoes.tsx:239`).

Isso contradiz a regra real do app, que é **15% de desconto à vista**
(`config.pdf.adicionais.descontoAvista`), como aparece no comparativo
(`src/pdf/pages/PageComparativo.tsx:319`) e no plano 4
(`src/pdf/pages/PageUnidade.tsx:257`). É um texto fixo, não derivado da config. Ver
pendência 7.

---

## 19. Mensagem de WhatsApp

⚠️ **Divergente — a condição de pagamento ainda é montada de formas diferentes**

A mensagem é montada por `mensagemWhatsApp` (`src/utils/whatsapp.ts:11-27`) a partir de
`config.whatsapp.template` (padrão em `src/types/config.ts:116-125`), com as variáveis
`{nome}`, `{empresa}`, `{deData}`, `{emCidade}`, `{condicao}`, `{validadeHoras}`. O
telefone é prefixado com `55` em `linkWhatsApp` (`src/utils/whatsapp.ts:29-34`).

| Tela | Condição `{condicao}` | Inclui total? | Referência |
|---|---|---|---|
| Preview | "à vista no Pix com **15%** de desconto" ou "parcelado em 10x" (fixos) | Não | `src/pages/Preview/index.tsx:44-69` |
| Histórico | mesma frase fixa **+ "· total a partir de R$ X"** (usa `totais.livreSemBebida.totalAvista`) | Sim | `src/pages/History/index.tsx:63-79` |
| Configurações (preview do template) | "à vista no Pix com **X%** de desconto" (percentual derivado da config) | Não | `src/components/SettingsMensagem/index.tsx:16,30-40` |

Problemas:
- O mesmo orçamento gera textos diferentes em Preview e Histórico (o Histórico acrescenta
  o total).
- Preview e Histórico ainda fixam "15%" e "10x" em vez de derivar de
  `descontoAvista`/`parcelas`; só a prévia de Configurações deriva o percentual.
- O `pagamento` selecionado só troca entre duas frases fixas, sem olhar `parcelas`.

Ver pendência 13.

---

## 20. Status do orçamento no histórico

✅ **Implementada** / ⚠️ **Regra de "Rascunho" arbitrária**

`statusDoOrcamento` (`src/utils/orcamento.ts:6-17`, consumida por
`src/components/HistoryItem/index.tsx:42`) decide, nesta ordem:

```
se criadoEm > agora − 5 minutos        → "Rascunho"  (fresh)
senão se validadeISO < agora           → "Expirado"  (expired)
senão                                  → "Válido"    (ok)
```

- `validadeISO` = `criadoEm + config.validade.horas` (§12).
- A janela de 5 minutos para "Rascunho" não tem relação com a validade nem com o negócio:
  é só um sinal visual de "acabei de criar". Ver pendência 5.

---

## 21. Persistência (localStorage)

✅ **Implementada** — sem backend (MVP)

| Chave | Conteúdo | Referência |
|---|---|---|
| `mana-config:v1` | config completa (`Config`) | `src/services/config.ts:4` (leitura/escrita `:22-29`) |
| `mana-orcamentos:v1` | array de orçamentos salvos (`OrcamentoSalvo[]`) | `src/services/orcamentos.ts:7` |
| `mana:theme` | `'dark'` ou `'light'` | `src/hooks/useTheme.ts:5` |

### O que é congelado no histórico

Ao salvar no Preview (`handleSalvar`, `src/pages/Preview/index.tsx:78-82`), o app grava
um **snapshot** do orçamento **mais** os totais calculados naquele momento:

```ts
OrcamentoSalvo = Orcamento & { totais: TotaisPorPlano }   // src/services/orcamentos.ts:3-5
```

- `salvarOrcamento` insere ou atualiza por `id` (`src/services/orcamentos.ts:48-59`).
- Os `totais` ficam **congelados**: mudar preços nas Configurações depois não altera os
  totais já salvos. É isso que o Histórico exibe (`HistoryItem`) e o que a mensagem
  do Histórico usa (`src/pages/History/index.tsx:64,75`).
- **Porém**, ao clicar em "Abrir" (`src/pages/History/index.tsx:40-50`), o app recarrega os
  **dados** no `OrcamentoProvider` e navega para o Preview, que **recalcula** os totais com
  a config atual. Ou seja: o orçamento salvo mostra um valor no Histórico e pode mostrar
  outro no Preview/PDF depois de uma mudança de preço.
- `listarOrcamentos` ordena por `criadoEm` descendente (`src/services/orcamentos.ts:38-42`).
- `duplicarOrcamento` cria novo `id`, novo `criadoEm` e sufixo `" (cópia)"` no nome
  (`src/services/orcamentos.ts:65-78`).
- `removerOrcamento` filtra o array por id e só regrava o `localStorage` quando algo foi
  removido (`src/services/orcamentos.ts:61-66`) — id inexistente não escreve.
- Leitura tolerante: `isOrcamentoSalvo` filtra entradas corrompidas
  (`src/services/orcamentos.ts:27-36`); `readAll` engole `JSON.parse` inválido
  (`:9-20`).

### O que é configurável

Tudo em `Config` (`src/types/config.ts:79-85`), editável nas seções `Settings*` de
`src/pages/Settings/index.tsx`:

| Bloco | Campos | Efeito real |
|---|---|---|
| `empresa` | 10 campos | nome/WhatsApp aparecem no PDF, na tela e na mensagem; os demais são decorativos |
| `validade.horas` | inteiro ≥ 1 | usado no PDF (agora + horas) e no status do Histórico |
| `editor` | convidados padrão, pagamento padrão, deslocamento padrão | preenche o Editor ao abrir/resetar |
| `whatsapp.template` | texto | base da mensagem de WhatsApp |
| `pdf.precos` | 4 planos × parcelado/à vista | **só `parcelado`** entra no cálculo (§4) |
| `pdf.adicionais` | entrada, cento extra, desconto à vista, parcelas, limite de km | desconto à vista e parcelas entram no cálculo; entrada/cento só no cardápio; limite de km não é lido |
| `pdf.capa` | textos do "Sobre" + 3 promessas + rodapé | aparecem na capa |
| `pdf.cardapio` | listas customizadas de salgados/doces | nas duas variantes do PDF (§17) |

- Normalização da config na leitura: `sanitizarConfig` (`src/schemas/configSchema.ts:131`)
  valida campo a campo com Zod — qualquer valor inválido (ex.: `validade.horas: "abc"`) cai
  no default sem derrubar a tela. `obterConfig` aplica a sanitização e **regrava** o
  resultado no `localStorage` quando ele difere do bruto, então o storage converge para um
  estado válido (`src/services/config.ts:22-29`).
- Exportar: `exportarConfig` gera JSON indentado (`src/services/config.ts:39-41`).
- Importar: `importarConfig` sanitiza antes de gravar (`src/services/config.ts:43-47`), mas
  ainda faz `JSON.parse` **sem `try/catch`**; a exceção é capturada só na tela de
  Configurações (`src/pages/Settings/index.tsx` usa `sanitizarConfig` na leitura).
- Restaurar padrão: reescreve `CONFIG_DEFAULT` (`src/services/config.ts:35-37`;
  `src/contexts/ConfigProvider.tsx:77-80`).
- Sincronia entre abas pelo evento `storage` (`src/contexts/ConfigProvider.tsx:29-35`).

---

## 22. Campos opcionais e fallbacks

⚠️ **Divergente em relação ao que se esperaria de um orçamento**

Nada é obrigatório. A geração e o download do PDF funcionam sem nome, data ou local, e o
PDF substitui por textos fixos:

| Campo vazio | Fallback no PDF | Referência |
|---|---|---|
| `cliente.nome` | `'Cliente'` | `src/pdf/pages/PageCapa.tsx:246` |
| `evento.data` | `'A agendar'` (capa) / `'A definir'` (`formatarData`) | `src/pdf/pages/PageCapa.tsx:253`; `src/utils/datas.ts:11-14` |
| `evento.cidadeBairro` | `'Local a combinar'` | `src/pdf/pages/PageCapa.tsx:255` |

No Editor, os campos são livres: os schemas (`src/schemas/editorSchema.ts:27-36`) aceitam
nome e data vazios, então não há validação que bloqueie. Ver pendência 15.

---

## 23. Formatação de valores e datas

✅ **Implementada** (com funções mortas)

| Função | Regra | Usada em produção? |
|---|---|---|
| `formatBRL` | `Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'})` | Sim (Histórico, cardápio do PDF, cardápio de Configurações) |
| `pdfFormatBRL` | monta `cifrao`/`inteiro`/`centavos` a partir de `formatBRLCompact` para tipografia do PDF | Sim (todas as páginas do PDF) |
| `formatarData` (`pdfData`) | `YYYY-MM-DD` ou ISO → `"segunda-feira, 03 de novembro de 2026"`; vazio/inválido → `"A definir"` | Sim |
| `formatBRLCompact` | número sem "R$" | Sim (via `pdfFormatBRL`) |
| `formatCentavos` | string `"inteiro,centavos"` | **Não** (só teste) |
| `parseBRL` | texto → número | **Não** (só teste) |
| `roundParcela` | `round(total/parcelas × 100)/100` | Sim (§10) |
| `applyDescontoAvista` | `round(total × (1−desconto) × 100)/100` | Sim (§9) |
| `dataValidade` (`src/utils/validade.ts:1-5`) | `criadoEm + horas` via `setHours` | **Não** (código morto) |

- Dinheiro: `src/utils/money.ts:1-37`.
- Datas/PDF: `src/pdf/utils.ts:1-14` (a formatação por extenso agora é a mesma de
  `src/utils/datas.ts:11-21`).
- Observação: `formatarData` fixa meio-dia quando recebe data sem hora
  (`src/utils/datas.ts:13`), para evitar deslocamento de fuso.
- Um formato inline de moeda ainda existe em `src/pdf/pages/PageCapa.tsx:257,264`
  (`toLocaleString` direto).

---

## 24. Código morto e divergências consolidadas

### Código morto confirmado

| Item | Referência | Observação |
|---|---|---|
| `validarDeslocamento` | `src/utils/calculo.ts:108-123` | Só chamada por teste |
| `dataValidade` | `src/utils/validade.ts:1-5` | Só chamada por teste; bug de DST |
| `BATE_LIMITE_HORAS` | `src/services/precos.ts:18` | Nunca lido |
| `ADICIONAL_ENTRADA`, `ADICIONAL_SALGADO_EXTRA` | `src/services/precos.ts:13-14` | Só reexportados em `OPCIONAIS` como texto |
| `Plano.saboresPremium` | `src/services/planos.ts:42,71` | Nenhum código lê; o cardápio usa `SABORES_PREMIUM` de `src/services/cardapio.ts` |
| `parseBRL`, `formatCentavos` | `src/utils/money.ts:20-30` | Só testes |
| `precoPizzaParcelado` | `src/services/planos.ts:38,152` | Nunca lido: o plano 4 calcula com `precoPessoaParcelado` (`src/utils/calculo.ts:46`) |
| `precoPessoaAvista` / `precoPizzaAvista` de `planos.ts` | `src/services/planos.ts:61,104,128,151` | `precoPessoaAvista` é copiado para `precoPlano().avista` (`src/utils/calculo.ts:29`), mas esse campo nunca é consumido; só `precoPizzaAvista` é lido, como rótulo em `src/pdf/pages/PageUnidade.tsx:185` |
| `config.pdf.precos.*.avista` | `src/types/config.ts:44-50` | Ignorado no cálculo |
| `config.pdf.adicionais.limiteKmDeslocamento` | `src/types/config.ts:56` | Write-only |
| Bônus `'Deslocamento até 25 km'` | `src/services/planos.ts:91,115,138,161` | Nunca renderizado |

> **Não é código morto:** `Plano.destaquesPremium` (`src/services/planos.ts:43,72-88`) é
> **renderizado** no card do Premium no comparativo
> (`src/pdf/pages/PageComparativo.tsx:298`). Só `saboresPremium` está morto.

### Divergências entre telas, cálculo e PDF

| # | Divergência | Pendência |
|---|---|---|
| 1 | Multiplicadores infantis são constantes não confirmadas | 1 |
| 2 | Preço "à vista" configurável é ignorado | 2 |
| 3 | Desconto manual vale para os 4 planos e não aparece no PDF | 3 |
| 4 | Deslocamento é somado a todos os planos | 4 |
| 5 | Validade calculada de duas origens | 5 |
| 6 | PDF do plano 4 recalcula pizzas com pessoas brutas | 6 |
| 7 | "30% do valor no Pix" no PDF vs 15% no app | 7 |
| 8 | "26 sabores" vs 27 na lista vs "30" nos planos | 8 |
| 9 | Hora extra após 22h é só texto | 9 |
| 10 | Quitação 1 dia antes é só texto | 10 |
| 11 | Adicionais nunca somados | 11 |
| 12 | Bônus de 25 km nunca aplicado | 12 |
| 13 | Condição de pagamento da mensagem de WhatsApp divergente | 13 |
| 14 | Nenhuma tela mostra o total ao vivo | 14 |
| 15 | Nada é obrigatório no orçamento | 15 |
| 16 | Parcelamento perde centavos quando não divisível | — (bug de implementação) |
| 17 | Rótulos "15%" fixos em vez de derivados da config | — (consistência) |

Regras de negócio em aberto (todas dependem de decisão do cliente) estão detalhadas em
[`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md).
