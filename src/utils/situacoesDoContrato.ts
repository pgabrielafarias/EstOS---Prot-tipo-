import {
  AddendumStatus,
  Client,
  ClientNature,
  Contract,
  ContractAddendum,
  ContractStatus,
  EncaminhamentoDoAditivo,
  Proposal,
  ProposalStatus,
} from '../types/estos';
import { contratoTemProposta } from './propostasVinculadas';

// Regra única de transferência entre as telas do Jurídico: a tela é decidida pelo status.
// Pendentes: do recebimento da solicitação até a análise do cliente.
export const SITUACOES_PENDENTES: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Informações pendentes',
  'Congelado',
  'Em elaboração',
  'Em análise do cliente',
];

// Gestão de Contratos: a partir de "Pendente de assinatura".
export const SITUACOES_GESTAO: ContractStatus[] = [
  'Pendente de assinatura',
  'Vigente',
  'Análise de continuidade',
  'Negociação do aditivo',
  'Aditivo em negociação',
  'Ofício em negociação',
  'Solicitar encerramento',
  'Em encerramento',
  'Encerrado',
  'Cancelado',
];

// Fluxo principal de um contrato novo (as interrupções ficam fora da sequência). D-98: sem "Assinado".
export const FLUXO_PRINCIPAL: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Vigente',
  'Em encerramento',
  'Encerrado',
];

// Interrupções do fluxo, que só se iniciam e terminam por ações próprias.
export const SITUACOES_DE_INTERRUPCAO: ContractStatus[] = ['Informações pendentes', 'Congelado'];

// Status do contrato original enquanto a continuidade é tratada na Gestão de Contratos.
export const SITUACOES_DE_CONTINUIDADE: ContractStatus[] = [
  'Análise de continuidade',
  'Negociação do aditivo',
  'Aditivo em negociação',
  'Ofício em negociação',
  'Solicitar encerramento',
];

// Situações do contrato original com algum termo aditivo em tramitação (continuidade ou reajuste).
// D-101: o reajuste usa "Aditivo em negociação", encaminhado ou não para Pendentes.
export const SITUACOES_COM_ADITIVO: ContractStatus[] = [
  'Negociação do aditivo',
  'Aditivo em negociação',
  'Ofício em negociação',
];

// Etapas de todo termo aditivo. As três primeiras aparecem em Pendentes como demanda do contrato original.
export const ETAPAS_DO_ADITIVO: AddendumStatus[] = [
  'Em análise',
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Assinado',
];
export const ETAPAS_DO_ADITIVO_EM_PENDENTES: AddendumStatus[] = ['Em análise', 'Em elaboração', 'Em análise do cliente'];

// D-101: o termo aditivo do reajuste começa em "Termo aditivo pendente", onde a Gestão decide o encaminhamento.
export const ETAPAS_DO_ADITIVO_DO_REAJUSTE: AddendumStatus[] = ['Termo aditivo pendente', ...ETAPAS_DO_ADITIVO];

export const etapasDoAditivo = (a: Pick<ContractAddendum, 'reajusteId'>): AddendumStatus[] =>
  a.reajusteId ? ETAPAS_DO_ADITIVO_DO_REAJUSTE : ETAPAS_DO_ADITIVO;

export const proximaEtapaDoAditivo = (
  a: Pick<ContractAddendum, 'reajusteId' | 'situacaoFormalizacao'>
): AddendumStatus | undefined => {
  const etapas = etapasDoAditivo(a);
  const idx = etapas.indexOf(a.situacaoFormalizacao);
  return idx >= 0 ? etapas[idx + 1] : undefined;
};

// Encaminhamento do aditivo do reajuste; aditivos da D-100 (sem a decisão) já estavam em Pendentes.
export const encaminhamentoDoAditivo = (
  a: Pick<ContractAddendum, 'reajusteId' | 'encaminhamento'>
): EncaminhamentoDoAditivo | undefined => (a.reajusteId ? a.encaminhamento ?? 'Encaminhado' : undefined);

// Em Pendentes: aditivo da continuidade nas três primeiras etapas; aditivo do reajuste só se encaminhado,
// de "Termo aditivo pendente" até "Em análise do cliente".
export const aditivoEmPendentes = (
  a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'reajusteId' | 'encaminhamento'>
): boolean =>
  a.reajusteId
    ? encaminhamentoDoAditivo(a) === 'Encaminhado' &&
      (a.situacaoFormalizacao === 'Termo aditivo pendente' || ETAPAS_DO_ADITIVO_EM_PENDENTES.includes(a.situacaoFormalizacao))
    : ETAPAS_DO_ADITIVO_EM_PENDENTES.includes(a.situacaoFormalizacao);

// Situação do contrato original de acordo com os aditivos em tramitação. Aditivo da continuidade
// mantém as situações de antes; só aditivos de reajuste usam as situações do reajuste.
export const situacaoPelosAditivos = (
  c: Pick<Contract, 'tipoParte'>,
  aditivos: ContractAddendum[]
): ContractStatus => {
  const emTramitacao = aditivos.filter((a) => a.situacaoFormalizacao !== 'Assinado');
  if (emTramitacao.length === 0) return 'Vigente';
  const daContinuidade = emTramitacao.find((a) => !a.reajusteId);
  if (daContinuidade) {
    if (c.tipoParte === 'Fornecedor')
      return daContinuidade.tipoDocumento === 'Ofício' ? 'Ofício em negociação' : 'Aditivo em negociação';
    return 'Negociação do aditivo';
  }
  return 'Aditivo em negociação';
};

