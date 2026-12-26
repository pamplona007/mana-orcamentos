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

## Atualização do estágio 10 (PAMP-232)

O estágio de correções fechou os defeitos objetivos e os ajustes de consistência que **não
mudam regra comercial**:

- **Contagem de sabores (#8):** o PDF deixou de usar literais ("26"/"30") e passa a derivar
  de `SALGADOS + DOCES` do cardápio configurado (27 por padrão). "Uma pizza a cada 1,6 pessoa"
  virou o valor real (1,67), derivado de `PIZZAS_POR_CONVIDADO`.
- **Bônus de deslocamento (#12):** passou a ser renderizado no comparativo a partir de
  `config.pdf.adicionais.limiteKmDeslocamento` (opção 1: só a promessa, sem cálculo por km).
- **Desconto manual (#3):** o PDF agora imprime o desconto negociado em cada plano. O
  **escopo** comercial (todos os planos vs só Premium) ainda estava em aberto antes da decisão de 2026-12-01.
- **Mensagem de WhatsApp (#13):** as três telas usam a mesma função
  (`condicaoPagamento`) e derivam o número de parcelas do texto da config.
- **Rótulo do deslocamento no Editor (#26 da ARQUITETURA):** deriva de
  `config.editor.deslocamentoPadrao.valor`.
- **Rascunho (#5):** removido na PAMP-267 — o Histórico só mostra Válido/Expirado.
- **Defeitos objetivos de cálculo/persistência** (`parseBRL`, parcelamento, identidade de
  estado, `exportarFn`) foram corrigidos com testes de regressão.

As decisões que dependiam do Lucas foram fechadas na **PAMP-267** e implementadas no mesmo
PR:

| Tema | Decisão | Implementação |
|---|---|---|
| Preço "à vista" (#2) | Remover os 4 campos; o preço de tabela passa a ser a fonte única do valor | `SettingsPrecos`, `types/config.ts`, `precos.ts`, `planos.ts`, `calculo.ts` — consolidado na PAMP-330: o preço de tabela **é** o valor à vista e o percentual global saiu |
| Pizzas do plano 4 (#6) | Usar o total final de convidados (equivalentes) e o preço da config | `PageUnidade` (PAMP-339: a página virou tabela de preços; `resumoUnidade` foi removido) |
| Total ao vivo no Editor (#14) | Não haverá painel; promessa removida do `PRODUCT.md` | `PRODUCT.md` |
| "Rascunho" (#5) | Remover o status; só Válido/Expirado | `utils/orcamento.ts`, `HistoryItem` |
| Origem da validade (#5) | Fonte única: data do orçamento + horas, editável para renovar | `utils/validade.ts`, `Preview`, `History`, `EditorEvento` |
| Copy "30% no Pix" (#7) | 30% é sinal de reserva; o desconto à vista era outro número — separados | `pdf/utils.ts` (`textoCondicaoReserva`), `PageCondicoes` — o desconto à vista saiu do app na PAMP-330 |
| Última parcela | ~~Imprimir só "Nx de R$ Y"~~ — obsoleto: o app não exibe mais parcelamento (PAMP-330) | `PageComparativo`, `PageUnidade` |

Maturação da massa confirmada em **12h** em todos os materiais (capa, cardápio e descrição
do Premium).

## Decisões fechadas no estágio 1 do epic PAMP-273 (PAMP-287)

As 9 pendências que dependiam do Lucas foram respondidas em 2026-12-01. Cada item foi
**reverificado no código** antes de virar issue de decisão — a coluna **Estado real** é o
que o código tinha, e **Desfecho** diz o que a resposta virou:

| # | Estado real verificado no código | Decisão do Lucas | Desfecho |
|---|---|---|---|
| 1 | Multiplicadores são constantes literais (`src/utils/convidados.ts:4-5`), sem configuração | "Mantemos como está" | 0–4 grátis, 5–9 meia **confirmados** como contrato comercial. **Sem mudança de código** — PAMP-274 |
| 3 | O desconto é aplicado aos 4 planos e já é impresso no PDF; só o escopo comercial estava em aberto | "Mantemos como está" | Desconto vale para **todos os planos** e é impresso em cada um. **Sem mudança de código** — PAMP-275 |
| 4 | Valor único somado a todos os planos, antes do desconto, sem cálculo por km | (respondida na PAMP-281) | Já é o comportamento vigente. **Sem mudança de código** — PAMP-276 |
| 8 | Contagem **derivada** (27 canônicos), mas com literais "30" residuais nos planos e remendo por regex | "Faça a contagem ser dinâmica, a partir do número de sabores cadastrados." | Contagem sempre derivada do cardápio cadastrado, sem literal. **Implementado: PAMP-297** (PR #32) |
| 9 | Só a frase no PDF; `BATE_LIMITE_HORAS` sem consumidor; sem campo de horário | "Mantemos somente informativo, alteramos noutra epic quando a dúvida for tirada com o cliente" | Segue **apenas informativo**. **Sem mudança de código** — PAMP-278 |
| 10 | Só a frase no PDF; o schema aceita qualquer data | "Vamos manter do jeito que está, somente informativo." | Segue **apenas informativa**. **Sem mudança de código** — PAMP-279 |
| 11 | Entrada e cento extra **nunca** entram em nenhum total e não há toggle no Editor | "Vamos manter como catálogo informativo" | O adicional **não entra no total**; o cliente escolhe à parte. **Sem mudança de código** — PAMP-280 |
| 12 | O bônus já é impresso a partir de `limiteKmDeslocamento`, mas "25 km" está escrito à mão em três lugares | "o valor final dos planos leve em consideração se está ativo ou não o bônus de deslocamento… é o vendedor quem decide" | Opção 1: **só promessa comercial**, sem cobrança nem isenção por km. Literais duplicados eliminados: **PAMP-298** (PR #33) — PAMP-281 |
| 15 | Todos os campos opcionais; o PDF usa fallbacks e o download não é bloqueado | "Vamos exigir nome, data e local" | Nome, data e local obrigatórios **no download do PDF**; WhatsApp e observações opcionais. **Implementado: PAMP-289** (PR #30) — PAMP-282 |
| 38 (escopo) | Backend/auth/sync: o SDK do Firebase já está instalado (PAMP-290), mas auth e Firestore ainda não estão ligados; histórico e config seguem por navegador | "Isso será uma nova epic, primeiro precisamos polir o que temos agora." | ✅ **Resolvido** na epic **PAMP-288** (Firebase): estágio 1 (PAMP-290, SDK + regras), estágio 2 (PAMP-291, Auth) e estágio 3 (PAMP-292, persistência no Firestore com React Query + migração do localStorage). A **configuração da pizzaria e o tema seguem locais** — decisão mantida no estágio 3; levar a config para a nuvem seria uma issue própria. Registro da decisão original: PAMP-283 |

Decisões que responderam **"manter o comportamento atual"** não geraram issue de
implementação — só a documentação. Duas exigiam mudança de código (#8 e #12) e foram
despachadas no estágio 2 (PAMP-287); a #15 já tinha sido despachada na PAMP-289.

**Pendências residuais** — sobras técnicas, não decisões: `BATE_LIMITE_HORAS` sem consumidor,
`Plano.descricao` sem consumidor e o aviso "adicionais não incluídos",
que existia só na página do plano 4 e saiu com a PAMP-339. Estão registradas no §24 de
[`REGRAS-DE-NEGOCIO.md`](./REGRAS-DE-NEGOCIO.md).

## Resumo

| # | Pendência | Área | Classificação | Dono / decisão |
|---|---|---|---|---|
| 1 | Multiplicadores infantis (0–4 grátis, 5–9 meia) | Cálculo | resolvido (PAMP-274: manter) | — |
| 2 | Preço "à vista" configurável é ignorado | Cálculo | resolvido (PAMP-267; consolidado na PAMP-330) | — |
| 3 | Desconto manual: escopo e exibição no PDF | Cálculo / PDF | resolvido (PAMP-275: manter) | — |
| 4 | Deslocamento somado a todos os planos | Cálculo | resolvido (PAMP-276: manter) | — |
| 5 | Validade calculada de duas origens | PDF / Histórico | resolvido (PAMP-267) | — |
| 6 | PDF do plano 4 recalcula pizzas com pessoas brutas | PDF | resolvido (PAMP-267) | — |
| 7 | "30% do valor no Pix" no PDF | PDF | resolvido (PAMP-267) | — |
| 8 | Contagem de sabores ("26" vs 27 vs "30") | PDF / Cardápio | resolvido (PAMP-277: contagem dinâmica) — impl. PAMP-297 | — |
| 9 | Hora extra após 22h | Condições | resolvido (PAMP-278: informativo) | — |
| 10 | Quitação 1 dia antes | Condições | resolvido (PAMP-279: informativo) | — |
| 11 | Adicionais de entrada e cento extra nunca somados | Cálculo / PDF | resolvido (PAMP-280: catálogo informativo) | — |
| 12 | Bônus "deslocamento até 25 km" nunca aplicado | Cálculo / PDF | resolvido (PAMP-281: só promessa) — impl. PAMP-298 | — |
| 13 | Três mensagens de WhatsApp divergentes | Editor / PDF | resolvido (PAMP-232) | — |
| 14 | Nenhuma tela mostra o total ao vivo | Editor | resolvido (PAMP-267: não faremos) | — |
| 15 | Campos obrigatórios do orçamento | Editor / PDF | resolvido (PAMP-282: exigir nome, data e local) | — |
| 16 | Grafia do badge do Premium: "evendos" (literal do cliente) × "eventos" | PDF / Planos | **aberta** — `bloqueante` (texto impresso no PDF) | Lucas Pamplona |
| 17 | Chave persistida `config.pdf.precos[plano].parcelado` tem nome legado (o valor é à vista) | Config / Persistência | **aberta** — `melhoria` (exige migração) | Frontend |
| 18 | Arredondamento do rodízio e da Ilha (subtotal cru e desconto percentual em ponto flutuante) | Cálculo | **aberta** — `decisão pendente` | Lucas Pamplona |
| 19 | Deslocamento da Ilha virou valor digitado por orçamento, como no rodízio (PAMP-346). A tabela por região continua impressa no catálogo e no plano 4 do PDF, mas não define mais a cobrança | Ilha / PDF | **aberta** — `decisão pendente`: manter a tabela como referência ou tirá-la do PDF; confirmar o valor sugerido ao ativar (hoje R$ 60) | Lucas Pamplona |

> **Há três itens abertos: o #16 (produto), o #17 (técnico) e o #18 (decisão de arredondamento).** Os itens 1–15 foram
> decididos em 2026-12-01; a coluna aponta a issue que fechou a decisão e, quando houve
> mudança de código, a issue que a implementa.

### Como cada área foi fechada (2026-12-01)

| Área | Itens | Decisão |
|---|---|---|
| **Cálculo** | #1 multiplicadores infantis · #3 escopo do desconto · #4 deslocamento | Todos **mantidos** como estão (PAMP-274, PAMP-275, PAMP-276) — nenhuma fórmula mudou |
| **PDF / Cardápio** | #8 contagem de sabores · #11 adicionais · #12 bônus de 25 km | #8 passa a ser **derivada do cardápio cadastrado** (PAMP-297) · #11 segue como **catálogo informativo**, fora do total (PAMP-280) · #12 segue como **promessa comercial**, com os literais "25 km" eliminados (PAMP-298) |
| **Condições** | #9 hora extra · #10 quitação | Ambos permanecem **apenas informativos** no PDF (PAMP-278, PAMP-279) |
| **Editor** | #15 campos obrigatórios | **Nome, data e local** obrigatórios no download do PDF (PAMP-282 → PAMP-289) |

---

## 1. Multiplicadores infantis (0–4 grátis, 5–9 meia) — `bloqueante`

**Contexto.** A regra é `adultos + 0,5 × crianças 5–9 + 0 × crianças 0–4`
(`src/utils/convidados.ts:4-12`). Os multiplicadores são constantes literais e o `PRODUCT.md`
os marcava, à época, como "inferido de padrão de mercado, **a confirmar com Lucas**"
(`PRODUCT.md:48-49`; hoje já constam como confirmados). Toda a receita dos planos 1–3 depende disso.

**Opções.**
1. Manter 0–4 grátis e 5–9 meia (comportamento atual).
2. 0–4 grátis e 5–9 integral (toda criança de 5+ paga inteiro).
3. Faixas diferentes (ex.: 0–2 grátis, 3–9 meia) ou idade de corte outra.
4. Multiplicadores configuráveis nas Configurações.

**Recomendação.** Confirmar a opção 1 com o Lucas e, se confirmada, tornar as constantes
documentadas como regra comercial acordada. Não abrir a configuração (opção 4) no MVP:
aumenta a chance de erro do atendente e não há pedido do cliente.

**Status:** ✅ **resolvido** (PAMP-274) — "Mantemos como está": a regra 0–4 anos grátis /
5–9 anos meia fica **confirmada** como contrato comercial. **Sem mudança de código** — os
multiplicadores continuam constantes literais (`src/utils/convidados.ts:4-5`), agora com a
confirmação do cliente registrada. · **Dono:** Lucas Pamplona (decidido em 2026-12-01).

---

## 2. Preço "à vista" configurável é ignorado — `resolvido` (PAMP-267)

**Contexto (estado à época da PAMP-267).** A tela de Configurações tinha 8 campos de preço
(4 planos × parcelado/à vista, `src/components/SettingsPrecos/index.tsx:14-57`). Só
`parcelado` entrava no cálculo (`src/utils/calculo.ts:47,67`); `avista` era ignorado, e o
app derivava o à vista aplicando o percentual de desconto ao total (`§9`). Os valores
"à vista" de `src/services/planos.ts` (R$ 99,90 / 55,92 / 49,92 / 66,67) também não eram
usados e nem correspondiam a 15% exatos.

**Opções.**
1. Remover os 4 campos "à vista" da tela e deixar só o percentual global de desconto
   (fonte única de verdade).
2. Fazer o preço "à vista" configurado ser o valor efetivamente exibido/cobrado e o
   percentual virar apenas o padrão de preenchimento.
3. Manter os dois e definir uma precedência documentada (ex.: preço à vista da config
   vence o percentual global).

**Decisão (PAMP-267):** opção 1. Os 4 campos "à vista" foram removidos; o preço de tabela
(parcelado) e o percentual global de desconto eram a fonte única do valor Pix. Configs antigas
com `avista` são ignoradas na leitura.

**Atualização (2026-12-04 — PAMP-328/PAMP-330):** o cliente definiu que **o preço de tabela
é o preço à vista**. O desconto global de 15% deixou de existir, junto com o campo
`config.pdf.adicionais.descontoAvista` e o `applyDescontoAvista`: hoje `totalAvista = total`,
sem nenhum desconto em cima. A chave persistida `config.pdf.precos[plano].parcelado` mantém
o nome por segurança — ver a pendência 17.

---

## 3. Desconto manual: escopo e exibição no PDF — `bloqueante`

**Contexto.** O Editor afirma que o desconto é "aplicado sobre o total de cada plano e aparece
no PDF" (`src/components/EditorDesconto/index.tsx:28-29`). O código aplica o desconto a
**todos os 4 planos** (`src/utils/calculo.ts:64-65`). Desde o estágio 10 (PAMP-232) o valor é
impresso no comparativo e na página do plano 4 (a PAMP-339 tirou essa linha da página do plano 4); o que ainda estava em aberto antes da decisão
de 2026-12-01 era o **escopo comercial** (todos vs só Premium).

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

**Status:** ✅ **resolvido** (PAMP-275) — "Mantemos como está": o desconto manual vale para
**todos os 4 planos** e é impresso em cada um deles. **Sem mudança de código** — o
comportamento vigente já é esse. · **Dono:** Lucas Pamplona (decidido em 2026-12-01).

---

## 4. Deslocamento somado a todos os planos — `bloqueante`

**Contexto.** `valorDeslocamento` entra na base de todos os planos
(`src/utils/calculo.ts:61-62`) e antes do desconto. O PDF declara que o deslocamento está
"já incluído nos valores abaixo" (`src/pdf/pages/PageComparativo.tsx:45-49`). Não há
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

**Status:** ✅ **resolvido** (PAMP-276) — o deslocamento é um **valor único digitado pelo
vendedor**, somado a **todos os planos** e só quando o toggle está ativo; o app não calcula
nada por km. **Sem mudança de código** — já é o comportamento vigente. · **Dono:** Lucas
Pamplona (decidido em 2026-12-01).

---

## 5. Validade calculada de duas origens — `resolvido` (PAMP-267)

**Contexto.** O Preview/PDF calculava `agora + validade.horas`; o Histórico calcula `criadoEm + validade.horas`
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
`config.pdf.precos.unidade` — que, desde a PAMP-330, já é o valor à vista.

---

## 7. "30% do valor no Pix" no PDF — `resolvido` (PAMP-267)

**Contexto (estado à época da PAMP-267).** A página de condições imprimia "Pagamento
parcelado ou **30% do valor no Pix**" (`src/pdf/pages/PageCondicoes.tsx:20,50`), enquanto
todo o resto do app falava em **15% de desconto à vista**. Eram coisas diferentes: 30% de
entrada no Pix não é o mesmo que 15% de desconto.

**Opções.**
1. Corrigir o texto para o desconto real (15% à vista), derivado de
   `config.pdf.adicionais.descontoAvista`.
2. Manter "30% de entrada no Pix" como condição de reserva (sinal) e explicitar que o
   desconto à vista é outro número; então o app precisa de dois campos.
3. Remover a menção ao Pix da página de condições.

**Decisão (PAMP-267):** opção 2. O PDF separa as duas condições: **sinal de 30% no Pix para
reservar a data** e **desconto à vista** (percentual derivado da config). Maturação da massa
confirmada em **12h** em todo lugar.

**Atualização (PAMP-330):** o desconto à vista saiu do app. O texto do PDF continua separando
o **sinal de 30%** da condição **"à vista no Pix"**, mas o valor à vista agora é o próprio
total, sem percentual aplicado.

---

## 8. Contagem de sabores ("26" vs 27 vs "30") — `melhoria`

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

**Status:** ✅ **resolvido** (PAMP-277) — "Faça a contagem ser dinâmica, a partir do número
de sabores cadastrados": o número exibido passa a vir **sempre** do cardápio configurado
(nunca de um literal). Implementação: **PAMP-297**. · **Dono:** Lucas Pamplona (decidido em
2026-12-01).

---

## 9. Hora extra após 22h — `melhoria`

**Contexto.** Só existe como frase no PDF (`src/pdf/pages/PageCondicoes.tsx:68`). O app não
tem campo de horário do evento, não calcula adicional e `BATE_LIMITE_HORAS = 22`
(`src/services/precos.ts:22`) não é usado em nenhum cálculo.

**Opções.**
1. Manter apenas informativo (texto no PDF), sem cálculo.
2. Adicionar horário de início/fim no Editor e calcular hora extra por faixa.
3. Adicionar um campo manual "adicional por hora extra (R$)" somado ao total.

**Recomendação.** Opção 1 no MVP (é o que existe e o atendente negocia à parte), mas
registrar a decisão. Se o Lucas quiser cobrar automaticamente, opção 2 com uma regra
explícita (valor/hora ou % do plano) — nunca inferir.

**Status:** ✅ **resolvido** (PAMP-278) — "Mantemos somente informativo, alteramos noutra
epic quando a dúvida for tirada com o cliente": a frase no PDF continua como está, sem
cálculo de hora extra. **Sem mudança de código**. · **Dono:** Lucas Pamplona (decidido em
2026-12-01).

---

## 10. Quitação 1 dia antes — `melhoria`

**Contexto.** Só texto no PDF (`src/pdf/pages/PageCondicoes.tsx:60`). Nenhuma validação de
data, lembrete ou status de pagamento.

**Opções.**
1. Manter informativo.
2. Validar no Editor que a data do evento é pelo menos 2 dias no futuro (para caber a
   quitação) e avisar.
3. Criar acompanhamento de pagamento (fora do escopo do MVP, exige backend).

**Recomendação.** Opção 1 agora; opção 2 é uma melhoria barata e útil (aviso, não bloqueio,
porque o atendente pode ter exceções). Opção 3 só na v2.

**Status:** ✅ **resolvido** (PAMP-279) — "Vamos manter do jeito que está, somente
informativo.": a frase no PDF continua como está, sem validação de data nem bloqueio.
**Sem mudança de código**. · **Dono:** Lucas Pamplona (decidido em 2026-12-01).

---

## 11. Adicionais de entrada e cento extra nunca somados — `bloqueante`

**Contexto.** Entrada (R$ 350) e cento extra (R$ 75) são exibidos no cardápio do PDF
(`src/pdf/pages/PageCardapio.tsx:82-90`), configuráveis
(`src/components/SettingsAdicionais/index.tsx:34-57`), mas **não há toggle no
Editor** e **nunca entram em nenhum total** (`calcularTotais` não os conhece). O PDF
chegou a dizer que adicionais não estão incluídos (`PageUnidade`, até a PAMP-339).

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

**Status:** ✅ **resolvido** (PAMP-280) — "Vamos manter como catálogo informativo": os
adicionais continuam **fora de qualquer total** e o cliente os escolhe à parte. **Sem mudança
de código**. O aviso de que os adicionais não estão incluídos no total existia só na página do
plano 4 e saiu com a PAMP-339, junto com o rodapé de cálculo; a página do cardápio nunca o
repetiu (residual registrado no §24 do `REGRAS-DE-NEGOCIO.md`). · **Dono:** Lucas Pamplona
(decidido em 2026-12-01).

---

## 12. Bônus "deslocamento até 25 km" nunca aplicado — `melhoria`

**Contexto (estado anterior à PAMP-298).** Os planos declaravam o bônus como campo
(`Plano.bonus`, `'Deslocamento até 25 km'`), mas ele nunca foi aplicado em cálculo. Desde o
estágio 10 (PAMP-232) o bônus é **impresso** no comparativo a partir de
`config.pdf.adicionais.limiteKmDeslocamento` (que deixou de ser write-only). A PAMP-298
removeu o campo `Plano.bonus` e os literais duplicados; hoje o texto do PDF e do toggle deriva
só da config. `validarDeslocamento` (código morto) foi removida.

**Opções.**
1. Renderizar o bônus no comparativo/capa e não aplicar nenhum cálculo (só promessa).
2. Usar o limite para isentar o deslocamento quando a cidade está na área e cobrar só
   acima de 25 km — exige distância real (não há mapa/API).
3. Remover o bônus dos planos e a config de km.

**Recomendação.** Opção 1 no MVP: o bônus é argumento de venda e o atendente controla o
valor manualmente. A opção 2 depende de distância real, que o app não tem. Registrar para
a v2.

**Status:** ✅ **resolvido** (PAMP-281) — opção 1: o bônus é **só promessa comercial**
(não isenta, não cobra, não é calculado por km); o valor do deslocamento é sempre o que o
vendedor digita. **Sem mudança de fórmula**; a limpeza dos literais "25 km" duplicados em
`src/services/planos.ts` (o número passa a vir só de
`config.pdf.adicionais.limiteKmDeslocamento`) foi **concluída na PAMP-298** (PR #33). ·
**Dono:** Lucas Pamplona (decidido em 2026-12-01).

---

## 13. Três mensagens de WhatsApp divergentes — `resolvido` (PAMP-232)

**Contexto.** Preview (`src/hooks/useRodizioAcoes.ts`, `src/hooks/useIlhaAcoes.ts`), Histórico
(`src/pages/History/index.tsx:116-129`) e o preview das Configurações
(`src/components/SettingsMensagem/index.tsx:29-40`) usam a mesma dupla canônica
`condicaoPagamento` + `mensagemWhatsApp`; o número de parcelas do texto vem de
`config.pdf.adicionais`. A única diferença entre Preview e Histórico é explícita: o
Histórico concatena "· total à vista a partir de R$ X" ao texto, como parâmetro de exibição
— não como uma segunda implementação. Desde a PAMP-334 o Preview da Ilha usa o mesmo
rótulo (`condicaoComTotalAvista`), para o total não ser lido como o parcelado.

**Opções.**
1. Uma única função `montarMensagemWhatsApp(...)` usada pelas três telas, derivando
   o número de parcelas do texto e o total da config.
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
1. Mostrar no Editor um resumo fixo com os 4 totais (valor à vista).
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

## 16. Grafia do badge do Premium: "evendos" × "eventos" — `bloqueante`

**Contexto.** No feedback do cliente (PAMP-303) o badge do plano Premium foi pedido com o
texto exato **"ideal para evendos corporativos"**, com "evendos". A revisão do PR #42
(PAMP-304) trocou para "eventos", por parecer erro de digitação; o PR #45 (PAMP-326) voltou
ao literal, porque o pedido era de texto exato. Hoje o PDF imprime **"ideal para evendos
corporativos"**, nas duas variantes (colorido e P&B).

**Por que importa.** É texto comercial que o cliente final lê no PDF. Se "evendos" for erro
de digitação, o orçamento sai com um erro de português; se for intencional, trocar seria
desobedecer ao pedido.

**Opções.**
1. Manter "evendos", o literal pedido (comportamento atual).
2. Trocar para "eventos".

**Recomendação.** Perguntar ao Lucas. É provavelmente um erro de digitação (opção 2), mas o
pedido foi de texto exato e não cabe a quem implementa decidir.

**Se ele confirmar "eventos", a troca vale para estes quatro lugares, juntos:**
`src/services/planos.ts` (`usoIdeal` do Premium), `tests/unit/pdf/badgesPlanos.test.ts`,
`tests/unit/services/planos.test.ts` e o item "Uso ideal" de
[`GLOSSARIO.md`](./GLOSSARIO.md). O teste do glossário em `badgesPlanos.test.ts` falha se o
glossário e o código divergirem.

**Status:** pendência aberta — o código segue o literal pedido · **Dono da decisão:** Lucas
Pamplona.

---

## 17. Renomear a chave persistida `config.pdf.precos[plano].parcelado` para `avista` — `melhoria`

**Contexto.** Desde a PAMP-330 o valor guardado em `config.pdf.precos[plano].parcelado` é o
**preço à vista** — não existe mais preço parcelado no app. O nome da chave ficou legado por
duas razões: (1) o tipo `ConfigPdfPrecos` (`src/types/config.ts:44-49`), o schema
(`src/schemas/configSchema.ts:47`) e a tela de Preços (`src/components/SettingsPrecos/index.tsx`)
usam a chave em todo lugar; (2) **renomear sem migração apagaria a lista de preços salva** de
quem já customizou — o sanitizador não encontra o campo novo e cai no default de fábrica.

**Opções.**
1. Manter o nome legado indefinidamente (comportamento atual), documentando a semântica.
2. Renomear para `avista` **com migração** da config já salva no `localStorage`
   (`mana-config:v1`): ler `parcelado` quando `avista` não existir, gravar no formato novo e
   manter a leitura tolerante a configs antigas.
3. Renomear sem migração e aceitar que quem customizou volta ao preço de fábrica.

**Recomendação.** Opção 2, em issue própria de refatoração (não muda nenhum valor cobrado).
A migração precisa cobrir config exportada/importada em JSON e a sanitização de leitura; a
opção 3 é inaceitável por perder configuração do cliente.

**Status:** pendência aberta — o nome está mantido de propósito desde a PAMP-330 · **Dono:**
time de frontend, em issue própria.

---

## 18. Arredondamento do rodízio e da Ilha: subtotal cru (rodízio) e desconto percentual em ponto flutuante — `decisão pendente` (PAMP-334)

**Contexto.** Desde a PAMP-334, `calcularTotais` arredonda `descontoAplicado` e `total` a
centavos com `arredondarCentavos` (`src/utils/money.ts:24-26`), pela representação decimal:
meio centavo sobe, como o `formatBRL` exibe. Ficaram de fora duas coisas, de propósito:

- **`subtotal` continua cru** (`calcularSubtotal`, `src/utils/calculo.ts:29-51`). Ele não
  aparece em nenhuma tela, mas arredondá-lo antes do desconto muda valores visíveis com os
  preços de fábrica: 62 de 7.680 combinações (4 planos × 40 adultos × 4 faixas de criança
  5–9 × 6 descontos percentuais × 2 deslocamentos). Exemplo: Livre s/ bebida, 1 adulto +
  1 criança 5–9, 12,5%. Sem arredondar o subtotal, o desconto sai R$ 11,02 e o total
  R$ 77,18; arredondando, o desconto sai R$ 11,03 e o total R$ 77,17 (o exato é 11,025).
- **Desconto percentual ainda arredonda em ponto flutuante** (`calcularDesconto`,
  `src/utils/calculo.ts:81-88`, ramo percentual em `:85`), como antes da PAMP-334. Num meio
  centavo, o desconto pode sair 1 centavo abaixo do meio para cima: 15% de R$ 3.529,50 dá
  R$ 529,42, e o exato (529,425) arredondado é R$ 529,43. Na grade de teste (10 preços × 40
  adultos × 3 faixas de criança × 2 deslocamentos × 12 descontos = 28.800 combinações),
  174 ficam 1 centavo abaixo, todas com desconto percentual.

**A Ilha tem o mesmo resíduo no desconto percentual.** O motor da Ilha (`calcularTotaisIlha`,
`src/utils/calculoIlha.ts`, independente do rodízio) calcula o desconto percentual com a mesma
fórmula em ponto flutuante do rodízio (`src/utils/calculoIlha.ts:40`, igual a
`src/utils/calculo.ts:85`). No rodízio, o `arredondarCentavos` de `src/utils/calculo.ts:64`
envolve esse resultado e não corrige o resíduo. Com base de R$ 3.529,50 e 15%, a Ilha dá
R$ 529,42 (o exato é 529,425). As linhas `src/utils/calculoIlha.ts:86` e `:88` usam
`Math.round(x * 100) / 100` em vez de `arredondarCentavos`, mas, com valores já em centavos, dão
o mesmo resultado: o resíduo vem só de `:40`. Não foi medido quantas combinações da Ilha
mudariam com a correção.

**Opções.**
1. Manter como está nos dois motores: o total exibido bate com o `main` nos preços de fábrica,
   e o resíduo fica documentado.
2. Trocar o `Math.round` do ramo percentual do desconto (`src/utils/calculo.ts:85` e
   `src/utils/calculoIlha.ts:40`) por `arredondarCentavos`, e arredondar o `subtotal` do rodízio
   (`src/utils/calculo.ts:29-51`). Isso corrige o resíduo nos dois motores, mas muda o desconto e
   o total exibidos: nas 62 combinações do subtotal (grade de 7.680) e nas 174 do desconto
   percentual (grade de 28.800), medidas no rodízio. Na Ilha, o número de combinações afetadas
   ainda não foi medido. Trocar `calculoIlha.ts:86` e `:88` por `arredondarCentavos` só
   uniformiza o código, sem mudar valor com entradas em centavos.

**Recomendação.** Decidir antes de mudar. Sem decisão, fica a opção 1 nos dois motores, que é o
que está no código.

**Status:** pendência aberta, sem mudança de código. **Dono:** Lucas Pamplona.

---

## Verificação de e-mail no cadastro

**Contexto.** O login/cadastro por e-mail e senha foi implementado no estágio 2 do epic
PAMP-288 (PAMP-291). Por decisão do MVP, **não há verificação de e-mail**: ao criar a conta,
o usuário já entra no app e usa todas as rotas, mesmo que o endereço não exista ou tenha
sido digitado errado.

**Por que importa.** Contas com e-mail inválido não conseguem recuperar senha e podem
dificultar o suporte; por outro lado, a verificação atrasa o primeiro acesso do atendente no
balcão.

**Opções.**
1. Manter sem verificação (comportamento atual).
2. Enviar e-mail de verificação, mas permitir uso imediato (aviso no app).
3. Bloquear as rotas até o e-mail ser verificado.

**Recomendação.** Opção 2 quando houver volume de contas: mantém a velocidade do primeiro
acesso e cria um sinal de qualidade do cadastro.

**Status:** pendência aberta (MVP segue na opção 1) · **Dono da decisão:** Lucas Pamplona.

---

## Imagens dos pacotes da Ilha configuráveis — `resolvido no app` (PAMP-299)

**Situação.** O tipo "Ilha de pizzas" (PAMP-295) usa **três artes temporárias** dos pacotes
(Lanchinhos Maná, Açaí Rodízio Essencial e Premium), embutidas em `src/pdf/assets/pacotes/`.
As artes **têm o preço impresso**; o app já renderiza o preço a partir de `config.pdf.ilha`,
então a imagem é só ilustração.

**O que entrou (PAMP-299).** O cliente **envia, troca e remove** a imagem de cada pacote em
Configurações → Imagens dos pacotes. O arquivo vai para o **Firebase Storage**
(`users/{uid}/pacotes/{pacoteId}`, JPG/PNG/WebP até 5 MB) e a URL fica em
`config.pdf.ilha.imagens`; editor e PDF resolvem a imagem por URL e o preço continua vindo da
configuração. Sem imagem (ou com URL quebrada), o app usa a arte padrão — nenhuma regra
comercial depende da imagem.

**Publicação concluída (PAMP-300, estágio 8).** O bucket foi habilitado e `storage.rules` e
`firestore.rules` foram **publicadas no projeto real em 2026-12-02**; o bucket tem **CORS**
aplicado (origem `*`, métodos `GET`/`HEAD`, `maxAgeSeconds` 3600), então o PDF baixa a imagem
via `fetch` sem cair no fallback. A verificação bate com o esperado: leitura anônima de
`users/probe` no Firestore devolve **403** e envio anônimo para `users/{uid}/pacotes/...` no
Storage também devolve **403** — ou seja, as regras estão fechadas para acesso anônimo. A
referência da imagem continua no `localStorage` junto da config; sincronizar a escolha entre
navegadores exige levar a config ao Firestore (issue própria, não incluída aqui).

**Status:** resolvido no app e publicado (PAMP-299 + PAMP-300) · **Dono da decisão:** Lucas Pamplona.

---

## Notas de ambiguidade encontradas na documentação

Itens que não são decisão comercial, mas que a documentação do epic supunha diferentes do
código real — registrados para quem for implementar as correções:

1. **Estrutura de pastas:** o repositório usa `src/services/` (dados comerciais e
   persistência), `src/contexts/` (providers) e `src/hooks/` (apenas hooks de consumo) desde
   o estágio 2; as antigas pastas de dados estáticos e de storage não existem mais.
2. **Números de linha:** as referências do corpo da issue apontam para um estado anterior
   dos arquivos. Este documento usa as linhas reais do código atual (pós-estágio 5).
3. **`PRODUCT.md` dizia** "Preços implícitos no PDF original (117,60 / 66,00 / 58,80 /
   78,50)" e "À vista = preço parcelado com 15% de desconto global". O `PRODUCT.md` foi
   atualizado na PAMP-331: o preço de tabela é o valor à vista e o app não modela
   parcelamento. Os antigos valores `avista` de `src/services/planos.ts` foram removidos
   na PAMP-267 e nunca entraram no cálculo.
4. **"Rascunho"** não estava descrito como janela de 5 minutos em nenhum documento —
   só no código.
