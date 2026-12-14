# EstOS — Validação do protótipo reconstruído (Etapa 5)

Data: 10/12/2026 · Branch: `Prototipo-v2` · Node 24.22.1 · `npm run dev` em http://localhost:3000

## Condições do teste

- Estado de referência: dados iniciais (`seedData.ts`) após "Resetar" (decisão D-03).
- Data de referência do sistema: 09/12/2026 (`REFERENCE_TODAY`, fixa no código).
- Perfil: Renata Moura (Jurídico).
- Referência visual: `docs/referencia/*.png` (capturas do AI Studio), comparadas a 1902 × 902 px.
- Código do protótipo **sem nenhuma alteração** em relação ao commit `0a1b92d`.

## Saúde técnica

| Verificação | Resultado |
|---|---|
| `npm run lint` (tsc) | OK, 0 erros |
| `npm run build` | OK (avisos D-07) |
| Erros no console durante todos os testes | 0 |

## Indicadores de referência (estado inicial)

Visão Geral, sem filtros: carteira **R$ 3.636.600,00** · total **9** · vigentes **6** · em elaboração
**1** · solicitações pendentes **0** (+1 aprovada no CRM) · próximos do vencimento **3** (+2 vencidos)
· obrigações do Jurídico **7** (1 atrasada) · reajustes pendentes **3** · continuidade pendente **4**.
Selo do Controle no menu: **19**. Gestão de Contratos: Clientes **5**, Fornecedores **4**.

## Resultado por tela e fluxo

| # | Item | Resultado |
|---|---|---|
| 1 | Navegação pelo menu: 6 seções e retorno às listas | OK |
| 2 | Visão Geral: filtro por empresa recalcula todos os indicadores (EBCO → 3 contratos, R$ 682.000,00) | OK |
| 3 | Visão Geral: clicar em "Contratos vigentes" abre Gestão de Contratos filtrada (4 clientes + 2 fornecedores = 6) | OK |
| 4 | Detalhe do contrato (CT-2026-0032): as 8 abas abrem com conteúdo e contadores | OK |
| 5 | Proposta aprovada (PROP-2026-0162) → "Encaminhar para Contratos" gera `SOL-2026-0001`; botão passa a "Encaminhada para Contratos" | OK |
| 6 | Gestão de Contratos → "Assumir" muda a solicitação para "Em análise" com responsável Renata Moura | OK |
| 7 | "Complementar dados" abre o formulário pré-preenchido pela proposta; ao avançar para "Em elaboração" gera o nº `CT-2026-0033` | OK |
| 8 | Controle → Continuidade → "Iniciar análise" mostra as 3 alternativas (novo contrato, termo aditivo, encerramento) | OK |
| 9 | Iniciar encerramento: motivo vem pré-preenchido; contrato vai a "Em encerramento" e o checklist abre | OK |
| 10 | Concluir encerramento com 5 itens obrigatórios pendentes é **bloqueado** com mensagem de erro | OK |
| 11 | Com os obrigatórios concluídos, o contrato é encerrado e o aviso de sucesso aparece | OK |
| 12 | Concluir obrigação documental gera Documento Controlado automaticamente (contador 4 → 5) | OK |
| 13 | "Configurar Checklist de Encerramento" (só na aba Continuidade) abre e fecha, com os 7 itens iniciais | OK |
| 14 | Novo cliente / novo fornecedor: salvar vazio é bloqueado pelos campos obrigatórios | OK |
| 15 | Detalhes de cliente e fornecedor abrem | OK |
| 16 | Proposta: 6 abas, "Gerar documento" abre a pré-visualização simulada | OK |
| 17 | "Criar nova versão": v1.0 → v2.0, situação volta a "Em elaboração"; resumo vazio usa texto padrão do código | OK |
| 18 | Troca de perfil de demonstração no menu lateral | OK |
| 19 | "Resetar" restaura exatamente o estado inicial | OK |

## Comparação visual com as capturas

