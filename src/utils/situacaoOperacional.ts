import { Contract, ContractAddendum, ContractAdjustment, ContractStatus, HistoryLog } from '../types/estos';
import { nomeDaVersao, reajusteEmNegociacao } from './reajustes';
import { aditivoFinalizado } from './situacoesDoContrato';

// D-116: regra única da situação operacional do contrato, usada por todas as telas. `contrato.situacao` guarda só a
// etapa do próprio contrato (Vigente, Em encerramento...). "Reajuste em negociação", "Aditivo em negociação" e "Ofício
// em negociação" nunca são gravadas: vêm dos processos ativos, então terminam sozinhas quando os processos terminam.

type ContratoComProcessos = Pick<Contract, 'id' | 'tipoParte' | 'situacao' | 'aditivos' | 'apostilamentos'>;

// Etapas em que os processos definem a situação exibida. Antes da vigência e do pedido de encerramento em diante, vale
// a etapa do contrato, mesmo com processo aberto.
const ETAPAS_COM_PROCESSOS: ContractStatus[] = ['Vigente', 'Análise de continuidade'];

/** Situação do termo em andamento: o fornecedor com Ofício mantém o nome próprio; os demais são aditivos. */
const situacaoDoTermo = (
  c: Pick<Contract, 'tipoParte'>,
  a: Pick<ContractAddendum, 'reajusteId' | 'tipoDocumento'>
): ContractStatus =>
  c.tipoParte === 'Fornecedor' && !a.reajusteId && a.tipoDocumento === 'Ofício'
    ? 'Ofício em negociação'
    : 'Aditivo em negociação';

/**
 * Situações do contrato, uma por tipo de processo ativo e sempre ao menos uma. O reajuste conta do início da análise
 * até a decisão do cliente e, aprovado, até o termo aditivo dele ser assinado ou cancelado ou o apostilamento ser
 * concluído (D-130). O termo aditivo conta do registro até a assinatura ou o cancelamento. Sem processo ativo, vale a
 * etapa do contrato.
 */
export function situacoesOperacionais(c: ContratoComProcessos, adjustments: ContractAdjustment[]): ContractStatus[] {
  if (!ETAPAS_COM_PROCESSOS.includes(c.situacao)) return [c.situacao];
  const situacoes = new Set<ContractStatus>();
  if (adjustments.some((a) => a.contratoId === c.id && reajusteEmNegociacao(a, c))) situacoes.add('Reajuste em negociação');
  const termos = c.aditivos.filter((a) => !aditivoFinalizado(a)).map((a) => situacaoDoTermo(c, a));
  (['Aditivo em negociação', 'Ofício em negociação'] as const).forEach((s) => termos.includes(s) && situacoes.add(s));
  return situacoes.size > 0 ? [...situacoes] : [c.situacao];
}

export const textoDasSituacoes = (situacoes: ContractStatus[]): string => situacoes.join(' + ');

/** Processos que mantêm o contrato em negociação, para o histórico. */
const nomesDosProcessos = (c: ContratoComProcessos, adjustments: ContractAdjustment[]): string =>
  [
    ...adjustments.filter((a) => a.contratoId === c.id && reajusteEmNegociacao(a, c)).map(nomeDaVersao),
    ...c.aditivos.filter((a) => !aditivoFinalizado(a)).map((a) => a.identificacao),
  ].join(', ');

/** O contrato em "Análise de continuidade" que recebe um processo segue por ele e, no fim, fica Vigente. */
const comEtapaDosProcessos = (c: Contract, adjustments: ContractAdjustment[]): Contract =>
  c.situacao === 'Análise de continuidade' && !situacoesOperacionais(c, adjustments).includes(c.situacao)
    ? { ...c, situacao: 'Vigente' }
    : c;

const acaoDaMudanca = (antes: ContractStatus[], depois: ContractStatus[]): string => {
  const entraram = depois.filter((s) => !antes.includes(s));
  const sairam = antes.filter((s) => !depois.includes(s));
  if (depois.length === 1 && depois[0] === 'Vigente') return 'Contrato retornou para Vigente';
  if (sairam.length === 0) return `Contrato passou a apresentar ${textoDasSituacoes(entraram)}`;
  if (entraram.length === 0) return `Contrato deixou de apresentar ${textoDasSituacoes(sairam)}`;
  return `Contrato alterado de ${textoDasSituacoes(antes)} para ${textoDasSituacoes(depois)}`;
};

