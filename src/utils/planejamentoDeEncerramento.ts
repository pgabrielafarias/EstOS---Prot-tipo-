import type {
  AnexoSelecionado,
  Contract,
  DadosDaObrigacaoDeEncerramento,
  EventoDaDemanda,
  ObligationDepartment,
  ObrigacaoDeEncerramento,
  PlanejamentoDeEncerramento,
  StatusDaObrigacaoDeEncerramento,
} from '../types/estos';
import type { TomDoSelo } from '../components/ui/Selo';
import { daysUntil, formatDateBR, hasValidDate } from './formatters';
import { JANELA_DA_PENDENCIA_DIAS } from './pendenciasDoContrato';
import { AutorDaMovimentacao, documentoAnexado } from './demandasJuridicas';
import { rotuloDoResponsavel } from './responsavelIndividual';

// D-132: Planejamento de Encerramento. Regra única do cadastro, da execução e da liberação do checklist, usada pela tela do
// planejamento, por Minhas Atividades e pelo contexto.

export const STATUS_DA_OBRIGACAO: StatusDaObrigacaoDeEncerramento[] = ['Pendente', 'Em andamento', 'Concluída', 'Não aplicável'];

/** Encerrada para o planejamento: concluída pelo departamento ou "Não aplicável" autorizada pelo gestor. */
export const obrigacaoResolvida = (o: Pick<ObrigacaoDeEncerramento, 'status'>): boolean =>
  o.status === 'Concluída' || o.status === 'Não aplicável';

export type PrazoDaObrigacao = 'Vencida' | 'Próxima do vencimento' | 'No prazo' | 'Encerrada';

/** A mesma janela das pendências do contrato e das demandas jurídicas. */
export function prazoDaObrigacao(o: Pick<ObrigacaoDeEncerramento, 'status' | 'prazo'>): PrazoDaObrigacao {
  if (obrigacaoResolvida(o)) return 'Encerrada';
  const dias = daysUntil(o.prazo);
  if (dias < 0) return 'Vencida';
  return dias <= JANELA_DA_PENDENCIA_DIAS ? 'Próxima do vencimento' : 'No prazo';
}

export type IndicadorDoPlanejamento = 'total' | 'pendentes' | 'andamento' | 'concluidas' | 'naoAplicaveis' | 'vencidas';

export const noIndicadorDoPlanejamento: Record<IndicadorDoPlanejamento, (o: ObrigacaoDeEncerramento) => boolean> = {
  total: () => true,
  pendentes: (o) => o.status === 'Pendente',
  andamento: (o) => o.status === 'Em andamento',
  concluidas: (o) => o.status === 'Concluída',
  naoAplicaveis: (o) => o.status === 'Não aplicável',
  vencidas: (o) => prazoDaObrigacao(o) === 'Vencida',
};

/** Obrigatórias ainda sem conclusão nem autorização: impedem o início do checklist. */
export const obrigacoesQueImpedem = (p: PlanejamentoDeEncerramento): ObrigacaoDeEncerramento[] =>
  p.obrigacoes.filter((o) => o.obrigatoria && !obrigacaoResolvida(o));

export const obrigacoesAEncaminhar = (p: PlanejamentoDeEncerramento): ObrigacaoDeEncerramento[] =>
  p.obrigacoes.filter((o) => !o.encaminhadaEm && !obrigacaoResolvida(o));

/** Departamentos com obrigações em aberto, com o total e quantas são obrigatórias. */
export function pendenciasPorDepartamento(
  p: PlanejamentoDeEncerramento
): Array<{ departamento: ObligationDepartment; abertas: number; obrigatorias: number; vencidas: number }> {
  const porDepartamento = new Map<ObligationDepartment, ObrigacaoDeEncerramento[]>();
  p.obrigacoes
    .filter((o) => !obrigacaoResolvida(o))
    .forEach((o) => porDepartamento.set(o.departamento, [...(porDepartamento.get(o.departamento) ?? []), o]));
  return [...porDepartamento].map(([departamento, lista]) => ({
    departamento,
    abertas: lista.length,
    obrigatorias: lista.filter((o) => o.obrigatoria).length,
    vencidas: lista.filter((o) => prazoDaObrigacao(o) === 'Vencida').length,
  }));
}

