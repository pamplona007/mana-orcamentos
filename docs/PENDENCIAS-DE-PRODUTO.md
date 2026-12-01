# Pendências de produto — Maná Orçamentos

Decisões que **dependem do cliente (Lucas)** ou de definição de produto e que hoje estão
resolvidas de forma provisória, divergente ou apenas textual no código.

- Cada item traz **contexto**, **opções**, **recomendação** e, ao fim, **status + dono**.
- Cada item é marcado como **`bloqueante`** (afeta o valor cobrado, o que o cliente lê no
  PDF ou a confiança no orçamento), **`melhoria`** (pode esperar) ou **`resolvido`** (com a
  issue que fechou a decisão).
- As regras como o código as implementa hoje estão em
  [`REGRAS-DE-NEGOCIO.md`](./REGRAS-DE-NEGOCIO.md).

> **Como estas pendências são resolvidas:** o epic PAMP-221 tem um estágio de correções
> (PAMP-232) que consome esta lista. Nenhuma decisão abaixo deve ser implementada sem a
> resposta do Lucas — o código atual é a referência do comportamento vigente.

## Verificação de 2026-12-01 (PAMP-273)

Cada item desta lista foi **reverificado no código** (branch `agent/mika/bf982b9b2f87`), sem
confiar no rótulo do documento. Resultado: os **7 itens marcados como resolvidos continuam
resolvidos**; os **9 itens abertos continuam abertos** e viraram uma issue de decisão cada
um, com o contexto, as opções e a recomendação já registradas aqui.

**As 10 decisões foram fechadas pelo Lucas em 2026-12-01** (PAMP-274 a PAMP-283): a tabela
abaixo mostra o estado real no código **e** a decisão. Sete das pendências foram resolvidas
sem mexer em fórmula, percentual ou texto comercial — no caso delas, o código atual *é* a
decisão. Duas viraram implementação: a **#15** (campos obrigatórios, PAMP-289) e a **#8**
(contagem de sabores sempre dinâmica).

| # | Estado real verificado no código | Issue de decisão |
|---|---|---|
| 1 | Confirmada: multiplicadores são literais fixos (`src/utils/convidados.ts:4-5`), sem configuração. **Decidido: mantemos como está** | PAMP-274 (resolvida) |
| 2 | ✅ Confirmado resolvido (campos "à vista" removidos; só o percentual global) | — |
| 3 | Parcial: a **exibição no PDF já foi corrigida** (PAMP-232); resta o **escopo comercial**. **Decidido: mantemos como está** | PAMP-275 (resolvida) |
| 4 | Decidida em 2026-12-01: **opção 1** (valor único, toggle no Editor, somado a todos os planos) — já é o comportamento do código | PAMP-276 (resolvida) |
| 5 | ✅ Confirmado resolvido (fonte única `dataValidade(criadoEm, horas)`) | — |
| 6 | ✅ Confirmado resolvido (PDF usa `totais.unidade.pizzas`) | — |
| 7 | ✅ Confirmado resolvido (sinal de 30% separado do desconto à vista) | — |
| 8 | Parcial: contagem **derivada** (27 canônicos); sobram literais "30" residuais. **Decidido: contagem sempre dinâmica** | PAMP-277 (resolvida) |
| 9 | Confirmada: só o texto do PDF; `BATE_LIMITE_HORAS` sem consumidor; sem campo de horário. **Decidido: mantemos informativo** | PAMP-278 (resolvida) |
| 10 | Confirmada: só o texto do PDF; o schema aceita qualquer data, inclusive passada. **Decidido: mantemos informativo** | PAMP-279 (resolvida) |
| 11 | Confirmada: adicionais **nunca** entram em qualquer total e não há toggle no Editor. **Decidido: catálogo informativo** | PAMP-280 (resolvida) |
| 12 | Decidida em 2026-12-01: **opção 1** (só a promessa, sem cálculo por km) — resta eliminar literais "25 km" duplicados | PAMP-281 (resolvida; limpeza em PAMP-287) |
| 13 | ✅ Confirmado resolvido (`condicaoPagamento` nas três telas) | — |
| 14 | ✅ Confirmado resolvido (decisão de não fazer; a promessa já não existe no `PRODUCT.md`) | — |
| 15 | Confirmada: todos os campos são opcionais, o PDF usa fallbacks e o download não é bloqueado | PAMP-282 |

