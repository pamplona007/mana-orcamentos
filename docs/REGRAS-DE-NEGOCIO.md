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
21. [Persistência (Firestore + localStorage)](#21-persistência-firestore--localstorage)
22. [Campos obrigatórios para o download do PDF](#22-campos-obrigatórios-para-o-download-do-pdf)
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

- Estado inicial: `src/contexts/orcamentoReducer.ts:24-40` (`buildInitialState`).
- Tipos: `src/types/orcamento.ts:102-112` (`State` em `:112`).
- O padrão de convidados vem de `CONFIG_DEFAULT.editor.convidadosPadrao` = 25 adultos
  (`src/types/config.ts:144-148`).
- O `pagamento` não altera nenhum total: ele só muda o texto da condição e a mensagem
  de WhatsApp. Todos os 4 planos têm `totalAvista = total`; o app não calcula nem exibe
  valor parcelado — ele é informado pelo atendente (PAMP-330).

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

**Status:** ✅ **regra confirmada pelo cliente em 2026-12-01** (PAMP-274 — "Mantemos como
está"): 0–4 anos grátis e 5–9 anos meia são **contrato comercial**. Os multiplicadores seguem
como constantes literais (`src/utils/convidados.ts:4-5`) — não são configuráveis, por decisão
do cliente. A pendência 1 está resolvida.

---

## 3. Pizzas sugeridas

✅ **Implementada** (com uma segunda implementação divergente na UI, ver abaixo)

```
pizzasSugeridas = ceil(adultosEquivalentes × 0,6)
```

- `src/utils/convidados.ts:14-16` (`calcularPizzasSugeridas`), com o fator
  `PIZZAS_POR_CONVIDADO = 0,6` em `src/services/precos.ts:23`.
- O fator 0,6 significa **1 pizza a cada 1,67 pessoa**; o PDF deriva esse texto de `PIZZAS_POR_CONVIDADO` (§17.3).

**Exemplo:** 25 equivalentes → `ceil(25 × 0,6) = ceil(15) = 15` pizzas.

A função é usada em `calcularSubtotal` do plano por unidade (`src/utils/calculo.ts`).
Desde a PAMP-339 a página do plano 4 do PDF não mostra mais pizzas sugeridas nem total.

✅ **Fonte única desde o estágio 10 (PAMP-232):** o `GuestBreakdown` passou a chamar
`calcularPizzasSugeridas`, sem repetir `Math.ceil(total * 0.6)`.

---

## 4. Origem dos preços por plano

✅ **Implementada**

Há **duas** tabelas de preço no repositório:

1. `src/services/planos.ts:48-158` — tabela comercial fixa (`precoPessoaParcelado`
   e, no plano 4, `precoPizzaParcelado`), com os valores vindos das constantes de
   `src/services/precos.ts:9-14`.
2. `config.pdf.precos` — os 4 campos `parcelado` da tela "Preços dos planos"
   (`src/components/SettingsPrecos/index.tsx:20-64`, tipo em `src/types/config.ts:44-49`,
   padrão em `src/types/config.ts:168-173`).

O cálculo usa `config.pdf.precos` quando ele existe e cai na tabela de `planos.ts` quando
não existe:

```
precoPlano(planoId) = config.pdf.precos[planoId]  se config existir
                    = planos.ts[planoId]          caso contrário
```

- `src/utils/calculo.ts:18-27` (`precoPlano`), usado em `:29` (subtotal) e `:67`
  (`precoPessoaUsado`, só informativo).

✅ **Decisão do cliente (2026-12-04, PAMP-328) — implementada na PAMP-330:** o preço de
tabela **é o preço à vista**. Não há desconto em cima do total nem preço "de
cartão" calculado pelo app; o valor parcelado é informado pelo atendente. O campo
`config.pdf.adicionais.descontoAvista` saiu das Configurações. Os 4 campos `parcelado` são
a única fonte de preço da tela que entra no cálculo.

O nome da chave persistida `parcelado` é **legado** e foi mantido de propósito: renomear
apagaria a lista de preços salva de quem já customizou (o sanitizador cairia no default).
A renomeação, com migração, está registrada como pendência 17 em
[`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md).

No plano 4, `precoPlano` devolve `precoPessoaParcelado` (R$ 78,50) — e **não**
`precoPizzaParcelado` (`src/services/planos.ts:40,149`), que é declarado mas nunca lido.
Hoje os dois valores são iguais, então a conta fecha; se um dia divergirem, o cálculo
continua usando `precoPessoaParcelado`. O nome "Parcelado" também é legado: o valor é o
preço à vista.

---

## 5. Subtotal por plano

✅ **Implementada**

```
Planos 1, 2 e 3 (por pessoa):
    subtotal = adultosEquivalentes × precoAvista(plano)

Plano 4 (por unidade/pizza):
    subtotal = pizzasSugeridas × precoAvista(plano 4)
```

- `src/utils/calculo.ts:29-51` (`calcularSubtotal`); o desvio do plano 4 está em
  `:35-42`, os demais em `:45-50`.
- O valor de tabela é o **preço à vista** (§4); `precoPessoaParcelado` é o nome legado do
  campo. No plano 4, o preço unitário usado é `precoPessoaParcelado` do plano (via
  `precoPlano`, `src/utils/calculo.ts:34`) — não `precoPizzaParcelado` (ver §4).
- O campo `tipoUnidade` retornado (`'pessoas'` ou `'pizzas'`) é o que decide, em
  `calcularTotais`, qual número vai para `adultosEquivalentes` e qual vai para `pizzas`
  (`src/utils/calculo.ts:70-71`).

**Exemplos (25 adultos, preços padrão):**

| Plano | Conta | Subtotal |
|---|---|---|
| Premium | `25 × 117,60` | **R$ 2.940,00** |
| Rodízio Livre | `25 × 66,00` | **R$ 1.650,00** |
| Rodízio sem bebida | `25 × 58,80` | **R$ 1.470,00** |
| Pizzas por unidade | `15 × 78,50` | **R$ 1.177,50** |

---

## 6. Ordem das operações do total

✅ **Implementada**

A ordem é fixa e igual para todos os planos:

```
1. subtotal          = (§5)
2. base              = subtotal + deslocamento            (deslocamento só se ativo)
3. descontoAplicado  = (§8), calculado sobre a base
4. total             = max(0, base − descontoAplicado)
5. totalAvista       = total                               (§9)
```

- `src/utils/calculo.ts:53-79` (`calcularTotais`). Ordem visível em `:61-66`.
- O deslocamento entra **antes** do desconto (`:61-62`), então um desconto percentual
  também incide sobre o deslocamento.
- `descontoAplicado` e `total` saem arredondados a centavos por `arredondarCentavos`
  (`src/utils/money.ts:24-26`), pela representação decimal: meio centavo sobe, como o
  `formatBRL` exibe. O `subtotal` **não** é arredondado de propósito, e o desconto
  percentual ainda tem um resíduo de ponto flutuante — ver pendência 18.
- Os totais dos **4 planos** são calculados a cada mudança de estado:
  `src/contexts/OrcamentoProvider.tsx:44-49`.

---

## 7. Deslocamento

✅ **Implementada**

```
valorDeslocamento = ativo ? max(0, valor) : 0
base              = subtotal + valorDeslocamento
```

- `src/utils/calculo.ts:61-62`.
- Entra no total dos **4 planos**, e entra **antes** do desconto.
- O valor é digitado livremente no Editor (`src/components/EditorDeslocamento/index.tsx`, campo
  `min={0}`); o rótulo do toggle deriva de `config.editor.deslocamentoPadrao.valor` desde o
  estágio 10 (PAMP-232).

**Exemplo:** Premium (25 adultos) + deslocamento R$ 150,00 → base R$ 3.090,00.

**Escopo confirmado pelo cliente em 2026-12-01** (PAMP-276 — "mantemos"): o deslocamento é
um **valor único digitado pelo vendedor**, somado a **todos os planos** e só quando o toggle
está ativo. Não há cálculo por km, e o bônus "até 25 km" (§15) é só promessa comercial. A
pendência 4 está resolvida.

⚠️ **Atualização PAMP-339:** a página do plano 4 do PDF não imprime mais o deslocamento do Editor. No lugar, mostra a tabela de referência por região da Ilha (Fortaleza/Messejana e Eusébio/Caucaia), que não define a cobrança do deslocamento do orçamento da Ilha. Por isso o mesmo PDF do rodízio passa a trazer dois valores de deslocamento: o do Editor (página 3) e o da Ilha (página do plano 4). Decisão pendente com o Lucas (ver também o bloco de desconto em §8).

---

## 8. Desconto manual

✅ **Implementada**

```
se tipo == 'nenhum' ou valor <= 0:  descontoAplicado = 0
se tipo == 'percentual':
    pct               = min(100, max(0, valor))            // clampado a 0–100
    descontoAplicado  = round(base × (pct/100) × 100)/100  // 2 casas
se tipo == 'absoluto':
    descontoAplicado  = min(base, max(0, valor))           // limitado à base
```

- `src/utils/calculo.ts:81-88` (`calcularDesconto`), chamado em `:64`.
- A base é `subtotal + deslocamento` (§6). O total nunca fica negativo (`:65`).

**Exemplos (Premium, 25 adultos):**

| Desconto | Base | Desconto aplicado | Total |
|---|---|---|---|
| 5% com deslocamento R$ 150 | 3.090,00 | 154,50 | **2.935,50** |
| R$ 500 absoluto, sem deslocamento | 2.940,00 | 500,00 | **2.440,00** |
| R$ 9.999 absoluto, 1 adulto no Livre | 66,00 | 66,00 (limitado) | **0,00** |

✅ **Consistência aplicada no estágio 10 (PAMP-232):** a copy do Editor passou a dizer que
o desconto vale para cada plano, e o PDF imprime a linha "Desconto negociado" no comparativo
e na página do plano 4.

⚠️ **Atualização PAMP-339:** a página do plano 4 virou amostra da tabela de preços por item
(sem total) e deixou de imprimir o desconto negociado e o deslocamento do Editor (ver §7). O
desconto continua impresso no comparativo e no cálculo do app. Decisão pendente com o Lucas:
confirmar se a página do plano 4 pode omitir o desconto e o deslocamento.

✅ **Escopo confirmado pelo cliente em 2026-12-01** (PAMP-275 — "Mantemos como está"): o
desconto manual vale para **todos os 4 planos** e é impresso em cada um deles. A pendência 3
está resolvida.

---

## 9. Total à vista (Pix)

✅ **Implementada — simplificada na PAMP-330**

```
totalAvista = total
```

- `src/utils/calculo.ts:66` (rodízio) e `src/utils/calculoIlha.ts:97` (Ilha).
- **Decisão do cliente (2026-12-04, PAMP-328):** o valor calculado **já é** o valor à
  vista — não se aplica nenhum desconto em cima dele. O desconto à vista deixou de existir:
  o campo `config.pdf.adicionais.descontoAvista`, o `applyDescontoAvista` e a constante
  `DESCONTO_AVISTA` saíram do código na PAMP-330.
- A fonte do preço por pessoa/pizza é `config.pdf.precos[plano].parcelado` (nome legado;
  o valor é à vista, §4). A página do plano 4 não imprime mais preço por pizza (PAMP-339);
  a tabela usa os preços unitários da Ilha (`config.pdf.ilha.itens`).

**Exemplos (25 adultos, preços padrão):** 2.940,00 → **2.940,00**; 1.650,00 →
**1.650,00**; 1.177,50 → **1.177,50**.

**Exibição:** o PDF e o app continuam imprimindo "À vista no Pix: R$ X", com X igual ao
total. A frase não cita percentual desde a PAMP-305 — e desde a PAMP-330 também não há
desconto aplicado por trás do número.

---

## 10. Parcelamento

✅ **Removido do app na PAMP-330 — decisão do cliente em 2026-12-04 (PAMP-328)**

O app **não calcula** parcela nem valor parcelado, e nenhum PDF, tela ou mensagem exibe
"Nx de R$ Y". O valor parcelado é informado pelo atendente na negociação.

- `config.pdf.adicionais.parcelas` (padrão **10**, `src/types/config.ts:54`; constante
  `PARCELAS` em `src/services/precos.ts:20`) continua existindo **apenas** para o texto da
  condição de pagamento: `condicaoPagamento` (`src/utils/whatsapp.ts:9-14`) monta
  "parcelado em 10x no cartão". Essa frase não exibe valor por si só: na Ilha e no
  reenvio pelo Histórico, ela sai seguida do total à vista (ver §19).
- `distribuirParcelas`, `roundParcela`, `totalParcelado`, `parcela10x` e `ultimaParcela`
  saíram do código (PAMP-329/PAMP-330).

---

## 11. Tabela dos 4 planos

✅ **Implementada** — os dados comerciais vivem em `src/services/planos.ts:48-158` (valores
comuns em `src/services/precos.ts`)

| # | Plano (`PlanoId`) | Preço de tabela (à vista) | Unidade | Duração | O que inclui (resumo) |
|---|---|---|---|---|---|
| 1 | **Premium** (`premium`) | R$ 117,60 / pessoa | pessoa | 3h | Garçom para pizzas e bebidas; refrigerante, suco e água; serviço livre 3h; 1 pizzaiolo dedicado; 1 garçom a cada 40 convidados; descartáveis; sabores tradicionais, especiais, doces e salgados. Badge **RECOMENDADO**; 8 sabores premium com búfala; 4 "destaques Premium". |
| 2 | **Rodízio Livre** (`livre-bebida`) | R$ 66,00 / pessoa | pessoa | 3h | Garçom para pizzas e bebidas; bebidas liberadas; 3h de serviço; 1 pizzaiolo; 1 garçom a cada 40; descartáveis; sabores (27 canônicos, contagem derivada no PDF). |
| 3 | **Rodízio sem bebida** (`livre-sem-bebida`) | R$ 58,80 / pessoa | pessoa | 3h | Garçom só para pizzas; 3h de serviço; 1 pizzaiolo; 1 garçom a cada 40; descartáveis; sabores (27 canônicos, contagem derivada no PDF). Bebidas por conta do cliente. |
| 4 | **Pizzas por unidade** (`unidade`) | R$ 78,50 / pizza | pizza | 3h | Mesa fixa de self service; luvas e guardanapos; sabores (27 canônicos). Estimativa de 0,6 pizza por adulto equivalente. |

Os valores da tabela **são** os preços à vista (PAMP-330); o nome persistido `parcelado` é
legado (§4).

O bônus de deslocamento até 25 km é **global** (não é campo do plano) e é impresso no
comparativo a partir de `config.pdf.adicionais.limiteKmDeslocamento` (§15).

**Exemplo — os 4 planos para 25 adultos, sem deslocamento nem desconto:**

| Plano | Total — que é o valor à vista |
|---|---|
| Premium | R$ 2.940,00 |
| Rodízio Livre | R$ 1.650,00 |
| Rodízio sem bebida | R$ 1.470,00 |
| Por unidade (15 pizzas) | R$ 1.177,50 |

O total e o valor à vista são o mesmo número (PAMP-330); o app não calcula parcela.

**Onde os 4 planos aparecem:**
- Cálculo: `src/contexts/OrcamentoProvider.tsx:44-49`.
- Comparativo no PDF: apenas os planos 1, 2 e 3 (`src/pdf/pages/PageComparativo.tsx:16`).
- Página própria do plano 4: `src/pdf/pages/PageUnidade.tsx`.
- **No app (telas), nenhum plano é exibido com total** — ver pendência 14.

✅ **Resolvido no estágio 10 (PAMP-232):** `PLANO_TOTAL_KEY` vive em `src/pdf/utils.ts` e
mapeia `unidade → 'unidade'`, seguro para incluir o plano 4 no comparativo.

---

## 12. Validade do orçamento

✅ **Fonte única desde a PAMP-267**

Regra de negócio: o orçamento é válido por `config.validade.horas` (padrão **48h**,
`src/types/config.ts`), contadas a partir da **data do orçamento** (`criadoEm`).

```
validade = dataValidade(criadoEm, config.validade.horas)
```

- `src/utils/validade.ts` (`dataValidade`), usada pelo Histórico (`HistoryItem`) e pelo
  Preview/PDF (`src/hooks/useRodizioAcoes.ts`, `src/hooks/useIlhaAcoes.ts`).
- A data do orçamento é editável no Editor (campo "Data do orçamento"), permite renovar o
  prazo; salvar de novo persiste a mesma data.
- A aritmética soma em tempo absoluto desde o PAMP-262 (não perde 1h em transições de DST).
- O status "Rascunho" (janela de 5 min) foi removido; o Histórico mostra só
  **Válido/Expirado**.

---

## 13. Quitação 1 dia antes do evento 📄

📄 **Apenas textual no PDF**

O PDF imprime: *"A quitação do serviço deverá ser realizada 1 dia antes da data do
evento."*

- `src/pdf/pages/PageCondicoes.tsx:60` (página única, compartilhada pelas variantes colorida e P&B).

Não há nenhuma validação de data, cobrança, lembrete ou campo que implemente essa regra.
O app aceita qualquer data (inclusive passada) e não bloqueia a geração.

✅ **Mantido informativo por decisão do cliente em 2026-12-01** (PAMP-279 — "Vamos manter do
jeito que está, somente informativo."). Se a regra virar cobrança, lembrete ou bloqueio, é
outra epic.

---

## 14. Hora extra após 22h 📄

📄 **Apenas textual no PDF** (e há código morto relacionado)

O PDF imprime: *"A finalização do evento acontece até 22h. Após esse horário, o valor
poderá sofrer alteração."*

- `src/pdf/pages/PageCondicoes.tsx:68`.

- `BATE_LIMITE_HORAS = 22` existe em `src/services/precos.ts:22` e **não é lido por ninguém**.
- O app **não tem campo de horário do evento** — só a data (`src/components/EditorEvento/index.tsx`).
- Não existe cálculo de hora extra nem adicional por horário.

✅ **Mantido informativo por decisão do cliente em 2026-12-01** (PAMP-278 — "Mantemos somente
informativo, alteramos noutra epic quando a dúvida for tirada com o cliente"). O
`BATE_LIMITE_HORAS` continua sem consumidor.

---

## 15. Bônus de deslocamento até 25 km 📄

📄 **Promessa impressa, sem cálculo por km**

O bônus `'Deslocamento até 25 km'` **não é campo do plano** — o antigo `Plano.bonus` foi
removido na PAMP-298. Ele é **global** e derivado de
`config.pdf.adicionais.limiteKmDeslocamento` (padrão 25), impresso no comparativo desde o
estágio 10 (PAMP-232), então a configuração deixou de ser write-only.

- `validarDeslocamento` (código morto) foi removido.
- O valor do deslocamento continua digitado manualmente e cobrado de todos os planos (§7),
  sem cálculo por km.

✅ **Opção 1 confirmada pelo cliente em 2026-12-01** (PAMP-281): o bônus é **só promessa
comercial** — não isenta, não cobra, não é calculado por km. A pendência 12 está resolvida. A
limpeza dos literais "25 km" duplicados em `src/services/planos.ts` foi feita na **PAMP-298**
(PR #33): o número passa a vir só de `config.pdf.adicionais.limiteKmDeslocamento`.

---

## 16. Adicionais: entrada e cento extra 📄

📄 **Apenas textual no PDF**

Dois adicionais opcionais existem no cardápio:

| Adicional | Valor padrão | Chave de config | O que é |
|---|---|---|---|
| Entrada | **R$ 350,00** | `pdf.adicionais.entrada` | 2 centos de salgados + 2 kg de batata |
| Cento extra | **R$ 75,00** | `pdf.adicionais.salgadoExtra` | cada cento de salgados adicional |

- Padrões em `src/types/config.ts:51-56` e `:174-179`; constantes em
  `src/services/precos.ts:16-17`.
- Impressos no cardápio: `src/pdf/pages/PageCardapio.tsx:82-90`.
- **Não existe toggle** no Editor para incluí-los (o Editor só tem deslocamento e desconto).
- **Nunca são somados a nenhum total**: `calcularTotais` (`src/utils/calculo.ts`)
  não os menciona. Até a PAMP-339, a página do plano 4 do PDF dizia "Adicionais opcionais não estão incluídos neste
  total"; a PAMP-339 removeu esse rodapé junto com o total da página.

✅ **Decisão do cliente em 2026-12-01** (PAMP-280 — "Vamos manter como catálogo informativo"):
os adicionais continuam **fora de qualquer total** — o cliente escolhe à parte e o app não os
soma. A pendência 11 está resolvida. Resíduo: desde a PAMP-339 o aviso "não estão incluídos neste total" não aparece em nenhuma
página do PDF. Se a copy voltar, ela entra junto com a decisão de somá-los, numa epic futura.

---

## 17. Cardápio, sabores e maturação da massa

⚠️ **Divergente — números que não fecham entre telas/PDF** (as fontes, porém, foram unificadas no estágio 5)

### 17.1 Sabores

A lista canônica é `src/services/cardapio.ts:8-37` (`SABORES`), com as listas derivadas
`SABORES_SALGADOS` (21), `SABORES_DOCES` (6) e `SABORES_PREMIUM` (8) em `:52-54`. O PDF e
`src/services/planos.ts` importam dessa origem única.

| Fonte | Salgados | Doces | Total | Referência |
|---|---|---|---|---|
| Lista canônica | 21 | 6 | **27** | `src/services/cardapio.ts` |
| Título do cardápio | — | — | derivado (`contarSabores`) | `src/pdf/pages/PageCardapio.tsx` |
| Página do plano 4 | — | — | não exibida (PAMP-339) | `src/pdf/pages/PageUnidade.tsx` |
| `planos.ts` (inclusos) | — | — | placeholder substituído pela contagem real no PDF (`renderizarSabores`) | `src/services/planos.ts` |
| Tela de Configurações (placeholders) | derivado | derivado | derivado | `src/components/SettingsCardapio` (`SABORES_SALGADOS.length` / `SABORES_DOCES.length`) |

✅ Desde o estágio 10 (PAMP-232) o PDF não usa mais literais "26"/"30": a contagem vem de
`contarSabores(config)` em `src/pdf/utils.ts` (respeita o cardápio customizado).

✅ **Decisão do cliente em 2026-12-01** (PAMP-277 — "Faça a contagem ser dinâmica, a partir do
número de sabores cadastrados"): a contagem exibida é **sempre** a do cardápio configurado,
sem nenhum número escrito à mão. Implementado na **PAMP-297** (PR #32): os literais
"30 sabores" nos planos e os placeholders "21/6" das Configurações saíram do código, e o
remendo por regex foi substituído por `renderizarSabores(texto, config)`
(`src/pdf/utils.ts`).

Além disso:
- O cardápio respeita `config.pdf.cardapio.salgadosCustomizados` /
  `docesCustomizados` (`src/pdf/pages/PageCardapio.tsx:19-22`) nas duas variantes — a
  configuração passou a valer também no P&B no estágio 5.
- A lista de sabores premium é única em `src/services/cardapio.ts` e essa mesma lista
  alimenta `Plano.saboresPremium` (`src/services/planos.ts:71`), embora o campo
  `Plano.saboresPremium` ainda não seja lido por nenhuma tela (o cardápio usa
  `SABORES_PREMIUM` diretamente).

### 17.2 Maturação da massa

✅ **Alinhada em 12 horas** e confirmada pelo Lucas na PAMP-267: `src/services/planos.ts`
(descrição e destaque do Premium), `PageCardapio` e a capa padrão (`src/types/config.ts`)
dizem 12h/12 horas. Nenhum material remanescente fala em 48h.

### 17.3 Estimativa de pizza no plano 4

⚠️ **Substituído na PAMP-339:** a página do plano 4 não estima mais pizzas nem total. Ela é
uma amostra da tabela de preços por item (mesma da Ilha) e pede orçamento próprio para o plano 4.
Os helpers `resumoUnidade`, `textoCalculoUnidade` e `pessoasPorPizzaTexto` foram removidos de
`src/pdf/utils.ts`. A estimativa de pizzas do app (`calcularSubtotal`) continua valendo no
Editor e no cálculo.

**Exemplo** (cálculo do Editor, não impresso no PDF do plano 4): 20 adultos + 10 crianças de
5–9 → 30 convidados, 25 equivalentes, **15 pizzas**.

---

## 18. Condição de pagamento no PDF 📄

✅ **Resolvido na PAMP-267**

São duas condições independentes, explicitadas separadamente por `textoCondicaoReserva`
(`src/pdf/utils.ts:81-84`): **sinal de 30% no Pix para reservar a data** e **à vista no Pix**.
Desde a PAMP-330 o valor à vista é o próprio total, sem desconto em cima; o texto continua
sem citar percentual (PAMP-305).

---

## 19. Mensagem de WhatsApp

✅ **Unificada no estágio 10 (PAMP-232)**

A mensagem é montada por `mensagemWhatsApp` a partir de `config.whatsapp.template`, com as
variáveis `{nome}`, `{empresa}`, `{deData}`, `{emCidade}`, `{condicao}`, `{validadeHoras}`.
Preview, Histórico e a prévia das Configurações usam `condicaoPagamento(pagamento,
config.pdf.adicionais.parcelas)` (`src/utils/whatsapp.ts:9-14`), então o número de parcelas
do texto vem da config em todas as telas. A condição **não** exibe valor parcelado.

Quando a mensagem leva o total, o rótulo diz que é à vista. `condicaoComTotalAvista`
(`src/utils/whatsapp.ts:21-23`) monta `{condicao} · total à vista a partir de R$ X`. É o
único ponto que junta valor à condição, e é usado pelo Preview da Ilha e pelo reenvio do
Histórico. O valor parcelado é informado pelo atendente, então o total nunca pode ser lido
como o parcelado.

| Tela | Condição `{condicao}` | Inclui total? |
|---|---|---|
| Preview do rodízio | derivada da config | Não |
| Preview da Ilha | derivada da config **+ "· total à vista a partir de R$ X"** | Sim (total à vista) |
| Histórico (rodízio e Ilha) | derivada da config **+ "· total à vista a partir de R$ X"** | Sim (total à vista) |
| Configurações (preview do template) | derivada da config | Não |

Ver pendência 13 (opção 1 aplicada).

---

## 20. Status do orçamento no histórico

✅ **Implementada (PAMP-267)**

`statusDoOrcamento` (`src/utils/orcamento.ts`, consumida por
`src/components/HistoryItem/index.tsx`) decide:

```
se validadeISO < agora  → "Expirado"  (expired)
senão                   → "Válido"    (ok)
```

- `validadeISO` = `criadoEm + config.validade.horas` (§12).
- Não existe mais "Rascunho": a janela de 5 minutos foi removida. Um orçamento recém-criado
  já aparece como Válido.

---

## 21. Persistência (Firestore + localStorage)

✅ **Implementada (PAMP-292).** Os orçamentos do usuário autenticado vivem no **Firestore**, em `users/{uid}/orcamentos/{id}`, e chegam às telas por **React Query**. O `localStorage` guarda apenas a **configuração** e o **tema** — além do **legado** de orçamentos, importado uma vez por navegador.

| Chave | Conteúdo | Referência |
|---|---|---|
| `mana-config:v1` | config completa (`Config`) | `src/services/config.ts:4` (leitura `:22-29`; escrita `:31`) |
| `mana:theme` | `'dark'` ou `'light'` | `src/hooks/useTheme.ts:5` |
| `mana-orcamentos:v1` | **Legado** — array de orçamentos locais, lido apenas pela migração | `src/services/orcamentos.ts:20` |
| `mana-orcamentos:migrado` | `uid` que já reivindicou o legado neste navegador (evita reimportar entre contas) | `src/services/firestoreOrcamentos.ts:32` |

Os orçamentos são acessados por `src/hooks/useOrcamentos.ts`: `useOrcamentos` (query `['orcamentos', uid]`, só habilitada com usuário) e as mutations `useSalvarOrcamento`, `useRemoverOrcamento` e `useDuplicarOrcamento`, que invalidam a lista após cada escrita. O serviço Firestore fica em `src/services/firestoreOrcamentos.ts` e escopa toda operação pelo `uid`; as regras (`users/{uid}/**`) confirmam o isolamento no servidor.

### Migração do legado

No login, `src/App.tsx:43` chama `migrarLocais(uid)`: se `mana-orcamentos:migrado` ainda não existe, os orçamentos de `mana-orcamentos:v1` são gravados no Firestore reutilizando o próprio `id` (upsert idempotente) e a chave de migração é marcada. Reexecutar a migração não duplica documentos e não leva o legado de uma conta para outra no mesmo computador.

### O que é congelado no histórico

Ao salvar pela barra da página única (`handleSalvar` em `src/hooks/useRodizioAcoes.ts` / `src/hooks/useIlhaAcoes.ts`), o app grava no Firestore um **snapshot** do orçamento **mais** os totais calculados naquele momento. `OrcamentoSalvo` é uma **união discriminada** por `tipo` — o payload e os totais variam conforme a modalidade, não é `Orcamento & { totais }`:

```ts
OrcamentoSalvoRodizio = OrcamentoRodizio & { totais: TotaisPorPlano }
OrcamentoSalvoIlha    = OrcamentoIlha    & { totais: TotaisIlha }
type OrcamentoSalvo = OrcamentoSalvoRodizio | OrcamentoSalvoIlha
// src/services/orcamentos.ts:10-18
```

- `useSalvarOrcamento` insere ou atualiza por `id` (`setDoc` em `users/{uid}/orcamentos/{id}`).
- Os `totais` ficam **congelados**: mudar preços nas Configurações depois não altera os
  totais já salvos. É isso que o Histórico exibe (`HistoryItem`) e o que a mensagem
  do Histórico usa (`src/pages/History/index.tsx`).
- **Porém**, ao clicar em "Abrir" (`handleAbrir`, `src/pages/History/index.tsx:69`), o app
  recarrega os **dados** no provider correspondente (`OrcamentoProvider`/`IlhaProvider`) e
  abre o editor com o preview inline (`?preview=1`), que **recalcula** os totais com a config
  atual. Ou seja: o orçamento salvo mostra um valor no Histórico e pode mostrar outro no
  preview/PDF depois de uma mudança de preço.
- `useOrcamentos` ordena por `criadoEm` descendente (`ordenarPorCriadoEm` em
  `src/services/firestoreOrcamentos.ts`).
- `useDuplicarOrcamento` cria novo `id`, novo `criadoEm` e sufixo `" (cópia)"` no nome
  (`src/services/firestoreOrcamentos.ts`).
- `useRemoverOrcamento` apaga o documento (`deleteDoc`) — id inexistente não escreve.
- Leitura tolerante: `normalizarOrcamentoSalvo` (`src/services/orcamentos.ts`) valida os
  documentos do Firestore e do legado; documentos antigos sem `tipo` são lidos como
  `'rodizio'` e o payload da Ilha é completado com zero.

### O que é configurável

Tudo em `Config` (`src/types/config.ts:79-85`), editável nas seções `Settings*` de
`src/pages/Settings/index.tsx`:

| Bloco | Campos | Efeito real |
|---|---|---|
| `empresa` | 10 campos | nome/WhatsApp aparecem no PDF, na tela e na mensagem; os demais são decorativos |
| `validade.horas` | inteiro ≥ 1 | usado no PDF (agora + horas) e no status do Histórico |
| `editor` | convidados padrão, pagamento padrão, deslocamento padrão | preenche o Editor ao abrir/resetar |
| `whatsapp.template` | texto | base da mensagem de WhatsApp |
| `pdf.precos` | 4 planos × `parcelado` (nome legado; o valor é à vista) | entra no cálculo (§4); o total já é o valor à vista (§9) |
| `pdf.adicionais` | entrada, cento extra, parcelas, limite de km | `parcelas` só alimenta o texto da condição de pagamento; entrada/cento só no cardápio; limite de km alimenta o bônus impresso no comparativo |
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

## 22. Campos obrigatórios para o download do PDF

✅ **Implementada (PAMP-282 #15)** — obrigatório apenas para baixar o PDF

Para **gerar/baixar o PDF** (os dois botões da barra da página única: "Baixar PDF" e "PDF preto e
branco") estes três campos precisam estar preenchidos:

| Campo | Regra | Regra pura |
|---|---|---|
| `cliente.nome` | texto não vazio (após `trim`) | `orcamentoParaDownloadSchema` |
| `evento.data` | data ISO `YYYY-MM-DD` | `orcamentoParaDownloadSchema` |
| `evento.cidadeBairro` | texto não vazio (após `trim`) | `orcamentoParaDownloadSchema` |

- Schema (fonte da verdade): `orcamentoParaDownloadSchema` em
  `src/schemas/editorSchema.ts`.
- Predicado puro: `verificarDownload` em `src/utils/orcamento.ts` — devolve
  `completo`, a lista de campos `faltando` e a `mensagem` para a tela.
- Consumo: `src/hooks/useRodizioAcoes.ts` / `src/hooks/useIlhaAcoes.ts` passam o resultado ao
  `OrcamentoToolbar` e ao `PreviewActions`, que desabilitam os dois botões de PDF e mostram o
  aviso acessível enquanto faltar algum campo.

**Continuam opcionais:** `cliente.whatsapp`, `evento.observacoes` e todo o resto. Editar o
orçamento, abrir o preview, **Salvar** no histórico e **Enviar no WhatsApp** seguem
disponíveis com campos vazios. O formulário do Editor continua aceitando campo vazio — a
obrigatoriedade vale só para o download.

Os fallbacks do PDF (`'Cliente'`, `'A agendar'`, `'Local a combinar'`) permanecem como
código defensivo, mas ficaram inalcançáveis pelo fluxo normal:

| Campo vazio | Fallback no PDF | Referência |
|---|---|---|
| `cliente.nome` | `'Cliente'` | `src/pdf/pages/PageCapa.tsx:19` |
| `evento.data` | `'A agendar'` (capa) / `'A definir'` (`formatarData`) | `src/pdf/pages/PageCapa.tsx:26`; `src/utils/datas.ts:11-14` |
| `evento.cidadeBairro` | `'Local a combinar'` | `src/pdf/pages/PageCapa.tsx:28` |

---

## 23. Formatação de valores e datas

✅ **Implementada** (com funções mortas)

| Função | Regra | Usada em produção? |
|---|---|---|
| `formatBRL` | `Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'})` | Sim (Histórico, cardápio do PDF, cardápio de Configurações) |
| `pdfFormatBRL` | monta `cifrao`/`inteiro`/`centavos` a partir de `formatBRLCompact` para tipografia do PDF | Sim (todas as páginas do PDF) |
| `formatarData` (`pdfData`) | `YYYY-MM-DD` ou ISO → `"segunda-feira, 03 de novembro de 2026"`; vazio/inválido → `"A definir"` | Sim |
| `formatBRLCompact` | número sem "R$" | Sim (via `pdfFormatBRL`) |
| `arredondarCentavos` | arredonda a centavos pela representação decimal, meio centavo para cima | Sim (`calcularTotais`: desconto e total do rodízio) |
| `formatCentavos` | string `"inteiro,centavos"` | **Não** (só teste) |
| `parseBRL` | texto → número | **Não** (só teste) |
| `dataValidade` (`src/utils/validade.ts`) | `criadoEm + horas` em tempo absoluto | **Não** (só teste) |

- Dinheiro: `src/utils/money.ts:1-52`.
- Datas/PDF: `src/pdf/utils.ts:8` (`pdfData`, que reexporta a mesma formatação por extenso de
  `src/utils/datas.ts:11-21`) e `src/pdf/utils.ts:51-54` (`pdfFormatBRL`).
- Observação: `formatarData` fixa meio-dia quando recebe data sem hora
  (`src/utils/datas.ts:13`), para evitar deslocamento de fuso.
- Formatação de moeda: a Capa passou a usar `formatBRL` de `src/utils/money.ts` (antes refazia `toLocaleString` inline).

---

## 24. Código morto e divergências consolidadas

### Código morto confirmado

| Item | Referência | Observação |
|---|---|---|
| ~~`validarDeslocamento`~~ | removida no PAMP-232 | — |
| `dataValidade` | `src/utils/validade.ts` | Usada pelo Histórico e pelo Preview/PDF (fonte única da validade) |
| `BATE_LIMITE_HORAS` | `src/services/precos.ts:22` | Nunca lido — mantido como **informativo** (PAMP-278) |
| `ADICIONAL_ENTRADA`, `ADICIONAL_SALGADO_EXTRA` | `src/services/precos.ts:16-17` | Só reexportados em `OPCIONAIS` como texto |
| `Plano.saboresPremium` | `src/services/planos.ts:43,71` | Nenhum código lê; o cardápio usa `SABORES_PREMIUM` de `src/services/cardapio.ts` |
| `parseBRL`, `formatCentavos` | `src/utils/money.ts:28-52` | Só testes |
| `precoPizzaParcelado` | `src/services/planos.ts:40,149` | Nunca lido: o plano 4 calcula com `precoPessoaParcelado` (`src/utils/calculo.ts:34`) |
| `config.pdf.adicionais.limiteKmDeslocamento` | `src/types/config.ts` | Usado no bônus impresso no comparativo (`textoBonusDeslocamento`) |
| Bônus `'Deslocamento até 25 km'` | `src/services/planos.ts` | Campo `Plano.bonus` **removido** na PAMP-298 (não tinha consumidor); o bônus impresso no PDF vem de `config.pdf.adicionais.limiteKmDeslocamento` |
| `Plano.descricao` | `src/services/planos.ts:30` | Nenhum fluxo lê; o literal de sabores do texto do plano 4 foi removido na PAMP-297 |

> **Não é código morto:** `Plano.destaquesPremium` (`src/services/planos.ts:44,72-88`) é
> **renderizado** no card do Premium no comparativo
> (`src/pdf/pages/PageComparativo.tsx:63`). Só `saboresPremium` está morto.

### Divergências entre telas, cálculo e PDF

| # | Divergência | Pendência |
|---|---|---|
| 1 | ~~Multiplicadores infantis são constantes não confirmadas~~ — resolvido (PAMP-274: regra confirmada) | — |
| 2 | ~~Preço "à vista" configurável é ignorado~~ — resolvido (campos removidos) | — |
| 3 | ~~Desconto manual vale para os 4 planos~~ — resolvido (PAMP-275: escopo confirmado) | — |
| 4 | ~~Deslocamento é somado a todos os planos~~ — resolvido (PAMP-276: confirmado) | — |
| 5 | ~~Validade calculada de duas origens~~ — resolvido (`criadoEm + horas`) | — |
| 6 | ~~PDF do plano 4 recalcula pizzas com pessoas brutas~~ — resolvido | — |
| 7 | ~~"30% do valor no Pix" vs 15%~~ — resolvido: sinal de reserva separado do desconto à vista; o desconto à vista saiu do app na PAMP-330 | — |
| 8 | ~~"26 sabores" vs 27 vs "30"~~ — resolvido: contagem derivada | — |
| 9 | Hora extra após 22h é só texto — mantida informativa (PAMP-278) | — |
| 10 | Quitação 1 dia antes é só texto — mantida informativa (PAMP-279) | — |
| 11 | ~~Adicionais nunca somados~~ — resolvido (PAMP-280: catálogo informativo) | — |
| 12 | ~~Bônus de 25 km nunca aplicado~~ — resolvido (PAMP-281: só promessa comercial) | — |
| 13 | ~~Condição de pagamento da mensagem de WhatsApp divergente~~ — resolvido (`condicaoPagamento`) | — |
| 14 | ~~Nenhuma tela mostra o total ao vivo~~ — promessa removida; totais no Preview/PDF | — |
| 15 | ~~Nada é obrigatório no orçamento~~ — resolvido: nome/data/local obrigatórios para o download do PDF (PAMP-282) | — |
| 16 | ~~Parcelamento perde centavos~~ — resolvido: o parcelamento saiu do app na PAMP-330 | — |
| 17 | ~~Rótulos "15%" fixos~~ — resolvido: não há mais desconto à vista (PAMP-330) | — |

**Nenhuma regra de cálculo ou de preço está em aberto.** Há uma pendência de produto aberta,
de texto e não de regra: a #16, a grafia do badge do Premium ("evendos" × "eventos"),
registrada em [`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md#16-grafia-do-badge-do-premium-evendos--eventos--bloqueante).
Há também uma pendência **técnica** (não comercial): renomear a chave persistida
`config.pdf.precos[plano].parcelado` para `avista`, com migração — registrada como #17 em
[`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md).
As demais foram decididas pelo cliente em 2026-12-01 (PAMP-274 a PAMP-283) e em 2026-12-04
(PAMP-328); o histórico das decisões está no mesmo arquivo.


---

## 25. Ilha de pizzas (segundo tipo de orçamento)

✅ **Implementada** — decisão registrada em PAMP-294 (v2) e implementada na PAMP-295.

O tipo **Ilha de pizzas** é um orçamento **por item**, vendido como itens avulsos + pacotes
extras de preço fechado. O rodízio em casa continua com as regras das seções 1–24; **nenhuma
delas muda** por causa do novo tipo.

### 25.1 Itens e preços (configuráveis em Configurações → Ilha de pizzas)

Origem única: `PRECOS_ILHA` (`src/services/precos.ts`) → `CONFIG_DEFAULT.pdf.ilha` →
`config.pdf.ilha`. O valor de fábrica é o abaixo; o cliente edita na tela.

| Item (`IlhaItemId`) | Preço | Cobrança |
|---|---|---|
| `pizza` | R$ 35,00 | por unidade |
| `bebidaLivre` | R$ 300,00 até 20 convidados · R$ 8,00 por convidado a mais | valor fixo + excedente por convidado |
| `entrada` | R$ 350,00 | por kit (2 centos de salgados + 4 kg de batata) |
| `barraca50` / `barraca80` / `barraca120` | R$ 650,00 / R$ 900,00 / R$ 1.200,00 | por barraca (até 50/80/120 pessoas) |
| `refrigerante` / `suco` | R$ 17,00 / R$ 20,00 | por garrafa/jarra de 2 L |
| `pizzaiolo` / `ajudante` / `garçom` | R$ 150,00 / R$ 100,00 / R$ 150,00 | por profissional |

### 25.2 Pacotes extras (preço fechado, com imagem)

| Pacote (`IlhaPacoteId`) | Preço | Composição |
|---|---|---|
| `lanchinhos` — Lanchinhos Maná | R$ 900,00 | 30 porções de 6 salgados fritos, 30 batatas com cheddar/bacon, 30 mini hot-dog, 40 pipocas, 40 churros, 1 profissional |
| `acaiEssencial` — Açaí Rodízio Essencial | R$ 600,00 | 5 L de açaí, 5 mix, 1 fruta, 2 coberturas (serve 40–50) |
| `acaiPremium` — Açaí Rodízio Premium | R$ 800,00 | 10 L de açaí, 6 mix, 2 frutas, 3 coberturas (serve 60–80) |

O **garçom não é um segundo preço dos Lanchinhos**: os R$ 1.050 do PDF antigo são R$ 900 do
pacote + R$ 150 do item "Garçom". O pacote tem **um preço só**; o garçom, se houver, é marcado
na tabela de itens.

**Imagens configuráveis (escolha do cliente, não valor comercial).** Em **Configurações →
Imagens dos pacotes**, o cliente envia uma imagem por pacote para o **Firebase Storage**
(`users/{uid}/pacotes/{pacoteId}`, JPG/PNG/WebP até 5 MB) e pode resetar para a arte padrão.
A referência (URL) fica em `config.pdf.ilha.imagens`, no mesmo `localStorage` da configuração
comercial; **sem imagem configurada — ou se a URL falhar — o editor e o PDF usam a arte
padrão** empacotada em `src/pdf/assets/pacotes/`. No PDF, a URL é baixada e convertida em
data URL antes da renderização; se o download não devolver uma imagem, a chave é descartada e
a arte padrão assume. O preço do pacote continua sendo renderizado pelo app a partir de
`config.pdf.ilha.pacotes`, nunca do valor impresso na arte.

**Bônus comercial:** contratando **Maná Rodízio + Maná Açaí Rodízio juntos**, o cliente ganha
**3 L de creme de Ninho**. O bônus é uma informação comercial (não altera o total) e é
impresso na página de pacotes do PDF da Ilha.

**Catálogo no PDF.** A página de pacotes é um **catálogo com os três pacotes**, não só os
contratados: os contratados aparecem com quantidade × valor, total e selo **Contratado**; os
demais aparecem com o preço unitário e a composição como oferta, **sem entrar no total**. A
página "Catálogo de itens" lista ainda todos os itens, faixas e deslocamento disponíveis, para
o cliente escolher tudo a partir de um único PDF.

### 25.3 Cálculo (`src/utils/calculoIlha.ts`)

1. `subtotal = Σ (quantidade × valor unitário)` dos itens **+** dos pacotes contratados. As
   linhas ficam separadas em `totais.itens` e `totais.pacotes`; o `subtotal` soma as duas
   listas. A **tabela de itens do PDF** imprime itens e pacotes contratados como linhas
   normais (`Item | Qtd. | Valor indiv. | Total`) e o subtotal fecha com as duas listas.
2. **Bebida livre:** `total = R$ 300 + max(0, quantidade − 20) × R$ 8` — a quantidade é o
   número de convidados. Até 20 convidados o valor é fixo em R$ 300; cada convidado acima de
   20 soma R$ 8. Exemplos: 20 → R$ 300; 21 → R$ 308; 30 → R$ 380; 50 → R$ 540. O valor fixo, o
   limite de convidados e o valor por convidado a mais são configuráveis. A linha da bebida
   livre na tabela de itens do PDF imprime a conta (`Até 20 convidados: R$ 300,00 + 1
   convidado a mais × R$ 8,00`) e deixa a coluna "Valor indiv." em `—`, para que nenhuma
   coluna sugira quantidade × R$ 8,00 (PAMP-342).
3. `deslocamento` **uma vez por evento**: desligado R$ 0; ligado, o valor digitado no
   orçamento (ao ativar, sugere `config.pdf.ilha.deslocamentoPadrao.valor`, R$ 60). Cobre
   itens e pacotes juntos (sem cobrança dupla). A tabela por região do PDF (Fortaleza/Messejana
   R$ 60; Eusébio/Caucaia R$ 100) é referência e não define a cobrança.
4. `base = subtotal + deslocamento` (deslocamento **antes** do desconto, como no rodízio).
5. Desconto manual do editor (percentual 0–100 ou absoluto limitado à base): `total = max(0, base − desconto)`. O desconto percentual tem o mesmo resíduo de ponto flutuante do rodízio (`src/utils/calculoIlha.ts:40`); ver pendência 18 em [`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md).
6. **À vista no Pix:** `totalAvista = total` — o preço de tabela já é o valor à vista;
   não há desconto em cima nem parcelamento calculado pelo app (PAMP-330). O valor
   parcelado é informado pelo atendente.
7. O **total nunca é digitado**: o app recalcula a partir das quantidades.

Exemplo: 10 pizzas (R$ 350) + deslocamento Fortaleza (R$ 60) = R$ 410; o valor à vista é
**R$ 410** (o próprio total).

### 25.4 Modelo e entrada

- `tipo: 'rodizio' | 'ilha'` no documento e no tipo TS. `totais` é união discriminada:
  `TotaisPorPlano` (rodízio) ou `TotaisIlha` (listas `itens` e `pacotes`/subtotal/deslocamento/
  desconto/total/à vista). Documentos antigos **sem `tipo`** são lidos como `'rodizio'`.
- **Não há seletor de tipo.** Cada tipo é uma seção da navegação com uma página única de
  edição (formulário + preview + PDF) e um Histórico próprio: `/rodizio*` e `/ilha*`. A área
  `/orcamentos` é a lista global, com filtro por tipo. As URLs legadas (`/`, `/preview`,
  `/history`) redirecionam para o rodízio, e `/rodizio/preview`/`/ilha/preview` abrem a página
  única com o preview já aberto.