/** Situação do planejamento mostrada no cabeçalho dele. A do contrato continua sendo uma só, a gravada no contrato. */
export function situacaoDoPlanejamento(c: Pick<Contract, 'situacao' | 'planejamentoEncerramento'>): { rotulo: string; tom: TomDoSelo } {
  const p = c.planejamentoEncerramento;
  if (c.situacao === 'Encerrado') return { rotulo: 'Encerramento concluído', tom: 'bom' };
  if (!p || p.checklistIniciadoEm) return { rotulo: 'Encerramento em andamento', tom: 'marca' };
  if (p.obrigacoes.length === 0) return { rotulo: 'Sem obrigações cadastradas', tom: 'atencao' };
  if (obrigacoesQueImpedem(p).length === 0) return { rotulo: 'Checklist liberado', tom: 'bom' };
  if (p.obrigacoes.some((o) => o.pedidoDeNaoAplicavel)) return { rotulo: 'Pedido a autorizar', tom: 'atencao' };
  if (obrigacoesAEncaminhar(p).length > 0) return { rotulo: 'Obrigações a encaminhar', tom: 'atencao' };
  return { rotulo: 'Em execução nos departamentos', tom: 'marca' };
}

export const gestorDoEncerramento = (c: Pick<Contract, 'gestorOperacional' | 'responsavelJuridico'>): string =>
  c.gestorOperacional || c.responsavelJuridico;

// ---------- Cadastro ----------

export const OBRIGACAO_VAZIA: DadosDaObrigacaoDeEncerramento = {
  titulo: '',
  descricao: '',
  departamento: '',
  responsavel: '',
  prazo: '',
  obrigatoria: true,
  orientacoes: '',
};

export type ErrosDaObrigacao = Partial<Record<keyof DadosDaObrigacaoDeEncerramento | 'geral', string>>;

export function errosDaObrigacao(d: DadosDaObrigacaoDeEncerramento): ErrosDaObrigacao | undefined {
  const erros: ErrosDaObrigacao = {
    ...(d.titulo.trim() ? {} : { titulo: 'Informe o título.' }),
    ...(d.descricao.trim() ? {} : { descricao: 'Descreva a obrigação.' }),
    ...(d.departamento ? {} : { departamento: 'Selecione o departamento.' }),
    ...(hasValidDate(d.prazo) ? {} : { prazo: 'Informe o prazo de conclusão.' }),
  };
  return Object.keys(erros).length > 0 ? erros : undefined;
}

export const dadosDaObrigacao = (o: ObrigacaoDeEncerramento): DadosDaObrigacaoDeEncerramento => ({
  titulo: o.titulo,
  descricao: o.descricao,
  departamento: o.departamento,
  responsavel: o.responsavel,
  prazo: o.prazo,
  obrigatoria: o.obrigatoria,
  orientacoes: o.orientacoes,
});

const semSobras = (d: DadosDaObrigacaoDeEncerramento) => ({
  ...d,
  departamento: d.departamento as ObligationDepartment,
  titulo: d.titulo.trim(),
  descricao: d.descricao.trim(),
  orientacoes: d.orientacoes.trim(),
});

export const rotuloDaObrigatoriedade = (o: Pick<DadosDaObrigacaoDeEncerramento, 'obrigatoria'>): string =>
  o.obrigatoria ? 'Obrigatória' : 'Não obrigatória';

const CATEGORIA_DE_REFERENCIA = 'Documento de referência';
const CATEGORIA_DE_COMPROVANTE = 'Documento comprobatório';

const nomes = (arquivos: AnexoSelecionado[]) => arquivos.map((a) => a.nome).join(', ');

/** Registro que a mudança leva também ao histórico do contrato. */
export interface RegistroDoEncerramento {
  acao: string;
  detalhe?: string;
}
type ResultadoDaMudanca = { obrigacao: ObrigacaoDeEncerramento; registros: RegistroDoEncerramento[] };

const evento = (
  autor: AutorDaMovimentacao,
  tipo: EventoDaDemanda['tipo'],
  acao: string,
  detalhe?: string
): EventoDaDemanda => ({ id: autor.novoId('ho'), data: autor.data, usuario: autor.usuario, tipo, acao, detalhe: detalhe || undefined });