| Aspecto | Resultado |
|---|---|
| Menu lateral (256 px, azul `#14366B`, seções CRM e Contratos — Jurídico, selo vermelho, rodapé de perfil) | igual |
| Largura do conteúdo (máx. 1440 px) e espaçamentos | igual |
| Tipografia (DM Sans, Plus Jakarta Sans nos títulos, JetBrains Mono em números e códigos) | igual; as 3 fontes carregam |
| Cartões de indicadores, gráficos de situação/empresa/tipo, tabela de contratos, quadro de continuidade | igual em estrutura, cores e ícones |
| Números exibidos | diferentes, por decisão (D-03): as capturas mostram um estado com registros criados no AI Studio |
| Contorno branco no item ativo do menu (capturas 3 e 4) | é o contorno de foco padrão do navegador, que aparece conforme a forma de interação; não há estilo correspondente no código (D-09) |

## Pendências

Nenhuma falha funcional ou visual encontrada. Não há correções a fazer na Etapa 6 além das
divergências registradas em `DIVERGENCIAS.md`, que dependem de decisão.

---

# Validação após aplicar o Design estOS

Data: 10/12/2026 · Branch: `design-estos` (a partir de `Prototipo-v2@a733223`) · mesmas condições
do teste acima (dados iniciais após "Resetar", perfil Renata Moura).

## Saúde técnica

| Verificação | Resultado |
|---|---|
| `npm run lint` (tsc) | OK, 0 erros |
| `npm run build` | OK (mesmos avisos de D-07) |
| Erros no console durante todos os testes | 0 |

## Indicadores de referência

Iguais aos do estado inicial: carteira **R$ 3.636.600,00** · 9 · 6 · 1 · 0 (+1 aprovada) · 3 (+2
vencidos) · 7 (1 atrasada) · 3 · 4 · selo do Controle **19**.

## Os 19 testes de fluxo

Os 19 itens da tabela acima foram repetidos e todos passaram, com os mesmos resultados (EBCO → 3
contratos e R$ 682.000,00; vigentes → 4 + 2; 8 abas do CT-2026-0032, agora no cabeçalho;
PROP-2026-0162 → `SOL-2026-0001` → "Em análise" → `CT-2026-0033`; continuidade com 3 alternativas;
encerramento bloqueado com 5 obrigatórios pendentes e concluído depois; documento controlado 4 → 5;
checklist com 7 itens; formulários vazios bloqueados; proposta com 6 abas, prévia e v1.0 → v2.0;
troca de perfil; "Resetar").

Observação: "Resetar" restaura os dados, mas não volta o perfil de demonstração escolhido. O
comportamento é o do código original (`resetDemoData` não mexe no perfil) e não foi alterado.

## Moldura

| Item | Resultado |
|---|---|
| Menu aberto de 320px, logo centralizado, grupos com seta, item ativo em `sidebar-accent`, selo do Controle | OK |
| Recolher pelo botão do cabeçalho → 64px, só ícones (nome no `title`) e brasão; a escolha volta ao recarregar | OK |
| Cabeçalho grudado ao rolar (≥768px), ladrilho de 44px com o ícone da tela, título, descrição e ações à direita | OK |
| Ações descem para baixo do título quando não cabem (ex.: detalhe da proposta) | OK |
| Coluna da página sem largura máxima, 24px dos lados e 48px no pé, fundo `fundo-painel` | OK |
| 375px: menu vira faixa no topo, itens numa linha que rola (o ativo fica à vista); cabeçalho rola junto; página sem rolagem lateral | OK |
| 375px: tabela rola dentro do cartão com a coluna de ação presa; janela de formulário cabe na tela; etapas do contrato ficam de pé | OK |

---

# Validação após aplicar o layout do estOS-base

Data: 10/12/2026 · Branch: `design-estos` · referência: `estOS-base@c7b08a2` · mesmas condições dos
testes acima (dados iniciais após "Resetar", perfil Renata Moura).

## Saúde técnica

| Verificação | Resultado |
|---|---|
| `npm run lint` (tsc) | OK, 0 erros |
| `npm run build` | OK (mesmos avisos de D-07) |
| Erros no console durante todos os testes | 0 |

## Os 19 testes de fluxo

