# Glossário de domínio — Maná Orçamentos

Vocabulário pt-BR usado no app, no PDF e neste repositório. Serve para quem nunca viu o
app entender rapidamente o que cada termo significa **neste produto** (não é um dicionário
genérico de pizzaria).

Os termos estão em ordem alfabética dentro de cada grupo. Onde existe um campo, uma chave
de config ou um trecho de código correspondente, ele é citado.

---

## 1. Pessoas e convidados

| Termo | Significado no app |
|---|---|
| **Adulto** | Pessoa de 10 anos ou mais; paga integralmente. O Editor mostra o texto "10+ anos contam como adulto" (`GuestBreakdown`). Campo: `convidados.adultos`. |
| **Adulto equivalente** | Número que entra na conta depois de aplicar os multiplicadores infantis. Não é o número de convidados. Ver "Equivalência de convidados" em `REGRAS-DE-NEGOCIO.md §2`. |
| **Criança 0–4** | Criança de 0 a 4 anos; **grátis** (multiplicador 0). Campo: `convidados.criancas0a4`. |
| **Criança 5–9** | Criança de 5 a 9 anos; paga **meia entrada** (multiplicador 0,5). Campo: `convidados.criancas5a9`. |
| **Convidados** | Bloco do orçamento com as três faixas etárias acima. No resumo da tela e da capa ele mostra o **total bruto de pessoas** (adultos + crianças), não o equivalente — por isso um orçamento pode dizer "30 pessoas" e cobrar por 25. |
| **Pessoa bruta** | Expressão usada neste documento para diferenciar o total simples (`adultos + crianças`) do "adulto equivalente". Aparece em divergências de PDF. |
| **Cliente** | Quem contrata o evento. No app, só `nome` e `whatsapp` (`Cliente`). Não há cadastro nem login. |
| **Contratante** | Termo do PDF de condições; é o cliente que assina o contrato. Equivale a "cliente". |
| **Atendente** | Usuário primário do app: funcionário da Maná no balcão, no celular ou desktop, que monta o orçamento e envia o PDF. Não é desenvolvedor nem designer. |

## 2. O orçamento

| Termo | Significado no app |
|---|---|
| **Orçamento** | Documento comercial de um cliente para um evento: dados do cliente, data/local, convidados, deslocamento, desconto, pagamento e os totais dos 4 planos. Saída final = PDF + mensagem de WhatsApp. Tipo: `Orcamento`. |
| **Orçamento salvo** | Orçamento arquivado no Histórico, **com os totais congelados** no momento em que foi salvo. Tipo: `OrcamentoSalvo` (`Orcamento & { totais }`). |
| **Rascunho** | Status removido na PAMP-267. O Histórico mostra apenas **Válido** ou **Expirado**. |
| **Válido** | Status do Histórico para orçamento ainda dentro da validade (`criadoEm + validade.horas`). |
| **Expirado** | Status do Histórico para orçamento fora da validade. O orçamento continua no histórico; só muda o rótulo. |
| **Validade** | Prazo em horas durante o qual o orçamento vale (padrão 48h). Configurável em Configurações. Calculada sempre como `data do orçamento + horas`, no PDF e no Histórico. |
| **Evento** | A festa/ocasião do cliente: `data`, `cidadeBairro` e `observacoes` (ex.: restrições alimentares). Não há horário nem número de convidados mínimo. |
| **Duplicar** | Criar uma cópia de um orçamento salvo, com novo `id`, nova data de criação e sufixo "(cópia)" no nome do cliente. |
| **Histórico** | Tela que lista os orçamentos salvos na máquina, agrupados por mês, com busca, abrir, reenviar no WhatsApp, duplicar e excluir. |

## 3. Planos e serviço