export function novaObrigacao(
  dados: DadosDaObrigacaoDeEncerramento,
  referencias: AnexoSelecionado[],
  autor: AutorDaMovimentacao
): ResultadoDaMudanca {
  const d = semSobras(dados);
  const detalhe = [
    `${d.departamento} (${rotuloDoResponsavel(d.responsavel)})`,
    `prazo ${formatDateBR(d.prazo)}`,
    rotuloDaObrigatoriedade(d).toLowerCase(),
    referencias.length > 0 && `documentos: ${nomes(referencias)}`,
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    obrigacao: {
      ...d,
      id: autor.novoId('obe'),
      status: 'Pendente',
      cadastradaEm: autor.data,
      cadastradaPor: autor.usuario,
      referencias: referencias.map((a) => documentoAnexado(a, CATEGORIA_DE_REFERENCIA, [], autor)),
      comprovantes: [],
      historico: [evento(autor, 'Cadastro', 'Obrigação cadastrada', detalhe)],
    },
    registros: [{ acao: 'Obrigação de encerramento cadastrada', detalhe: `${d.titulo} · ${detalhe}` }],
  };
}

const CAMPOS: Array<[keyof DadosDaObrigacaoDeEncerramento, string]> = [
  ['titulo', 'Título'],
  ['descricao', 'Descrição'],
  ['departamento', 'Departamento'],
  ['responsavel', 'Responsável'],
  ['prazo', 'Prazo'],
  ['obrigatoria', 'Obrigatoriedade'],
  ['orientacoes', 'Orientações'],
];

/** Alterações do gestor, com o valor anterior e o novo. Sem mudança, devolve `undefined`. */
export function editarObrigacao(
  o: ObrigacaoDeEncerramento,
  dados: DadosDaObrigacaoDeEncerramento,
  novasReferencias: AnexoSelecionado[],
  autor: AutorDaMovimentacao
): ResultadoDaMudanca | undefined {
  const d = semSobras(dados);
  const valor = (campo: keyof DadosDaObrigacaoDeEncerramento, x: DadosDaObrigacaoDeEncerramento): string =>
    campo === 'prazo'
      ? formatDateBR(x.prazo)
      : campo === 'obrigatoria'
      ? rotuloDaObrigatoriedade(x)
      : campo === 'responsavel'
      ? rotuloDoResponsavel(x.responsavel)
      : String(x[campo]) || 'não informado';
  const mudancas = [
    ...CAMPOS.filter(([campo]) => o[campo] !== d[campo]).map(([campo, rotulo]) => `${rotulo}: ${valor(campo, o)} → ${valor(campo, d)}`),
    ...(novasReferencias.length > 0 ? [`Documentos anexados: ${nomes(novasReferencias)}`] : []),
  ];
  if (mudancas.length === 0) return undefined;
  const detalhe = mudancas.join(' · ');
  return {
    obrigacao: {
      ...o,
      ...d,
      referencias: [...novasReferencias.map((a) => documentoAnexado(a, CATEGORIA_DE_REFERENCIA, o.referencias, autor)), ...o.referencias],
      historico: [evento(autor, 'Dados', 'Obrigação alterada', detalhe), ...o.historico],
    },
    registros: [{ acao: 'Obrigação de encerramento alterada', detalhe: `${o.titulo} · ${detalhe}` }],
  };
}

export const encaminharObrigacao = (o: ObrigacaoDeEncerramento, autor: AutorDaMovimentacao): ObrigacaoDeEncerramento => ({
  ...o,
  encaminhadaEm: autor.data,
  encaminhadaPor: autor.usuario,
  historico: [evento(autor, 'Responsável', `Encaminhada para ${o.departamento}`, `Responsável pela execução: ${rotuloDoResponsavel(o.responsavel)}`), ...o.historico],
});

// ---------- Execução pelo departamento e autorizações do gestor ----------

export type AcaoNaObrigacao =
  | { tipo: 'iniciar' }
  | { tipo: 'tratativa'; titulo: string; descricao: string }
  | { tipo: 'anexar'; arquivos: AnexoSelecionado[] }
  | { tipo: 'concluir'; observacao: string }
  | { tipo: 'pedir-nao-aplicavel'; justificativa: string }
  | { tipo: 'autorizar-nao-aplicavel'; justificativa: string }
  | { tipo: 'recusar-nao-aplicavel'; justificativa: string };

