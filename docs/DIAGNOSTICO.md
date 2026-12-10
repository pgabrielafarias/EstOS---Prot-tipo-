# EstOS — Diagnóstico do protótipo (Etapas 1 a 3)

Data: 10/12/2026 · Branch de trabalho: `Prototipo-v2` (criada a partir de `main` @ `0a1b92d`)

## Origem

Protótipo construído no Google AI Studio e exportado para este repositório. O código exportado é
completo: todas as telas, modais, regras e dados fictícios estão em `src/`. A diretriz do projeto é
**reproduzir**, não redesenhar: o código existente é preservado como está.

## Tecnologias

| Item | Versão instalada (via `package-lock.json`) |
|---|---|
| Node.js | 24.22.1 (`.nvmrc`) |
| React / React DOM | 19.3.1 |
| Vite | 8.4.2 |
| TypeScript | 7.0.2 |
| Tailwind CSS (`@tailwindcss/vite`) | 4.3.5 |
| lucide-react (ícones) | 0.546.0 |
| Fontes | DM Sans, Plus Jakarta Sans, JetBrains Mono (Google Fonts, via `index.html`) |

Dependências declaradas e **não usadas pelo código**, mantidas por decisão de 10/12/2026:
`@google/genai`, `express`, `dotenv`, `motion` (e `@types/express`, `tsx`, `autoprefixer`).

## Arquitetura

- SPA sem roteador: a tela ativa é o estado `nav.section` do contexto (`src/context/EstOSContext.tsx`),
  e a URL não muda.
- Seções: CRM (Clientes, Fornecedores, Propostas) e Contratos — Jurídico (Visão Geral, Gestão de
  Contratos, Controle). Cada lista abre o seu detalhe.
- Estado global e todas as ações de negócio em `EstOSContext.tsx`.
- Persistência **simulada**: `localStorage`, chave `estos_prototipo_v1`. O botão "Resetar" do menu
  lateral restaura `src/data/seedData.ts`. Não há backend, banco nem integração externa.
- Data de referência fixa: `REFERENCE_TODAY = '2026-12-09'` (`src/utils/formatters.ts`). Todos os
  prazos ("27 dias p/ vencer", vencidos etc.) são calculados a partir dela.
- Gráficos feitos à mão (SVG/CSS) em `src/components/legal/ExecutiveCharts.tsx` e
  `LegalOverviewView.tsx`, sem biblioteca.

## Mapa de telas e modais

| Tela | Componente | Modais |
|---|---|---|
| Clientes (lista / detalhe) | `crm/ClientsListView`, `crm/ClientDetailView` | `ClientFormModal`, `ProposalFormModal` |
| Fornecedores (lista / detalhe) | `crm/SuppliersListView`, `crm/SupplierDetailView` | `SupplierFormModal` |
| Propostas (lista / detalhe) | `crm/ProposalsListView`, `crm/ProposalDetailView` | `ProposalFormModal`, `ProposalDocPreviewModal` |
| Visão Geral | `legal/LegalOverviewView`, `legal/ExecutiveCharts` | — |
| Gestão de Contratos (lista / detalhe) | `legal/ContractsListView`, `legal/ContractDetailView` | `ContractFormModal`, `ContinuityAnalysisModal`, `ClosureChecklistModal`, `ObligationCompleteModal`, `ControlledDocModal` |
| Controle | `legal/ControlView` | os do detalhe + `ChecklistConfigModal` |

Componentes de UI compartilhados: `ui/Modal`, `ui/StatusBadge`, `ui/ToastContainer`, `layout/Sidebar`.

## Como rodar localmente

```powershell
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build
```

## Resultado da Etapa 3 (preparação)

| Verificação | Resultado |
|---|---|
| `npm install` | OK, 182 pacotes, 0 vulnerabilidades (requer `.npmrc`, ver DIVERGENCIAS D-02) |
| `npm run lint` | OK, 0 erros de tipo |
| `npm run build` | OK; avisos de `__dirname` no `vite.config.ts` e de bundle > 500 kB (não bloqueiam) |
| `npm run dev` + navegador | as 6 seções abrem; nenhum erro no console |

## Arquivos acrescentados na Etapa 3

Nenhum arquivo do protótipo foi alterado. Foram criados apenas:

- `package-lock.json`: trava as versões instaladas.
- `.npmrc`: `legacy-peer-deps=true` (D-02).
- `.nvmrc`: Node 24.
- `docs/DIAGNOSTICO.md`, `docs/DIVERGENCIAS.md`, `docs/VALIDACAO.md` (resultado da Etapa 5).
- `docs/referencia/*.png`: capturas do protótipo no AI Studio usadas como referência visual.
