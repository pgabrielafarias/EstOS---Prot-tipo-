import type { DadosDaDemanda, DemandaJuridica, EventoDaDemanda } from '../types/estos';
import { adequarAoFluxo, type AutorDaMovimentacao } from '../utils/demandasJuridicas';

// D-120: demandas de demonstração, com e sem contrato relacionado, em situações e prazos variados. Os contratos são
// os do próprio protótipo; solicitantes e contatos são fictícios.

type Evento = Omit<EventoDaDemanda, 'id'>;

const demanda = (
  numero: number,
  dados: DadosDaDemanda,
  registro: Pick<DemandaJuridica, 'situacao' | 'criadaEm' | 'criadaPor'> & Partial<DemandaJuridica>,
  eventos: Evento[] // do mais antigo para o mais recente
): DemandaJuridica => ({
  atribuidaEm: registro.criadaEm,
  arquivos: [],
  ...dados,
  ...registro,
  id: `dj-${numero}`,
  codigo: `DJ-2026-${String(numero).padStart(4, '0')}`,
  historico: eventos.map((e, i) => ({ ...e, id: `hd-${numero}-${i + 1}` })).reverse(),
});

const cadastro = (data: string, usuario: string, detalhe: string): Evento => ({
  data,
  usuario,
  tipo: 'Cadastro',
  situacao: 'Pendente',
  acao: 'Demanda cadastrada pelo Jurídico',
  detalhe,
});

