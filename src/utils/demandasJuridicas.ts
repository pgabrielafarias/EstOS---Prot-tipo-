import type {
  AttachmentFile,
  CanalDaDemanda,
  Contract,
  DadosDaDemanda,
  DemandaJuridica,
  EventoDaDemanda,
  PrioridadeDaDemanda,
  SituacaoDaDemanda,
  TipoDeAcompanhamento,
  TipoDeDemanda,
} from '../types/estos';
import type { TomDoSelo } from '../components/ui/Selo';
import {
  daysUntil,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  hasValidDate,
  hojeLocal,
  nowTimestamp,
  rotuloDaEmpresa,
} from './formatters';
import { JANELA_DA_PENDENCIA_DIAS } from './pendenciasDoContrato';
import { estaEmPendentes } from './situacoesDoContrato';

// D-120: Demandas Jurídicas. Regra única das listas, da validação, das situações e do histórico, usada pela lista,
// pelo cadastro, pelo registro da demanda, pela aba do contrato e pelo contexto.

/** Data e horário do computador agora (AAAA-MM-DD HH:mm), mesmo com a página aberta de um dia para o outro. */
export const agoraLocal = (): string => `${hojeLocal()} ${nowTimestamp().slice(11)}`;

export const TIPOS_DE_DEMANDA: TipoDeDemanda[] = [
  'Notificação',
  'Solicitação de esclarecimento',
  'Análise documental',
  'Parecer',
  'Defesa',
  'Outros',
];

export const CANAIS_DA_DEMANDA: CanalDaDemanda[] = ['E-mail', 'Telefone', 'WhatsApp', 'Presencial', 'Outros'];

export const PRIORIDADES_DA_DEMANDA: PrioridadeDaDemanda[] = ['Baixa', 'Média', 'Alta', 'Urgente'];

// Lista única de unidades: Rio Galeão e os locais já usados no cadastro de equipamentos
export const UNIDADES_OPERACIONAIS = [
  'Rio Galeão',
  'Unidade Santos / Operações',
  'Terminal Paranaguá',
  'Base Itajaí',
  'Sede EBCO / Techscan',
];

export const SITUACOES_DA_DEMANDA: SituacaoDaDemanda[] = ['Pendente', 'Em análise', 'Em tratativa', 'Concluída', 'Cancelada'];

export const TIPOS_DE_ACOMPANHAMENTO: Array<{ tipo: TipoDeAcompanhamento; rotulo: string }> = [
  { tipo: 'Solicitação de informações', rotulo: 'Solicitação de informações complementares' },
  { tipo: 'Aguardando retorno', rotulo: 'Aguardando documentos ou retorno' },
  { tipo: 'Resposta recebida', rotulo: 'Resposta recebida' },
  { tipo: 'Resposta encaminhada', rotulo: 'Resposta encaminhada' },
  { tipo: 'Providência adotada', rotulo: 'Providência adotada' },
  { tipo: 'Observação interna', rotulo: 'Observação interna' },
];

export const CATEGORIAS_DA_DEMANDA = ['Notificação recebida', 'E-mail', 'Documento', 'Imagem', 'Outros'];
export const CATEGORIA_DO_DOCUMENTO_FINAL = 'Documento final';

export const TOM_DA_PRIORIDADE: Record<PrioridadeDaDemanda, TomDoSelo> = {
  Baixa: 'neutro',
  Média: 'marca',
  Alta: 'atencao',
  Urgente: 'urgente',
};

export const demandaEncerrada = (d: Pick<DemandaJuridica, 'situacao'>): boolean =>
  d.situacao === 'Concluída' || d.situacao === 'Cancelada';

// D-121: fluxo sequencial. Cada situação só conhece a próxima; não há como pular, voltar nem escolher.
const PROXIMA_SITUACAO: Partial<Record<SituacaoDaDemanda, SituacaoDaDemanda>> = {
  Pendente: 'Em análise',
  'Em análise': 'Em tratativa',
  'Em tratativa': 'Concluída',
};