> As issues de decisão estavam atribuídas ao Lucas e não disparavam nenhum agent: elas
> registravam a decisão pendente, e a implementação só foi despachada depois. Os débitos
> técnicos #35–#38 de `docs/ARQUITETURA.md` também foram verificados e viraram issues
> próprias (PAMP-283 a PAMP-286).

## Atualização do estágio 10 (PAMP-232)

O estágio de correções fechou os defeitos objetivos e os ajustes de consistência que **não
mudam regra comercial**:

- **Contagem de sabores (#8):** o PDF deixou de usar literais ("26"/"30") e passa a derivar
  de `SALGADOS + DOCES` do cardápio configurado (27 por padrão). "Uma pizza a cada 1,6 pessoa"
  virou o valor real (1,67), derivado de `PIZZAS_POR_CONVIDADO`.
- **Bônus de deslocamento (#12):** passou a ser renderizado no comparativo a partir de
  `config.pdf.adicionais.limiteKmDeslocamento` (opção 1: só a promessa, sem cálculo por km).
- **Desconto manual (#3):** o PDF agora imprime o desconto negociado em cada plano. O
  **escopo** comercial (todos os planos vs só Premium) continua em aberto para o Lucas.
- **Mensagem de WhatsApp (#13):** as três telas usam a mesma função
  (`condicaoPagamento`) e derivam percentual e parcelas da config.
- **Rótulo do deslocamento no Editor (#26 da ARQUITETURA):** deriva de
  `config.editor.deslocamentoPadrao.valor`.
- **Rascunho (#5):** removido na PAMP-267 — o Histórico só mostra Válido/Expirado.
- **Defeitos objetivos de cálculo/persistência** (`parseBRL`, parcelamento, identidade de
  estado, `exportarFn`) foram corrigidos com testes de regressão.

As decisões que dependiam do Lucas foram fechadas na **PAMP-267** e implementadas no mesmo
PR:

| Tema | Decisão | Implementação |
|---|---|---|
| Preço "à vista" (#2) | Remover os 4 campos; um único percentual global define o Pix | `SettingsPrecos`, `types/config.ts`, `precos.ts`, `planos.ts`, `calculo.ts` |
| Pizzas do plano 4 (#6) | Usar o total final de convidados (equivalentes) e o preço da config | `pdf/utils.ts` (`resumoUnidade`), `PageUnidade` |
| Total ao vivo no Editor (#14) | Não haverá painel; promessa removida do `PRODUCT.md` | `PRODUCT.md` |
| "Rascunho" (#5) | Remover o status; só Válido/Expirado | `utils/orcamento.ts`, `HistoryItem` |
| Origem da validade (#5) | Fonte única: data do orçamento + horas, editável para renovar | `utils/validade.ts`, `Preview`, `History`, `EditorEvento` |
| Copy "30% no Pix" (#7) | 30% é sinal de reserva; 15% é desconto à vista — separados | `pdf/utils.ts` (`textoCondicaoReserva`), `PageCondicoes` |
| Última parcela | Imprimir só "Nx de R$ Y" | `PageComparativo`, `PageUnidade` |

Maturação da massa confirmada em **12h** em todos os materiais (capa, cardápio e descrição
do Premium).

## Resumo

| # | Pendência | Área | Classificação | Dono / decisão |
|---|---|---|---|---|
| 1 | Multiplicadores infantis (0–4 grátis, 5–9 meia) | Cálculo | resolvido (PAMP-274: mantemos como está) | — |
| 2 | Preço "à vista" configurável é ignorado | Cálculo | resolvido (PAMP-267) | — |
| 3 | Desconto manual: escopo (exibição no PDF já resolvida) | Cálculo / PDF | resolvido (PAMP-275: mantemos como está) | — |
| 4 | Deslocamento somado a todos os planos | Cálculo | resolvido (PAMP-276: opção 1) | — |
| 5 | Validade calculada de duas origens | PDF / Histórico | resolvido (PAMP-267) | — |
| 6 | PDF do plano 4 recalcula pizzas com pessoas brutas | PDF | resolvido (PAMP-267) | — |
| 7 | "30% do valor no Pix" no PDF | PDF | resolvido (PAMP-267) | — |
| 8 | Contagem de sabores ("26" vs 27 vs "30") | PDF / Cardápio | resolvido (PAMP-277: contagem dinâmica) | — |
| 9 | Hora extra após 22h | Condições | resolvido (PAMP-278: informativo) | — |
| 10 | Quitação 1 dia antes | Condições | resolvido (PAMP-279: informativo) | — |
| 11 | Adicionais de entrada e cento extra nunca somados | Cálculo / PDF | resolvido (PAMP-280: catálogo informativo) | — |
| 12 | Bônus "deslocamento até 25 km" nunca aplicado | Cálculo / PDF | resolvido (PAMP-281: opção 1) | — |
| 13 | Três mensagens de WhatsApp divergentes | Editor / PDF | resolvido (PAMP-232) | — |
| 14 | Nenhuma tela mostra o total ao vivo | Editor | resolvido (PAMP-267: não faremos) | — |
| 15 | Campos obrigatórios do orçamento | Editor / PDF | resolvido (PAMP-282: exigir nome, data e local) | — |

> Itens abertos têm **dono explícito**: as decisões dependem do cliente, Lucas Pamplona. Os itens resolvidos apontam a issue que fechou a decisão, sem dono pendente.
> **PAMP-274 a PAMP-282** são as issues de decisão criadas em 2026-12-01 (epic PAMP-273); cada uma registra o contexto verificado, as opções, a recomendação e a **decisão final do Lucas**. As que exigem mudança de código viraram issue de implementação (PAMP-289 para a #15); as demais não mexem em fórmula, percentual nem texto comercial.

### As mais bloqueantes de cada área (resolver primeiro)

As três pendências mais bloqueantes foram as três respondidas primeiro — e as três estão
**decididas** (2026-12-01):

| Área | Item | Decisão |
|---|---|---|
| **Cálculo** | **#1 — multiplicadores infantis** (PAMP-274) | Mantemos como está: 0–4 grátis, 5–9 meia. Sem mudança de código. |
| **PDF** | **#11 — adicionais nunca somados** (PAMP-280) | Mantemos como catálogo informativo (fora do total). Sem mudança de código; fica para uma epic futura. |
| **Editor** | **#15 — campos obrigatórios** (PAMP-282) | Exigir nome, data e local no download do PDF — **implementação em PAMP-289**. |

---

## 1. Multiplicadores infantis (0–4 grátis, 5–9 meia) — `resolvido` (PAMP-274)

**Contexto.** A regra é `adultos + 0,5 × crianças 5–9 + 0 × crianças 0–4`
(`src/utils/convidados.ts:4-12`). Os multiplicadores são constantes literais e o `PRODUCT.md`
os marca explicitamente como "inferido de padrão de mercado, **a confirmar com Lucas**"
(`PRODUCT.md:48-49`). Toda a receita dos planos 1–3 depende disso.

**Opções.**
1. Manter 0–4 grátis e 5–9 meia (comportamento atual).
2. 0–4 grátis e 5–9 integral (toda criança de 5+ paga inteiro).
3. Faixas diferentes (ex.: 0–2 grátis, 3–9 meia) ou idade de corte outra.
4. Multiplicadores configuráveis nas Configurações.

**Recomendação.** Confirmar a opção 1 com o Lucas e, se confirmada, tornar as constantes
documentadas como regra comercial acordada. Não abrir a configuração (opção 4) no MVP:
aumenta a chance de erro do atendente e não há pedido do cliente.

**Decisão (PAMP-274):** **opção 1 — mantemos como está.** Crianças de 0–4 anos não contam
(`0`) e de 5–9 anos contam como meia entrada (`0,5`), em qualquer plano. A regra deixa de
ser uma inferência de mercado e passa a ser o **acordo comercial registrado**; os
multiplicadores continuam literais em `src/utils/convidados.ts` (sem configuração).

**Status:** ✅ **resolvido (PAMP-274)** · **Dono da decisão:** Lucas Pamplona.

---

## 2. Preço "à vista" configurável é ignorado — `resolvido` (PAMP-267)

**Contexto.** A tela de Configurações tem 8 campos de preço (4 planos × parcelado/à vista,
`src/components/SettingsPrecos/index.tsx:14-57`). Só `parcelado` entra no cálculo
(`src/utils/calculo.ts:46,83`); `avista` é ignorado, e o app deriva o à vista aplicando o
percentual de desconto ao total (`§9`). Os valores "à vista" de `src/services/planos.ts`
(R$ 99,90 / 55,92 / 49,92 / 66,67) também não são usados e nem correspondem a 15% exatos.

**Opções.**
1. Remover os 4 campos "à vista" da tela e deixar só o percentual global de desconto
   (fonte única de verdade).
2. Fazer o preço "à vista" configurado ser o valor efetivamente exibido/cobrado e o
   percentual virar apenas o padrão de preenchimento.
3. Manter os dois e definir uma precedência documentada (ex.: preço à vista da config
   vence o percentual global).

**Decisão (PAMP-267):** opção 1. Os 4 campos "à vista" foram removidos; o preço de tabela
(parcelado) e o percentual global de desconto são a fonte única do valor Pix. Configs antigas
com `avista` são ignoradas na leitura.

---

## 3. Desconto manual: escopo e exibição no PDF — `resolvido` (PAMP-275)

**Contexto.** O Editor afirma que o desconto é "aplicado sobre o total de cada plano e aparece
no PDF" (`src/components/EditorDesconto/index.tsx:28-29`). O código aplica o desconto a
**todos os 4 planos** (`src/utils/calculo.ts:74-75`). Desde o estágio 10 (PAMP-232) o valor é
impresso no comparativo e na página do plano 4; o que continua em aberto é o **escopo
comercial** (todos vs só Premium).

**Opções.**
1. Desconto em todos os planos e impresso em cada card/página (comportamento atual + copy
   corrigida).
2. Desconto só no Premium, como o texto diz; os outros planos ficam sem desconto.
3. Desconto em todos os planos, mas mostrado apenas como uma linha "desconto negociado"
   no resumo do PDF.

**Recomendação.** Opção 1: alinhar o texto do Editor ao comportamento e **imprimir o
desconto** no PDF (linha de desconto no comparativo e na página do plano 4). O desconto é
parte do que o cliente combinou; omiti-lo do PDF é o problema mais grave. A opção 2 exige
saber o que o cliente espera quando negocia "o orçamento" — provavelmente uma redução
geral, não só no Premium.

**Decisão (PAMP-275):** **opção 1 — mantemos como está.** O desconto manual vale para
**todos os 4 planos** e é impresso no PDF (comparativo e página do plano 4). O texto do
Editor já descreve esse comportamento; nenhum cálculo ou texto comercial muda.

**Status:** ✅ **resolvido (PAMP-275)** · **Dono da decisão:** Lucas Pamplona.

---

## 4. Deslocamento somado a todos os planos — `resolvido` (PAMP-276)

**Contexto.** `valorDeslocamento` entra na base de todos os planos
(`src/utils/calculo.ts:71-75`) e antes do desconto. O PDF declara que o deslocamento está
"já incluído nos valores abaixo" (`src/pdf/pages/PageComparativo.tsx:50-54`). Não há
cobrança por km nem limite aplicado.

**Opções.**
1. Manter: um valor único de deslocamento somado a todos os planos.
2. Somar só aos planos que incluem serviço no local (1–3), deixando o plano 4 (self
   service, mesa fixa) sem deslocamento.
3. Calcular por km/fórmula, usando o limite configurado.

**Recomendação.** Confirmar a opção 1 com o Lucas, já que é o comportamento atual e o
atendente digita o valor manualmente (flexível). A opção 2 é uma pergunta comercial
legítima: faz sentido cobrar deslocamento de um plano que já é self service? Registrar a
resposta. A opção 3 é melhoria futura, não MVP.

**Status:** ✅ **resolvida em 2026-12-01 (PAMP-276)** · **Decisão:** opção 1 — o deslocamento
é um **valor único digitado pelo vendedor**, somado a todos os planos quando o toggle do
Editor está ativo, antes do desconto, e **sem nenhum cálculo por km**. Já era o
comportamento vigente: nenhum código mudou.

---

## 5. Validade calculada de duas origens — `resolvido` (PAMP-267)

**Contexto.** O Preview/PDF calcula `agora + validade.horas`
(`src/pages/Preview/index.tsx:23-26`); o Histórico calcula `criadoEm + validade.horas`
(`src/components/HistoryItem/index.tsx:39-42`). O mesmo orçamento aparece como "Expirado" no
Histórico e com data futura no PDF reemitido. Além disso, "Rascunho" é uma janela
arbitrária de 5 minutos (`src/utils/orcamento.ts:10`).

**Opções.**
1. Uma única origem: `criadoEm + validade` em todos os lugares (PDF e Histórico).
2. Validade renovável: cada geração de PDF grava uma nova `validadeEm` no orçamento e
   Histórico/PDF usam esse campo.
3. Manter como está e apenas documentar.

**Decisão (PAMP-267):** opção 1. A validade é sempre `data do orçamento + validade.horas`,
no Histórico e no Preview/PDF. A data do orçamento é editável no Editor (campo "Data do
orçamento") para renovar o prazo. O status "Rascunho" foi removido.

---

## 6. PDF do plano 4 recalcula pizzas com pessoas brutas — `resolvido` (PAMP-267)

**Contexto.** `src/pdf/pages/PageUnidade.tsx:28-32` calcula
`pizzasSugeridas = ceil((adultos + criancas0a4 + criancas5a9) × 0,6)`, ignorando os
multiplicadores infantis. O total impresso vem de `totais.unidade`, que usa corretamente os
adultos equivalentes. Resultado: o texto "X pizzas p/ Y pessoas" e o "Calculado com X
pizzas × R$ Z" contradizem o total cobrado.

**Exemplo.** 20 adultos + 10 crianças de 5–9: cálculo correto = 25 equivalentes = 15
pizzas; o PDF imprime 30 pessoas / 18 pizzas, mas cobra 15 pizzas.

**Opções.**
1. Usar `totais.unidade.pizzas` (já calculado) no texto e no rótulo, mostrando também os
   adultos equivalentes.
2. Manter pessoas brutas no texto e corrigir o total para cobrar 18 pizzas (mudaria o
   preço).
3. Mostrar as duas informações separadas ("30 convidados · 25 equivalentes · 15 pizzas").

**Decisão (PAMP-267):** opção 1 combinada com a 3. O PDF do plano 4 agora mostra as pizzas
de `totais.unidade.pizzas`, os adultos equivalentes e os convidados brutos ("15 pizzas para
25 adultos equivalentes (30 convidados)"), e o preço por pizza vem de
`config.pdf.precos.unidade` com o desconto global.

---

## 7. "30% do valor no Pix" no PDF — `resolvido` (PAMP-267)

**Contexto.** A página de condições imprime "Pagamento parcelado ou **30% do valor no
Pix**" (`src/pdf/pages/PageCondicoes.tsx:20,50`), enquanto todo o resto do app fala em **15%
de desconto à vista**. São coisas diferentes: 30% de entrada no Pix não é o mesmo que 15% de
desconto.

**Opções.**
1. Corrigir o texto para o desconto real (15% à vista), derivado de
   `config.pdf.adicionais.descontoAvista`.
2. Manter "30% de entrada no Pix" como condição de reserva (sinal) e explicitar que o
   desconto à vista é outro número; então o app precisa de dois campos.
3. Remover a menção ao Pix da página de condições.

**Decisão (PAMP-267):** opção 2. O PDF separa as duas condições: **sinal de 30% no Pix para
reservar a data** e **desconto à vista** (percentual derivado da config). Maturação da massa
confirmada em **12h** em todo lugar.

---

## 8. Contagem de sabores ("26" vs 27 vs "30") — `resolvido` (PAMP-277)

**Contexto.** A lista canônica tem 21 salgados + 6 doces = **27** sabores
(`src/services/cardapio.ts`). Desde o estágio 10 (PAMP-232) o PDF deriva a contagem de
`contarSabores(config)` (`src/pdf/utils.ts`) e não usa mais os literais "26"/"30".

**Opções.**
1. Padronizar em **27** e derivar o número das listas (nunca digitar à mão).
2. Se o cardápio real tem 30, completar as listas para 30 e padronizar em 30.
3. Manter textos genéricos ("mais de 25 sabores") para não depender da contagem.

**Recomendação.** Opção 1: derivar de `salgados.length + doces.length` e corrigir os
textos. É o menor risco e acaba com a divergência. Se o cliente disser que são 30, a
opção 2 força a lista a refletir a realidade (melhor para o cliente final).

**Decisão (PAMP-277):** **a contagem de sabores é sempre dinâmica**, derivada do número de
sabores cadastrados no cardápio — o "27" é consequência da lista, não um número fixo.
O mecanismo (`contarSabores`, `src/pdf/utils.ts:19-23`) já existe no comparativo e no plano
4; falta eliminar os literais restantes: "30 sabores" em `src/services/planos.ts:108,130,141,151`,
os placeholders fixos ("21 sabores"/"6 sabores") em
`src/components/SettingsCardapio/index.tsx:56,81` e a contagem recalculada à mão em
`src/pdf/pages/PageCardapio.tsx:32,43,58`.

**Status:** ✅ **decidido (PAMP-277)** · **Dono da decisão:** Lucas Pamplona.
Implementação: despachada no estágio 2 do epic PAMP-273.

O código atual segue a
opção 1 (contagem derivada); falta só a confirmação comercial de que 27 é o número certo.
**Issue de decisão:** PAMP-277 — reverificada em 2026-12-01: a contagem é derivada (27
canônicos), mas ainda sobram literais "30" em `src/services/planos.ts` e placeholders fixos
("21 sabores"/"6 sabores") em `src/components/SettingsCardapio/index.tsx`.

---

## 9. Hora extra após 22h — `resolvido` (PAMP-278)

**Contexto.** Só existe como frase no PDF (`src/pdf/pages/PageCondicoes.tsx:68`). O app não
tem campo de horário do evento, não calcula adicional e `BATE_LIMITE_HORAS = 22`
(`src/services/precos.ts:24`) não é usado em nenhum cálculo.

**Opções.**
1. Manter apenas informativo (texto no PDF), sem cálculo.
2. Adicionar horário de início/fim no Editor e calcular hora extra por faixa.
3. Adicionar um campo manual "adicional por hora extra (R$)" somado ao total.

**Recomendação.** Opção 1 no MVP (é o que existe e o atendente negocia à parte), mas
registrar a decisão. Se o Lucas quiser cobrar automaticamente, opção 2 com uma regra
explícita (valor/hora ou % do plano) — nunca inferir.

**Decisão (PAMP-278):** **opção 1 — mantemos somente informativo.** A regra das 22h continua
só como texto no PDF; não há campo de horário no Editor nem cálculo de hora extra. Fica
registrada para uma **epic futura**, quando a dúvida for tirada com o cliente.

**Status:** ✅ **resolvido (PAMP-278)** · **Dono da decisão:** Lucas Pamplona.

---

## 10. Quitação 1 dia antes — `resolvido` (PAMP-279)

**Contexto.** Só texto no PDF (`src/pdf/pages/PageCondicoes.tsx:60`). Nenhuma validação de
data, lembrete ou status de pagamento.

**Opções.**
1. Manter informativo.
2. Validar no Editor que a data do evento é pelo menos 2 dias no futuro (para caber a
   quitação) e avisar.
3. Criar acompanhamento de pagamento (fora do escopo do MVP, exige backend).

**Recomendação.** Opção 1 agora; opção 2 é uma melhoria barata e útil (aviso, não bloqueio,
porque o atendente pode ter exceções). Opção 3 só na v2.

**Decisão (PAMP-279):** **opção 1 — mantemos do jeito que está, somente informativo.** A
quitação 1 dia antes continua só como texto no PDF; o Editor não valida a antecedência da
data.

**Status:** ✅ **resolvido (PAMP-279)** · **Dono da decisão:** Lucas Pamplona.

---

## 11. Adicionais de entrada e cento extra nunca somados — `resolvido` (PAMP-280)

**Contexto.** Entrada (R$ 350) e cento extra (R$ 75) são exibidos no cardápio do PDF
(`src/pdf/pages/PageCardapio.tsx:82-90`), configuráveis
(`src/components/SettingsAdicionais/index.tsx:34-57`), mas **não há toggle no
Editor** e **nunca entram em nenhum total** (`calcularTotais` não os conhece). O PDF
chega a dizer que adicionais não estão incluídos (`src/pdf/pages/PageUnidade.tsx:124`).

**Opções.**
1. Manter como catálogo informativo (cliente escolhe à parte, fora do total).
2. Adicionar toggles no Editor e somar ao total do orçamento (nos 4 planos ou só no
   escolhido).
3. Adicionar toggles e imprimir uma linha de adicionais no PDF, somando ao total final.

**Recomendação.** Opção 3: o adicional é uma venda real; se ele não entra no total, o
atendente precisa calcular de cabeça — exatamente o que o app existe para evitar.
Perguntar ao Lucas se o adicional é por evento (soma única) ou por plano. Enquanto a
decisão não vem, a opção 1 é aceitável, mas o texto do PDF não deve sugerir que está
incluído.

**Decisão (PAMP-280):** **opção 1 — mantemos como catálogo informativo.** Entrada (R$ 350) e
cento extra (R$ 75) continuam aparecendo no cardápio do PDF **fora** de qualquer total, sem
toggle no Editor. O texto do PDF segue dizendo que os adicionais não estão incluídos no
total (`textoCalculoUnidade`). Mudar isso (somar ao orçamento) fica para uma **epic
futura**, quando a dúvida for tirada com o cliente.

**Status:** ✅ **resolvido (PAMP-280)** · **Dono da decisão:** Lucas Pamplona.

**Issue de decisão:** PAMP-280 — reverificada em 2026-12-01: entrada e cento extra **nunca**
entram em nenhum total (`src/utils/calculo.ts` não os conhece) e não há toggle no Editor.

---

## 12. Bônus "deslocamento até 25 km" nunca aplicado — `resolvido` (PAMP-281)

**Contexto.** Todos os planos declaram o bônus (`src/services/planos.ts:91,115,138,161`),
mas ele não é aplicado em cálculo. Desde o estágio 10 (PAMP-232) ele é **impresso** no
comparativo a partir de `config.pdf.adicionais.limiteKmDeslocamento` (que deixou de ser
write-only) e `validarDeslocamento` (código morto) foi removida.

**Opções.**
1. Renderizar o bônus no comparativo/capa e não aplicar nenhum cálculo (só promessa).
2. Usar o limite para isentar o deslocamento quando a cidade está na área e cobrar só
   acima de 25 km — exige distância real (não há mapa/API).
3. Remover o bônus dos planos e a config de km.

**Recomendação.** Opção 1 no MVP: o bônus é argumento de venda e o atendente controla o
valor manualmente. A opção 2 depende de distância real, que o app não tem. Registrar para
a v2.

**Status:** ✅ **resolvida em 2026-12-01 (PAMP-281)** · **Decisão:** opção 1 — o bônus é
**só promessa comercial**: é impresso no comparativo a partir de
`config.pdf.adicionais.limiteKmDeslocamento` (padrão 25 km), **sem cobrança nem isenção
por km**; o valor do deslocamento é sempre o que o vendedor digita, com o toggle do
Editor. **Resta só** eliminar os literais "25 km" duplicados em `src/services/planos.ts`
(inclusive o `OPCIONAIS.deslocamento.descricao` exibido no Editor) — despachado em
PAMP-287; não altera o número.

---

## 13. Três mensagens de WhatsApp divergentes — `resolvido` (PAMP-232)

**Contexto.** Preview (`src/pages/Preview/index.tsx:49-69`), Histórico
(`src/pages/History/index.tsx:66-79`) e o preview das Configurações
(`src/components/SettingsMensagem/index.tsx:29-40`) usam a mesma dupla canônica
`condicaoPagamento` + `mensagemWhatsApp`; percentual e parcelas vêm de
`config.pdf.adicionais`. A única diferença entre Preview e Histórico é explícita: o
Histórico concatena "· total a partir de R$ X" ao texto, como parâmetro de exibição — não
como uma segunda implementação.

**Opções.**
1. Uma única função `montarMensagemWhatsApp(...)` usada pelas três telas, derivando
   percentual, parcelas e total da config.
2. Manter três mensagens de propósito (ex.: Preview mais curta, Histórico com total).
3. Remover a mensagem do Histórico e deixar só o Preview.

**Recomendação.** Opção 1, com a variante do Histórico incluindo o total como opção
explícita (parâmetro), não como implementação separada. A mensagem é o que o cliente
recebe; divergência aqui é risco comercial direto.

**Status:** ✅ resolvida na PAMP-232 (consistência entre as três telas). Sem dono pendente.

---

## 14. Nenhuma tela mostra o total ao vivo — `resolvido` (PAMP-267: não faremos)

**Contexto.** Os totais dos 4 planos são calculados a cada mudança de estado
(`src/contexts/OrcamentoProvider.tsx:19-27`), mas **nenhuma tela os exibe**: o Editor só
mostra contagem de convidados e o desconto em si; o comparativo existe apenas dentro do
PDF. O `PRODUCT.md` define como posicionamento central "o cálculo aparece ao vivo enquanto o
atendente digita" (`PRODUCT.md:27,73-78`).

**Opções.**
1. Mostrar no Editor um resumo fixo com os 4 totais (à vista e parcela).
2. Mostrar apenas o plano mais barato/mais relevante como referência e o comparativo
   completo só no Preview.
3. Não mostrar (comportamento atual) e remover a promessa do `PRODUCT.md`.

**Decisão (PAMP-267):** opção 3. Não haverá painel ao vivo; os totais continuam sendo
exibidos no Preview/PDF, e a promessa foi removida do `PRODUCT.md`.

---

## 15. Campos obrigatórios do orçamento — `resolvido` (PAMP-282)

**Contexto.** Hoje dá para gerar e baixar o PDF sem nome, data ou local; o PDF usa
fallbacks "Cliente" (`src/pdf/pages/PageCapa.tsx:19`), "A agendar" (`:26`) e "Local a
combinar" (`:28`). Os schemas do Editor (RHF + Zod, `src/schemas/editorSchema.ts:27-36`)
aceitam esses campos vazios.

**Opções.**
1. Tudo opcional (comportamento atual), apenas com avisos visuais.
2. Exigir nome do cliente e data do evento para **baixar** o PDF; local e WhatsApp
   opcionais.
3. Exigir nome, data e local; bloquear o botão de download até preencher.
4. Exigir só o nome, permitindo "a definir" no restante.

**Recomendação.** Opção 2: nome e data são o mínimo para um documento comercial ter
validade; local pode ser combinado depois e é comum o cliente ainda não saber. Bloquear o
**download** (não a navegação nem o preenchimento) evita mandar "Proposta para Cliente"
para o cliente final. Perguntar ao Lucas se ele concorda em travar a geração.

**Decisão (PAMP-282):** opção 3 — exigir **nome do cliente, data do evento e local
(cidade/bairro)**. Enquanto faltar algum desses três, o **download** do PDF fica bloqueado
(os dois botões do Preview: colorido e P&B), com aviso visível dizendo o que falta.
Preencher e navegar continuam livres, "Salvar" e "Enviar no WhatsApp" **não** são
bloqueados, e o formulário do Editor não passa a acusar erro enquanto o usuário digita.
WhatsApp e observações seguem **opcionais**.

**Status:** resolvido (PAMP-282) — implementação em **PAMP-289** · **Dono da decisão:** Lucas
Pamplona.

---

## Notas de ambiguidade encontradas na documentação

Itens que não são decisão comercial, mas que a documentação do epic supunha diferentes do
código real — registrados para quem for implementar as correções:

1. **Estrutura de pastas:** o repositório usa `src/services/` (dados comerciais e
   persistência), `src/contexts/` (providers) e `src/hooks/` (apenas hooks de consumo) desde
   o estágio 2; as antigas pastas de dados estáticos e de storage não existem mais.
2. **Números de linha:** as referências do corpo da issue apontam para um estado anterior
   dos arquivos. Este documento usa as linhas reais do código atual (pós-estágio 5).
3. **`PRODUCT.md` diz "Preços implícitos no PDF original (117,60 / 66,00 / 58,80 /
   78,50)"** e "À vista = 15% desconto (na prática 15,05–15,27% por arredondamento da
   parcela)". O cálculo real usa 15% exatos sobre o total; a diferença está nos valores
   `avista` de `src/services/planos.ts`, que não são usados.
4. **"Rascunho"** não estava descrito como janela de 5 minutos em nenhum documento —
   só no código.