Todos repetidos e aprovados, com os mesmos números: indicadores 9 · 6 · 1 · 0 · 3 · 7 · 3 · 4, carteira
R$ 3.636.600,00, contador do menu 19; EBCO → 3 contratos e R$ 682.000,00; vigentes → 4 + 2; 8 abas do
CT-2026-0032; PROP-2026-0162 → `SOL-2026-0001` → "Em análise" (Renata Moura) → `CT-2026-0033`; continuidade
com 3 alternativas e motivo pré-preenchido; encerramento bloqueado com 5 obrigatórios e concluído depois;
documentos controlados 4 → 5; checklist com 7 itens, botão só na aba Continuidade; cadastros vazios
bloqueados (2 campos obrigatórios); detalhes de cliente e fornecedor com a seta de voltar; proposta com 6
abas, prévia e v1.0 → v2.0 ("Em elaboração"); troca de perfil; "Resetar".

## Moldura, tema e telas

| Item | Resultado |
|---|---|
| Trilho de 72px: brasão oficial, ícone por departamento, departamento atual destacado, ponto laranja de pendência | OK |
| Mouse no ícone do departamento mostra os itens ao lado; navegar por esse painel funciona | OK |
| Clique abre a coluna de 300px por cima da página, com o logo oficial, o departamento aberto e o contador laranja (19); a pílula branca desliza até o item atual | OK |
| Cabeçalho: ícone da tela, seta de voltar nos registros, título numa linha, descrição, ações, botão do tema, abas e segundo nível com o traço que desliza | OK |
| Tema escuro: Visão Geral, Gestão de Contratos, detalhe do contrato e Controle legíveis; a escolha volta ao recarregar | OK |
| Botão laranja nas 9 telas listadas em D-29 | OK |
| 375px: barra no pé com 4 atalhos e "Menu", pílula no item atual, contador 19 no Controle; folha do menu com logo, lista e rodapé; página sem rolagem lateral; selo do registro desce de linha | OK |
| Janela de edição do contrato sobre o véu desfocado | OK |

---

# Validação da nova navegação do Jurídico

Data: 14/12/2026 · Branch: `design-estos` · dados iniciais após "Resetar", perfil Renata Moura.

| Verificação | Resultado |
|---|---|
| `npm run lint` (tsc) e `npm run build` | OK (mesmos avisos de D-07) |
| Erros no console | 0 |
| Menu: CRM e Jurídico; Jurídico › Visão Geral, Contratos (Pendentes, Gestão de Contratos, Controle 19), Processos (Ativos, Encerrados) | OK |
| Os 6 itens do Jurídico abrem a tela certa e ficam acesos no menu | OK |
| Agrupadores abrem e fecham na coluna e na folha do celular; painel ao lado do trilho mostra os três níveis e navega | OK |
| Visão Geral sem mudança: 9 · 6 · 1 · 0 · 3 · 7 · 3 · 4, carteira R$ 3.636.600,00 | OK |
| Gestão de Contratos: Clientes 5 / Fornecedores 4, sem solicitações; "Contratos vigentes" → 4 + 2; CT-2026-0032 com 8 abas e seta para Gestão de Contratos | OK |
| Fluxo: PROP-2026-0162 encaminhada → cartão "Solicitações pendentes" (1) da Visão Geral abre Pendentes com `SOL-2026-0001` "Solicitação pendente" (ausente da Gestão) → "Assumir" → continua em Pendentes como "Em análise" → "Abrir" (seta "Voltar a Pendentes") → "Complementar dados" → `CT-2026-0033` "Em elaboração" → seta volta a Gestão de Contratos, que lista o CT-2026-0033 → Pendentes vazia | OK |
| Pendentes sem abas de parte e sem "Novo contrato"; filtros Todos / Solicitação pendente / Em análise | OK |
| Processos ativos e encerrados: título, descrição e aviso, sem dados | OK |
| 375px: barra no pé igual à anterior; folha do menu com os três níveis; Processos › Encerrados pela folha; sem rolagem lateral | OK |
| Controle não foi alterado (Reajustes, Continuidade, Documentos Controlados, Obrigações) | OK, abre igual |