/** Regra única das movimentações: a próxima etapa ou, enquanto estiver aberta, o cancelamento. */
export const podePassarPara = (d: Pick<DemandaJuridica, 'situacao'>, destino: SituacaoDaDemanda): boolean =>
  destino === 'Cancelada' ? !demandaEncerrada(d) : PROXIMA_SITUACAO[d.situacao] === destino;

export type PrazoDaDemanda = 'Vencida' | 'Próxima do vencimento' | 'No prazo' | 'Encerrada';

/** Situação do prazo; a janela de "próxima" é a mesma das pendências do contrato. */
export function prazoDaDemanda(d: Pick<DemandaJuridica, 'situacao' | 'prazo'>): PrazoDaDemanda {
  if (demandaEncerrada(d)) return 'Encerrada';
  const dias = daysUntil(d.prazo);
  if (dias < 0) return 'Vencida';
  return dias <= JANELA_DA_PENDENCIA_DIAS ? 'Próxima do vencimento' : 'No prazo';
}

/** Indicadores da tela. Os de prazo se somam aos de situação: uma demanda vencida continua, por exemplo, Em análise. */
export type IndicadorDeDemandas = 'total' | 'pendentes' | 'analise' | 'tratativa' | 'concluidas' | 'proximas' | 'vencidas';

export const noIndicador: Record<IndicadorDeDemandas, (d: DemandaJuridica) => boolean> = {
  total: () => true,
  pendentes: (d) => d.situacao === 'Pendente',
  analise: (d) => d.situacao === 'Em análise',
  tratativa: (d) => d.situacao === 'Em tratativa',
  concluidas: (d) => d.situacao === 'Concluída',
  proximas: (d) => prazoDaDemanda(d) === 'Próxima do vencimento',
  vencidas: (d) => prazoDaDemanda(d) === 'Vencida',
};

// Contratos que podem ser relacionados: os da Gestão de Contratos (os de Pendentes ainda não foram formalizados)
export const contratosRelacionaveis = (contratos: Contract[]): Contract[] => contratos.filter((c) => !estaEmPendentes(c));

export const parteDoContrato = (c: Contract): string => (c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome);

export function buscarContratos(contratos: Contract[], busca: string): Contract[] {
  const q = busca.trim().toLowerCase();
  return contratosRelacionaveis(contratos).filter((c) =>
    [getContractDisplayCode(c), c.titulo, parteDoContrato(c)].some((t) => t.toLowerCase().includes(q))
  );
}

export const demandasDoContrato = (demandas: DemandaJuridica[], contratoId: string): DemandaJuridica[] =>
  demandas.filter((d) => d.contratoId === contratoId).sort((a, b) => b.recebidaEm.localeCompare(a.recebidaEm));

// ---------- Cadastro ----------

export type ErrosDaDemanda = Partial<Record<keyof DadosDaDemanda, string>>;

const contatoValido = (c: string) => /^\S+@\S+\.\S+$/.test(c.trim()) || c.replace(/\D/g, '').length >= 8;

/** `agora` no formato AAAA-MM-DD HH:mm: o recebimento não pode ser futuro. */
export function errosDaDemanda(d: DadosDaDemanda, agora: string): ErrosDaDemanda {
  const erros: ErrosDaDemanda = {};
  const exigir = (campo: keyof DadosDaDemanda, texto: string) => {
    if (!d[campo].trim()) erros[campo] = texto;
  };
  exigir('assunto', 'Informe o assunto.');
  exigir('tipo', 'Selecione o tipo.');
  exigir('descricao', 'Descreva a solicitação.');
  exigir('canal', 'Selecione o canal.');
  exigir('prioridade', 'Selecione a prioridade.');
  exigir('empresa', 'Selecione a empresa.');
  exigir('departamento', 'Selecione o departamento.');
  exigir('solicitanteNome', 'Informe o solicitante.');
  exigir('responsavel', 'Selecione o responsável.');
  if (!contatoValido(d.solicitanteContato)) erros.solicitanteContato = 'Informe um e-mail ou telefone.';
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(d.recebidaEm)) erros.recebidaEm = 'Informe a data e o horário.';
  else if (d.recebidaEm > agora) erros.recebidaEm = 'O recebimento não pode ser futuro.';
  if (!hasValidDate(d.prazo)) erros.prazo = 'Informe o prazo.';
  else if (!erros.recebidaEm && d.prazo < d.recebidaEm.slice(0, 10)) erros.prazo = 'O prazo não pode ser anterior ao recebimento.';
  return erros;
}