export const estaEmPendentes = (c: Pick<Contract, 'situacao'>): boolean =>
  SITUACOES_PENDENTES.includes(c.situacao);

export const secaoDoContrato = (
  c: Pick<Contract, 'situacao'>
): 'juridico-pendentes' | 'juridico-contratos' =>
  estaEmPendentes(c) ? 'juridico-pendentes' : 'juridico-contratos';

export const secaoDaSituacao = (s: ContractStatus): 'juridico-pendentes' | 'juridico-contratos' =>
  SITUACOES_PENDENTES.includes(s) ? 'juridico-pendentes' : 'juridico-contratos';

// Registro ainda na triagem (antes da formalização e sem número de contrato).
// Substitui a antiga checagem "Solicitação pendente ou Em análise" sem mudar o resultado dos dados existentes.
// O "Cancelado" também fica de fora dos controles: foi cancelado com a proposta antes de vigorar.
export const antesDaFormalizacao = (c: Pick<Contract, 'situacao' | 'numero'>): boolean =>
  c.situacao === 'Cancelado' ||
  c.situacao === 'Solicitação pendente' ||
  c.situacao === 'Em análise' ||
  (SITUACOES_DE_INTERRUPCAO.includes(c.situacao) && !c.numero);

export const naturezaDoCliente = (cliente?: Pick<Client, 'natureza'> | null): ClientNature =>
  cliente?.natureza ?? 'Privada';

// Situação do contrato vista pelo CRM (a situação comercial gravada na proposta não muda).
// Tudo até "Pendente de assinatura" é "Pendente de contrato": só a situação "Vigente" no
// Jurídico vira "Contrato Vigente". Continuidade, aditivos e "Em encerramento" continuam vigentes;
// "Encerrado" mostra "Contrato Encerrado"; "Cancelado" (proposta cancelada) mostra "Contrato Cancelado".
export type SituacaoDoContratoNoCrm =
  | 'Pendente de contrato'
  | 'Contrato Vigente'
  | 'Contrato Encerrado'
  | 'Contrato Cancelado';

const VIGENTE_NO_CRM: ContractStatus[] = [
  'Vigente',
  ...SITUACOES_DE_CONTINUIDADE,
  'Em encerramento',
];

export const situacaoDoContratoNoCrm = (c: Pick<Contract, 'situacao'>): SituacaoDoContratoNoCrm =>
  c.situacao === 'Encerrado'
    ? 'Contrato Encerrado'
    : c.situacao === 'Cancelado'
    ? 'Contrato Cancelado'
    : VIGENTE_NO_CRM.includes(c.situacao)
      ? 'Contrato Vigente'
      : 'Pendente de contrato';

// D-96: situação única da proposta nas telas do CRM. A proposta aprovada fica "Aprovada" até ser
// encaminhada ao Jurídico; depois mostra "Pendente de contrato", "Contrato Vigente" ou "Contrato Encerrado",
// conforme o contrato. A situação gravada continua "Aprovada" (edição, versões e renegociação não mudam).
// Contrato cancelado: vale a situação da própria proposta.
export type SituacaoExibidaDaProposta = ProposalStatus | Exclude<SituacaoDoContratoNoCrm, 'Contrato Cancelado'>;

export const SITUACOES_DO_CONTRATO_NA_PROPOSTA: Exclude<SituacaoDoContratoNoCrm, 'Contrato Cancelado'>[] = [
  'Pendente de contrato',
  'Contrato Vigente',
  'Contrato Encerrado',
];

export const contratoDaProposta = (contracts: Contract[], propostaId: string): Contract | undefined =>
  contracts.find((c) => contratoTemProposta(c, propostaId));

export const situacaoExibidaDaProposta = (
  p: Pick<Proposal, 'id' | 'situacao'>,
  contracts: Contract[]
): SituacaoExibidaDaProposta => {
  if (p.situacao !== 'Aprovada') return p.situacao;
  const contrato = contratoDaProposta(contracts, p.id);
  if (!contrato) return p.situacao;
  const s = situacaoDoContratoNoCrm(contrato);
  return s === 'Contrato Cancelado' ? p.situacao : s;
};

// Sequência obrigatória do atendimento em Pendentes: Solicitação pendente → Assumir → Em análise →
// cadastro na janela → registro do contrato. Não há cadastro parcial: ou o Jurídico salvou o cadastro
// (cadastrado), ou o cadastro está pendente. Com o cadastro pendente a página do contrato não abre.
// Situações finais: sem prazos, alertas nem ações de andamento. "Cancelado" não é "Encerrado":
// o encerramento passa pelo checklist; o cancelamento vem do cancelamento da proposta.
export const contratoFinalizado = (c: Pick<Contract, 'situacao'>): boolean =>
  c.situacao === 'Encerrado' || c.situacao === 'Cancelado';

export const cadastroPendente = (c: Pick<Contract, 'situacao' | 'cadastroConcluido'>): boolean =>
  c.situacao === 'Solicitação pendente' || (c.situacao === 'Em análise' && !c.cadastroConcluido);