| Termo | Significado no app |
|---|---|
| **Plano** | Uma das 4 formas de servir/pagar o evento. `PlanoId = 'premium' \| 'livre-bebida' \| 'livre-sem-bebida' \| 'unidade'`. |
| **Premium** | Plano 1 (`premium`), o principal/recomendado. Inclui garçom para pizzas e bebidas, 1 pizzaiolo dedicado, 8 sabores premium com muçarela de búfala. Badge "RECOMENDADO". |
| **Rodízio Livre** | Plano 2 (`livre-bebida`). Rodízio com bebidas liberadas (refrigerante, suco, água). |
| **Rodízio sem bebida** | Plano 3 (`livre-sem-bebida`). Mesmo rodízio do plano 2, sem bebidas — o cliente leva ou contrata à parte. |
| **Pizzas por unidade** | Plano 4 (`unidade`). Cobrança **por pizza** (não por pessoa), em mesa fixa de self service. A quantidade é **sugerida** pelo app (0,6 pizza por adulto equivalente), mas o cliente paga pelo que sair do forno. |
| **Por pessoa** | Unidade de cobrança dos planos 1–3: preço × adultos equivalentes. |
| **Por pizza** | Unidade de cobrança do plano 4: preço × pizzas sugeridas. |
| **Preço de tabela (chave `parcelado`)** | Preço configurado por plano em `config.pdf.precos[plano].parcelado` e o único que entra na conta. O nome da chave é **legado**: desde a PAMP-330 o valor é o preço **à vista**. |
| **Preço à vista** | É o próprio preço de tabela — não há desconto em cima nem preço "de cartão" calculado pelo app (PAMP-328/PAMP-330). |
| **Preço por pessoa / Preço por pizza** | Campo do plano que representa o preço unitário **à vista**. No plano 4, o preço por pessoa existe na tabela mas o app cobra por pizza. |
| **Inclusos** | Lista do que cada plano oferece (garçom, bebidas, horas de serviço, descartáveis etc.). Aparece no comparativo do PDF. |
| **Bônus** | Vantagem comercial de deslocamento. É **global** (não é campo do plano; o antigo `Plano.bonus` foi removido na PAMP-298) e **é impresso** no comparativo a partir de `config.pdf.adicionais.limiteKmDeslocamento` (padrão 25 km). |
| **Destaques Premium** | Quatro blocos de texto ("O que muda no Premium") exibidos somente no card do Premium no comparativo. |
| **Tagline** | Frase curta de venda de cada plano (ex.: "A verdadeira pizzaria italiana no seu evento"). |
| **Badge** | Selo do card: `RECOMENDADO` (Premium), sobre a foto no PDF colorido e no corpo do card no P&B (que não tem foto), ou `MAIS VANTAJOSO` (previsto no tipo, não usado hoje). |
| **Uso ideal** | Destaque de ocasião de cada plano, exibido como badge no PDF: Premium ("ideal para evendos corporativos" — literal pedido pelo cliente, ainda aguardando a confirmação do Lucas: pendência #16 em [`PENDENCIAS-DE-PRODUTO.md`](./PENDENCIAS-DE-PRODUTO.md)), Rodízio Livre ("ideal para aniversários") e Pizzas por unidade ("ideal para eventos com outras opções de alimentos, como buffets ou aniversários de 15 anos"). Campo `Plano.usoIdeal`, consumido pelo comparativo e pela página do plano 4. |
| **Comparativo** | Página do PDF que coloca os planos 1, 2 e 3 lado a lado com total à vista e inclusos. |
| **Self service** | Formato do plano 4: mesa fixa, o convidado se serve; a equipe repõe as pizzas. |
| **Rodízio** | Formato dos planos 2 e 3: serviço livre e ilimitado por 3 horas, com garçom. |

## 4. Dinheiro e condições

| Termo | Significado no app |
|---|---|
| **Subtotal** | Valor do plano **antes** de deslocamento e desconto: adultos equivalentes × preço (ou pizzas × preço no plano 4). |
| **Deslocamento** | Adicional de transporte cobrado quando o evento é longe. É ligado por toggle e tem valor livre; entra em **todos** os planos, antes do desconto. |
| **Desconto manual** | Abatimento negociado no WhatsApp, informado no Editor como percentual (0–100%) ou valor absoluto (limitado à base). Aplica-se aos 4 planos do rodízio e ao total da Ilha, e **é impresso no PDF**: linha de desconto no comparativo e na tabela de totais da Ilha (a página do plano 4 deixou de imprimi-lo na PAMP-339). |
| **Desconto percentual** | Desconto em %, clampado a 0–100 e arredondado ao centavo. |
| **Desconto absoluto** | Desconto em R$, limitado ao valor da base (não deixa o total negativo). |
| **Base** | `subtotal + deslocamento`; é sobre ela que o desconto manual incide. |
| **Total** | `max(0, base − desconto aplicado)`. É o valor cheio; desde a PAMP-330 é também o valor à vista, pois o preço de tabela já é à vista. |
| **Total à vista** | Igual ao total (`totalAvista = total`): o preço de tabela já é à vista e nenhum desconto é aplicado em cima (PAMP-330). |
| **Parcela** | Valor informado pelo atendente ao negociar o cartão. O app **não** calcula parcela nem valor parcelado desde a PAMP-330. |
| **Parcelas** | Número que aparece apenas na frase da condição de pagamento ("parcelado em 10x no cartão"), configurável em `config.pdf.adicionais.parcelas` (padrão 10). Não entra em nenhum cálculo. |
| **Desconto à vista** | **Não existe mais** (PAMP-328/PAMP-330). O campo `config.pdf.adicionais.descontoAvista` saiu das Configurações e o valor à vista passou a ser o próprio total. |
| **Pix** | Forma de pagamento à vista. É um dos valores de `pagamento` (`'pix' \| 'parcelado'`); escolher Pix muda a frase da condição, não o valor — o total já é à vista. |
| **Adicional de entrada** | Opcional de cardápio: 2 centos de salgados + 2 kg de batata (padrão R$ 350). Só aparece no cardápio do PDF; nunca é somado a um total. |
| **Cento extra** | Opcional: cada cento de salgados adicional (padrão R$ 75). Também só textual. |
| **Quitação** | Regra do PDF: pagamento integral deve ser quitado 1 dia antes do evento. Não é validado pelo app. |
| **Hora extra** | Regra do PDF: evento que passa das 22h pode ter acréscimo. Não é calculado pelo app (não há horário do evento). |
| **Condição de pagamento** | Frase que resume a forma escolhida ("à vista no Pix" ou "parcelado em 10x no cartão"). A frase **não exibe valor** por si só: "à vista" descreve o total (que já é o valor à vista) e o valor parcelado é informado pelo atendente. No WhatsApp da Ilha e no reenvio pelo Histórico, a frase sai seguida do total à vista ("· total à vista a partir de R$ X"). Usada como `{condicao}` na mensagem. |

## 5. Cardápio e produto

| Termo | Significado no app |
|---|---|
| **Cardápio** | Página do PDF com os sabores salgados, doces e premium, além dos adicionais de entrada e cento extra. |
| **Sabor salgado / doce** | Itens das duas listas padrão do cardápio (21 salgados e 6 doces em `src/services/cardapio.ts`). Podem ser substituídos nas Configurações por listas customizadas; a substituição vale nas duas variantes do PDF. |
| **Sabor premium** | Sabores exclusivos do plano Premium, preparados com muçarela de búfala ("escolha 3 sabores"). Aparecem numa lista própria de 8 itens. |
| **Massa maturada** | Argumento de qualidade do produto: fermentação longa de **12h**, exibida em todos os materiais. |
| **Muçarela de búfala** | Ingrediente premium citado no cardápio e nos destaques. |
| **Forno a lenha / pedra** | Referência ao modo de assar; aparece em textos de venda, sem efeito no cálculo. |
| **Búfala** | Ver "Muçarela de búfala". |
| **Restrição alimentar** | Observação do evento (ex.: vegetariano, lactose); impressa como observação, sem alterar preço. |

## 6. Telas, PDF e técnica

| Termo | Significado no app |
|---|---|
| **Editor** | Página única de cada tipo (`/rodizio`, `/ilha`) onde o atendente preenche os dados e acessa preview, PDF, salvar e WhatsApp sem navegar. O formulário não exibe totais. |
| **Preview** | Painel modal aberto pelo botão **Abrir preview** dentro do Editor, com o resumo, a visualização do PDF real e os botões de download (colorido e P&B), salvar e enviar no WhatsApp. |
| **History / Histórico** | Tela `/history` com os orçamentos salvos. |
| **Settings / Configurações** | Tela `/settings` com empresa, validade, padrões, template de WhatsApp, preços, adicionais, capa e cardápio. |
| **PDF colorido** | Versão editorial com fundo escuro, imagens dos planos e cores da marca. Gerado por `OrcamentoPDF` (`src/pdf/pages/`). |
| **PDF P&B / preto e branco** | Versão para impressão econômica, fundo branco, cards contornados, sem imagens. Gerado por `OrcamentoPDFPrint` (`src/pdf/OrcamentoPDFPrint.tsx`), que reusa as mesmas páginas de `src/pdf/pages/` com o tema de impressão (`PRINT_THEME`). |
| **Capa** | Primeira página do PDF: cliente, data, local, convidados, validade, texto "Sobre a Maná" e promessas. |
| **Condições** | Última página do PDF: reserva, quitação, horário máximo, validade e contato. |
| **Página do plano 4 / Unidade** | Página do PDF dedicada ao plano por unidade. É uma amostra: mostra a tabela de preços por item (mesma da Ilha, sem estimar pizzas nem total) e pede orçamento próprio para contratar o plano 4. |
| **Template de WhatsApp** | Texto com variáveis que vira a mensagem enviada junto com o PDF. |
| **Variáveis do template** | `{nome}`, `{empresa}`, `{deData}`, `{emCidade}`, `{condicao}`, `{validadeHoras}`. |
| **Config** | Conjunto completo de configurações da pizzaria, salvo em `localStorage` sob `mana-config:v1` (inclui as URLs das imagens dos pacotes em `config.pdf.ilha.imagens`). Exportável/importável como JSON. |
| **`sanitizarConfig`** | Normalização da config na leitura (`src/schemas/configSchema.ts`): valida campo a campo com Zod e cai no default quando o valor é inválido; `obterConfig` regrava o resultado para o `localStorage` convergir. |
| **Estado (`State`)** | Dados do orçamento em edição no Editor. |
| **Totais por plano (`TotaisPorPlano`)** | Objeto com os totais calculados de `premium`, `livreBebida`, `livreSemBebida` e `unidade`. |
| **`localStorage`** | Armazenamento do navegador usado para **configuração e tema** (e para o **legado** de orçamentos + marcador de migração). Os orçamentos vivem no **Firestore**, por usuário (`users/{uid}/orcamentos/{id}`), e sincronizam entre dispositivos. |
| **Chave de storage** | Identificador da entrada no `localStorage`: `mana-config:v1` (config), `mana:theme` (tema), `mana-orcamentos:v1` (**legado**, só leitura pela migração) e `mana-orcamentos:migrado` (marcador de que o legado já foi importado). |
| **Snapshot / congelado** | Cópia imutável dos dados no momento do salvamento. No histórico, os `totais` são congelados. |
| **Tema** | `dark` (padrão) ou `light`; persistido em `mana:theme` e aplicado via `data-theme` no `<html>`. |
| **Fallback** | Texto substituto quando um campo está vazio (`'Cliente'`, `'A agendar'`, `'Local a combinar'`, `'A definir'`). |
| **Código morto** | Função/constante presente no repositório sem nenhum consumidor em produção (ex.: `BATE_LIMITE_HORAS`, `precoPizzaParcelado` — este continua declarado e nunca lido; a dívida é anterior à PAMP-330). |
| **Write-only** | Configuração que pode ser editada e salva, mas que nenhum fluxo de saída (tela, PDF, mensagem) lê. |


## 7. Ilha de pizzas (segundo tipo de orçamento)

| Termo | Significado no app |
|---|---|
| **Tipo de orçamento** | Modalidade comercial do documento: `'rodizio'` (rodízio em casa, 4 planos) ou `'ilha'` (Ilha de pizzas, por item). É o discriminante de `Orcamento`/`OrcamentoSalvo` e dos `totais`. |
| **Ilha de pizzas** | Segundo tipo de orçamento: o evento é montado **item a item** (pizzas, entrada, bebida livre, barraca de açaí, bebidas e equipe) mais **pacotes extras** de preço fechado. Página dedicada em `/ilha`. |
| **Item da Ilha** | Linha da tabela `Item / Quantidade / Valor individual / Valor total`. `IlhaItemId`: `pizza`, `bebidaLivre`, `entrada`, `barraca50/80/120`, `refrigerante`, `suco`, `pizzaiolo`, `ajudante`, `garcom`. |
| **Bebida livre** | Item cobrado em duas partes: **R$ 300,00 até 20 convidados** e **R$ 8,00 por convidado a mais**. A quantidade digitada é o número de convidados. |
| **Barraca de açaí** | Item de preço fechado por faixa de público: até 50 (R$ 650), até 80 (R$ 900) e até 120 (R$ 1.200). Não confundir com os **pacotes** de açaí. |
| **Pacote extra** | Item de preço fechado com composição própria e imagem: **Lanchinhos Maná**, **Açaí Rodízio Essencial** e **Açaí Rodízio Premium**. `IlhaPacoteId`. |
| **Imagem do pacote** | Ilustração do pacote extra. Por padrão é a arte temporária empacotada (`src/pdf/assets/pacotes/`); o cliente pode enviar a sua em Configurações. O **preço nunca** vem da imagem. |
| **Firebase Storage** | Bucket das imagens enviadas pelo cliente, em `users/{uid}/pacotes/{pacoteId}`. Regras versionadas em `storage.rules` (isolamento por `auth.uid`, imagem até 5 MB). |
| **`config.pdf.ilha.imagens`** | Mapa `IlhaPacoteId → URL` da imagem escolhida por pacote, salvo no `localStorage` junto da config. Vazio/ausente = usar a arte padrão. |
| **Catálogo (PDF)** | Páginas do PDF da Ilha que mostram **tudo o que está disponível** para contratar: o catálogo de itens (preços, faixas e deslocamento) e o catálogo dos três pacotes. No catálogo de pacotes, os contratados têm selo e total; os demais são oferta sem cobrança. |
| **Deslocamento da Ilha** | `{ ativo, valor }`, cobrado **uma vez por evento** e cobrindo todo o serviço. O valor é digitado no orçamento; ao ativar, sugere `config.pdf.ilha.deslocamentoPadrao.valor`. A tabela por região (Fortaleza/Messejana R$ 60; Eusébio/Caucaia R$ 100) é só referência no catálogo do PDF. |
| **Totais da Ilha** | `TotaisIlha`: linhas de `itens` e de `pacotes` (listas separadas; o `subtotal` soma as duas), `deslocamento`, `descontoAplicado`, `total`, `totalAvista` (igual ao `total`). |
| **Histórico por tipo** | Cada seção da navegação tem seu histórico (`/rodizio/historico`, `/ilha/historico`); a área `/orcamentos` mostra a lista global com filtro por tipo. |
