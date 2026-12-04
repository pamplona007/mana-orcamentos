# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React 19 + TypeScript strict, conforme `~/Documents/projects/CLAUDE.md`. SCSS Modules (sem Tailwind). React Hook Form + Zod. @react-pdf/renderer para geração do PDF. @tabler/icons-react. React Router (página única de edição com preview + Histórico). Playwright E2E. Deploy Vercel, repo GitHub.

## Users

**Primary:** atendentes da Maná Pizzas & Eventos, no balcão, durante o expediente (celular ou desktop). Geram um PDF por cliente. Não são designers nem programadores. Precisam terminar em 1-2 minutos.

**Secondary (futuro):** clientes finais, se o sistema evoluir para autoatendimento via link público. Fora de escopo agora.

## Product Purpose

Substituir o PDF atual "Orçamento Maná Pizzas: 25 pessoas.pdf" (genérico, não destaca o Premium, exige edição manual de campos como adultos/0-4/5-9). A nova versão é uma ferramenta interna que produz um orçamento editorial pronto pra enviar no WhatsApp, com cálculo automático dos totais e destaque visual real entre os 4 planos.

Sucesso = o atendente preenche os dados, escolhe o plano, gera o PDF, manda no WhatsApp, e o cliente responde "fechado". Sem idas e vindas pra ajustar números.

## Positioning

O PDF antigo trata os 4 planos como opções equivalentes em um único quadro de texto. O novo design **convence**: o Premium tem tratamento visual de produto principal (cor wine, badge animado, "Por que Premium" expandido), os 3 outros são alternativas claras. Os totais já saem calculados a partir dos convidados e dos preços configurados, então o PDF mostra o Premium como produto principal e o cliente compara valores fechados, em vez de 4 preços soltos no papel.

## Operating Context

- Cada orçamento = um cliente, um evento, uma data
- Atendente pode editar valores manualmente em conversa (data, bairro, observações)
- PDF é anexo no WhatsApp + texto de follow-up
- Validade: 48h a partir da data do orçamento (editável para renovar)
- Quitação: 1 dia antes do evento
- Após 22h o valor pode sofrer alteração (hora extra)
- Histórico de orçamentos fica no **Firestore do usuário autenticado** (Firebase), lido via React Query — o mesmo atendente vê os mesmos orçamentos em qualquer navegador
- Login por **e-mail + senha** via Firebase Auth (estágio 2 do epic PAMP-288); **sem verificação de e-mail** no MVP — ver pendência em `docs/PENDENCIAS-DE-PRODUTO.md`

## Capabilities and Constraints

**Confirmed:**
- 4 planos: Premium c/ bebida, Livre c/ bebida, Livre s/ bebida, Por unidade
- Preços implícitos no PDF original (calculados de cabeça: 117,60 / 66,00 / 58,80 / 78,50)
- Preço de tabela = valor à vista (sem desconto calculado em cima); o app não modela parcelamento — o valor parcelado é informado pelo atendente
- Adicional entrada (2 centos salgados + 2kg batata) R$ 350, cento extra R$ 75
- Bônus incluso: deslocamento até 25 km
- Multiplicador crianças 5-9 anos: meia (confirmado pelo Lucas em 2026-12-01, PAMP-274)
- Multiplicador crianças 0-4 anos: grátis (confirmado pelo Lucas em 2026-12-01, PAMP-274)

**Deliberately undecided:**
- ~~Persistência entre atendentes~~ — resolvido no epic PAMP-288: Firestore por usuário, isolado pelas regras de segurança
- Login (Firebase Auth com e-mail/senha — implementado; sem verificação de e-mail no MVP)

## Brand Commitments

- Nome: **Maná Pizzas & Eventos** (preservado)
- Tagline do PDF: "Pizzas de longa maturação – fermentação à frio" (preservar)
- Fotos reais das pizzas devem ser fornecidas pelo cliente; **até lá, placeholders locais**
- WhatsApp é o canal de entrega final (texto gerado pelo app)
- Vibe: "trattoria editorial": pasta italiana moderna encontra revista de gastronomia, escuro, quente, gera fome. Conforme Lucas: "premium, com pizzas gerando fome, cores quentes, escuras, com cores vivas para destaque"

## Evidence on Hand

- PDF atual: `/home/pamplona/.var/app/org.telegram.desktop/data/TelegramDesktop/tdata/temp_data/Orçamento Maná Pizzas e Eventos - 25 pessoas.pdf` (extraído pra `/tmp/mana.txt` nesta sessão)
- Não há logo/foto oficial disponível
- Não há histórico de conversas de venda
- Não há analytics

**Futuro trabalho NÃO pode fabricar:** depoimentos, número de clientes atendidos, ranking de sabores, tempo de mercado, prêmios da pizzaria. Tratar como ausência e não inventar.

## Product Principles

1. **O atendente termina em 2 minutos**. Qualquer fricção é falha. Auto-save, defaults sensatos, validação silenciosa.
2. **O Premium precisa parecer Premium**. O app convence, não apenas informa. Comparação lado-a-lado é obrigatória; o Premium tem tratamento diferenciado real.
3. **PDF é o produto**. Não é export de tela. Tipografia editorial, hierarquia clara, fechamento comercial com validade e condições.
4. **Sem dependência de backend próprio**. Firebase (Auth + Firestore) é o backend gerenciado: orçamentos por usuário na nuvem, sem servidor dedicado; config e tema seguem locais.

## Accessibility & Inclusion

- WCAG AA mínimo (contraste, foco visível, ARIA em toggles e stepper)
- Mobile-first (atendente pode estar no celular)
- pt-BR único idioma no MVP
