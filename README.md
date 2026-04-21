# Organizador IA 📄✨

> Aplicação web que transforma PDFs de orçamentos, faturas e cotações em dados estruturados prontos para planilha — usando o Google Gemini 2.5 Flash.

**🔗 App online:** [information-organizer-gemini.vercel.app](https://information-organizer-gemini.vercel.app/)

---

## 🎯 O problema

Setores de compras e engenharia recebem dezenas de cotações em PDF toda semana, cada fornecedor com um layout diferente. Para consolidar e comparar propostas, alguém precisa digitar manualmente item a item em uma planilha — um trabalho lento, repetitivo e propenso a erros.

Este projeto automatiza essa etapa: o usuário faz upload do PDF, a IA extrai os campos relevantes (item, produto, modelo, quantidade, unidade, preços, fornecedor, número da proposta) e devolve uma tabela pronta para exportar ou colar no Excel/Google Sheets.

## ✨ Funcionalidades

- **Extração estruturada com IA** — envia o PDF diretamente para o Gemini 2.5 Flash com um schema JSON definido, garantindo sempre a mesma estrutura de saída
- **Preview interativa** com soma automática dos totais para validação rápida
- **Exportação para Excel** (`.xlsm`) com larguras de coluna pré-ajustadas
- **Copiar para clipboard** em formato TSV, pronto para colar em qualquer planilha
- **Chave de API do usuário** — a chave fica no `localStorage` do próprio navegador, nunca passa pelo servidor do app
- **Feedback de processamento** passo a passo (lendo arquivo → enviando para IA → concluído)

## 🏗️ Arquitetura

```
┌──────────────┐      ┌──────────────────┐      ┌──────────────┐
│  PDF upload  │ ───> │  App (React/TS)  │ ───> │ Gemini 2.5   │
└──────────────┘      │  base64 encoding │      │ Flash API    │
                      └──────────────────┘      └──────┬───────┘
                             ▲                         │
                             │   JSON estruturado      │
                             └─────────────────────────┘
                                        │
                                        ▼
                          ┌──────────────────────────┐
                          │  Tabela + export .xlsm / │
                          │  TSV para clipboard      │
                          └──────────────────────────┘
```

Decisões de design que vale destacar:

- **Client-side only.** Não há backend próprio. O PDF é convertido para base64 no navegador e enviado direto ao endpoint do Gemini. Isso simplifica o deploy (basta uma hospedagem estática) e elimina qualquer custódia de arquivos do usuário.
- **Chave de API fornecida pelo usuário.** Em vez de eu bancar a API, cada pessoa usa a própria chave gratuita do Google AI Studio. O trade-off é consciente: troca "frictionless onboarding" por privacidade (a chave nunca sai do navegador) e sustentabilidade do projeto como demo.
- **Schema JSON no prompt.** O `geminiService` instrui o modelo a devolver um array tipado, o que reduz drasticamente a necessidade de parsing defensivo no frontend.

## 🛠️ Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript |
| Build | Vite |
| Estilização | Tailwind CSS |
| Ícones | Lucide React |
| IA / LLM | Google Gemini 2.5 Flash |
| Export de planilhas | SheetJS (`xlsx`) |
| Deploy | Vercel |

## 🚀 Rodando localmente

```bash
# Clone
git clone https://github.com/bdoliveira1993-dev/information_organizer_gemini.git
cd information_organizer_gemini

# Instale dependências
npm install

# Rode em modo dev
npm run dev
```

A aplicação abre em `http://localhost:5173`. No primeiro acesso, cole sua chave do Gemini (gere gratuitamente em [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)) e pronto.

## 📦 Como usar

1. **Configure a API** — clique na engrenagem e cole sua chave do Google Gemini. Ela fica salva só no seu navegador.
2. **Upload do PDF** — arraste ou selecione um arquivo (orçamento, cotação, fatura).
3. **Processamento** — o app mostra o progresso em tempo real enquanto a IA analisa o documento.
4. **Revisão e export** — confira a tabela de preview, valide o total somado e exporte para `.xlsm` ou copie para colar no Excel/Sheets.

## 🚧 Limitações conhecidas

- PDFs escaneados (imagem pura, sem camada de texto) dependem da qualidade do OCR nativo do Gemini — em digitalizações ruins, a extração pode falhar
- Layouts muito atípicos (tabelas com células mescladas complexas, múltiplas tabelas por página) podem exigir ajustes no prompt
- O app processa um arquivo por vez — não há batch nem histórico persistente

## 🗺️ Roadmap

- [ ] Histórico de extrações (armazenamento local)
- [ ] Processamento em lote de múltiplos PDFs
- [ ] Mapeamento automático para banco de dados de materiais (integração com catálogo de insumos)
- [ ] Comparativo entre cotações do mesmo escopo
- [ ] Suporte a outros formatos além de PDF (imagens, Excel)

## 📝 Licença

MIT — sinta-se livre para usar, adaptar e contribuir.

---

## 🇬🇧 English version

### AI Organizer

A web app that turns PDF quotes, invoices, and proposals into structured spreadsheet data — powered by Google Gemini 2.5 Flash.

**🔗 Live demo:** [information-organizer-gemini.vercel.app](https://information-organizer-gemini.vercel.app/)

### The problem

Procurement and engineering teams receive dozens of PDF quotes every week, each vendor using a different layout. Consolidating and comparing proposals usually means manually typing each line item into a spreadsheet — slow, repetitive, error-prone work.

This project automates that step: upload the PDF, the AI extracts the relevant fields (item, product, model, quantity, unit, unit/total price, vendor, proposal number), and returns a table ready to export or paste into Excel/Google Sheets.

### Features

- **Structured AI extraction** — sends the PDF to Gemini 2.5 Flash with a defined JSON schema for consistent output
- **Interactive preview** with automatic total calculation for quick validation
- **Excel export** (`.xlsm`) with pre-adjusted column widths
- **Copy to clipboard** in TSV format, ready to paste anywhere
- **User-supplied API key** — stored only in the user's browser `localStorage`, never transits through any server
- **Step-by-step processing feedback**

### Design choices

- **Client-side only.** No backend of my own. The PDF is base64-encoded in the browser and sent straight to Gemini. Static hosting, no file custody.
- **User provides the API key.** Instead of covering the API costs myself, each person uses their own free key from Google AI Studio. Conscious trade-off: less frictionless onboarding in exchange for privacy and project sustainability as a demo.
- **JSON schema in the prompt.** The `geminiService` instructs the model to return a typed array, which drastically reduces defensive parsing on the frontend.

### Stack

React 19 + TypeScript, Vite, Tailwind CSS, Lucide React, Google Gemini 2.5 Flash, SheetJS, Vercel.

### Running locally

```bash
git clone https://github.com/bdoliveira1993-dev/information_organizer_gemini.git
cd information_organizer_gemini
npm install
npm run dev
```

Open `http://localhost:5173` and paste your Gemini key (free at [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)).

### Known limitations

- Scanned PDFs (pure image, no text layer) depend on Gemini's native OCR quality
- Very unusual layouts (complex merged cells, multiple tables per page) may need prompt tuning
- Processes one file at a time — no batch or persistent history

### Roadmap

- Extraction history (local storage)
- Batch processing of multiple PDFs
- Auto-mapping to a materials database
- Side-by-side comparison of quotes for the same scope
- Support for other formats (images, Excel)

### License

MIT.

---

Built with ❤️ by [Bruna Oliveira](https://github.com/bdoliveira1993-dev)
