# Layout do estOS no protótipo: onde fica cada peça

Referência principal: o repositório **estOS-base** (`EST-EBCO-Seabox-Techscan/estOS-base`, `main` em
`c7b08a2`, 09/12/2026), reproduzido sem trocar a tecnologia do protótipo. Onde ele e o artefato de design
(`DESIGN_ESTOS.md`) divergem, vale o estOS-base. Decisões e diferenças: `../DIVERGENCIAS.md` (D-10 a D-49).
Validação: `../VALIDACAO.md`.

Telas do Jurídico: `src/components/legal/ContractsListView.tsx` serve Pendentes (`modo="pendentes"`) e
Gestão de Contratos (`modo="gestao"`); `src/components/legal/ProcessosView.tsx` serve Processos › Ativos e
Encerrados (D-34 a D-39). Em qual tela cada contrato aparece é decidido pelo status em
`src/utils/situacoesDoContrato.ts`; CRM › Atividades é `src/components/crm/AtividadesView.tsx` (D-40 a D-49).

## Cores, tema e animações

`src/index.css`: as variáveis de `globals.css` do estOS-base em `:root` (claro) e `.dark` (escuro), o
mapeamento para o Tailwind em `@theme inline` (`bg-primary`, `text-muted-foreground`, `bg-atencao`,
`rounded-3xl` = 24px, `shadow-cartao` etc.), o fundo da página (`fundo-61`) e do menu (`fundo-do-menu`), a
escala tipográfica, o estilo base dos campos, o utilitário `tabela` e as animações em CSS
(`entrada-em-cascata`, `titulo-que-entra`, `bolinha-que-entra`, `janela-que-entra`). O `index.html` carrega
a fonte Geist e aplica o tema guardado antes de desenhar a página.

## Moldura (`src/components/layout/`)

| Arquivo | Peça do estOS-base |
|---|---|
| `Sidebar.tsx` | `menu-lateral.tsx`, `navegacao.tsx`, `barra-do-celular.tsx` e `rodape-do-menu.tsx`: trilho, coluna aberta, painel ao lado, barra do celular e folha do menu |
| `Cabecalho.tsx` | `cabecalho.tsx`, `controles-do-topo.tsx`, `botao-do-tema.tsx` e `abas-de-pagina.tsx` (`Aba`, `SubAba`) |
| `MolduraContext.tsx` | O tema claro ou escuro, guardado no navegador |
| `useIndicadorQueDesliza.ts` | A pílula do menu e o traço da aba que deslizam (lá, `motion`) |
| `navegacao.ts` | `menu.ts`: departamentos, itens, agrupadores (Jurídico › Contratos e Processos), ícones e atalhos da barra do celular |
| `LogoEstos.tsx` | Logo e brasão oficiais (`public/logo-estos-branco.svg`, `public/brasao-estos-branco.png`) |

## Componentes (`src/components/ui/`)

| Arquivo | Peça do estOS-base |
|---|---|
| `Botao.tsx` | `ui/button.tsx` (principal, laranja, contorno, secundário, fantasma, excluir, urgente, link) |
| `Selo.tsx` | `blocos/selo.tsx`; `StatusBadge.tsx` liga cada situação do protótipo a um tom |
| `CartaoDeNumero.tsx` | `blocos/cartao.tsx` e `acionavel.tsx` (o `Indicador`) |
| `EstadoVazio.tsx` | `blocos/estado-vazio.tsx` |
| `CaminhoDeEtapas.tsx` | `blocos/caminho-de-etapas.tsx` |
| `Modal.tsx` | `ui/dialog.tsx` (mesma API do protótipo; também exportada como `Janela`) |
| `ToastContainer.tsx` | Aviso flutuante nos tons do estOS-base |
