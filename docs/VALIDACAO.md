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

---

# Validação do fluxo e da Gestão de Contratos

Data: 14/12/2026 · Branch: `design-estos` (sobre o commit `b721060`) · dados iniciais após "Resetar", perfil Renata Moura.

| Verificação | Resultado |
|---|---|
| `npm run lint` (tsc) e `npm run build` | OK (mesmo aviso de tamanho de D-07) |
| Erros no console | 0 |
| Visão Geral com os dados iniciais: 9 · 6 · 1 · 0 · 3 · 7 · 3 · 4, carteira R$ 3.636.600,00 | OK, sem mudança |
| Informações pendentes: PROP-2026-0162 encaminhada → SOL-2026-0001 → Assumir → pendência "Confirmar CNPJ de faturamento" → contrato em "Informações pendentes" e atividade aberta para Carlos Eduardo em CRM › Atividades (contador 1) → "Responder" → atividade concluída (verde), pendência verde com a resposta, contrato de volta a "Em análise" | OK |
| Fluxo em Pendentes: Em análise → Em elaboração (gera CT-2026-0033) → Em análise do cliente, sempre em Pendentes | OK |
| Congelamento: "Encaminhar para renegociação" com justificativa → contrato "Congelado" em Pendentes, proposta "Pendente de negociação", total de contratos igual (10) | OK |
| Retorno da V2: nova versão v2.0 → Aprovar → "Reencaminhar ao Jurídico" → o mesmo CT-2026-0033 volta a "Solicitação pendente" com v2.0, versões recebidas v2.0 e v1.0, período de congelamento fechado; continua um único contrato para a proposta | OK |
| Assinatura: Assumir → Em elaboração → Em análise do cliente → "Pendente de assinatura (vai para Gestão)" → seta "Voltar a Gestão de Contratos · Clientes", menu aceso em Gestão → Assinado → Vigente | OK |
| Gestão de Contratos com os dados após o fluxo: Clientes 6, Fornecedores 3; o fornecedor CF-2026-0008 (Em elaboração) aparece em Pendentes | OK |
| Termo aditivo de cliente privado (CT-2026-0032): Iniciar análise de continuidade → "Análise de continuidade" → aditivo com documento "Proposta" → "Negociação do aditivo"; contrato sem mudança de término e valor durante Pendente, Elaboração, Análise e Pendente de assinatura; "Registrar assinatura" → término 14/04/2027 → 05/01/2028, valor R$ 485.000,00 → R$ 5.000.000,00, aditivo assinado nos Arquivos, histórico registrado, contrato "Vigente"; total de contratos igual | OK |
| Termo aditivo de fornecedor (CF-2026-0003) com "Ofício" → "Ofício em negociação" | OK |
| Cliente público: Natureza alterada para "Pública" no cadastro (Mineradora Vale Verde) → aditivo de CT-2024-0011 mostra "Ofício (cliente público)" | OK |
| Novo contrato (CT-2025-0019): "Iniciar novo contrato" → cadastro travado em "Solicitação pendente" → SOL-2026-0002 em Pendentes, ligado ao anterior; CT-2025-0019 em "Solicitar encerramento" | OK |
| Dados antigos no navegador: aditivo "Em assinatura" vira "Pendente de assinatura"; lista de atividades criada vazia | OK |
| Controle abre com as quatro abas; 375px: Atividades pela folha do menu, sem rolagem lateral, barra do pé igual | OK |
| Cadastro do contrato sem "Rescisão e Penalidades" (novo e edição); editar e salvar o CT-2026-0032 mantém os cinco textos de rescisão e penalidades já gravados | OK |
| Cor da identificação em Pendentes: SOL-2026-0001 amarelo em "Solicitação pendente" → "Assumir" → azul na mesma hora, sem recarregar → pendência registrada: amarelo em "Informações pendentes" → resposta do Comercial: azul de novo em "Em análise" → CT-2026-0033 azul em "Em elaboração" e "Em análise do cliente" → cinza em "Congelado"; Gestão de Contratos toda em azul | OK |
| Alertas de controle na Gestão (dados iniciais, data de referência 09/12/2026): CT-2023-0009 Vigente com Reajuste, Renovação e Encerramento vencidos (vermelho, os três); CT-2025-0019 e CF-2025-0012 Vigentes com os três próximos (laranja); CT-2025-0031 "Renovação próxima"; CT-2024-0011 "Em encerramento" com "Encerramento vencido"; CT-2026-0032 e CF-2026-0003 "Nenhum alerta" (verde); CF-2022-0003 encerrado "Não aplicável" (cinza). Contadores e filtros iguais; Pendentes sem a coluna nova | OK |
| Cenários 1, 2 e 5 com dados alterados só no navegador e depois restaurados: reajuste do CT-2026-0032 em 01/11/2026 → só "Reajuste vencido"; limite de manifestação do CT-2025-0031 em 20/11/2026 → só "Renovação vencida"; CF-2026-0003 sem término e sem reajuste → "Sem prazos definidos" (cinza) e card com linhas cinza; situação "Vigente" mantida em todos | OK |
| Card "Próximos vencimentos" do CT-2023-0009: Término 30/09/2026 "Vencido há 70 dias", Renovação 15/08/2026 "Vencido há 116 dias", Reajuste (IGP-M) 01/10/2026 "Vencido há 69 dias" e Garantia Contratual "Vencido há 70 dias", todos em vermelho | OK |
| Consistência com o Controle: Continuidade com CT-2023-0009 em Vencidos, CT-2025-0019 em Até 30 dias, CT-2025-0031 em 31 a 90 dias e CT-2026-0032 acima de 90 dias, iguais aos alertas de Encerramento. Reajuste do CT-2023-0009 passado a "Em formalização" no Controle → continua "Reajuste vencido"; passado a "Concluído" → o alerta sai, contrato continua "Vigente". Decisão "Termo aditivo" registrada → renovação verde "Decisão registrada" | OK |
| Obrigações atrasadas, data do computador 14/12/2026, com uma obrigação de teste "Providenciar seguro garantia" (prazo 13/12/2026) no CT-2026-0032 e o prazo da obrigação de continuidade do CT-2025-0019 em 10/12/2026, só no navegador: Controle › Obrigações (Clientes) com Total 6, Pendentes 3, Em andamento 0, Atrasadas 3, Concluídas 0; "Providenciar seguro garantia" Pendente + Vencida (linha vermelha); ART 22/12/2026 só Pendente; CT-2025-0019 Em andamento + Vencida; CT-2023-0009 Pendente + Vencida; cartão "Atrasadas" filtra exatamente essas três; Visão Geral "3 atrasada(s)" | OK |
| Conclusão depois do prazo: "Concluir" na obrigação de seguro vencida → Concluída, sem "Vencida"; Atrasadas 2, Concluídas 1 | OK |
| Card "Pendências" do CT-2026-0032: "Providenciar seguro garantia" [Jurídico] · Prazo 13/12/2026, Pendente + Vencida, em vermelho; seguro 18/12/2026 e ART 22/12/2026 "Dentro do prazo", Pendente em laranja; "Ver" abre a aba Obrigações | OK |
| Alteração do prazo: ART passada para 12/12/2026 → Pendente + Vencida no Controle; Atrasadas 4, Pendentes 2; Visão Geral "4 atrasada(s)". Dados de demonstração restaurados depois | OK |
| Documento vencido (data do computador 14/12/2026, só no navegador): conclusão da obrigação "Providenciar contratação de seguro garantia contratual (5%)" do CT-2026-0032 pela janela, com AP-2026-77410, emissão 09/12/2026 e vencimento 12/12/2026 → documento gravado "Ativo", ligado à obrigação e ao contrato. Aba Documentos Controlados do contrato: "Vencido · Vencido há 2 dias"; Resumo › Próximos vencimentos: "Apólice de Seguro · 12/12/2026 · Vencido há 2 dias" em vermelho; card Pendências com a apólice em vermelho; Controle › Documentos Controlados (Clientes): "Vencido · Vencido há 2 dias", Total 5, Vigentes 1, Próximos 1, Vencidos 3; cartão "Vencidos" e filtro "Vencido (status)" com as mesmas três linhas | OK |
| Próximo e vigente: AP-99201-BRASA (05/01/2027) "Próximo do vencimento · Vence em 22 dias" em laranja; CNEN-SP-4491/2026 (20/04/2027) "Ativo" em verde. Obrigação continua Concluída e o contrato Vigente com o documento vencido | OK |
| Substituição: AP-2026-77410 → AP-2027-00118 (vencimento 12/12/2027), mesmo número recusado com aviso. Anterior "Substituído" com o histórico mantido, novo "Ativo" com "Substitui o Nº AP-2026-77410"; os dois ligados à obrigação de origem. Controle: Total 6, Vigentes 2, Vencidos 2; o substituído saiu de Próximos vencimentos e de Pendências | OK |
| Renovação: CG-2025-8831 (vencido há 75 dias) renovado com vencimento 10/01/2027 → "Próximo do vencimento · Vence em 27 dias"; Vencidos 1, Próximos 2; histórico com os dados anteriores; aviso "Situação atualizada para Próximo do vencimento" | OK |
| Baixa: ART-MG-2024-77120 (vencido há 14 dias) → "Baixado", vencimento 30/11/2026 mantido; Vencidos 0. Visão Geral: Vigentes 3, Próximos 3, Vencidos 0, Baixados/Cancelados 2. Fornecedores: Total 3, Vigentes 1, Próximos 1 (Vence em 19 dias), Vencidos 0. Dados de demonstração restaurados depois | OK |
| Solicitação pendente em janela: PROP-2026-0162 encaminhada → SOL-2026-0001 → "Abrir no Jurídico" (proposta) leva a Pendentes com a janela "Complementar / Editar SOL-2026-0001" aberta, dados da proposta preenchidos (cliente, CNPJ, objeto, valor R$ 312.000,00, 2 itens, 1 anexo), Situação "Em análise" e responsável Renata Moura → "Cancelar" mantém "Solicitação pendente" → linha mostra "Assumir" e "Abrir cadastro" → "Abrir cadastro" abre a mesma janela, sem mudar de tela | OK |
| Salvar a janela: tipo e gestor preenchidos → "Salvar alterações" → registro "Em análise" em Pendentes, responsável Renata Moura, histórico "Dados contratuais complementados / atualizados" → botão volta a "Abrir" e leva à página do contrato ("Voltar a Pendentes") | OK |
| Variação: dados restaurados, novo encaminhamento → código SOL-2026-0001 no card da proposta e código na lista de Pendentes abrem a janela → Situação trocada para "Em elaboração" → CT-2026-0033 numerado, "Em elaboração" em Pendentes. Dados de demonstração restaurados depois. Não testado no navegador: a proteção da página do contrato (não há caminho na tela para abrir a página de um registro pendente) e os links do detalhe do cliente e de CRM › Atividades, que usam a mesma função | OK |
| Integração CRM × Jurídico (perfil Jurídico, Renata Moura): PROP-2026-0162 encaminhada → aviso verde com "Abrir no Jurídico" → lista de propostas: "Aprovada" e, abaixo, "Contrato Pendente" com SOL-2026-0001; PROP-2026-0148 (CT-2026-0032 vigente) mostra "Aprovada" e "Contrato Vigente" | OK |
| Perfil Comercial (Carlos Eduardo): aviso verde mantido e sem "Abrir no Jurídico"; códigos SOL como texto na proposta e na lista; em Jurídico › Pendentes, "Abrir cadastro" e "Assumir" recusados com "Acesso restrito ao Jurídico" (solicitação continua "Solicitação pendente", sem janela); em Gestão de Contratos, "Novo contrato de cliente" e o código CT-2026-0032 também recusados | OK |
| Sincronização (Jurídico): cadastro salvo como "Assinado" → CT-2026-0033, lista ainda "Contrato Pendente", proposta "Aprovada", um só contrato vinculado → página do contrato, situação "Vigente" → troca para Mariana Costa (Comercial) com a página aberta: aviso "Acesso restrito ao Jurídico" → "Voltar para Propostas": PROP-2026-0162 "Aprovada" e "Contrato Vigente"; demais propostas sem mudança. Dados de demonstração restaurados depois. Não testados no navegador: os links do detalhe do cliente, do fornecedor e de CRM › Atividades para o Comercial (usam o mesmo componente) e "Contrato Encerrado" | OK |
| Sequência de Pendentes, teste 1: PROP-2026-0162 encaminhada → "Abrir no Jurídico" leva a Pendentes sem janela, com o aviso "Solicitação ainda não assumida" → SOL-2026-0001 "Solicitação pendente" só com "Assumir"; código e objeto sem link | OK |
| Testes 2 a 4: "Assumir" → "Em análise", responsável Renata Moura, data e hora gravadas, aviso "Assumida por Renata Moura em 15/12/2026 09:50" → só "Abrir cadastro" → janela existente sobre Pendentes com cliente, CNPJs, objeto e valor da proposta, situação travada em "Em análise" → "Cancelar": janela fecha, registro "Em análise" sem cadastro, um só registro, "Abrir cadastro" mantido | OK |
| Testes 5 e 6: tipo, gestor e signatário preenchidos → "Salvar alterações" → "Cadastro concluído · registro do contrato liberado", mesmo registro, ainda "Em análise" e sem nº → botão "Abrir registro do contrato" → página com as 8 abas e os dados salvos → "Avançar para Em elaboração (gerar nº)" → CT-2026-0033. Atalho com o cadastro pendente: "Abrir no Jurídico" da proposta abre a janela em Pendentes, não a página. Dados de demonstração restaurados depois. Não testado no navegador: contrato de fornecedor e novo contrato da continuidade (mesma regra) | OK |
| Renegociação, cenário 1: PROP-2026-0162 encaminhada, assumida e cadastrada → "Encaminhar para renegociação Comercial" → janela com SOL-2026-0001, PROP-2026-0162 · v1.0, os 5 motivos e a justificativa; botão desabilitado até preencher os dois → contrato "Congelado" com motivo e justificativa no congelamento e no histórico; proposta "Necessário reavaliação" com os eventos de devolução e de mudança de situação | OK |
| Cenários 2 e 3 (perfil Carlos Eduardo): a proposta só mostra "Criar nova versão" e "Cancelar proposta"; "Alterar itens" oculto → cancelamento com o botão desabilitado sem motivo → "Cancelada", motivo na tela e no histórico, nenhuma ação comercial; o contrato SOL-2026-0001 passou a "Encerrado" com o evento no histórico; a lista mostra "Cancelada" e "Contrato Encerrado" (comportamento substituído por D-77, ver a linha abaixo) | OK |
| Cenários 4 e 5: "Criar nova versão" → formulário "Nova versão — Proposta PROP-2026-0162", v2.0, "Em elaboração" e vínculos travados, dados da v1.0 → desconto 5%, prazo 35 dias e valor unitário alterados → um só registro da proposta; v2.0 ativa com "Alterado em relação à v1.0: valor total, desconto geral, custo dos itens e prazo de entrega"; v1.0 "Necessário reavaliação", R$ 312.000,00, com os dados originais; "Ver dados da versão" abre a v1.0 só para leitura → todas as ações de volta → Registrar envio → Aprovar → "Reencaminhar ao Jurídico" | OK |
| Cenários 6 e 7: 10 contratos antes e depois; a mesma SOL-2026-0001 voltou a "Solicitação pendente", vínculo na v2.0, valor R$ 288.277,50 e prazo de 35 dias, versões recebidas v2.0 e v1.0, congelamento encerrado → como Renata: só "Assumir" → "Abrir cadastro" com os dados da v2.0 e a situação travada → salvar → "Abrir registro do contrato"; o histórico mostra os dois atendimentos. Conversão dos dados antigos: proposta salva como "Pendente de negociação" abriu como "Necessário reavaliação". Dados de demonstração restaurados depois | OK |
| D-77, cancelamento com contrato congelado (15/12/2026): contrato SOL-2026-0001 congelado à espera de PROP-2026-0162 → perfil Carlos Eduardo → "Cancelar proposta", aviso "será cancelado" → motivo → proposta "Cancelada", contrato **"Cancelado"** (não "Encerrado"), congelamento fechado, eventos "Contrato cancelado · proposta cancelada pelo Comercial" e "Contrato SOL-2026-0001 cancelado no Jurídico" → lista do CRM: "Cancelada" e "Contrato Cancelado" → perfil Renata: aparece em Gestão de Contratos com "Cancelado" e prazos "Não aplicável", mesmo com término vencido; filtro "Cancelado" disponível → detalhe sem seletor de situação, sem Continuidade nem checklist, "Sem vencimentos futuros" → Visão Geral e contador do menu iguais com e sem o contrato → registro salvo como "Encerrado" por esse motivo convertido para "Cancelado" ao recarregar. Lint e build OK. | OK |
| D-78, Tratativas (15/12/2026): CT-2026-0032 com dados já salvos no navegador → a seção aparece entre Status e Objeto com 3 exemplos (selo "Exemplo"), destaque na de 11/12/2026 15:20 e "Ver tratativas anteriores (2)" em ordem decrescente → "+ Registrar tratativa" abre a janela com Renata Moura e a data e hora atuais só para leitura → salvar vazio mostra "Informe a descrição da tratativa." e não grava → salvar com descrição: janela fecha, contador 4, novo destaque, anterior passa ao histórico, aviso "Tratativa registrada" → situação, Histórico do contrato, pendências (4) e atividades inalterados; nenhum outro contrato recebeu tratativa → perfil Beatriz Lima: a janela mostra Beatriz → "Cancelar" não grava → CT-2025-0019 mostra "Nenhuma tratativa registrada". Lint e build OK. Tratativa de teste removida depois (exemplos mantidos). | OK |
| D-79, reorganização do contrato (15/12/2026): PROP-2026-0162 encaminhada (Carlos) e assumida (Renata), cadastro salvo → página em Em análise: cabeçalho sem lista de status, com "Complementar dados", "Encaminhar para renegociação Comercial" e "Avançar para Em elaboração (gerar nº)"; Resumo sem o bloco de análise; card Pendências com o campo de registro → aba Dados contratuais: card "Informações comerciais recebidas do CRM" (somente leitura) acima do "Cadastro contratual" → registrar pendência: Informações pendentes, aviso no card de status, sem avançar/voltar → "Atendida": volta para Em análise → avançar: Em elaboração e CT-2026-0033 gerado → "Voltar para Em análise" sem motivo mostra "Informe o motivo do retorno."; com motivo volta e grava o motivo no histórico → renegociação: Congelado, dados do congelamento no card de status, só "Editar" no cabeçalho, proposta "Necessário reavaliação", um único contrato para a proposta → CF-2026-0008 (sem proposta, Em elaboração): sem voltar nem renegociar; avançar até Pendente de assinatura (vai para Gestão), Assinado e Vigente; em Vigente sem avançar, com "Voltar para Assinado" e Continuidade. Console sem erros. Lint e build OK. Dados do navegador restaurados depois. | OK |
| D-80, prazo calculado (16/12/2026): "Novo contrato de cliente" → datas padrão 16/12/2026 a 08/12/2027 → prazo 11 → início 09/12/2026 e término 08/11/2027 → **11** → término 08/12/2027 → 12 → início vazio → campo vazio → início 01/01/2028 (depois do término) → campo vazio → 31/01/2027 a 27/02/2027 → 1 → janela fechada com Cancelar, nada salvo. Console sem erros. Lint e build OK. | OK |
| D-81, campos numéricos (16/12/2026): "Novo contrato de fornecedor" → Valor total vazio com "R$ 0,00" → digitar 1500,50 → sai como **R$ 1.500,50**, volta como 1500,50 → selecionar tudo e digitar 100 → R$ 100,00 → apagar → vazio; item: Qtd 12 apagada até vazio → 5 → seta ↑ → 6; Valor unit. vazio → 250 → R$ 250,00; Qtd vazia + "Formalizar cadastro" → aviso "Informe a quantidade (mínimo 1) de todos os itens do contrato." e nada salvo (9 contratos antes e depois); Qtd 0 → ao sair vira 1 → Cancelar. Editar CF-2026-0003 → R$ 198.000,00, itens 36 × R$ 4.200,00 e 36 × R$ 1.300,00, Prazo 36, Antecedência 60 → Cancelar. Reajuste do CF-2026-0003 → Percentual 4,85 → 5,5 → seta ↑ → 5,51 → apagar → vazio → 1.234,567 fica 1.234,56 → Cancelar. Console sem erros. Lint e build OK. Proposta, oportunidade, aditivo e validade da obrigação usam o mesmo componente e só passaram por lint/build. | OK |
| D-82, custos e coligadas na proposta (16/12/2026), com backup dos dados restaurado ao final: Carlos Eduardo → "Nova proposta" → item 1 "Scanner SVX 6040" R$ 100.000,00, coligada Techscan; custos "Aquisição de equipamento" 1 × R$ 60.000,00 e "Frete internacional" (categoria nova) 2,5 × R$ 4.000,00 → custo R$ 70.000,00, resultado R$ 30.000,00, margem 30,0% → item 2 "Instalação e comissionamento" R$ 20.000,00 com coligada vazia + desconto geral 10% → "Salvar proposta" bloqueado com "Informe a coligada responsável de todos os itens da proposta." (propostas 5 → 5) → coligada EBCO, custo "Mão de obra" 40 × R$ 150,00 e um componente vazio → resumo R$ 108.000,00 / R$ 76.000,00 / R$ 32.000,00 / 29,6%, "Itens por coligada" Techscan e EBCO → salvo com os custos certos e sem o componente vazio → aba Itens com coluna Coligada e bloco interno com os mesmos valores → "Gerar documento" sem custos nem coligadas → aprovada e encaminhada → SOL-2026-0001 com coligada e custos nos 2 itens → aba Itens do CT-2026-0032 (coligadas inseridas para o teste) com a coluna Coligada → dados restaurados (5 propostas, 9 contratos). Edição da PROP-2026-0170 (antiga, EBCO): itens abrem com coligada EBCO, "Coligadas envolvidas: EBCO · 2 itens" → Cancelar. Console sem erros no carregamento final. Lint e build OK. Não testado no navegador: descrição automática de nova versão e a nota do desconto geral (incluída depois do teste). | OK |
| D-83, obrigações do contrato sem separação (16/12/2026): Renata Moura → Gestão de Contratos → CT-2026-0032 → aba Obrigações (4) → uma só tabela com 4 linhas: 2 do Jurídico (Renata Moura e Beatriz Lima, com "Executar / Concluir"), Engenharia (Em andamento, "—") e Financeiro (Pendente, "—"); sem os títulos de quadro separados. `npm run lint` e `npm run build` sem erros. | OK |
| D-84, moeda por item da proposta (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos): Carlos Eduardo → "Nova proposta" → "Scanner de Raio X" USD US$ 15.000,00, "Instalação" BRL R$ 3.500,00, "Kit de peças" EUR € 800,00 → cada item com o símbolo no rótulo ("Valor unit. (US$)"), no campo e no total; rodapé "Totais da proposta por moeda: R$ 3.500,00 · US$ 15.000,00 · € 800,00" e resumo interno com uma linha por moeda → Scanner Qtd 2 e Desc 10% → **US$ 27.000,00** → Kit de peças EUR→GBP → **£ 800,00** (número mantido, sem conversão) → volta a EUR → salvar: PROP-2026-0171 com `moeda` USD/BRL/EUR em cada item e versão com totais por moeda (`valorTotal` 3.500) → detalhe: cabeçalho e rodapé com os três totais empilhados, coluna Moeda, custos por moeda → "Editar": moedas e valores recarregados → custo "Aquisição de equipamento" 2 × US$ 9.000,00 no Scanner → custo US$ 18.000,00, resultado US$ 9.000,00, margem **USD 33,3%**, BRL e EUR 100,0% → salvar: histórico "Valor atual: R$ 3.500,00 · US$ 27.000,00 · € 800,00" → "Gerar documento": símbolo por item, "Valor Total da Proposta por moeda", sem custos → lista de propostas com os três valores → Aprovada (ajuste direto nos dados de teste) → "Encaminhar para Contratos": SOL-2026-0001 com Valor total R$ 3.500,00, `totaisPorMoeda` BRL/USD/EUR e moeda, coligada e custos de cada item; Pendentes com os três valores; Renata Moura → Assumir → cadastro com aviso "Soma só dos itens em reais… US$ 27.000,00 · € 800,00" e rodapé com os três valores (cancelado). CT-2026-0032 com 1 item em USD injetado para teste → lista e cabeçalho "R$ 485.000,00 / US$ 390.000,00", aba de itens com coluna Moeda. Proposta só em BRL (PROP-2026-0170, edição cancelada): "Valor total da proposta: R$ 240.000,00", margem "100,0%" sem código de moeda, como antes. Console sem erros; `npm run lint` e `npm run build` sem erros. Não testado no navegador: descrição automática de nova versão com troca de moeda. | OK |
| D-85, signatários do cliente entre CRM e Jurídico (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos, 2 contatos no cliente): (1–2) Carlos Eduardo → "Nova proposta" para Logística Portuária Atlântico → busca "Marc" → Marcelo Rezende; depois Fernanda Albuquerque → os dois na lista com e-mail, telefone e cargo do cadastro, CPF "Não informado"; (3) "Cadastrar novo contato" com "MARCELO   rezende" + Enter → bloqueado "Já existe um contato deste cliente com o mesmo nome: Marcelo Rezende…" (o Enter não enviou a proposta) → Juliana Prado, CPF digitado 12345678909 → "123.456.789-09" → salvo, formulário da proposta intacto; (4) contato gravado no cliente (3 contatos, os 2 anteriores sem alteração) e histórico "Contato cadastrado pela proposta comercial"; busca pelo CPF "456.789" + Enter → Juliana adicionada; (6) salvar: PROP-2026-0171 com 3 signatários e `contatoId`; aba "Dados da proposta" com a tabela; "Editar" → trocar o cliente → signatários retirados com aviso (cancelado); (5) segunda "Nova proposta" para o mesmo cliente → lista com Marcelo, Fernanda e Juliana, nenhum pré-selecionado (cancelada); (7–8) Aprovar → "Encaminhar para Contratos": SOL-2026-0001 com proposta de origem, cliente e os 3 signatários (dados e contato de origem), "Aguardando confirmação"; histórico da solicitação cita os signatários; (9) Renata Moura → Assumir → "Abrir cadastro": seção com os 3 signatários preenchidos; (11) "Registrar divergência" com justificativa e "Solicitar correção ao Comercial" → "Com divergência", "Confirmar signatários" desabilitado → salvar: contrato em "Informações pendentes", pendência e atividade para Carlos Eduardo; proposta mostra a divergência ao Comercial; Carlos Eduardo informa o CPF de Marcelo no cadastro do cliente (coluna CPF no detalhe do cliente) e retira Fernanda na proposta → contrato recebe Marcelo (com CPF) e Juliana, "Aguardando confirmação", histórico com recebimento original, divergência e atualização; Carlos responde a atividade → "Em análise"; página do contrato mostra a conferência só para leitura; cadastro com situação "Pendente de assinatura" → bloqueado "Confirme os signatários do contratante…"; Renata registra divergência sem pedir ao Comercial → "Corrigir dados" muda o cargo de Juliana → "Aguardando confirmação · dados corrigidos pelo Jurídico", "Ver dados originais recebidos do CRM" com o cargo antigo; (10) "Confirmar signatários" → "Confirmado por Renata Moura em 16/12/2026 17:19" → salvar: `confirmadoPor`/`confirmadoEm` gravados e representantes do Contratante = os 2 confirmados (CPF mascarado); avanço pela página até "Pendente de assinatura" (CT-2026-0033) liberado; (12) cargo e e-mail de Marcelo alterados no cadastro do cliente → contrato mantém "Diretor de Operações" e o e-mail anterior. `npm run lint` e `npm run build` sem erros; console sem erros na página (um erro de recarregamento a quente do contexto durante a edição, de carregamento anterior). Não testado no navegador: reencaminhamento de proposta renegociada com signatários; nova versão da proposta com troca de signatários. | OK |
| D-86, conferência dos signatários sem divergência (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos): signatários incluídos nos dados de teste em PROP-2026-0162 (Marcelo Rezende, Fernanda Albuquerque) e PROP-2026-0170 (Gustavo Nogueira, proposta marcada como Aprovada); Carlos Eduardo → "Encaminhar para Contratos" nas duas → SOL-2026-0001 e SOL-2026-0002 com os signatários em "Aguardando confirmação". **Cenário 1 (sem alterações):** Renata Moura → Assumir SOL-2026-0002 → "Abrir cadastro": só "Editar signatários" e "Confirmar signatários" (sem "Registrar divergência") → Confirmar → "Confirmado por Renata Moura em 16/12/2026 17:34" → salvar: `confirmadoPor`/`confirmadoEm` gravados, representante do Contratante = Gustavo, histórico "recebidos do CRM" e "confirmados pelo Jurídico" com dados completos, nenhuma pendência ou atividade. **Cenário 2 (correção e confirmação):** Assumir SOL-2026-0001 → "Editar signatários" → CPF de Marcelo 98765432100 → "987.654.321-00", cargo de Fernanda "Diretora de Suprimentos", "Adicionar signatário" → salvar com nome vazio → "Informe o nome de todos os signatários." → Paulo Teixeira, CPF 111.222.333-96, e-mail, "Procurador" (Enter não enviou o cadastro) → "Salvar signatários": "Aguardando confirmação · dados corrigidos pelo Jurídico", "Ver dados originais recebidos do CRM"; histórico "Marcelo Rezende: CPF de vazio para "987.654.321-00"; Fernanda Albuquerque: cargo de "Gerente de Suprimentos" para "Diretora de Suprimentos"; incluído Paulo Teixeira (…)"; proposta e lista recebida sem alteração → salvar o cadastro sem confirmar → avanço pela página até "Em análise do cliente" (CT-2026-0033) → "Pendente de assinatura" bloqueado com "Signatários não confirmados"; Carlos Eduardo retira Fernanda na proposta → proposta com 1 signatário, contrato mantém os 3 da correção (sem novo recebimento); Renata → Editar → Confirmar → "Editar signatários" na lista confirmada → telefone de Paulo → volta para "Aguardando confirmação" (histórico "Paulo Teixeira: telefone de vazio para "(11) 3030-4040"") → Confirmar → salvar → avanço para "Pendente de assinatura" liberado; representantes do Contratante = os 3 conferidos (CPF mascarado; Paulo sem contato do cliente); contatos do cliente sem alteração; nenhuma pendência ou atividade criada. `npm run lint` e `npm run build` sem erros; console sem erros. | OK |
| D-87, empresa representante e coligadas envolvidas no cabeçalho do contrato (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 9 contratos): 4 contratos de teste com proposta de origem e EBCO como representante → (1) itens EBCO, EBCO: "EMPRESA REPRESENTANTE · EBCO", sem linha de coligadas; (2) itens EBCO, Techscan: "EBCO · Coligadas envolvidas: Techscan"; (3) itens EBCO, Techscan, Seabox: "EBCO · Coligadas envolvidas: Techscan, Seabox"; (4) itens Seabox, EBCO, Techscan, Seabox, Techscan e um sem coligada: "EBCO · Coligadas envolvidas: Seabox, Techscan" (sem repetição); CT-2026-0032 (Techscan, itens antigos sem coligada): só "Techscan"; CT-2025-0019 (sem proposta): "EMPRESA / ORIGEM · Seabox · Contrato direto", como antes; número da proposta mantido no cabeçalho superior ("Proposta PROP-2026-0148 (v2.0)"); estilo conferido: empresa 14px/500 escura, coligadas 12px/400 cinza, iguais às demais colunas do resumo, sem corte do texto. `npm run lint` e `npm run build` sem erros; console sem erros. | OK |
| D-87, troca da empresa representante na renegociação (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos): Carlos Eduardo encaminha PROP-2026-0162 (Techscan) → SOL-2026-0001 com Techscan; solicitação posta em "Em análise" pelos dados (atalho do teste) → Renata: "Encaminhar para renegociação Comercial" → Congelado; Carlos: "Criar nova versão" (empresa travada, conforme D-75) com itens EBCO e Seabox → v2.0 → "Editar" → Empresa fornecedora EBCO → salvar → Aprovar → "Reencaminhar ao Jurídico" → contrato em "Solicitação pendente" com empresa EBCO, itens EBCO e Seabox, contratada sem alteração (Techscan Inspeção e Segurança Industrial S.A.), histórico "… Versão anterior v1.0 preservada no histórico. Empresa representante alterada de Techscan para EBCO. …"; página do contrato: "EMPRESA REPRESENTANTE · EBCO · Coligadas envolvidas: Seabox", cabeçalho superior "Proposta PROP-2026-0162 (v2.0)". `npm run lint` e `npm run build` sem erros; console sem erros novos. | OK |
| D-88, várias propostas comerciais no contrato de cliente (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos): propostas de teste aprovadas para Logística Portuária Atlântico — PROP-2026-0901 (EBCO; itens EBCO em BRL e Seabox em USD; com 1º faturamento, vencimento, periodicidade, vigência, período mínimo e prazos por item) e PROP-2026-0902 (Seabox; item Techscan em EUR) — e PROP-2026-0903 para Termasul. **Teste 1:** novo contrato de cliente → "Vincular" PROP-2026-0903 → formulário preenchido como antes (título, contratante, contratada EBCO) → CT-2026-0035 com o vínculo e histórico "Propostas vinculadas: PROP-2026-0903 (v1.0)"; cabeçalho "Empresa representante · EBCO". **Testes 2, 3 e 4:** novo contrato → PROP-2026-0162, depois só aparecem as do mesmo cliente (0903 some) → 0901 e 0902 → três blocos separados; campos únicos e contratada em branco, com aviso; itens com a coligada de cada um; totais "R$ 396.000,00 · US$ 20.000,00 · € 5.000,00" sem soma entre moedas → CT-2026-0033 com 5 itens marcados com a sua proposta, cabeçalho "Propostas PROP-2026-0162 (v1.0), PROP-2026-0901 (v1.0), PROP-2026-0902 (v1.0)", "Empresa representante · Techscan, EBCO, Seabox", seção "Propostas comerciais vinculadas" com 3 blocos e coluna "Proposta" na aba de itens; Pendentes com "PROP-2026-0162 (v1.0) +2". **Teste 5:** novo contrato sem proposta, título e contratante digitados → CT-2026-0034 salvo, "Empresa / Origem · Contrato direto". **Teste 6:** "Editar" CT-2026-0033 → "Remover vínculo" PROP-2026-0902 → salvar → 2 vínculos, 4 itens, totais BRL e USD, cabeçalho "Techscan, EBCO · Coligadas envolvidas: Seabox", histórico "Vínculo com a proposta PROP-2026-0902 removido"; PROP-2026-0902 continua Aprovada no CRM e volta a aparecer para vincular. **Teste 7:** Carlos Eduardo → "Encaminhar para Contratos" PROP-2026-0902 → SOL-2026-0001 com o vínculo, itens (EUR) e dados; Renata → Assumir → "Abrir cadastro": bloco da proposta já presente e campos preenchidos, sem nova seleção. **Teste 8:** recarregar a página e abrir CT-2026-0033 → propostas, blocos, itens e totais mantidos. **Renegociação:** "Encaminhar para renegociação Comercial" pede "Proposta a renegociar *" → PROP-2026-0901 → só ela fica "Necessário reavaliação" (0162 segue Aprovada); Carlos: "Criar nova versão" (campos novos carregados) → sensor US$ 9.000,00, vencimento "45 dias após o faturamento", instalação "10 dias após a entrega" → v2.0 ("…valor unitário dos itens, prazos dos itens e vencimento do pagamento"), v1.0 guardada com os campos novos → Aprovar → "Reencaminhar ao Jurídico" → vínculo 0901 em v2.0, só os itens dela atualizados, 0162 e o título do Jurídico mantidos, totais R$ 396.000,00 · US$ 18.000,00, versões recebidas com a proposta. **Fornecedor:** "Novo contrato de fornecedor" com as mesmas seções de antes. `npm run lint` e `npm run build` sem erros. | OK |
| D-89, "Cadastrar contrato" em Pendentes › Fornecedores (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos): Renata Moura → Jurídico › Pendentes → aba Clientes sem botão de cadastro; aba Fornecedores com "+ Cadastrar contrato" no canto superior direito, no mesmo estilo do botão da Gestão → clique abre "Novo Contrato de Fornecedor (Cadastro Manual)" com as mesmas seções do formulário da Gestão (Identificação e responsáveis; Partes e representantes legais / signatários; Objeto contratual e condições principais; Produtos, serviços e equipamentos; Vigência, renovação e reajuste), sem seção de propostas → título "Fornecimento de cabos (teste D-89)" → "Formalizar cadastro" → um único registro novo (9 → 10 contratos), CF-2026-0009, tipo Fornecedor, "Em elaboração", sem proposta, histórico "Contrato cadastrado diretamente no Jurídico"; a página do contrato abre com a aba "Arquivos do contrato"; o contrato aparece em Pendentes › Fornecedores (regra de situações). `npm run lint` e `npm run build` sem erros. | OK |
| D-90, expiração automática da proposta (16/12/2026), com backup dos dados restaurado ao final (dados idênticos ao backup: 5 propostas, 9 contratos): dados de teste → PROP-2026-0155 Enviada com validade 10/12/2026, PROP-2026-0170 Em negociação com validade 01/12/2026, PROP-2026-0911 Em elaboração (sem envio) com validade 01/12/2026, PROP-2026-0912 Enviada com validade 01/02/2027; recarregar a página, sem abrir nenhuma proposta → 0155 e 0170 "Expirada" (proposta e versão v1.0), com data e hora da verificação, validade encerrada e situação anterior guardadas e histórico "Situação alterada para Expirada (v1.0) · Validade encerrada em 10/12/2026 sem aprovação do cliente. Situação anterior: Enviada" por "EstOS (verificação automática)"; 0911 segue Em elaboração, 0912 segue Enviada, 0148 e 0162 (Aprovadas, uma com validade vencida) seguem Aprovadas, 0139 segue Recusada. Lista de propostas: filtro "Expirada" mostra as duas, com a validade em vermelho e "Validade encerrada", e o selo vermelho "Expirada". Registro de PROP-2026-0155: alerta "Proposta expirada" com a mensagem, "Validade encerrada em 10/12/2026 · Envio registrado em 18/10/2026 11:10 · Expirada em 16/12/2026 23:52 (verificação automática) · Situação anterior: Enviada"; "Encaminhar para Contratos" continua desabilitado. "Criar nova versão" com validade 31/01/2027 → v2.0 "Em elaboração", sem dados de expiração, v1.0 "Expirada" no bloco de versões, histórico de envio e de expiração mantidos. PROP-2026-0170 → "Editar" (situação "Expirada" no formulário) → validade 15/01/2027 → salvar → volta a "Em negociação", alerta some, histórico "Validade prorrogada até 15/01/2027: a proposta deixa de estar expirada". Nenhum contrato ou solicitação criado (9 contratos) e situações das oportunidades iguais ao backup. `npm run lint` e `npm run build` sem erros. | OK |