interface AutoriaDaMudanca {
  processo: string; // processo que provocou a mudança, com a identificação do reajuste ou do termo
  usuario: string;
  data: string;
  novoId: (prefixo: string) => string;
}

const INICIO_DO_DETALHE = 'Situação anterior: ';

const registroDaMudanca = (
  antes: ContractStatus[],
  depois: ContractStatus[],
  acao: string,
  { processo, usuario, data, novoId }: AutoriaDaMudanca
): HistoryLog => ({
  id: novoId('hc'),
  data,
  usuario,
  acao,
  detalhe: `${INICIO_DO_DETALHE}${textoDasSituacoes(antes)} · Nova situação: ${textoDasSituacoes(depois)} · Processo: ${processo}`,
});

/**
 * Compara as situações do contrato antes e depois de uma movimentação e, se mudaram, registra um evento próprio no
 * histórico do contrato. Os eventos anteriores não são alterados. Sem mudança, devolve o mesmo estado.
 */
export function registrarMudancaDeSituacao<E extends { contracts: Contract[]; adjustments: ContractAdjustment[] }>(
  antes: E,
  depois: E,
  contratoId: string,
  autoria: AutoriaDaMudanca
): E {
  const anterior = antes.contracts.find((c) => c.id === contratoId);
  const atual = depois.contracts.find((c) => c.id === contratoId);
  if (!anterior || !atual) return depois;
  const de = situacoesOperacionais(anterior, antes.adjustments);
  const para = situacoesOperacionais(atual, depois.adjustments);
  if (textoDasSituacoes(de) === textoDasSituacoes(para)) return depois;
  const contrato: Contract = {
    ...comEtapaDosProcessos(atual, depois.adjustments),
    historico: [registroDaMudanca(de, para, acaoDaMudanca(de, para), autoria), ...atual.historico],
  };
  return { ...depois, contracts: depois.contracts.map((c) => (c.id === contratoId ? contrato : c)) };
}

// Situações de negociação que versões anteriores gravavam no contrato
const NEGOCIACAO_GRAVADA = [
  'Termo aditivo pendente',
  'Em negociação do termo aditivo',
  'Negociação do aditivo',
  'Aditivo em negociação',
  'Ofício em negociação',
];

/**
 * Contrato salvo por versão anterior: a negociação gravada dá lugar à etapa do contrato, e a situação passa a vir dos
 * processos. Se a situação exibida mudar, o histórico recebe uma única vez o registro do recálculo.
 */
export function migrarSituacaoOperacional(
  salvo: Contract & { situacaoAntesDoAditivo?: ContractStatus },
  adjustments: ContractAdjustment[],
  autoria: Omit<AutoriaDaMudanca, 'processo' | 'usuario'>
): Contract {
  const { situacaoAntesDoAditivo, ...c } = salvo;
  const situacao = !NEGOCIACAO_GRAVADA.includes(c.situacao)
    ? c.situacao
    : situacaoAntesDoAditivo === 'Solicitar encerramento'
    ? situacaoAntesDoAditivo
    : 'Vigente';
  const contrato = comEtapaDosProcessos({ ...c, situacao }, adjustments);
  const depois = situacoesOperacionais(contrato, adjustments);
  // Já registrada por esta regra ou pela anterior ("Situação do contrato: X → Y")
  const jaRegistrada = c.historico.some(
    (h) => h.detalhe?.startsWith(INICIO_DO_DETALHE) || h.detalhe?.includes(`→ ${textoDasSituacoes(depois)}`)
  );
  if (jaRegistrada || textoDasSituacoes(depois) === c.situacao) return contrato;
  const registro = registroDaMudanca([c.situacao], depois, 'Situação do contrato recalculada pelos processos ativos', {
    ...autoria,
    usuario: 'EstOS',
    processo: nomesDosProcessos(contrato, adjustments) || 'nenhum em andamento',
  });
  return { ...contrato, historico: [registro, ...c.historico] };
}