export const dadosDaDemanda = (d: DemandaJuridica): DadosDaDemanda => ({
  assunto: d.assunto,
  tipo: d.tipo,
  descricao: d.descricao,
  recebidaEm: d.recebidaEm,
  canal: d.canal,
  prioridade: d.prioridade,
  prazo: d.prazo,
  empresa: d.empresa,
  unidade: d.unidade,
  departamento: d.departamento,
  solicitanteNome: d.solicitanteNome,
  solicitanteCargo: d.solicitanteCargo,
  solicitanteContato: d.solicitanteContato,
  responsavel: d.responsavel,
  contratoId: d.contratoId,
});

const semSobras = (d: DadosDaDemanda): DadosDaDemanda => ({
  ...d,
  assunto: d.assunto.trim(),
  descricao: d.descricao.trim(),
  solicitanteNome: d.solicitanteNome.trim(),
  solicitanteCargo: d.solicitanteCargo.trim(),
  solicitanteContato: d.solicitanteContato.trim(),
});

const ROTULOS: Array<[keyof DadosDaDemanda, string]> = [
  ['assunto', 'Assunto'],
  ['tipo', 'Tipo'],
  ['descricao', 'Descrição'],
  ['recebidaEm', 'Recebimento'],
  ['canal', 'Canal'],
  ['prioridade', 'Prioridade'],
  ['prazo', 'Prazo'],
  ['empresa', 'Empresa'],
  ['unidade', 'Unidade'],
  ['departamento', 'Departamento'],
  ['solicitanteNome', 'Solicitante'],
  ['solicitanteCargo', 'Cargo do solicitante'],
  ['solicitanteContato', 'Contato do solicitante'],
  ['contratoId', 'Contrato relacionado'],
];

/** O que mudou nos dados, com o valor anterior e o novo, para o histórico. */
export function alteracoesDaDemanda(antes: DadosDaDemanda, depois: DadosDaDemanda, contratos: Contract[]): string[] {
  const valor = (campo: keyof DadosDaDemanda, d: DadosDaDemanda): string => {
    const v = d[campo];
    if (!v) return 'não informado';
    if (campo === 'prazo') return formatDateBR(v);
    if (campo === 'recebidaEm') return formatDateTimeBR(v);
    if (campo === 'empresa' && d.empresa) return rotuloDaEmpresa(d.empresa);
    if (campo === 'contratoId') {
      const c = contratos.find((x) => x.id === v);
      return c ? getContractDisplayCode(c) : 'contrato não encontrado';
    }
    return v;
  };
  return ROTULOS.filter(([campo]) => antes[campo] !== depois[campo]).map(
    ([campo, rotulo]) => `${rotulo}: ${valor(campo, antes)} → ${valor(campo, depois)}`
  );
}

// ---------- Movimentações: cada uma devolve a demanda com um evento novo no topo do histórico ----------

export interface AutorDaMovimentacao {
  usuario: string;
  data: string; // YYYY-MM-DD HH:mm
  novoId: (prefixo: string) => string;
}

export type ArquivoDaDemanda = Pick<AttachmentFile, 'nome' | 'categoria'>;

const comEvento = (
  d: DemandaJuridica,
  autor: AutorDaMovimentacao,
  evento: Pick<EventoDaDemanda, 'tipo' | 'acao' | 'detalhe' | 'situacao'>,
  patch: Partial<DemandaJuridica> = {}
): DemandaJuridica => ({
  ...d,
  ...patch,
  historico: [{ id: autor.novoId('hd'), data: autor.data, usuario: autor.usuario, ...evento }, ...d.historico],
});