export const SEED_DEMANDAS: DemandaJuridica[] = [
  demanda(
    1,
    {
      assunto: 'Esclarecimento sobre multa por atraso na entrega de módulos',
      tipo: 'Solicitação de esclarecimento',
      descricao:
        'O Financeiro pergunta se o atraso de cinco dias na entrega dos módulos autoriza o cliente a descontar multa da próxima fatura.',
      recebidaEm: '2026-11-30 10:20',
      canal: 'Telefone',
      prioridade: 'Média',
      prazo: '2026-12-10',
      empresa: 'Seabox',
      unidade: 'Base Itajaí',
      departamento: 'Financeiro',
      solicitanteNome: 'Luciana Prado',
      solicitanteCargo: 'Analista de Faturamento',
      solicitanteContato: '(47) 3344-7710',
      responsavel: 'Thiago Ramos',
      contratoId: 'ct-5', // CT-2025-0031
    },
    {
      situacao: 'Concluída',
      criadaEm: '2026-11-30 11:05',
      criadaPor: 'Thiago Ramos',
      conclusao: {
        solucao: 'A multa só se aplica a atrasos superiores a dez dias; o desconto não é devido.',
        respostaEncaminhada: 'Orientação enviada ao Financeiro por e-mail em 04/12/2026.',
        data: '2026-12-04 16:30',
        usuario: 'Thiago Ramos',
      },
    },
    [
      cadastro('2026-11-30 11:05', 'Thiago Ramos', 'Recebida em 30/11/2026 10:20 por Telefone · Contrato relacionado: CT-2025-0031'),
      { data: '2026-12-01 09:15', usuario: 'Thiago Ramos', tipo: 'Situação', situacao: 'Em análise', acao: 'Situação: Pendente → Em análise' },
      { data: '2026-12-02 14:00', usuario: 'Thiago Ramos', tipo: 'Situação', situacao: 'Em tratativa', acao: 'Situação: Em análise → Em tratativa' },
      {
        data: '2026-12-04 16:30',
        usuario: 'Thiago Ramos',
        tipo: 'Situação',
        situacao: 'Concluída',
        acao: 'Situação: Em tratativa → Concluída',
        detalhe:
          'Solução: A multa só se aplica a atrasos superiores a dez dias; o desconto não é devido.\nResposta encaminhada: Orientação enviada ao Financeiro por e-mail em 04/12/2026.',
      },
    ]
  ),
  demanda(
    2,
    {
      assunto: 'Notificação sobre falha de refrigeração em unidade modular',
      tipo: 'Notificação',
      descricao:
        'O cliente notificou a Seabox por oscilação de temperatura em uma das unidades locadas e pede posição formal sobre a responsabilidade.',
      recebidaEm: '2026-12-14 08:40',
      canal: 'E-mail',
      prioridade: 'Alta',
      prazo: '2026-12-30',
      empresa: 'Seabox',
      unidade: 'Base Itajaí',
      departamento: 'Operações',
      solicitanteNome: 'Rogério Antunes',
      solicitanteCargo: 'Supervisor de Operações',
      solicitanteContato: 'rogerio.antunes@exemplo.com.br',
      responsavel: 'Beatriz Lima',
      contratoId: 'ct-3', // CT-2025-0019
    },
    {
      situacao: 'Em tratativa',
      criadaEm: '2026-12-14 09:30',
      criadaPor: 'Renata Moura',
      atribuidaEm: '2026-12-15 10:00',
      arquivos: [
        {
          id: 'ad-2-1',
          nome: 'Notificacao_Brasa_Refrigeracao.pdf',
          categoria: 'Notificação recebida',
          versao: 'v1.0',
          dataUpload: '2026-12-14',
          horaUpload: '09:30',
          usuario: 'Renata Moura',
          tamanho: '950 KB',
          simuladoLocal: true,
        },
      ],
    },
    [
      cadastro('2026-12-14 09:30', 'Renata Moura', 'Recebida em 14/12/2026 08:40 por E-mail · Contrato relacionado: CT-2025-0019'),
      {
        data: '2026-12-14 09:30',
        usuario: 'Renata Moura',
        tipo: 'Documento',
        acao: 'Documento anexado (simulado): Notificacao_Brasa_Refrigeracao.pdf',
        detalhe: 'Notificação recebida · v1.0',
      },
      { data: '2026-12-15 10:00', usuario: 'Renata Moura', tipo: 'Responsável', acao: 'Responsável: Renata Moura → Beatriz Lima', detalhe: 'Beatriz acompanha o contrato.' },
      { data: '2026-12-15 14:10', usuario: 'Beatriz Lima', tipo: 'Situação', situacao: 'Em análise', acao: 'Situação: Pendente → Em análise' },
      { data: '2026-12-16 11:25', usuario: 'Beatriz Lima', tipo: 'Solicitação de informações', acao: 'Solicitação de informações complementares', detalhe: 'Pedido do registro de temperatura e do relatório da visita técnica.' },
      { data: '2026-12-18 15:40', usuario: 'Beatriz Lima', tipo: 'Resposta recebida', acao: 'Resposta recebida', detalhe: 'A Operação informou que o sensor foi trocado em 17/12/2026.' },
      { data: '2026-12-21 09:00', usuario: 'Beatriz Lima', tipo: 'Situação', situacao: 'Em tratativa', acao: 'Situação: Em análise → Em tratativa', detalhe: 'Minuta de resposta em elaboração.' },
    ]
  ),
  demanda(
    3,
    {
      assunto: 'Parecer sobre responsabilidade por avaria em carga inspecionada',
      tipo: 'Parecer',
      descricao: 'A Operação pede parecer sobre a responsabilidade da empresa por avaria identificada depois da inspeção não invasiva.',
      recebidaEm: '2026-12-17 14:00',
      canal: 'Presencial',
      prioridade: 'Média',
      prazo: '2027-01-20',
      empresa: 'Techscan Distribuidora',
      unidade: 'Terminal Paranaguá',
      departamento: 'Operações',
      solicitanteNome: 'Paulo Mendes',
      solicitanteCargo: 'Coordenador de Terminal',
      solicitanteContato: '(41) 3420-1175',
      responsavel: 'Thiago Ramos',
      contratoId: '',
    },
    { situacao: 'Em análise', criadaEm: '2026-12-17 15:10', criadaPor: 'Thiago Ramos' },
    [
      cadastro('2026-12-17 15:10', 'Thiago Ramos', 'Recebida em 17/12/2026 14:00 por Presencial · Sem contrato relacionado'),
      { data: '2026-12-18 09:20', usuario: 'Thiago Ramos', tipo: 'Situação', situacao: 'Em análise', acao: 'Situação: Pendente → Em análise' },
    ]
  ),
  demanda(
    4,
    {
      assunto: 'Defesa administrativa em auto de infração de licença de funcionamento',
      tipo: 'Defesa',
      descricao: 'Auto de infração recebido na sede por licença de funcionamento vencida. É necessário apresentar defesa no prazo do órgão.',
      recebidaEm: '2026-12-10 09:00',
      canal: 'Outros',
      prioridade: 'Urgente',
      prazo: '2027-01-08',
      empresa: 'EBCO',
      unidade: 'Sede EBCO / Techscan',
      departamento: 'Controladoria',
      solicitanteNome: 'Sílvia Campos',
      solicitanteCargo: 'Controller',
      solicitanteContato: 'silvia.campos@exemplo.com.br',
      responsavel: 'Renata Moura',
      contratoId: '',
    },
    {
      situacao: 'Em tratativa',
      criadaEm: '2026-12-10 10:15',
      criadaPor: 'Renata Moura',
      arquivos: [
        {
          id: 'ad-4-1',
          nome: 'Auto_de_Infracao_Sede.pdf',
          categoria: 'Notificação recebida',
          versao: 'v1.0',
          dataUpload: '2026-12-10',
          horaUpload: '10:15',
          usuario: 'Renata Moura',
          tamanho: '950 KB',
          simuladoLocal: true,
        },
      ],
    },
    [
      cadastro('2026-12-10 10:15', 'Renata Moura', 'Recebida em 10/12/2026 09:00 por Outros · Sem contrato relacionado'),
      { data: '2026-12-10 10:15', usuario: 'Renata Moura', tipo: 'Documento', acao: 'Documento anexado (simulado): Auto_de_Infracao_Sede.pdf', detalhe: 'Notificação recebida · v1.0' },
      { data: '2026-12-10 11:00', usuario: 'Renata Moura', tipo: 'Situação', situacao: 'Em análise', acao: 'Situação: Pendente → Em análise' },
      { data: '2026-12-15 17:20', usuario: 'Renata Moura', tipo: 'Situação', situacao: 'Em tratativa', acao: 'Situação: Em análise → Em tratativa' },
      { data: '2026-12-18 16:45', usuario: 'Renata Moura', tipo: 'Providência adotada', acao: 'Providência adotada', detalhe: 'Defesa protocolada no órgão.' },
      { data: '2026-12-18 16:50', usuario: 'Renata Moura', tipo: 'Aguardando retorno', acao: 'Aguardando documentos ou retorno', detalhe: 'Aguardando a decisão do órgão sobre a defesa.' },
    ]
  ),
  demanda(
    5,
    {
      assunto: 'Análise de procuração para representação em licitação',
      tipo: 'Análise documental',
      descricao: 'O Comercial pede a conferência dos poderes da procuração antes do envio dos documentos de habilitação.',
      recebidaEm: '2026-12-16 16:30',
      canal: 'WhatsApp',
      prioridade: 'Alta',
      prazo: '2026-12-23',
      empresa: 'Techscan Comércio',
      unidade: '',
      departamento: 'Comercial',
      solicitanteNome: 'Mariana Costa',
      solicitanteCargo: 'Executiva de Contas',
      solicitanteContato: '(11) 3003-4520',
      responsavel: 'Beatriz Lima',
      contratoId: '',
    },
    { situacao: 'Em análise', criadaEm: '2026-12-16 17:00', criadaPor: 'Beatriz Lima' },
    [
      cadastro('2026-12-16 17:00', 'Beatriz Lima', 'Recebida em 16/12/2026 16:30 por WhatsApp · Sem contrato relacionado'),
      { data: '2026-12-17 10:05', usuario: 'Beatriz Lima', tipo: 'Situação', situacao: 'Em análise', acao: 'Situação: Pendente → Em análise' },
      { data: '2026-12-18 11:30', usuario: 'Beatriz Lima', tipo: 'Solicitação de informações', acao: 'Solicitação de informações complementares', detalhe: 'Pedida ao Comercial a versão assinada da procuração.' },
    ]
  ),
  demanda(
    6,
    {
      assunto: 'Dúvida sobre devolução antecipada de unidade locada',
      tipo: 'Solicitação de esclarecimento',
      descricao: 'Suprimentos pergunta quais são as consequências da devolução de uma das três unidades antes do fim da locação.',
      recebidaEm: '2026-12-22 13:15',
      canal: 'E-mail',
      prioridade: 'Baixa',
      prazo: '2027-01-15',
      empresa: 'Seabox',
      unidade: 'Base Itajaí',
      departamento: 'Suprimentos',
      solicitanteNome: 'Fábio Teles',
      solicitanteCargo: '',
      solicitanteContato: 'fabio.teles@exemplo.com.br',
      responsavel: 'Beatriz Lima',
      contratoId: 'ct-3', // CT-2025-0019
    },
    { situacao: 'Pendente', criadaEm: '2026-12-22 14:00', criadaPor: 'Beatriz Lima' },
    [cadastro('2026-12-22 14:00', 'Beatriz Lima', 'Recebida em 22/12/2026 13:15 por E-mail · Contrato relacionado: CT-2025-0019')]
  ),
  demanda(
    7,
    {
      assunto: 'Consulta sobre autorização de uso de imagem em material interno',
      tipo: 'Outros',
      descricao: 'Pedido de modelo de autorização de uso de imagem para um vídeo de treinamento.',
      recebidaEm: '2026-12-08 11:00',
      canal: 'Telefone',
      prioridade: 'Baixa',
      prazo: '2026-12-18',
      empresa: 'LEDI',
      unidade: '',
      departamento: 'Engenharia',
      solicitanteNome: 'Carla Nunes',
      solicitanteCargo: 'Engenheira de Aplicação',
      solicitanteContato: '(11) 3003-4588',
      responsavel: 'Thiago Ramos',
      contratoId: '',
    },
    { situacao: 'Cancelada', criadaEm: '2026-12-08 11:20', criadaPor: 'Thiago Ramos' },
    [
      cadastro('2026-12-08 11:20', 'Thiago Ramos', 'Recebida em 08/12/2026 11:00 por Telefone · Sem contrato relacionado'),
      { data: '2026-12-09 09:40', usuario: 'Thiago Ramos', tipo: 'Situação', situacao: 'Cancelada', acao: 'Situação: Pendente → Cancelada', detalhe: 'O vídeo não será mais produzido.' },
    ]
  ),
];

// D-121: demandas gravadas neste computador antes do fluxo sequencial. O exemplo em que ninguém mexeu (só tem os eventos
// de origem) é trocado pela versão atual; as demais guardam os dados e o histórico e só têm a situação adequada.
const SO_EVENTOS_DE_ORIGEM = /^hd-\d+-\d+$/;

export const atualizarDemandasSalvas = (salvas: DemandaJuridica[], autor: AutorDaMovimentacao): DemandaJuridica[] =>
  salvas.map((d) => {
    const exemplo = SEED_DEMANDAS.find((s) => s.id === d.id);
    return exemplo && d.historico.every((e) => SO_EVENTOS_DE_ORIGEM.test(e.id)) ? exemplo : adequarAoFluxo(d, autor);
  });