/** Caminho único das movimentações: confere quem pode e em que status, e devolve a obrigação com o evento no histórico. */
export function movimentarObrigacao(
  o: ObrigacaoDeEncerramento,
  acao: AcaoNaObrigacao,
  autor: AutorDaMovimentacao,
  papel: { gestor: boolean; executor: boolean }
): ResultadoDaMudanca | { erro: string } {
  const doGestor = acao.tipo === 'autorizar-nao-aplicavel' || acao.tipo === 'recusar-nao-aplicavel';
  if (doGestor ? !papel.gestor : !papel.executor) {
    return {
      erro: doGestor
        ? 'Só o gestor do encerramento autoriza ou recusa.'
        : `Só o responsável, o gestor do departamento ${o.departamento} ou o Administrador atualizam a execução desta obrigação.`,
    };
  }
  if (obrigacaoResolvida(o)) return { erro: 'Esta obrigação já foi encerrada.' };

  const com = (patch: Partial<ObrigacaoDeEncerramento>, e: EventoDaDemanda, registro: string, detalhe?: string): ResultadoDaMudanca => ({
    obrigacao: { ...o, ...patch, historico: [e, ...o.historico] },
    registros: [{ acao: registro, detalhe: [o.titulo, o.departamento, detalhe].filter(Boolean).join(' · ') }],
  });
  const mudar = (status: StatusDaObrigacaoDeEncerramento, patch: Partial<ObrigacaoDeEncerramento>, detalhe?: string) =>
    com(
      { status, ...patch },
      evento(autor, 'Situação', `Status: ${o.status} → ${status}`, detalhe),
      `Obrigação de encerramento: ${o.status} → ${status}`,
      detalhe
    );

  switch (acao.tipo) {
    case 'iniciar':
      return o.status === 'Pendente' ? mudar('Em andamento', {}) : { erro: 'A execução já foi iniciada.' };
    case 'concluir':
      return o.status === 'Em andamento'
        ? mudar('Concluída', { dataConclusao: autor.data, pedidoDeNaoAplicavel: undefined }, acao.observacao.trim())
        : { erro: 'Inicie a execução antes de informar a conclusão.' };
    case 'tratativa': {
      const titulo = acao.titulo.trim();
      const descricao = acao.descricao.trim();
      if (!titulo || !descricao) return { erro: 'Informe o título e a descrição da tratativa.' };
      return com({}, evento(autor, 'Tratativa', titulo, descricao), 'Tratativa registrada em obrigação de encerramento', `${titulo}: ${descricao}`);
    }
    case 'anexar': {
      if (acao.arquivos.length === 0) return { erro: 'Selecione ao menos um arquivo.' };
      const novos = acao.arquivos.map((a) => documentoAnexado(a, CATEGORIA_DE_COMPROVANTE, o.comprovantes, autor));
      return com(
        { comprovantes: [...novos, ...o.comprovantes] },
        evento(autor, 'Documento', `${novos.length === 1 ? 'Documento anexado' : 'Documentos anexados'} (simulado): ${nomes(acao.arquivos)}`),
        'Documento comprobatório anexado (simulado)',
        nomes(acao.arquivos)
      );
    }
    case 'pedir-nao-aplicavel': {
      const justificativa = acao.justificativa.trim();
      if (!justificativa) return { erro: 'Informe a justificativa.' };
      if (o.pedidoDeNaoAplicavel) return { erro: 'Já existe um pedido aguardando o gestor.' };
      return com(
        { pedidoDeNaoAplicavel: { justificativa, usuario: autor.usuario, data: autor.data } },
        evento(autor, 'Validação', 'Pedido de "Não aplicável" enviado ao gestor', justificativa),
        'Pedido de "Não aplicável" em obrigação de encerramento',
        justificativa
      );
    }
    case 'autorizar-nao-aplicavel': {
      // Sem pedido do departamento, o próprio gestor justifica e autoriza
      const pedido = o.pedidoDeNaoAplicavel;
      const justificativa = pedido?.justificativa ?? acao.justificativa.trim();
      if (!justificativa) return { erro: 'Informe a justificativa.' };
      return mudar(
        'Não aplicável',
        {
          dataConclusao: autor.data,
          pedidoDeNaoAplicavel: undefined,
          naoAplicavel: { justificativa, solicitadoPor: pedido?.usuario ?? autor.usuario, autorizadoPor: autor.usuario, data: autor.data },
        },
        `Autorizado por ${autor.usuario}. Justificativa: ${justificativa}`
      );
    }
    case 'recusar-nao-aplicavel': {
      const justificativa = acao.justificativa.trim();
      if (!o.pedidoDeNaoAplicavel) return { erro: 'Não há pedido aguardando autorização.' };
      if (!justificativa) return { erro: 'Informe o motivo da recusa.' };
      return com(
        { pedidoDeNaoAplicavel: undefined },
        evento(autor, 'Validação', 'Pedido de "Não aplicável" recusado', justificativa),
        'Pedido de "Não aplicável" recusado',
        justificativa
      );
    }
  }
}