/** Mesmo nome de arquivo: nova versão. Nada é substituído. */
export const versaoDoArquivo = (arquivos: Array<Pick<AttachmentFile, 'nome'>>, nome: string): string =>
  `v${arquivos.filter((a) => a.nome.toLowerCase() === nome.trim().toLowerCase()).length + 1}.0`;

export function anexar(d: DemandaJuridica, arquivo: ArquivoDaDemanda, autor: AutorDaMovimentacao): DemandaJuridica {
  const novo: AttachmentFile = {
    id: autor.novoId('ad'),
    nome: arquivo.nome.trim(),
    categoria: arquivo.categoria,
    versao: versaoDoArquivo(d.arquivos, arquivo.nome),
    dataUpload: autor.data.slice(0, 10),
    horaUpload: autor.data.slice(11),
    usuario: autor.usuario,
    tamanho: '950 KB',
    simuladoLocal: true,
  };
  return comEvento(
    d,
    autor,
    { tipo: 'Documento', acao: `Documento anexado (simulado): ${novo.nome}`, detalhe: `${novo.categoria} · ${novo.versao}` },
    { arquivos: [novo, ...d.arquivos] }
  );
}

export function novaDemanda(
  dados: DadosDaDemanda,
  arquivos: ArquivoDaDemanda[],
  codigo: string,
  contratos: Contract[],
  autor: AutorDaMovimentacao
): DemandaJuridica {
  const limpos = semSobras(dados);
  const contrato = contratos.find((c) => c.id === limpos.contratoId);
  const base: DemandaJuridica = {
    ...limpos,
    id: autor.novoId('dj'),
    codigo,
    situacao: 'Pendente',
    criadaEm: autor.data,
    criadaPor: autor.usuario,
    atribuidaEm: autor.data,
    arquivos: [],
    historico: [],
  };
  const cadastrada = comEvento(base, autor, {
    tipo: 'Cadastro',
    situacao: 'Pendente',
    acao: 'Demanda cadastrada pelo Jurídico',
    detalhe: [
      `Recebida em ${formatDateTimeBR(limpos.recebidaEm)} por ${limpos.canal}`,
      `Responsável: ${limpos.responsavel}`,
      `Prazo: ${formatDateBR(limpos.prazo)}`,
      contrato ? `Contrato relacionado: ${getContractDisplayCode(contrato)}` : 'Sem contrato relacionado',
    ].join(' · '),
  });
  return arquivos.reduce((d, a) => anexar(d, a, autor), cadastrada);
}

/** Devolve a mesma demanda quando nada mudou. O responsável tem ação própria. */
export function editarDados(
  d: DemandaJuridica,
  dados: DadosDaDemanda,
  contratos: Contract[],
  autor: AutorDaMovimentacao
): DemandaJuridica {
  const novos = { ...semSobras(dados), responsavel: d.responsavel };
  const alteracoes = alteracoesDaDemanda(dadosDaDemanda(d), novos, contratos);
  if (alteracoes.length === 0) return d;
  return comEvento(d, autor, { tipo: 'Dados', acao: 'Dados da demanda atualizados', detalhe: alteracoes.join(' · ') }, novos);
}

/** Caminho único da troca de situação: devolve a mesma demanda quando a movimentação não é permitida. */
export const mudarSituacao = (
  d: DemandaJuridica,
  situacao: SituacaoDaDemanda,
  observacao: string,
  autor: AutorDaMovimentacao
): DemandaJuridica =>
  podePassarPara(d, situacao)
    ? comEvento(
        d,
        autor,
        { tipo: 'Situação', situacao, acao: `Situação: ${d.situacao} → ${situacao}`, detalhe: observacao.trim() || undefined },
        { situacao }
      )
    : d;

export const trocarResponsavel = (
  d: DemandaJuridica,
  responsavel: string,
  motivo: string,
  autor: AutorDaMovimentacao
): DemandaJuridica =>
  comEvento(
    d,
    autor,
    { tipo: 'Responsável', acao: `Responsável: ${d.responsavel} → ${responsavel}`, detalhe: motivo.trim() || undefined },
    { responsavel, atribuidaEm: autor.data }
  );

