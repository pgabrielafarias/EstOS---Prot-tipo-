import type {
  AttachmentFile,
  ConclusaoDaDemanda,
  DemandaJuridica,
  EventoDaDemanda,
  EventoDaSolicitacao,
  ObligationDepartment,
  PrioridadeDaDemanda,
  Solicitacao,
} from '../types/estos';
import { demandaEncerrada, ehMovimentacao, mudarSituacao, novaDemandaDaSolicitacao, type AutorDaMovimentacao } from './demandasJuridicas';
import { chave } from './minhasAtividades';
import { responsavelIndividual } from './responsavelIndividual';
import { arquivosDoEvento, canceladaSemControle, cancelarSemControle, motivoDoSolicitante, pedidoSemResposta } from './solicitacoes';

// D-138: ligação entre Solicitações e a tela de controle de cada departamento. A solicitação não copia o andamento: ele é
// lido do registro do departamento a cada exibição, por isso os dois nunca divergem. Cada departamento mantém as próprias
// situações e diz aqui a qual situação da solicitação cada uma corresponde. Para integrar outro departamento, basta incluir
// o controle dele em CONTROLES. Sem controle, a solicitação fica registrada e pendente.

/** Situação para o solicitante, igual para todos os destinatários. */
export type SituacaoDaSolicitacao = 'Pendente' | 'Em andamento' | 'Aguardando informações' | 'Concluída' | 'Cancelada';

export const SITUACOES_DA_SOLICITACAO: SituacaoDaSolicitacao[] = [
  'Pendente',
  'Em andamento',
  'Aguardando informações',
  'Concluída',
  'Cancelada',
];

export const solicitacaoEncerrada = (situacao: SituacaoDaSolicitacao): boolean => situacao === 'Concluída' || situacao === 'Cancelada';

export interface MovimentoDaSolicitacao {
  id: string;
  data: string;
  usuario: string;
  tipo: string;
  acao: string;
  detalhe?: string;
  situacao?: string;
  arquivos?: AttachmentFile[];
}

interface AndamentoNoDepartamento {
  codigo: string;
  atividade: string; // chave em Minhas Atividades, para avisar o responsável
  situacao: Exclude<SituacaoDaSolicitacao, 'Aguardando informações'>;
  situacaoNoDepartamento: string; // como o departamento a chama
  responsavel?: string;
  prazo: string;
  prioridade: PrioridadeDaDemanda | '';
  conclusao?: ConclusaoDaDemanda;
  arquivos: AttachmentFile[]; // os que o solicitante pode ver
  movimentos: MovimentoDaSolicitacao[]; // idem, o mais recente primeiro
}

/** Registros de todas as telas de controle. */
export interface RegistrosDeControle {
  demandas: DemandaJuridica[];
}

type GeradorDeCodigo = (prefixo: string, usados: string[], casas: number) => string;

interface ControleDoDepartamento {
  tela: string;
  /** Cria o registro do departamento com os dados da solicitação. */
  gerar: (
    s: Solicitacao,
    r: RegistrosDeControle,
    codigo: GeradorDeCodigo,
    autor: AutorDaMovimentacao
  ) => { id: string; gravar: (r: RegistrosDeControle) => Partial<RegistrosDeControle> };
  ler: (registroId: string, r: RegistrosDeControle) => AndamentoNoDepartamento | undefined;
  /** D-139: cancelamento por quem pediu, pela mesma regra do cancelamento feito pelo departamento. */
  cancelar: (
    registroId: string,
    motivo: string,
    r: RegistrosDeControle,
    autor: AutorDaMovimentacao
  ) => (r: RegistrosDeControle) => Partial<RegistrosDeControle>;
}

// O que o Jurídico mostra ao solicitante: as movimentações da demanda. As tratativas não saem dele, nem o motivo da troca de
// responsável, a observação do avanço e o contrato relacionado; o motivo do cancelamento e a solução são a própria resposta.
const VISIVEL: Partial<Record<EventoDaDemanda['tipo'], (e: EventoDaDemanda) => string | undefined>> = {
  Responsável: () => undefined,
  Situação: (e) => (e.situacao === 'Concluída' || e.situacao === 'Cancelada' ? e.detalhe : undefined),
  Dados: (e) => e.detalhe?.split(' · ').filter((x) => /^(Prazo|Prioridade):/.test(x)).join(' · '),
};
const paraOSolicitante = (historico: EventoDaDemanda[]): MovimentoDaSolicitacao[] =>
  historico
    .filter(ehMovimentacao)
    .map((e) => (VISIVEL[e.tipo] ? { ...e, detalhe: VISIVEL[e.tipo]!(e) } : e))
    .filter((e) => e.tipo !== 'Dados' || e.detalhe);

