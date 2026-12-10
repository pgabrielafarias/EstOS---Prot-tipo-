# EstOS — Registro de divergências e decisões

Cada item registra uma diferença entre código, documentação e protótipo de referência, e a decisão
tomada (ou pendente). Nenhuma divergência é resolvida sem orientação da responsável pelo projeto.

| ID | Divergência | Situação |
|---|---|---|
| D-01 | Captura de tela do detalhe do contrato CF-2022-0003 (menu "JURÍDICO" com Relatórios e Configurações, perfil "Administrador", selo "Dado demonstrativo") não corresponde ao código. | **Decidido (10/12/2026):** captura enviada por engano; desconsiderada. |
| D-02 | `package.json` declara `esbuild ^0.25`, mas o Vite 8 exige `esbuild ^0.27 \|\| ^0.28` como dependência opcional; o `npm install` falha com ERESOLVE. | **Contornado sem alterar versões:** `.npmrc` com `legacy-peer-deps=true`. O código não usa o esbuild diretamente; tipos e build passam. Alternativa (pendente de decisão): mudar `esbuild` para `^0.28` no `package.json`. |
| D-03 | Os números das capturas de referência não batem com os dados iniciais. Ex.: Visão Geral mostra 11 contratos, 5 vigentes, 3 em elaboração e carteira de R$ 4.741.600,00; após "Resetar", o código mostra 9, 6, 1 e R$ 3.636.600,00. As capturas contêm registros que não existem em `seedData.ts` (`CT-2026-0052`, `CT-2026-0051`, `SOL-2026-0001`, `SOL-2026-0002`). | **Causa identificada:** as capturas foram feitas depois de usar o protótipo no AI Studio, e esses registros ficaram salvos no `localStorage` daquele navegador. Não é diferença de código. **Decidido (10/12/2026):** a referência de validação é o estado inicial (`seedData.ts`, após "Resetar"). As capturas valem como referência visual (layout, cores, tipografia, componentes), não para os números. |
| D-04 | Nome de branch pedido: "Prototipo v2". O Git não aceita espaço em nome de branch. | Usado `Prototipo-v2`. |
| D-05 | `metadata.json` e `.env.example` citam `GEMINI_API_KEY` e capacidade de Gemini no servidor, mas o código não usa Gemini nem servidor. | **Decidido (10/12/2026):** manter as dependências por enquanto. Nenhuma chave é necessária para rodar. |
| D-06 | O script `npm run clean` usa `rm -rf`, que não existe no PowerShell do Windows. | Registrado; script não usado no fluxo local. Sem alteração. |
| D-07 | `npm run build` avisa sobre o uso de `__dirname` no `vite.config.ts` (carregador nativo futuro do Vite) e sobre o pacote JS > 500 kB. | Registrado; apenas avisos, sem efeito no protótipo. Sem alteração. |
| D-09 | Nas capturas 3 e 4, o item ativo do menu lateral tem contorno branco; na reconstrução, não. | **Não é diferença de código:** é o contorno de foco padrão do navegador, que depende da forma de interação (teclado/clique). O código não tem estilo de foco próprio. Sem alteração. |
| D-08 | O README original do AI Studio foi removido no commit `4fbfa71`; o repositório não tem README. | Registrado. Criar um README é opcional e depende de autorização. |