export const registrarAcompanhamento = (
  d: DemandaJuridica,
  tipo: TipoDeAcompanhamento,
  texto: string,
  autor: AutorDaMovimentacao
): DemandaJuridica =>
  comEvento(d, autor, {
    tipo,
    acao: TIPOS_DE_ACOMPANHAMENTO.find((t) => t.tipo === tipo)?.rotulo ?? tipo,
    detalhe: texto.trim(),
  });

export interface DadosDaConclusao {
  solucao: string;
  respostaEncaminhada: string;
  documentoFinal: string; // nome do arquivo; vazio quando não se aplica
}

/** Só a partir de "Em tratativa" e com a solução adotada. */
export function concluir(d: DemandaJuridica, dados: DadosDaConclusao, autor: AutorDaMovimentacao): DemandaJuridica {
  if (!podePassarPara(d, 'Concluída') || !dados.solucao.trim()) return d;
  const documento = dados.documentoFinal.trim();
  const comDocumento = documento ? anexar(d, { nome: documento, categoria: CATEGORIA_DO_DOCUMENTO_FINAL }, autor) : d;
  const resposta = dados.respostaEncaminhada.trim();
  const detalhe = [
    `Solução: ${dados.solucao.trim()}`,
    resposta && `Resposta encaminhada: ${resposta}`,
    documento && `Documento final: ${documento}`,
  ]
    .filter(Boolean)
    .join('\n');
  return {
    ...mudarSituacao(comDocumento, 'Concluída', detalhe, autor),
    conclusao: {
      solucao: dados.solucao.trim(),
      respostaEncaminhada: resposta || undefined,
      documentoFinalId: documento ? comDocumento.arquivos[0].id : undefined,
      data: autor.data,
      usuario: autor.usuario,
    },
  };
}

// ---------- Etapas exibidas no registro ----------

const ETAPAS: SituacaoDaDemanda[] = ['Pendente', 'Em análise', 'Em tratativa', 'Concluída'];

/** Última etapa do fluxo alcançada, pelo histórico (mais recente primeiro). */
const ultimaEtapa = (historico: EventoDaDemanda[]): SituacaoDaDemanda =>
  historico.map((e) => e.situacao).find((s) => s && ETAPAS.includes(s)) ?? 'Pendente';

/** A cancelada mostra onde o fluxo parou. */
export function etapasDaDemanda(d: DemandaJuridica): Array<{ nome: string; estado: 'feita' | 'atual' | 'parou' | 'falta' }> {
  const cancelada = d.situacao === 'Cancelada';
  const atual = ETAPAS.indexOf(cancelada ? ultimaEtapa(d.historico) : d.situacao);
  const estadoAtual = cancelada ? 'parou' : d.situacao === 'Concluída' ? 'feita' : 'atual';
  return ETAPAS.map((nome, i) => ({ nome, estado: i < atual ? 'feita' : i === atual ? estadoAtual : 'falta' }));
}

// ---------- Demandas gravadas antes da D-121 ----------

/**
 * "Nova demanda" passa a "Pendente". As esperas extintas (Informações pendentes e Aguardando retorno externo) voltam à
 * etapa em que a demanda estava, com um evento no histórico. O texto dos eventos já gravados não muda.
 */
export function adequarAoFluxo(d: DemandaJuridica, autor: AutorDaMovimentacao): DemandaJuridica {
  const oficial = (s?: string) => (s === 'Nova demanda' ? 'Pendente' : SITUACOES_DA_DEMANDA.find((x) => x === s));
  const historico = d.historico.map((e) => (e.situacao ? { ...e, situacao: oficial(e.situacao) } : e));
  const situacao = oficial(d.situacao);
  if (situacao) return { ...d, situacao, historico };
  const etapa = ultimaEtapa(historico);
  return comEvento(
    { ...d, historico },
    autor,
    {
      tipo: 'Situação',
      situacao: etapa,
      acao: `Situação: ${d.situacao} → ${etapa}`,
      detalhe: 'Ajuste ao fluxo sequencial: a espera deixou de ser uma situação e continua no histórico.',
    },
    { situacao: etapa }
  );
}