const DO_JURIDICO: ControleDoDepartamento = {
  tela: 'Demandas Jurídicas',
  gerar: (s, r, codigo, autor) => {
    const demanda = novaDemandaDaSolicitacao(
      s,
      codigo(
        `DJ-${autor.data.slice(0, 4)}`,
        r.demandas.map((d) => d.codigo),
        4
      ),
      autor
    );
    return { id: demanda.id, gravar: (atual) => ({ demandas: [demanda, ...atual.demandas] }) };
  },
  ler: (registroId, r) => {
    const d = r.demandas.find((x) => x.id === registroId);
    if (!d) return undefined;
    return {
      codigo: d.codigo,
      atividade: chave('demandas', d.id),
      situacao:
        d.situacao === 'Pendente' || d.situacao === 'Concluída' ? d.situacao : demandaEncerrada(d) ? 'Cancelada' : 'Em andamento',
      situacaoNoDepartamento: d.situacao,
      responsavel: responsavelIndividual(d.responsavel),
      prazo: d.prazo,
      prioridade: d.prioridade,
      conclusao: d.conclusao,
      arquivos: d.arquivos,
      movimentos: paraOSolicitante(d.historico),
    };
  },
  cancelar: (registroId, motivo, r, autor) => {
    const demanda = r.demandas.find((d) => d.id === registroId);
    const cancelada = demanda && mudarSituacao(demanda, 'Cancelada', motivo, autor);
    return (atual) => (cancelada ? { demandas: atual.demandas.map((d) => (d.id === registroId ? cancelada : d)) } : {});
  },
};

const CONTROLES: Partial<Record<ObligationDepartment, ControleDoDepartamento>> = {
  Jurídico: DO_JURIDICO,
};

export const telaDeControle = (d: ObligationDepartment): string | undefined => CONTROLES[d]?.tela;

/** A solicitação já vinculada ao registro do departamento, e como gravá-lo. */
export function registrarNoDepartamento(
  s: Solicitacao,
  r: RegistrosDeControle,
  codigo: GeradorDeCodigo,
  autor: AutorDaMovimentacao
): { solicitacao: Solicitacao; gravar: (r: RegistrosDeControle) => Partial<RegistrosDeControle> } {
  const registro = CONTROLES[s.formulario.departamento]?.gerar(s, r, codigo, autor);
  return registro ? { solicitacao: { ...s, registroId: registro.id }, gravar: registro.gravar } : { solicitacao: s, gravar: () => ({}) };
}

/** D-139: como gravar o cancelamento. A situação continua sendo a do registro do departamento; sem registro, a da solicitação. */
export function cancelarPeloSolicitante(
  s: Solicitacao,
  motivo: string,
  r: RegistrosDeControle,
  autor: AutorDaMovimentacao
): { solicitacao: Solicitacao; gravar: (r: RegistrosDeControle) => Partial<RegistrosDeControle> } {
  const controle = s.registroId ? CONTROLES[s.formulario.departamento] : undefined;
  return controle
    ? { solicitacao: s, gravar: controle.cancelar(s.registroId!, motivoDoSolicitante(motivo), r, autor) }
    : { solicitacao: cancelarSemControle(s, motivo, autor), gravar: () => ({}) };
}

export interface SolicitacaoAcompanhada extends Solicitacao {
  situacao: SituacaoDaSolicitacao;
  andamento?: AndamentoNoDepartamento;
  pedido?: EventoDaSolicitacao; // informações que o solicitante ainda precisa enviar
  movimentos: MovimentoDaSolicitacao[]; // da solicitação e do departamento, o mais recente primeiro
}

// Os horários são gravados em minutos. No mesmo minuto, o identificador (gerado com o instante) desempata
const instante = (id: string): number => {
  const n = parseInt(id.split('-')[1] ?? '', 36);
  return n > 1e12 ? n : 0;
};

export function acompanhar(s: Solicitacao, r: RegistrosDeControle): SolicitacaoAcompanhada {
  const andamento = s.registroId ? CONTROLES[s.formulario.departamento]?.ler(s.registroId, r) : undefined;
  const noDepartamento = andamento?.situacao ?? (canceladaSemControle(s) ? 'Cancelada' : 'Pendente');
  const pedido = solicitacaoEncerrada(noDepartamento) ? undefined : pedidoSemResposta(s);
  const daSolicitacao = s.historico.map((e): MovimentoDaSolicitacao => ({ ...e, arquivos: arquivosDoEvento(s.arquivos, e) }));
  return {
    ...s,
    situacao: pedido ? 'Aguardando informações' : noDepartamento,
    andamento,
    pedido,
    movimentos: [...(andamento?.movimentos ?? []), ...daSolicitacao].sort(
      (a, b) => b.data.localeCompare(a.data) || instante(b.id) - instante(a.id)
    ),
  };
}
