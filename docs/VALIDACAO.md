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
