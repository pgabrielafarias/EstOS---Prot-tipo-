# Design EBCO (estOS) — transcrição do design system

Fonte: artefato claude.ai "Design estOS" (https://claude.ai/artifact/23iv9QJuRmUcu45CbtzgKb), lido por capturas de tela em 2026-12-10.
Convenções: [CORTADO] = valor não lido por inteiro; [INCERTO] = lido com dúvida.

---

## 1. Overview (README.md)

Título da capa: **Design EBCO** — "O visual das aplicações do Grupo EBCO."

O visual das aplicações internas do Grupo EBCO (EBCO, Seabox e Techscan). A referência viva é o estOS, o sistema de trabalho do grupo: toda aplicação nova segue estes tokens, estes componentes e estas regras, para quem usa duas delas não sentir que mudou de empresa. Só tema claro; o computador e o celular (375px) fazem parte do escopo.

Esta é a versão do desenho novo do estOS, aprovado pelo Renan em 2026-10-21 a partir do redesenho do certificado CSC: o fundo da área de conteúdo levemente cinza com os cartões brancos por cima, o cartão de canto largo, a tela de entrada que diz o que impede e o que fazer agora, a cabeça de cada registro e o caminho de etapas. O texto de referência é o `GUIA_DE_DESIGN_EBCO_2026-10-15.md` (versão 1.3); dentro do estOS, Administração > Guia de padrões mostra cada peça com o problema que ela resolve.

### A base técnica

- O estOS roda em **Next.js 16, React 19 e TypeScript**, com **Tailwind CSS 4** e os componentes do **shadcn/ui sobre Base UI** (estilo `base-nova`, cor base `neutral`, variáveis CSS ligadas), ícones **Lucide**, gráficos em **Recharts** e a fonte **Geist** pelo `next/font/google`.
- Numa aplicação com a mesma base, copie os tokens deste sistema para o CSS global (o bloco `:root` e o `@theme inline` do Tailwind) e use os componentes do shadcn/ui: eles já leem `primary`, `border`, `input`, `ring` e os demais, e a tela fica igual à do estOS.
- Em outra base, valem os mesmos tokens como variáveis CSS e as mesmas regras.
- As prévias dos componentes aqui são desenhos estáticos em HTML e CSS (classes `eb-`), para mostrar o resultado; na aplicação, o componente é o do shadcn/ui pintado por estes tokens.

### Escrita

- Escreva em português do Brasil, com acentuação completa. Prosa sem acento é erro.
- Nunca use o travessão longo (U+2014). Use dois-pontos, vírgula ou hífen.
- Nomeie as coisas como a pessoa as chama no trabalho: "Proposta", "Pedido Global", "Com o Fiscal". Nunca o termo do sistema: "registro", "status", "ID", "null".
- O botão diz o que acontece, com verbo: "Pedir o cadastro", "Enviar ao Fiscal", "Assumir". Nunca "OK" ou "Enviar" solto.
- O erro diz o que faltou e como resolver, sem pedir desculpa: "Para ir ao Fiscal, preencha o nome no TOTVS, a unidade, o NCM e a origem." Erro técnico (do banco, da API) nunca chega à tela.
- A descrição de cada página diz para que ela serve, em uma linha: "Os produtos que as vendas pediram e o TOTVS ainda não tem."
- O vazio explica e oferece a ação: "Nenhuma solicitação de cadastro."
- Nas tabelas, a pessoa aparece pelo nome de exibição (o do pé do menu), e não pelo nome completo; o formulário que a escolhe mostra o nome inteiro.
- Sem emoji na interface.

### Cor

- Pinte toda cor por token (`bg-primary`, `text-urgente-forte`, `var(--border)`). Hex dentro de componente volta na revisão.
- A marca é identidade; o sentimento é estado. São paletas separadas, e uma nunca faz o papel da outra.
- `marca-azul` (o `primary`) é a identidade, a ação principal, o link, o foco (`ring`) e o menu lateral (`sidebar`). Texto sobre ele em `primary-foreground`.
- `marca-laranja` só entra como elemento grande sem texto, ou como fundo com texto `foreground`. Nunca texto sobre branco, nunca sobre o azul.
- `marca-verde` não tem papel na interface. Sucesso é `bom`, e não o verde da marca.
- `marca-cinza` (por trás de `secondary`, `muted` e `accent`) é o fundo recuado: botão secundário, rodapé de janela, cabeçalho de tabela, trilha das pílulas, item sob o mouse.
- **`fundo-painel` é o fundo da área de conteúdo e do cabeçalho**, um fio abaixo do branco; **o cartão, o campo e a janela ficam em `card`**, branco. Cartão branco sobre fundo branco não tem relevo: é a sombra junto com o contraste de superfície que separa as camadas.
- Texto principal em `foreground`; apoio, rótulo e descrição em `muted-foreground`.
- Linha de tabela e separador em `border`; contorno de campo em `input`, mais escuro, para o campo não sumir no branco.
- Erro e ação destrutiva em `destructive`.
- Cada sentimento tem quatro papéis: a cor cheia (`urgente`) para barra e bolinha; a forte (`urgente-forte`) para texto; a suave (`urgente-suave`) para o fundo da etiqueta, com a forte por cima; a viva (`urgente-vivo`) para ponto e barra de gráfico, nunca texto. O mesmo vale para `atencao`, `bom` e `neutro`.
- `urgente` é o que venceu, atrasou ou foi recusado; `atencao`, o que parou ou pede olhar; `bom`, o que fechou ou está em dia; `neutro`, o que existe e não pede nada. No selo e nas peças da tela de entrada há um quinto tom, `marca` (o `primary`), para o andamento normal ("Com o cliente"); ele não julga, só diz que a coisa anda.
- A cor nunca é a única informação: todo estado tem a palavra escrita, todo ponto de gráfico tem o número ao lado.
- Contraste: texto a partir de 4,5:1; contorno de campo, ícone e marca de gráfico a partir de 3:1. Os tokens passam; cor nova só entra medida.

### Tipografia

- Uma família só, a Geist (Google Fonts), pelo token `--font-sans`.
- `titulo-da-pagina` no cabeçalho (20px), que passa a `titulo-da-pagina-largo` (24px) a partir de 640px; `titulo-do-registro` no nome da cabeça do registro; `titulo-da-faixa` na faixa de status; `titulo-do-cartao` (16px) em cartão, seção, janela e estado vazio; `titulo-da-secao-do-formulario` dentro do formulário; `corpo` em texto, tabela, campo, botão e descrição de cartão; `numero-de-destaque` (24px) e `numero-de-destaque-largo` (30px, a partir de 640px) no cartão de número; `rotulo` (em maiúsculas) em cima do número e no cabeçalho de coluna; `apoio` em detalhe, data e mensagem de campo.
- O identificador (número, documento) na cabeça do registro vai na família `mono`, como numa placa.
- Número que se compara em coluna leva algarismos de largura fixa (`font-variant-numeric: tabular-nums`).
- Nunca mude o tamanho da fonte da raiz (`html { font-size }`): ele escala espaço, altura e raio junto, e a tela inteira incha. Nunca fixe pixel no componente (`text-[13px]`).

### Espaço, raio e superfície

- Espaço pelos degraus `espaco-1` a `espaco-6` (4px a 24px) e `espaco-12` (48px): `espaco-4` entre cartões da mesma faixa, `espaco-6` entre faixas, `espaco-5` dentro do cartão com título.
- Raio: `raio-lg` no botão e no campo; `raio-xl` no botão grande, no ladrilho do ícone da tela, na trilha das pílulas e na janela; **`raio-2xl` no cartão**, na seção, na lista, na faixa de status e na cabeça do registro; `raio-pilula` no selo de situação, no contador e nas bolinhas.
- O cartão é branco (`card`), com **contorno de 1px em `border`** e a `sombra-cartao`, que sobe para a `sombra-cartao-alta` sob o mouse; o cartão que é link também sobe 2px. A janela usa a `sombra-cartao-alta`.
- A barra de rolagem é fina, sem setas, na cor `input`; dentro do menu azul, branca translúcida.

### Estrutura da tela

Toda tela de sistema tem a mesma **moldura** (o componente Moldura tem as medidas e a prévia a 1440px). Quem faz uma tela nova faz só o miolo; a moldura é a do estOS, e é ela que deixa a tela entrar no estOS sem retrabalho.

- **Menu lateral** em `sidebar`, à esquerda, com `largura-do-menu` (320px) e o **logo do estOS** branco no topo, centralizado (192px). Nunca o logo do grupo nem "GRUPO EBCO" escrito. Os itens agrupados por departamento, "Avisos" e "Chamados" no alto com o contador do que espera a pessoa (`urgente` com texto branco) e o nome de quem entrou com o "Sair" no rodapé. O item ativo em `sidebar-accent`. Recolhe para 64px, só com os ícones e o brasão. No celular, o menu vira uma faixa no topo, com os itens numa linha que rola para o lado.
- **Coluna da página**, com todo o resto da largura e o fundo `fundo-painel`: **sem largura máxima e sem centralizar**, a `espaco-6` (24px) das duas bordas e `espaco-12` (48px) no pé.
- **Cabeçalho**, a primeira coisa da coluna, colado no topo e grudado ao rolar a partir de 768px (no celular, rola junto), de borda a borda, com o fundo `fundo-painel` a 90% e desfoque: o botão de recolher o menu, **o ícone da tela num ladrilho de 44px** (`card`, `border`, a sombra do cartão, o ícone em `primary`), o título, uma linha de descrição em `muted-foreground` e as ações à direita, o principal no botão grande com ícone. É o único lugar do título e dos botões da página; nunca título nem botão solto no corpo.
- Abas de página moram no cabeçalho, com ícone e o sublinhado da escolhida em `primary`. Com dois níveis, o segundo vem numa faixa clara logo abaixo, sem ícone e com texto menor. Pílula é filtro; aba é página.
- O conteúdo é montado em faixas horizontais, decididas antes do conteúdo: cada faixa com cartões de largura e altura iguais (um cartão de duas colunas pode ficar ao lado de um, com a mesma altura).
- **"Nunca deixe espaço em branco"** (Renan, 2026-10-21): **o último cartão sozinho numa grade ocupa a linha inteira**, e o formulário em cartão sem coluna ao lado ocupa a largura.
- **A exceção das duas larguras é o registro com a coluna ao lado:** o formulário largo à esquerda e uma coluna de largura fixa que responde a mesma pergunta e gruda ao rolar (na conta, "O que a Receita informa", até 480px; na oportunidade, "O que fazer", com 352px). No celular as duas empilham, e a coluna da ação vem primeiro.
- A ordem, de cima para baixo: os indicadores, o que pede ação, a análise.
- Conteúdo de tamanho variável rola por dentro de uma altura fixa; a lista vazia ocupa a mesma altura, com ícone e frase centrados.
- A grade responde à largura da área de conteúdo (container query), e não à da janela.
- A tela leva à ação: o número leva à lista que o compõe, e a linha da lista abre o registro.

### As peças do desenho novo

- **A tela de entrada acionável** (FaixaDeStatus): responde primeiro "o que impede" e "o que fazer agora", com um botão por item. A faixa de status no topo, os indicadores e a lista de passos.
- **A cabeça do registro** (CabecaDoRegistro): o registro "como visão de produto", no molde do contêiner do certificado CSC: o que é, a situação, o identificador partido, de quem é, o número que importa ao lado e as etapas.
- **O caminho de etapas** (CaminhoDeEtapas): "mostre essas etapas como um fluxo mesmo, com aquelas bolinhas unindo uma às outras [...] numa reta horizontal" (Renan). Verde o que foi feito, azul onde está, vermelho onde parou, cinza o que falta; de pé no celular; em miniatura embaixo do selo, na lista.
- **O selo de situação** (EtiquetaDeSituacao): a bolinha diz o tom, a palavra diz a situação; o neutro sem bolinha.
- **A seção** (Secao): o cartão com título, apoio e a ação do bloco no canto.
- **O estado vazio** (EstadoVazio): o grande, com o símbolo no círculo e o passo seguinte, e o compacto, numa linha só, para o bloco vazio entre vários.
- **A lista** (Tabela): num cartão, cabeçalho em caixa alta, o selo com o caminho em miniatura, a pessoa com as iniciais e o nome de exibição, a seta presa na borda direita, as pílulas como controle segmentado.

### Estados e interação

- Foco do teclado sempre visível, em `ring`.
- Desabilitado: metade da opacidade, sem trocar a cor.
- Carregando: uma barra fina atravessa o topo e um esqueleto com a forma da tela ocupa o lugar. Nunca a tela em branco.
- Ação que não se desfaz pede confirmação numa janela, dizendo o que vai acontecer.

### Gráficos

- A cor de sentimento só aparece quando há veredito (dentro ou fora da meta).
- Gráfico de composição (do que o número é feito) usa `serie-a`, `serie-b` e `serie-c`, nesta ordem, e o nome de cada série vai na ponta da própria linha, em `serie-a-texto`, `serie-b-texto` e `serie-c-texto`.
- Gráfico de uma série usa a escala `chart-1` a `chart-5`.
- A meta é uma linha tracejada em `meta`, com o rótulo e o valor.
- Grade em `border`; texto do gráfico em `foreground` e `muted-foreground`.
- O valor abreviado ("R$ 2,1 mi") só no rótulo do gráfico; na dica, na lista e na ficha, o valor por extenso.

### Formatos

| Dado | Na tela | Guardado |
|---|---|---|
| Data | `15/10/2026` | data ISO |
| Data e hora | `15/10/2026, 08:21`, no fuso de Brasília | instante com fuso |
| CNPJ | 11.222.333/0001-81, formatado enquanto se digita | só os números |
| CPF | NNN.NNN.NNN-NN; do 12º dígito em diante, vira CNPJ | só os números |
| Telefone | (DD) NNNNN-NNNN o celular, (DD) NNNN-NNNN o fixo | como digitado |
| CEP | NNNNN-NNN | como digitado |
| Dinheiro | R$ 1.234,56, com o "R$" dentro do campo e o milhar a cada dígito | centavos |
| Percentual | 12,5%, com o "%" dentro do campo | fração |
| Número | 1.234,75 (vírgula decimal) | o número |

O dia é sempre o de Brasília (`America/Sao_Paulo`): o que acontece depois das 21h não vira o dia seguinte.

### Iconografia

- Ícones da biblioteca Lucide, de traço, entre 16 e 22px, na cor do texto ao lado. Sempre com uma palavra junto; ícone sozinho só com nome acessível.
- O ícone vem "de forma sutil, da forma correta" (Renan): ele identifica, não enfeita. O símbolo de um número ou de uma tela vai num **ladrilho** no tom suave (44px no cabeçalho e na faixa de status, 36px no indicador, 32px no cartão de número), e não solto e grande. O botão de criar leva o "+" à esquerda; o que leva a outra tela, a seta à direita.
- A pessoa aparece com as **iniciais** num círculo em `primary` a 10%, a mesma cor para todos; sem foto, porque o estOS não guarda foto de ninguém.
- Os logos (o grupo de assets Logos): o do **estOS** em toda tela de sistema (`logo-estos-branco.svg` no menu, `brasao-estos-branco.png` no menu recolhido, `logo-estos-azul.svg` sobre `background` na tela de entrada); o do **Grupo EBCO** (`logo-grupo-azul.png`, `logo-grupo-branco.png`) só no que fala em nome da empresa, como apresentação e documento. Nunca recolorir, distorcer ou pôr sobre o laranja.

### Trazer uma tela para o estOS

Uma tela feita fora do estOS entra nele sem atrito quando já nasce dentro destas regras:

- **A mesma base técnica** (a primeira seção): Next.js, React, Tailwind, shadcn/ui sobre Base UI, Lucide e Recharts. Outra base obriga a reescrever a tela, e não só a copiar.
- **Só o miolo é da tela.** O menu e o cabeçalho de quem desenvolve fora são de protótipo e ficam para trás; no estOS a moldura se aplica sozinha a toda página de `src/app/(sistema)/`, e a página abre com o componente `Cabecalho` (`titulo`, `descricao`, `acoes`, `abas`).
- **Cor, espaço, raio e sombra só por token**, com os nomes daqui. Valor solto vira caça ao hex na entrada.
- **Componente do shadcn/ui, não um feito à mão**, para botão, campo, janela, tabela, aba e menu suspenso.
- **Os textos já no tom da seção Escrita**, porque é o texto que a pessoa lê, e trocá-lo depois muda a tela que ela aprovou.
- **O que mandar junto:** o nome da tela no menu, a descrição de uma linha, o departamento onde ela mora, o ícone (nome do Lucide) e quem a usa. No estOS a tela nova nasce visível só para a administração, e o acesso de cada perfil se dá depois.

### Antes de dar uma tela por pronta

- A moldura confere com a do estOS: menu de 320px com o logo do estOS, cabeçalho colado no topo com o título e as ações, conteúdo a 24px das bordas e sem largura máxima, sobre o `fundo-painel`.
- Nenhuma meia tela em branco: o último cartão sozinho ocupa a linha; o formulário sem coluna ao lado ocupa a largura.
- A tela de entrada responde o que impede e o que fazer agora; o registro abre com a cabeça dele e, quando tem processo, com o caminho de etapas.
- Aberta no navegador a 375px e a 1440px, sem rolagem para o lado em nenhuma das duas.
- Sem texto cortado nem quebrado onde não devia, medido no navegador e não no olho.
- Nenhum hex dentro de componente; toda cor por token.
- Cada faixa com uma altura só; os números dos indicadores na mesma linha.
- Todo estado com a palavra escrita, além da cor; todo formato como a tabela acima.

---

## 2. Colors

Só tema claro (coluna "Claro"). "→ x" significa que o token aponta para (é alias de) outro token.

### Palette
| Token | Valor |
|---|---|
| background | `oklch(1 0 0)` |
| foreground | `oklch(0.1800 0.0150 258.00)` (lido no tokens.json; contraste indicado na tabela: 18.8:1) |
| destructive | `oklch(0.577 0.245 27.325)` |
| border | `oklch(0.8585 0.0200 260.17)` |
| input | `oklch(0.6450 0.0300 260.00)` |
| ring | → `marca-azul` |

### marca
| Token | Valor |
|---|---|
| marca-azul | `oklch(0.3945 0.1061 258.11)` |
| marca-laranja | `oklch(0.6617 0.2215 36.99)` |
| marca-verde | `oklch(0.5857 0.1830 142.22)` |
| marca-cinza | `oklch(0.9332 0.0075 260.73)` |

### fundo
| Token | Valor |
|---|---|
| fundo-painel | `oklch(0.9820 0.0035 258.00)` |

### card
| Token | Valor |
|---|---|
| card | `oklch(1 0 0)` |
| card-foreground | → `foreground` |

### popover
| Token | Valor |
|---|---|
| popover | `oklch(1 0 0)` |
| popover-foreground | → `foreground` |

### primary
| Token | Valor |
|---|---|
| primary | → `marca-azul` |
| primary-foreground | `oklch(1 0 0)` |

### secondary
| Token | Valor |
|---|---|
| secondary | → `marca-cinza` |
| secondary-foreground | → `marca-azul` |

### muted
| Token | Valor |
|---|---|
| muted | → `marca-cinza` |
| muted-foreground | `oklch(0.4924 0.0345 257.79)` |

### accent
| Token | Valor |
|---|---|
| accent | → `marca-cinza` |
| accent-foreground | → `marca-azul` |

### urgente
| Token | Valor |
|---|---|
| urgente | `oklch(0.5500 0.2100 27.00)` |
| urgente-forte | `oklch(0.4800 0.1900 27.00)` |
| urgente-suave | `oklch(0.9600 0.0250 27.00)` |
| urgente-vivo | `oklch(0.6100 0.2350 27.00)` |

### atencao
| Token | Valor |
|---|---|
| atencao | `oklch(0.6150 0.1450 70.00)` |
| atencao-forte | `oklch(0.4900 0.1100 75.00)` |
| atencao-suave | `oklch(0.9650 0.0400 85.00)` |
| atencao-vivo | `oklch(0.6600 0.1600 72.00)` |

### bom
| Token | Valor |
|---|---|
| bom | `oklch(0.5900 0.1350 162.00)` |
| bom-forte | `oklch(0.4700 0.1100 162.00)` |
| bom-suave | `oklch(0.9600 0.0300 162.00)` |
| bom-vivo | `oklch(0.6400 0.1650 160.00)` |

### neutro
| Token | Valor |
|---|---|
| neutro | `oklch(0.6400 0.0250 258.00)` |
| neutro-forte | `oklch(0.4924 0.0345 257.79)` |
| neutro-suave | `oklch(0.9600 0.0060 258.00)` |

(Não há `neutro-vivo` na tabela.)

### meta
| Token | Valor |
|---|---|
| meta | `oklch(0.4700 0.1400 300.00)` |
| meta-suave | `oklch(0.9450 0.0300 300.00)` |

### serie (gráfico de composição)
| Token | Valor |
|---|---|
| serie-a | → `marca-azul` |
| serie-b | `oklch(0.6200 0.1050 195.00)` |
| serie-c | → `marca-laranja` |
| serie-a-texto | → `serie-a` |
| serie-b-texto | `oklch(0.5200 0.1050 195.00)` |
| serie-c-texto | `oklch(0.5200 0.2215 36.99)` |

### chart (gráfico de uma série)
| Token | Valor |
|---|---|
| chart-1 | → `marca-azul` |
| chart-2 | `oklch(0.5200 0.1050 257.50)` |
| chart-3 | `oklch(0.6400 0.0900 256.00)` |
| chart-4 | `oklch(0.7600 0.0650 258.00)` |
| chart-5 | `oklch(0.8600 0.0400 259.00)` |

### sidebar (menu lateral)
| Token | Valor |
|---|---|
| sidebar | → `marca-azul` |
| sidebar-foreground | `oklch(0.9800 0.0050 258.00)` |
| sidebar-primary | `oklch(1 0 0)` |
| sidebar-primary-foreground | → `marca-azul` |
| sidebar-accent | `oklch(0.4920 0.1112 257.26)` |
| sidebar-accent-foreground | `oklch(1 0 0)` |
| sidebar-border | `oklch(0.4700 0.1080 258.00)` |
| sidebar-ring | `oklch(1 0 0)` |

### Notas do tokens.json sobre cores (campo "usage")

Nota do grupo `color`: "Só tema claro: as aplicações EBCO não têm modo escuro. A marca e o sentimento são…" [CORTADO]. Tema único: `{ id: "light", name: "Claro" }`.

Equivalentes hex citados no "usage" de cada token (o valor oficial é o oklch; hex lido em letra pequena — trate como referência):

| Token | Hex citado | Trecho do usage |
|---|---|---|
| marca-azul | #1e457e | "O azul da marca: identidade, menu lateral, botão principal, link, …" [CORTADO] |
| marca-laranja | #fc4c00 | "só em elemento grande sem texto, ou como fundo …" [CORTADO] |
| marca-verde | #23951c | "declarado, sem papel na interface. Nunca como su[cesso]…" [CORTADO] |
| marca-cinza | #e6e9ee | "fundo de botão secundário, de etiqueta neutra e …" [CORTADO] |
| background | — | "O branco puro, base do documento. O cartão, o campo e a janela usam `card`; …" [CORTADO] |
| fundo-painel | — | "O fundo da área de conteúdo, atrás dos cartões, e do cabeçalho, a 90% com des[foque]…" |
| foreground | #0d1218 | "Texto principal, sobre `background`, `card` e `marca-cinza`." |
| card | — | "Fundo do cartão, do campo de formulário, da janela, do selo neutro e do ladr[ilho]…" [CORTADO] |
| card-foreground | — | "Texto dentro do cartão." |
| popover | — | "Fundo de menu suspenso e de dica." |
| popover-foreground | — | "Texto do menu suspenso." |
| primary | — | "Ação principal, link, seleção, o tom `marca` do selo (o andamento normal), a…" [CORTADO] |
| primary-foreground | — | "Texto e ícone sobre `primary` (9,51:1)." |
| secondary | — | "Fundo do botão secundário." |
| secondary-foreground | — | "Texto sobre `secondary`." |
| muted | — | "Fundo recuado: rodapé da janela, campo desabilitado, etiqueta neutra." |
| muted-foreground | #556275 [INCERTO] | "Texto de apoio, rótulo e descrição: 6,19:1 sobre `background` e 5,…" [CORTADO] |
| accent | — | "Fundo do item sob o mouse em menu e lista." |
| accent-foreground | — | "Texto sobre `accent`." |
| destructive | — | "Erro, campo obrigatório vazio e ação destrutiva; texto branco por cima (4,7:1…)" [CORTADO] |
| border | [CORTADO] | "Contorno do cartão, linha de tabela, separador e borda do selo neutro …" |
| input | #838ea0 [INCERTO] | "Contorno de campo de formulário (3,35:1 sobre branco) e a barra de …" [CORTADO] |
| ring | — | "Anel de foco do teclado." |
| urgente | #d01d21 [INCERTO] | "Sentimento urgente, cor cheia: barra, bolinha, contador do menu. …" [CORTADO] |
| urgente-forte | #b00c15 [INCERTO] | "Texto urgente, sobre `background` e `urgente-suave`." |
| urgente-suave | #ffece9 [INCERTO] | "Fundo da etiqueta urgente, com `urgente-forte` por cima." |
| urgente-vivo | [INCERTO] | "Marca de gráfico urgente: ponto, barra, área. Nunca texto." |
| atencao | #bb7200 [INCERTO] | "Sentimento atenção, cor cheia: parou, está esfriando, pede olhar. …" |
| atencao-forte | #845500 [INCERTO] | "Texto de atenção, sobre `background` e `atencao-suave`." |
| atencao-suave | #fff2d6 [INCERTO] | "Fundo da etiqueta de atenção, com `atencao-forte` por cima." |
| atencao-vivo | #cd7e00 [INCERTO] | "Marca de gráfico de atenção. Nunca texto." |
| bom | #009564 [INCERTO] | "Sentimento bom, cor cheia: fechou, está em dia, foi aceito. …" |
| bom-forte | #006d47 [INCERTO] | "Texto bom, sobre `background` e `bom-suave`." |
| bom-suave | #e1f9ec | "Fundo da etiqueta boa, com `bom-forte` por cima." |
| bom-vivo | #00a968 | "Marca de gráfico boa. Nunca texto." |
| neutro | #838d9c | "Sentimento neutro, cor cheia: existe e não pede nada, como rascunho…" [CORTADO] |
| neutro-forte | #556275 | "Texto neutro." |
| neutro-suave | #eff2f6 | "Fundo neutro claro." |
| meta | #68449c | "A régua (meta) nos gráficos: linha tracejada e rótulo. Violeta, pa[ra]…" [CORTADO] |
| meta-suave | #f0e9ff | "Faixa clara da meta." |
| serie-a | — | "Primeira série de gráfico de composição (do que o número é feito)." |
| serie-b | #06999a | "Segunda série de composição, azul-esverdeado: linha e barra (3,5:1…)" |
| serie-c | — | "Terceira série de composição: linha e barra (3,4:1)." |
| serie-a-texto | — | "Nome da primeira série, escrito na ponta da linha." |
| serie-b-texto | #007b7c | "Nome da segunda série (5,1:1)." |
| chart-1 | — | "Gráfico de uma série só: a escala de azuis da marca, do mais forte (1) ao ma[is claro]…" |
| chart-2 | #4069a5 | "Escala de azuis, segundo degrau." |
| chart-3 | #678ec2 | "Escala de azuis, terceiro degrau." |
| chart-4 | #98b3db | "Escala de azuis, quarto degrau." |
| chart-5 | #c2d2ec | "Escala de azuis, quinto degrau." |
| sidebar | — | "Fundo do menu lateral, onde o logo branco vive." |
| sidebar-foreground | — | "Texto dos itens do menu, sobre `sidebar`." |
| sidebar-primary | — | "Destaque branco dentro do menu." |
| sidebar-primary-foreground | — | "Texto sobre `sidebar-primary`." |
| sidebar-accent | #35619f | "Fundo do item ativo do menu, com texto `sidebar-accent-foreground`…" |
| sidebar-accent-foreground | — | "Texto do item ativo do menu." |
| sidebar-border | #325a96 | "Separadores dentro do menu." |
| sidebar-ring | — | "Anel de foco dentro do menu azul." |

## 3. Typography

Família única: **Geist** (Google Fonts), token `--font-sans`; identificador da cabeça do registro na família `mono`.

Do tokens.json (`type.families`):
- `sans`: `Geist, ui-sans-serif, system-ui, sans-serif`
- `mono`: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- `type.fonts`: `[]`. Grupo "Texto", família `sans`. O bundle.css importa `https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap` (pesos 400, 500, 600).

Amostras e usos do tokens.json: titulo-da-pagina ("Cadastro de produtos"; "O título no cabeçalho de cada página, no celular. A partir de 640px, `titulo-da-pagina-largo`"), numero-de-destaque ("R$ 1.234,56"; "O número do cartão de número e do indicador, no celular, com algarismos [de largura fixa]…"), numero-de-destaque-largo ("R$ 412 mil"; idem a partir de 640px), titulo-do-registro ("Porto Exemplo S.A."; "O nome do registro na cabeça dele, a partir de 640px (24px no celular)…"), titulo-da-faixa ("3 propostas vencem hoje"; "O título da faixa de status, na cor forte do tom."), titulo-do-cartao ("O cadastro no TOTVS"; "Título de cartão, de seção, da lista \"O que fazer agora\" e do estado va[zio]…"), titulo-da-secao-do-formulario ("O cadastro no TOTVS"; "O título de uma seção dentro do formulário, ocupando a linha inteira da g[rade]…"), corpo ("Confira no TOTVS se o produto não existe com outro nome."; "Texto corrido, tabela, campo e botão."), rotulo ("PEDIDOS"; "Rótulo do cartão de número e cabeçalho de coluna da tabela (este em peso [600])…"), apoio ("Esperando alguém do Suprimentos assumir."; "Detalhe, data, descrição de cartão e mensagem do campo, em `muted-foreground`").

Grupo "Texto" (formato da tabela: família · tamanho/entrelinha · peso · espaçamento entre letras):

| Token | Família | Tamanho / entrelinha | Peso | Letter-spacing | Uso (do README) |
|---|---|---|---|---|---|
| titulo-da-pagina | Geist | 20px / 28px | Semibold (600) | -0.025em | título no cabeçalho |
| titulo-da-pagina-largo | Geist | 24px / 32px | Semibold | -0.025em | título no cabeçalho a partir de 640px |
| numero-de-destaque | Geist | 24px / 32px | Semibold | -0.025em | número do cartão de número |
| numero-de-destaque-largo | Geist | 30px / 36px | Semibold | -0.025em | número do cartão de número a partir de 640px |
| titulo-do-registro | Geist | 30px / 36px | Semibold | -0.025em | nome na cabeça do registro |
| titulo-da-faixa | Geist | 18px / 28px | Semibold | -0.025em | faixa de status |
| titulo-do-cartao | Geist | 16px / 22px | Semibold | -0.025em | cartão, seção, janela, estado vazio |
| titulo-da-secao-do-formulario | Geist | 14px / 20px | Semibold | -0.025em | seção dentro do formulário |
| corpo | Geist | 14px / 20px | Regular (400) | — | texto, tabela, campo, botão, descrição de cartão |
| rotulo | Geist | 12px / 16px | Medium (500) | 0.025em (positivo, confirmado no tokens.json) | em MAIÚSCULAS, em cima do número e no cabeçalho de coluna (na tabela, peso 600) |
| apoio | Geist | 12px / 16px | Regular | — | detalhe, data, mensagem de campo |

Regras: números comparáveis em coluna com `tabular-nums`; nunca mudar `html { font-size }`; nunca `text-[13px]` fixo no componente.

## 4. Spacing, Corner radius, Shadows

### Spacing
Nota: "A régua de 4px do Tailwind; estes são os degraus que as telas usam."

| Token | Valor | Uso (tokens.json, início do texto) |
|---|---|---|
| espaco-1 | 4px | [não lido] |
| espaco-2 | 8px | "Entre ícone e texto, entre botões vizinhos." |
| espaco-3 | 12px | "Dentro de grupos de campos e de linhas de botões." |
| espaco-4 | 16px | "Entre cartões da mesma faixa; recheio do cartão de número no celular e da pr…" [CORTADO] |
| espaco-5 | 20px | "Recheio do cartão, da seção e do cartão de número a partir de 640px (a seção …" [CORTADO] |
| espaco-6 | 24px | "Entre faixas e seções; margem lateral da coluna da página e do cabeçalho; do…" [CORTADO] |
| espaco-12 | 48px | "O pé da coluna da página, abaixo do último bloco; o recheio de cima e de bai[xo do estado vazio grande]…" [CORTADO] |

### Corner radius
Nota: "Base de 10px (0,625rem); os outros saem dela." (ou seja, `--radius: 0.625rem` no estilo shadcn: sm = radius−4, md = radius−2, lg = radius, xl = radius+4, 2xl = radius+8 — dedução minha a partir dos valores, não escrita no artefato.)

| Token | Valor | Uso |
|---|---|---|
| raio-sm | 6px | "Detalhes pequenos." |
| raio-md | 8px | "Item do menu lateral." |
| raio-lg | 10px | "Botão, campo de formulário, ladrilho do cartão de número e opção das pílulas…" |
| raio-xl | 14px | "Botão grande, ladrilho do ícone da tela e da faixa de status, trilha das píl[ulas]…" (e janela) |
| raio-2xl | 18px | "O cartão, a seção, a lista, a faixa de status e a cabeça do registro; as inic[iais grandes]…" [CORTADO] |
| raio-pilula | 9999px | "Selo de situação, contador, bolinha do caminho de etapas e iniciais pequenas…" |

### Shadows
Nota: "Duas camadas, uma curta e uma difusa: dão relevo em vez de borrão."

| Token | Valor | Uso |
|---|---|---|
| sombra-cartao | `0 1px 2px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(0, 0, 0, 0.06)` | "O cartão em repouso." (também ladrilho do ícone da tela) |
| sombra-cartao-alta | `0 2px 4px rgba(0, 0, 0, 0.06), 0 12px 28px rgba(0, 0, 0, 0.10)` | "O cartão sob o mouse, e a janela." |

## 5. Moldura

### Tokens da moldura
Nota do tokens.json: "As medidas da moldura do estOS (menu lateral, cabeçalho e coluna da página), igua[is em todas as aplicações]…" [CORTADO]

| Token | Valor | Uso (tokens.json) |
|---|---|---|
| largura-do-menu | 320px | "O menu lateral aberto. Medida, não gosto: o item mais longo (\"Apresentação …" [CORTADO] |
| largura-do-menu-recolhido | 64px | "O menu recolhido a ícones, com o brasão no topo." |
| largura-do-logo-no-menu | 192px | "O logo do estOS no topo do menu, centralizado; 144px na faixa do celular." |
| altura-do-brasao | 32px | "O brasão do estOS no menu recolhido." |
| icone-da-pagina | 44px | "O ladrilho do ícone da tela no cabeçalho: fundo `card`, contorno `border`, …" [CORTADO] |
| altura-do-cabecalho | 81px | "A altura do cabeçalho com título e uma linha de descrição (5,0625rem), para …" [CORTADO] |
| ponto-do-celular | 768px | "Abaixo disso o menu deixa de ser coluna e vira faixa no topo, e o botão de re[colher some]…" |

### Descrição completa da moldura

A moldura está descrita por inteiro no componente **Moldura** (seção 6.15), no **Menu lateral** (6.14) e no **Cabeçalho** (6.3). Resumo para reproduzir:

- **Menu lateral (computador, ≥768px):** coluna fixa à esquerda, 320px, altura da janela (`h-screen sticky top-0`), fundo `sidebar` (= `marca-azul`), texto `sidebar-foreground`. Recheio 20px; 24px entre logo, lista e rodapé; só a lista do meio rola (barra de rolagem fina, branca translúcida). Topo: `logo-estos-branco.svg` centralizado, 192px de largura. "Avisos" e "Chamados" no alto com contador (`urgente`, texto branco, `raio-pilula`). Grupos por departamento: rótulo em MAIÚSCULAS, 12px, peso 600, opacidade 70%, com seta (chevron) que abre/fecha; subpágina num trilho com 16px de recuo. Item: ícone Lucide 16px + 8px + nome; padding 8px × 12px; `raio-md` (8px); texto 14px; inativo `sidebar-foreground` a 80%; hover `sidebar-accent` a 50%; **ativo** fundo `sidebar-accent`, texto `sidebar-accent-foreground` (branco), peso 500. Rodapé: nome de exibição de quem entrou + "Sair", separado por linha `sidebar-foreground` a 15%.
- **Menu recolhido:** 64px, recheio 12px, só ícones (nome no `title`), brasão `brasao-estos-branco.png` 32px de altura no lugar do logo. A escolha fica guardada no navegador. O botão de recolher fica no cabeçalho da página.
- **Coluna da página:** resto da largura, sem `max-width`, sem centralizar, fundo `fundo-painel`; conteúdo com 24px dos lados e 48px no pé; nada em cima.
- **Cabeçalho:** primeira coisa da coluna; `sticky top-0` a partir de 768px; largura total da coluna; padding 16px vertical / 24px horizontal; borda inferior `border`; fundo `fundo-painel` a 90% + `backdrop-blur`; altura de referência 81px (título + 1 linha de descrição). Ordem à esquerda: botão de recolher (32px, ícone 18px `muted-foreground`, só no computador) → ladrilho de 44px (`card`, `border`, `raio-xl`, `sombra-cartao`, ícone 22px em `primary`) → título (`titulo-da-pagina` 20px; 24px a partir de 640px) com descrição em `muted-foreground` embaixo. À direita: ações com 12px entre si, a principal é o botão grande com ícone. Abas (se houver) na largura toda, encostadas na linha de baixo, sublinhado da ativa em `primary`; segundo nível numa faixa clara abaixo, sem ícone, texto menor. Do cabeçalho ao conteúdo: 24px.
- **Celular (<768px):** o menu vira faixa azul no topo (padding 16px): logo 144px à esquerda, nome da pessoa à direita, itens numa linha com rolagem horizontal embaixo. Sem botão de recolher. Cabeçalho não gruda (rola junto); ações descem para baixo do título. Coluna lateral do registro empilha, com a coluna da ação primeiro.

## 6. Components

Observação: na seção Components do artefato, as prévias não rodam ("Previews can't run: components/bundle.js is missing"). Cada componente é uma pasta em `components/` com `preview.html` (o desenho estático com classes `eb-`) e `README.md` (as regras). Todo o CSS dos desenhos está em `components/bundle.css` (38 KB). Pastas (17): Botao, CabecaDoRegistro, Cabecalho, CaminhoDeEtapas, Campo, Cartao, CartaoDeNumero, Cover (só 1 arquivo), EstadoVazio, EtiquetaDeSituacao, FaixaDeStatus, Grafico, Janela, MenuLateral, Moldura, Secao, Tabela. (34 arquivos = 16 pastas × 2 + Cover × 1 + bundle.css.)

### 6.1 Botão (`Botao`)

README (transcrição):

> O botão faz uma coisa, e o rótulo diz qual, com verbo: "Pedir o cadastro", "Enviar ao Fiscal", "Assumir".
>
> - **Principal** (`primary`, texto `primary-foreground`, uma sombra curta e um brilho de 1px por dentro): **um por tela, no tamanho grande e com ícone**, para o que a tela existe ("+ Criar proposta"). O botão de salvar de um formulário também é o grande.
> - **Contorno** (fundo `card`, contorno `border`, sombra leve): a alternativa, como "Cancelar" ao lado do principal, e o botão pequeno do passo de uma lista ("Conferir", com a seta).
> - **Secundário** (`secondary`, texto `secondary-foreground`): ação de apoio que aparece sempre.
> - **Fantasma** (só o texto, fundo `muted` sob o mouse): a ação de uma seção, no canto dela ("Todos os chamados").
> - **Excluir** é o vermelho claro: fundo `destructive` a 10% e o texto `destructive`, sem o vermelho cheio. Quando não se desfaz, pede confirmação numa janela.
> - **Link** (texto `primary`, sublinhado): o atalho dentro de um campo ou de uma frase.
> - **Desabilitado:** metade da opacidade, sem trocar a cor; diga perto dele o que falta para habilitar.
>
> **As alturas:** 36px o padrão (`raio-lg`), 40px o grande (`raio-xl`, peso 600), 32px o pequeno. Texto em `corpo` com peso 500, ícone Lucide de 16px: o "+" à esquerda no botão de criar, a seta à direita no que leva a outra tela. Foco visível em `ring`. Nunca "OK", "Enviar" ou "Clique aqui" soltos.
>
> No estOS é o `Button` do shadcn/ui: `size="lg"` para o grande, `variant="outline"`, `"secondary"`, `"ghost"`, `"destructive"` e `"link"`.

Prévia (`preview.html`, grupo "Ações"): linha 1 — `eb-botao eb-botao-grande` com ícone (svg `eb-icone`) [rótulo cortado na prévia], `eb-botao` "Pedir o cadastro", `eb-botao eb-botao-contorno` "Cancelar", `eb-botao eb-botao-secundario` "Exportar", `eb-botao eb-botao-fantasma` "Todos os chamados", `eb-botao eb-botao-destrutivo` "Excluir". Linha 2 — `eb-botao eb-botao-contorno eb-botao-pequeno` "Conferir" + ícone (seta), `eb-botao eb-botao-link` "Não achou o produto? Solicitar cadastro de…" [CORTADO], `eb-botao` desabilitado "Enviar ao Fiscal".

### 6.2 Cabeça do registro (`CabecaDoRegistro`)

README (transcrição):

> A cabeça que abre a tela de um registro e o mostra "como visão de produto": quem bate o olho sabe o que é, de quem é, em que pé está e quanto vale, sem ler a página.
>
> O molde é a cabeça do contêiner do certificado CSC, que o Renan destacou e pediu para o sistema inteiro. Vale para a proposta, a conta, o contato, a oportunidade, a demanda, o chamado, o contrato, a solicitação de compra, o cadastro de produto e a pessoa. O consumidor fornece as partes; quem calcula a situação, o número e as etapas é o módulo do registro, pela regra dele.
>
> Um cartão (`raio-2xl`, `border`, `card`, `sombra-cartao`), com recheio de `espaco-5` (`espaco-6` a partir de 640px) e, de cima para baixo:
>
> - **O que é** ("Proposta", "Conta", "Chamado") em `rotulo` com peso 500 e espaçamento largo (0,14em), e **o selo** da situação na mesma linha (veja EtiquetaDeSituacao).
> - **O nome ou o identificador** grande: o nome em `titulo-do-registro` (24px no celular, 30px a partir de 640px); o identificador (número, documento) na família `mono`, a 30px e 36px. Com partes, **partido como se lê** (o prefixo, o número e o dígito da placa do contêiner; o número da proposta; o CNPJ), cada parte com um respiro; o dígito que confere o resto vai num ladrilho `bom` (confere) ou `atencao` com contorno (não confere), com a explicação ao passar o mouse.
> - **De quem é** (o cliente, a conta, a pessoa) em `corpo` com peso 500, e **um detalhe** numa linha (o assunto, a data, o lugar) em `muted-foreground`.
> - **Os fatos curtos**, em linha, cada um com o símbolo de 16px em `muted-foreground`: o dono, o prazo, o lugar.
> - À direita, **o número que mais importa** (o valor, o prazo) num quadro próprio: `raio-xl`, `border`, fundo `background` a 70%, o rótulo em maiúsculas e o número a 20px, peso 600, em `primary` ou na cor forte do tom. Só quando esse número não está num cartão logo abaixo. Sem valor, o número apagado ("Sem valor"). Abaixo de 1024px, o quadro desce para baixo do nome.
> - À esquerda do nome, **o símbolo**, quando há: as iniciais da pessoa num ladrilho de 56px (`raio-2xl`, `primary` a 10%). Ele some no celular.
> - Embaixo, separado por um traço `border` e num fundo `muted` a 30%, **o caminho de etapas** (veja CaminhoDeEtapas).
>
> Um degradê do azul da marca a 7%, saindo do canto de cima à esquerda, dá a cara de produto; ele é decoração, e o texto continua sobre um fundo quase branco.
>
> No estOS é a `CabecaDoRegistro` (`src/components/blocos/cabeca-do-registro.tsx`: `rotulo`, `selo`, `titulo`, `identificador`, `quem`, `detalhe`, `destaque`, `fatos`, `etapas`, `simbolo`), com `PartesDoIdentificador` para o identificador partido.

### 6.3 Cabeçalho (`Cabecalho`)

README (transcrição):

> O cabeçalho abre cada página e gruda no topo ao rolar: diz onde a pessoa está e para que a tela serve. Toda tela tem um, e é o único lugar do título.
>
> - A primeira coisa da coluna da página, colado no topo e de borda a borda da coluna. Recheio de `espaco-4` (16px) em cima e embaixo e `espaco-6` (24px) dos lados; linha de baixo em `border`. **Fundo `fundo-painel` a 90% com desfoque:** ao rolar, o cartão que passa por baixo some num véu, e não num corte seco. Até o primeiro bloco do conteúdo, `espaco-6`.
> - **Gruda a partir de `ponto-do-celular` (768px).** No celular ele rola junto: preso numa janela de 375px, um cabeçalho cheio de frases e botões cobria mais da metade da tela.
> - À esquerda, nesta ordem: o botão de recolher o menu (32px, ícone de 18px em `muted-foreground`, só no computador), **o ícone da tela num ladrilho** (`icone-da-pagina`, 44px: fundo `card`, contorno `border`, `raio-xl` e a `sombra-cartao`, com o ícone do item do menu em `primary`, a 22px) e o título em `titulo-da-pagina` (20px), que passa a `titulo-da-pagina-largo` (24px) a partir de 640px, com uma linha de descrição em `muted-foreground` embaixo dizendo para que a tela serve.
> - As ações da página à direita, a `espaco-3` uma da outra; o principal é o botão grande com ícone. No estreito, descem para baixo do título.
> - Abas de página moram aqui, na largura inteira, encostadas na linha de baixo, com o sublinhado da escolhida em `primary`. Com dois níveis, o segundo vem numa faixa clara logo abaixo, sem ícone e com texto menor.
> - Pílula é filtro; aba é página. Nunca navegação em forma de pílula no meio do conteúdo, nem título ou botão de página solto no corpo.
> - No estOS é o componente `Cabecalho` (`titulo`, `descricao`, `acoes`, `abas`, e `detalhes` e `acoesSecundarias`, que o celular recolhe atrás de "Ver detalhes" e "Mais ações"); o botão de recolher e o ícone ele mesmo põe.

### 6.4 Caminho de etapas (`CaminhoDeEtapas`)

README (transcrição):

> As etapas de um processo como um fluxo: bolinhas ligadas numa reta, cada bolinha uma etapa, com a cor dizendo onde o registro está e a linha dizendo até onde ele já andou.
>
> O pedido do Renan: "mostre essas etapas como um fluxo mesmo, com aquelas bolinhas unindo uma às outras [...] numa reta horizontal". Vale para todo processo: o funil da conta, o ciclo da proposta, a conferência do Pós-Venda, a demanda, o contrato, o certificado CSC. O consumidor fornece as etapas em ordem, cada uma com o nome, o símbolo (Lucide), o estado e, quando há, um detalhe curto; quem calcula o estado é o módulo do registro, pela regra dele.
>
> | Estado | Bolinha (36px) | Linha que chega nela | Nome |
> |---|---|---|---|
> | Feita | `bom` cheia, com o "certo" em `primary-foreground` | `bom` | `foreground` |
> | Atual | `primary`, com o símbolo da etapa e um halo de 4px em `primary` a 15% | `primary` | `primary` |
> | Parou (recusada, bloqueada) | `urgente` cheia, com o "x" e o halo | `urgente` | `urgente-forte` |
> | Falta | `card`, com borda de 2px em `border` e o símbolo em `muted-foreground` | `border` | `muted-foreground` |
>
> - A linha tem 2px e passa por trás das bolinhas, de centro a centro. O nome em `corpo` com peso 500; o detalhe em `apoio`, até duas linhas e 176px.
> - **No celular, a mesma reta de pé:** a bolinha de 32px à esquerda, o nome ao lado e a linha descendo até a próxima. Seis etapas lado a lado em 375px dariam 50px a cada nome. Abaixo de 640px a reta horizontal some, e a de pé aparece.
> - A leitura de tela ouve o estado de cada etapa ("feita", "etapa atual", "parou aqui", "por fazer"), e a atual leva `aria-current="step"`. A cor nunca é a única informação: o "certo" e o "x" estão desenhados, e o estado está escrito para quem não vê.
> - **Na cabeça do registro**, o caminho vem embaixo, num fundo `muted` a 30% com um traço em cima (veja CabecaDoRegistro).
>
> **Em miniatura, na lista:** as mesmas bolinhas, de 8px, ligadas por traços de 10px por 2px, embaixo do selo da situação. Quem varre a lista vê de relance em que ponto cada proposta, demanda ou contrato está, sem abrir. O nome de cada etapa vai no título (passar o mouse) e na leitura de tela ("Etapa 3 de 5: Com o cliente").
>
> No estOS são o `CaminhoDeEtapas` e o `MiniCaminho` (`src/components/blocos/caminho-de-etapas.tsx`).

### 6.5 Campo (`Campo`)

README (transcrição):

> O campo de formulário: rótulo em cima, a entrada e, quando precisa, uma mensagem embaixo; e o formulário que os junta em seções.
>
> - Rótulo em `corpo` com peso 500; o obrigatório leva um asterisco em `destructive`.
> - **Entrada de 36px de altura, fundo `card`** (branco, e não transparente: sobre o `fundo-painel` ele continua se anunciando como lugar de escrever), raio `raio-lg`, contorno `input` (mais escuro que `border`, para o campo não sumir), foco com o contorno em `ring` e um anel de 3px em `ring` a 50%.
> - Obrigatório vazio: contorno `destructive` no próprio campo e a frase embaixo em `destructive`, dizendo o que preencher ("Obrigatório: informe os meses."), ligada ao campo para o leitor de tela.
> - Escolha numa lista: o seletor único da casa, com seta para baixo e busca quando a lista é longa; nunca o seletor nativo do navegador.
> - Desabilitado: metade da opacidade, e a mensagem diz por quê.
> - Documento, dinheiro e percentual se formatam enquanto se digita, pela tabela de formatos do README.
>
> **O formulário**
>
> - **Em seções declaradas uma vez na ficha:** o título da seção em `titulo-da-secao-do-formulario` e uma linha de apoio ocupam a linha inteira da grade, com um traço `border` em cima a partir da segunda. A ordem dos campos não muda.
> - Duas colunas quando o formulário tem largura para isso, uma no celular.
> - **Na página própria, o formulário mora num cartão** (recheio de `espaco-5`, `espaco-6` a partir de 640px) e, sem coluna ao lado, ocupa a largura inteira ("Nunca deixe espaço em branco"). Com a coluna ao lado (a Receita na conta, o "O que fazer" na oportunidade), ele limita a própria largura e a coluna fica com o resto. Na ficha que abre por cima da lista, ele já está numa janela e fica sem moldura.
> - **O botão de salvar é o grande**, no pé, separado dos campos por um traço `border`.

Prévia (`preview.html`, grupo "Formulário", "O formulário em cartão: duas seções, os estados do campo e o botão grande no pé"): `<form class="eb-formulario eb-cartao">` com `eb-formulario-secao` (h3 "O produto" + p "O que o cliente vai ler na proposta."), `eb-campo` > `label.eb-rotulo` ("O que é o produto" + `span.eb-obrigatorio` "*") + `input.eb-entrada` (valor "Câmera de leitura de placas para pórtico"); campo "Nome na proposta *" com `aria-invalid="true"` e `span.eb-mensagem.eb-mensagem-erro` "Obrigatório: como o cliente vai ler este item."; seção "O cadastro no TOTVS" ("O Suprimentos confere antes de enviar ao Fiscal."); "Custo unitário *" com `input.eb-entrada.eb-numeros` valor "R$ 1.234,56"; "Origem da mercadoria" como `div.eb-entrada.eb-escolha` (role combobox) "1 - Estrangeira, importação direta" + ícone chevron; "NCM (8 dígitos)" `input` desabilitado valor "8525.89.29" com `span.eb-mensagem` "Só o Suprimentos preenche, antes de enviar ao Fiscal."; `eb-formulario-pe` com `button.eb-botao.eb-botao-grande` "Pedir o cadastro".

### 6.6 Cartão (`Cartao`)

README (transcrição):

> O cartão é a moldura de cada bloco de conteúdo: um título que diz o assunto, uma linha de descrição e o corpo.
>
> - Fundo `card`, raio `raio-2xl`, **contorno de 1px em `border`** e `sombra-cartao`, que sobe para `sombra-cartao-alta` sob o mouse. O cartão que é link também sobe um fio (2px), só por classe.
> - O cartão branco fica sobre o `fundo-painel` da área de conteúdo: é a sombra junto com o contraste de superfície que separa as camadas.
> - Título em `titulo-do-cartao` (16px, peso 600); descrição em `corpo` com `muted-foreground`, dizendo para que o bloco serve ou em que pé ele está.
> - Recheio de `espaco-5` nas bordas e `espaco-4` entre a cabeça e o corpo.
> - Cartões ficam em faixas: os da mesma faixa com a mesma altura. O conteúdo que varia rola por dentro de uma altura fixa; o vazio ocupa a mesma altura, com o estado vazio desenhado.
> - **O último cartão sozinho numa grade ocupa a linha inteira** (numa grade de duas colunas, o último de número ímpar), porque meia linha vazia no fim é espaço em branco ("Nunca deixe espaço em branco", Renan, 2026-10-21).
> - Não empilhe cartão dentro de cartão; dentro dele, separe com `border`.
>
> Para o bloco com título, apoio e a ação no canto, use a Secao. No estOS o cartão está em três lugares que precisam concordar: o `Card` do shadcn/ui, o `Cartao` e a classe `MOLDURA` (`src/components/blocos/tons.ts`), para quem mantém a própria tag (`section`, `li`, `details`).

### 6.7 Cartão de número (`CartaoDeNumero`)

README (transcrição):

> Um número e o que ele é, para ver de relance no topo de um painel.
>
> - O consumidor fornece o rótulo, o valor **já formatado** (dinheiro, percentual, contagem, pela tabela de formatos do README), quando o número sozinho não se explica uma linha de detalhe, e o símbolo dele (o nome do ícone Lucide).
> - Rótulo em `rotulo` (maiúsculas, peso 500, `muted-foreground`); valor em `numero-de-destaque` (24px no celular) e `numero-de-destaque-largo` (30px a partir de 640px), com algarismos de largura fixa; detalhe em `corpo` com `muted-foreground`.
> - **O símbolo num ladrilho de 32px** (`raio-lg`) no canto de cima, no tom suave: o da marca, ou o urgente quando o número pede ação. Discreto, ele só identifica: o pedido do Renan foi o ícone "de forma sutil, da forma correta".
> - **O zero fica apagado** (`foreground` a 40%), para o olho ir ao número que tem conteúdo. É de propósito abaixo da régua de contraste: o zero não pede leitura, e o rótulo continua legível.
> - Valor que pede ação imediata em `urgente-forte`; nunca pinte o número de verde para dizer "bom".
> - Clicável quando leva à lista que o compõe: o cartão inteiro é o link, sobe um fio ao passar o mouse e mostra a seta no canto de baixo.
> - Sempre em faixa: os cartões da mesma faixa têm a mesma largura e a mesma altura, separados por `espaco-4`; no celular, dois por linha. Recheio de `espaco-4`, e `espaco-5` a partir de 640px.
>
> Na tela de entrada, o mesmo cartão vira o indicador, com o ladrilho de 36px e o número na cor forte do tom (veja FaixaDeStatus). No estOS é o `CartaoDeNumero` (`rotulo`, `valor`, `detalhe`, `urgente`, `endereco`, `icone`, `tom`).

### 6.8 Cover (`Cover`)

Pasta com só `preview.html` (3 KB, "Shown in Overview"): é a capa do Overview — título "Design EBCO", subtítulo "O visual das aplicações do Grupo EBCO." sobre fundo branco, com um mosaico de retângulos de cantos arredondados à direita em azul-marca escuro, azul médio, cinza-claro (`marca-cinza`) e um laranja (`marca-laranja`). Não é componente de aplicação. (Código da capa não transcrito.)

### 6.9 Estado vazio (`EstadoVazio`)

README (transcrição):

> O vazio diz que está vazio, por quê, e oferece o passo seguinte (cadastrar, tirar um filtro); nunca um cabeçalho de tabela com uma frase solta embaixo, nem um buraco na tela.
>
> O consumidor fornece o título, a frase que explica e, quando cabe, a ação. Ele vem em dois tamanhos.
>
> **O grande** — para a lista vazia e a tela que não tem o que mostrar.
>
> - O símbolo (Lucide, 20px) num círculo de 48px em `primary` a 8%, com o ícone em `primary` e um anel claro de 8px em volta, para a área não parecer um buraco.
> - O título em `titulo-do-cartao` e a frase em `corpo` com `muted-foreground`, centrados, até 448px de largura.
> - O botão embaixo: o principal com o "+" para criar a primeira ("Nenhuma conta ainda", "Cadastre a primeira pelo CNPJ: a Receita preenche o resto."), ou o de contorno para tirar o recorte.
> - **Com filtro ou busca, a lupa riscada** e "Nada com este recorte" ou "Nada com estes filtros", com "Limpar filtros": o vazio é do recorte, e não da casa.
> - Recheio de `espaco-12` em cima e embaixo e `espaco-6` dos lados, com a moldura do cartão; dentro de um cartão que já tem moldura, sem ela.
>
> **O compacto** — numa linha só, para o bloco vazio entre vários (o Hub da conta), onde seis vazios altos empilhados pesavam mais que o conteúdo da página.
>
> - O símbolo de 16px num círculo de 32px em `muted`, com o ícone em `muted-foreground`, à esquerda.
> - O título em `corpo` com peso 500 e a frase embaixo dele, em `muted-foreground`.
> - A ação, quando há, na ponta direita.
> - Recheio de `espaco-4` em cima e embaixo e `espaco-5` dos lados.
>
> No estOS é o `EstadoVazio` (`src/components/blocos/estado-vazio.tsx`: `titulo`, `descricao`, `icone`, `acao`, `semMoldura`, `compacto`).

### 6.10 Selo de situação (`EtiquetaDeSituacao`)

README (transcrição):

> O selo de situação diz em que pé uma coisa está: a bolinha diz o tom, a palavra diz a situação.
>
> - **Com tom:** fundo suave do tom, borda do tom (a cor cheia a 25%; a 30% no `atencao`; `primary` a 15% no `marca`), texto forte e, antes da palavra, a bolinha de 6px na cor cheia. A bolinha é o que separa o selo de um texto qualquer: o olho acha a situação da linha sem ler a palavra.
> - **Os tons:** `urgente` impede (venceu, atrasou, foi recusado); `atencao` pede um olho (parado, esperando alguém); `bom` está em dia (fechou, aceito); **`marca` é o andamento normal** ("Com o cliente"), no azul da marca; neutro não julga nada (rascunho, informação).
> - **O neutro não tem bolinha:** fundo `card`, borda `border` e texto `muted-foreground`. Ele classifica ("Empresa (CNPJ)") e não julga; a bolinha cinza seria ruído. Sem tom declarado, o selo é neutro, e não azul: etiqueta neutra pintada de marca parece andamento.
> - 24px de altura, `raio-pilula`, recheio de 10px dos lados, texto de 12px com peso 500, sem quebrar linha (o que não cabe vira reticências).
> - A palavra é o que manda; a cor só reforça. Nunca uma bolinha de cor sem a palavra.
> - O selo não é botão nem filtro: não leva ícone de clique.
>
> Na lista, embaixo do selo vem o caminho em miniatura quando o registro tem processo (veja CaminhoDeEtapas). No estOS é o `Selo` (`src/components/blocos/selo.tsx`), com `tom` e a palavra como filho.

### 6.11 Faixa de status / tela de entrada acionável (`FaixaDeStatus`)

README (transcrição):

> A faixa no topo da tela de entrada que diz o que impede, ou que está tudo em dia, com o botão que resolve; junto dela vêm os indicadores e o "O que fazer agora".
>
> A regra é a do Renan, que nasceu no painel do certificado CSC: a tela de entrada (Avisos, Meu dia, A casa, o painel de um módulo) responde primeiro "o que impede" e "o que fazer agora", com um botão por item. Tela que só informa não basta: cada número leva à lista dele e cada pendência traz o botão que resolve. São três peças, nesta ordem.
>
> **A faixa de status**
>
> - O consumidor fornece o tom, o título, a frase e a ação. Quem decide o tom é o número: `urgente` quando algo impede, `atencao` quando pede um olho, `bom` quando está tudo em dia.
> - Fundo suave do tom (`urgente-suave`, `atencao-suave`, `bom-suave`), borda do tom, uma barra de 6px na cor cheia na borda esquerda, raio `raio-2xl`, recheio de `espaco-5` (`espaco-6` a partir de 640px).
> - O símbolo do tom num ladrilho de 44px (`raio-xl`, a cor cheia a 12% com o texto forte), o título em `titulo-da-faixa` na cor forte e a frase embaixo em `corpo`, em `foreground` a 75%.
> - A ação à direita, no botão grande, com a seta quando leva a outra tela ("Ver as 3"). No celular, ela desce para baixo do texto.
>
> **Os indicadores**
>
> O cartão de número (veja CartaoDeNumero) com o símbolo num ladrilho de 36px e o número na cor forte do tom; dois por linha no celular, quatro no computador. O zero fica apagado.
>
> **O que fazer agora**
>
> - Um cartão com o título em `titulo-do-cartao` e os passos, na ordem, separados por `border`.
> - Cada passo num círculo de 28px em `primary` com o número, o título (`corpo`, peso 500), o detalhe em `muted-foreground` e, à direita, o botão de contorno pequeno com a seta ("Conferir", "Montar").
> - O passo feito troca o número pelo "certo" em `bom-forte` sobre `bom` a 12%, e o título fica riscado em `muted-foreground`, sem botão.
>
> No estOS são `FaixaDeStatus`, `Indicador` e `ProximosPassos` (`src/components/blocos/acionavel.tsx`), peças de servidor, sem estado.

### 6.12 Gráfico (`Grafico`)

README (transcrição):

> O gráfico mostra a tendência ou a composição de um número; a cor de sentimento só aparece quando há veredito.
>
> - Composição (do que o número é feito): `serie-a`, `serie-b` e `serie-c`, nesta ordem, com o nome de cada série na ponta da própria linha em `serie-a-texto`, `serie-b-texto` e `serie-c-texto`. Nada de legenda distante.
> - Uma série só: a escala `chart-1` a `chart-5`.
> - Veredito (dentro ou fora da meta): `bom-vivo`, `atencao-vivo` e `urgente-vivo` na marca, e o número escrito ao lado.
> - A meta é uma linha tracejada em `meta`, com o rótulo e o valor.
> - Grade em `border`, eixos em `muted-foreground`, números em `foreground`.
> - O valor abreviado ("R$ 2,1 mi") só no rótulo do gráfico; na dica, o valor por extenso.
> - Todo rótulo nomeia um valor que o gráfico alcança, na mesma escala das marcas.

### 6.13 Janela (`Janela`)

README (transcrição):

> A janela faz uma tarefa curta sem tirar a pessoa da página: criar, pedir, confirmar.
>
> - O título diz o que se faz ("Solicitar cadastro de produto"); a descrição, o que acontece depois.
> - Fundo `card`, raio `raio-xl`, `sombra-cartao-alta`, sobre a página escurecida.
> - Rodapé em `muted` claro, com o botão principal à direita e "Cancelar" (contorno) ao lado. O X no canto também fecha.
> - Dentro de um formulário maior, a janela não aninha outro formulário: todo botão dela é `type="button"`.
> - Para ação que não se desfaz, a janela de confirmação diz exatamente o que vai acontecer, e o botão principal é o destrutivo.

### 6.14 Menu lateral (`MenuLateral`)

README (transcrição):

> O menu lateral, à esquerda, é onde a pessoa troca de tela: azul da marca, com o logo do estOS no topo, em `largura-do-menu` (320px).
>
> - Fundo `sidebar`, texto `sidebar-foreground`. O item ativo com fundo `sidebar-accent`, texto `sidebar-accent-foreground` e peso 500; os outros em `sidebar-foreground` a 80%, e sob o mouse com `sidebar-accent` a 50%.
> - No topo, centralizado, `logo-estos-branco.svg` com 192px (o grupo de assets Logos). Nunca o logo do grupo nem o texto "GRUPO EBCO": quem está dentro sabe em que empresa trabalha e precisa saber em que sistema está.
> - Recheio de `espaco-5` (20px); `espaco-6` (24px) entre o logo, a lista e o rodapé. O menu tem a altura da janela e fica parado ao rolar; só a lista do meio rola.
> - "Avisos" e "Chamados" no alto, com o contador do que espera a pessoa (`urgente`, texto branco, `raio-pilula`). Contador só quando há o que fazer.
> - Os itens agrupados por departamento. O nome do departamento em maiúsculas, 12px, peso 600, a 70%, com uma seta que abre e fecha o grupo. Subpágina fica pendurada num trilho, com 16px de recuo.
> - Cada item com ícone Lucide de 16px, 8px até o nome, recheio de 8px por 12px, `raio-md`, texto de 14px, e o nome que a pessoa usa no trabalho.
> - O rodapé leva o nome de quem entrou e o "Sair", separados da lista por uma linha em `sidebar-foreground` a 15%.
> - Recolhido, o menu fica com `largura-do-menu-recolhido` (64px): só os ícones, o nome no "title", e o brasão (`brasao-estos-branco.png`, 32px de altura) no lugar do logo. O botão que recolhe mora no cabeçalho da página, e não no menu.
> - No celular o menu vira uma faixa no topo, com o logo de 144px, o nome da pessoa e os itens numa linha que rola para o lado.
> - Quem não pode abrir uma tela não vê o item.

### 6.15 Moldura (`Moldura`)

README (transcrição):

> A moldura é o que toda tela de sistema tem em volta do conteúdo: o menu lateral à esquerda e, à direita, a coluna da página, que abre com o cabeçalho grudado no topo. Ela é igual em todas as telas e em todas as aplicações do grupo; quem faz uma tela nova faz só o que vai dentro dela.
>
> **As medidas, no computador (a partir de 768px)**
>
> | Parte | Medida |
> |---|---|
> | Menu lateral aberto | `largura-do-menu` (320px), na altura da janela: fica parado enquanto a página rola, e só a lista de itens rola por dentro. Recheio de `espaco-5` (20px); `espaco-6` (24px) entre o logo, a lista e o rodapé |
> | Logo no menu | `logo-estos-branco.svg`, `largura-do-logo-no-menu` (192px), centralizado no topo |
> | Menu recolhido | `largura-do-menu-recolhido` (64px), recheio de `espaco-3` (12px), só os ícones, e o brasão (`altura-do-brasao`, 32px) no lugar do logo. A escolha de cada pessoa fica guardada no navegador dela |
> | Coluna da página | todo o resto da largura, **sem largura máxima e sem centralizar**, com o fundo `fundo-painel`: os cartões brancos sobem dele |
> | Margem do conteúdo | `espaco-6` (24px) à esquerda e à direita; `espaco-12` (48px) no pé; nada em cima |
> | Cabeçalho | a primeira coisa da coluna, colado no topo e grudado ao rolar. Recheio de `espaco-4` (16px) em cima e embaixo e `espaco-6` (24px) dos lados, linha de baixo em `border`, fundo `fundo-painel` a 90% com desfoque. Ocupa a largura inteira da coluna, de borda a borda. O ícone da tela vem num ladrilho de 44px |
> | Do cabeçalho ao conteúdo | `espaco-6` (24px) |
> | Entre faixas de cartões | `espaco-6` (24px); entre cartões da mesma faixa, `espaco-4` (16px) |
> | O registro com a coluna ao lado | o formulário largo e uma coluna de largura fixa que gruda ao rolar: na conta, a Receita até 480px (a partir de 1280px de janela); na oportunidade, o "O que fazer" com 352px (a partir de 1024px) |
>
> **No celular (abaixo de `ponto-do-celular`, 768px)**
>
> - O menu deixa de ser coluna e vira uma faixa azul no topo, com recheio de `espaco-4` (16px): o logo com 144px à esquerda, o nome da pessoa à direita e, embaixo, os itens numa linha que rola para o lado.
> - O botão de recolher some, porque não há coluna para recolher.
> - O cabeçalho e o conteúdo seguem com `espaco-6` (24px) dos lados; as ações descem para baixo do título quando não cabem. O cabeçalho deixa de grudar e rola junto, para não cobrir a tela.
> - A coluna ao lado do registro empilha, e a da ação (o "O que fazer") vem primeiro.
>
> **O que a tela nova não faz**
>
> - **Não desenha menu, barra de topo nem rodapé próprios.** A moldura já tem os três; uma segunda versão vira retrabalho na hora de entrar no estOS.
> - **Não põe o conteúdo numa caixa centralizada com largura máxima.** Numa tela de 1920px isso custava 39% da área útil, e a tabela ficava espremida no meio. Só o texto corrido e o formulário limitam a própria largura, dentro do cartão deles.
> - **Não usa o logo do grupo nem o texto "GRUPO EBCO" no menu.** O menu leva o logo do estOS (veja o grupo de assets Logos).
> - **Não deixa meia tela em branco** ("Nunca deixe espaço em branco", Renan, 2026-10-21): o último cartão sozinho numa grade ocupa a linha inteira, e o formulário sem coluna ao lado ocupa a largura.
> - **Não muda o tamanho da fonte da raiz** nem o espaçamento base.
>
> **Trazer a tela para o estOS**
>
> No estOS a moldura já existe e se aplica sozinha: toda página dentro de `src/app/(sistema)/` ganha o menu e a coluna pelo `layout.tsx` (componente `Esqueleto`). A página só escreve o cabeçalho e as faixas:
>
> ```tsx
> import { Button } from "@/components/ui/button";
> import { Cabecalho } from "../cabecalho";
>
> export default function Page() {
>   return (
>     <>
>       <Cabecalho
>         titulo="Certificados"
>         descricao="Os certificados emitidos e os que esperam assinatura."
>         acoes={<Button>Emitir certificado</Button>}
>       />
>       {/* as faixas de cartões, uma embaixo da outra, a 24px */}
>     </>
>   );
> }
> ```
>
> `Cabecalho` aceita `titulo`, `descricao`, `acoes` e `abas`; o botão de recolher e o ícone da tela ele mesmo põe. Quem desenvolve fora do estOS reproduz esta moldura com estas medidas no protótipo, e na entrada joga fora o menu e o cabeçalho de lá: fica só o miolo.
>
> Para entrar, a tela traz junto: o nome dela no menu, a descrição de uma linha, o departamento onde mora, o ícone (nome do Lucide) e quem a usa. No estOS a tela nova nasce visível só para a administração; o acesso de cada perfil se dá depois.

(Entre o bullet "Não põe o conteúdo…" e "Não usa o logo…" a rolagem vertical pode ter pulado no máximo uma linha [INCERTO], mas a sequência parece contínua.)

### 6.16 Seção (`Secao`)

README (transcrição):

> A seção é o cartão de um bloco da tela com título, uma linha de apoio e a ação do bloco no canto ("Todos os chamados", "Ver pendências").
>
> - A moldura do Cartao (`raio-2xl`, `border`, `sombra-cartao`).
> - Título em `titulo-do-cartao` (16px, peso 600); a linha de apoio em `corpo` com `muted-foreground`, dizendo o que o bloco mostra ("Os que pedem a sua ação agora.").
> - A ação no canto direito, em botão fantasma ou de contorno; no estreito, ela desce para baixo do título.
> - Recheio de `espaco-5` dos lados e em cima (`espaco-6` dos lados a partir de 640px); o corpo começa a `espaco-4` do título e termina a `espaco-5` (`espaco-6`) da borda de baixo.
> - **A lista que vai de ponta a ponta** encosta nas bordas do cartão: um traço `border` embaixo do título, as linhas separadas por `border` e o fundo `muted` claro sob o mouse, cada linha com o selo à direita.
> - O bloco vazio dentro de uma página de vários blocos usa o estado vazio compacto (veja EstadoVazio), para seis vazios altos não pesarem mais que o conteúdo.
>
> No estOS é a `Secao` (`src/components/blocos/secao.tsx`: `titulo`, `descricao`, `acao`, `corpoSemRespiro`).

### 6.17 Lista / Tabela (`Tabela`)

README (transcrição):

> A lista de registros: cada coluna filtra (o funil) e ordena, o nome abre o registro e a seta no fim da linha também.
>
> - O consumidor fornece as colunas (nome, tipo do dado, se é pessoa) e as linhas; a lista cuida do funil, da ordem, da busca e da página. Busca que ignora acento e maiúscula; 30 linhas por página. Tabela de resumo (que soma por mês, por pessoa) não precisa do funil.
> - **Num cartão** (`raio-2xl`, `border`, `sombra-cartao`), com as linhas encostadas nas bordas e `espaco-4` na primeira e na última coluna. Dentro de um painel que já é cartão, só o traço e `raio-xl`, para não virar cartão dentro de cartão.
> - **O cabeçalho das colunas** num cinza claro (`muted` a 45%), 44px de altura, em `rotulo` com peso 600 e `muted-foreground`, com o funil e a ordem de cada coluna.
> - **O nome abre o registro** (o link no texto, para ainda dar para selecionar e copiar) e fica `primary` ao passar o mouse na linha. **No fim da linha, a seta** (um alvo de 32px, `raio-lg`) leva ao mesmo lugar e fica presa na borda direita: na tabela larga que rola de lado, ela continua à vista.
> - **A situação é o selo** (veja EtiquetaDeSituacao) e, nas listas com processo, embaixo dele o caminho em miniatura (veja CaminhoDeEtapas).
> - **A pessoa aparece pelo nome de exibição, e não pelo nome completo**, com as iniciais num círculo de 24px (`primary` a 10%, texto `primary`, a mesma cor para todos). O pedido do Renan: "Troque o nome completo pelo nome de exibição [...] em todas as tabelas que mostram os nomes de pessoas". É o nome do pé do menu: o que a pessoa escolheu na Administração ou, sem ele, o nome do cadastro encurtado ("Ana Maria Prado Souza" vira "Ana Maria"). O formulário que escolhe a pessoa segue com o nome inteiro.
> - Código e número com algarismos de largura fixa; datas e valores pela tabela de formatos; célula vazia apagada.
> - **Em cima da lista:** a busca com a lupa dentro do campo (256px no computador, a largura inteira no celular) e o botão de contorno "Buscar"; os filtros ativos ("Filtrado por", cada um numa pílula azul-clara com o "x" que tira); e as pílulas do recorte, no controle segmentado: as opções numa trilha clara, a escolhida em cartão branco levantado, o contador ao lado (vermelho-claro quando conta o urgente). No celular a trilha rola de lado. Pílula é filtro, nunca aba.
> - **Embaixo:** "Mostrando 51 a 100 de 881." e as páginas.
> - **Lista vazia** é o estado vazio desenhado (veja EstadoVazio); com filtro ou busca, a lupa riscada e "Nada com este recorte".
> - No celular, a lista rola de lado dentro da própria caixa; a página nunca.

---

## 7. Assets

Pasta `assets/Logos` (6 arquivos: 5 imagens + README.md). As imagens só aparecem como miniatura no visualizador e não foi possível baixá-las; os arquivos de verdade estão no repositório do estOS em `public/` (caminhos do tokens.json: `public/logo-grupo-azul.png`, `public/logo-grupo-branco.png`, `public/logo-estos-azul.svg`, `public/logo-estos-branco.svg`, `public/brasao-estos-branco.png`).

| Arquivo | O que é | Onde usar |
|---|---|---|
| `logo-estos-branco.svg` | Logo do estOS (palavra "estOS") em branco, vetorial | Topo do menu lateral (`sidebar`), centralizado, 192px de largura no computador e 144px no celular |
| `brasao-estos-branco.png` | O escudo sozinho, sem a palavra | Menu recolhido (coluna de 64px), 32px de altura |
| `logo-estos-azul.svg` | O mesmo logo em azul | Sobre `background` e `card`: tela de entrada e a de criar senha |
| `logo-grupo-azul.png` | Logo do Grupo EBCO (EBCO, Seabox e Techscan) em azul | Sobre `background` e `card` |
| `logo-grupo-branco.png` | O mesmo logo do grupo em branco | Sobre o azul da marca |

### README.md de assets/Logos (transcrição)

> # Logos
>
> Dois logos com papéis diferentes: o do **estOS** diz em que sistema a pessoa está, e o do **Grupo EBCO** fala em nome da empresa.
>
> ## estOS: o logo de toda tela de sistema
>
> - `logo-estos-branco.svg`: no topo do menu lateral (`sidebar`), centralizado, com 192px de largura no computador e 144px no celular. É o logo de toda tela de sistema, inclusive de aplicação feita fora do estOS que vai entrar nele: quem está ali dentro já sabe em que empresa trabalha e precisa saber em que sistema está.
> - `brasao-estos-branco.png`: o escudo sozinho, sem a palavra, para o menu recolhido (coluna de 64px), com 32px de altura. A 40px de largura a palavra "estOS" viraria um borrão.
> - `logo-estos-azul.svg`: o mesmo logo em azul, sobre `background` e `card`: a tela de entrada e a de criar senha.
>
> Os dois SVG são vetoriais: sirva o arquivo como está, sem passar por otimizador de imagem.
>
> ## Grupo EBCO: o que fala em nome da empresa
>
> - `logo-grupo-azul.png`: o logo do Grupo EBCO (EBCO, Seabox e Techscan) em azul, sobre `background` e `card`.
> - `logo-grupo-branco.png`: o mesmo logo em branco, sobre o azul da marca.
>
> Ele vai na Apresentação de Resultados, em documento e em capa de relatório. **Não vai no menu de sistema**, nem o texto "GRUPO EBCO" escrito no lugar dele.
>
> ## Para os dois
>
> Nunca recolorir, distorcer, girar ou pôr sobre o laranja da marca. Deixe em volta um respiro de pelo menos a altura da letra "E".

### Ícones

Não há arquivos de ícone no artefato: a iconografia é **Lucide** (`lucide-react`), conforme a seção 1 (Iconografia). Tamanhos citados nos componentes: 16px nos itens do menu, 18px no botão de recolher, 22px no ladrilho de 44px do cabeçalho.

---

## 8. Pendências e limites desta transcrição

- **bundle.css (38 KB) não foi transcrito.** É onde ficam as regras exatas das classes `eb-` (alturas e paddings de botão, cartão, campo e selo). As medidas que estão nos READMEs dos componentes (seção 6) foram transcritas; o que só existe no CSS ficou de fora.
- **preview.html:** só os de Botao e Campo foram resumidos. Os previews não rodam no visualizador porque falta o `bundle.js`.
- **Hex citados no tokens.json:** foram lidos em letra pequena e servem só como referência; o valor oficial é o oklch da seção 2. Os marcados [INCERTO] devem ser conferidos convertendo o oklch.
- Os trechos de "usage" marcados [CORTADO] passam da largura da caixa de visualização e não foram rolados até o fim.
- Não foram abertos: `manifest.json` (6 KB, "Generated by this page on every save") e as miniaturas das imagens.
