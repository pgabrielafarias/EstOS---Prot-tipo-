import {
  AddendumStatus,
  AttachmentFile,
  Client,
  ClientNature,
  Contract,
  ContractAddendum,
  ContractStatus,
  EncaminhamentoDoAditivo,
  PlanejamentoDeEncerramento,
  Proposal,
  ProposalStatus,
  TipoDoDocumentoDoAditivo,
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
  'Reajuste em negociação',
  'Aditivo em negociação',
  'Ofício em negociação',
  'Solicitar encerramento',
  'Planejamento de encerramento',
  'Em encerramento',
  'Encerrado',
  'Cancelado',
];

// D-124: contrato de Suprimentos até a aprovação da minuta, no lugar das etapas de elaboração do Jurídico.
export const SITUACOES_DA_VALIDACAO: ContractStatus[] = ['Pendente de análise', 'Aguardando aprovação', 'Em negociação'];

// D-123: Suprimentos › Contratos de Fornecedores mostra todas as etapas numa tela só.
export const SITUACOES_DE_SUPRIMENTOS: ContractStatus[] = [
  ...SITUACOES_DA_VALIDACAO,
  ...SITUACOES_GESTAO.filter((s) => s !== 'Cancelado'),
];

/** D-124: sequência do contrato de Suprimentos. "Em negociação" só aparece depois de uma reprovação. */
export const fluxoDeSuprimentos = (teveReprovacao: boolean): ContractStatus[] => [
  'Pendente de análise',
  ...(teveReprovacao ? (['Em negociação'] as const) : []),
  'Aguardando aprovação',
  'Pendente de assinatura',
  'Vigente',
  'Planejamento de encerramento',
  'Em encerramento',
  'Encerrado',
];

/**
 * D-124: até a assinatura, a situação do contrato de Suprimentos muda só pelo encaminhamento e pela decisão do Jurídico; daí
 * em diante, não volta para lá.
 */
export const mudancaManualBloqueada = (c: Pick<Contract, 'situacao' | 'gestao'>, destino: ContractStatus): boolean =>
  c.gestao === 'Suprimentos' &&
  destino !== c.situacao &&
  (SITUACOES_DA_VALIDACAO.includes(c.situacao) || !SITUACOES_GESTAO.includes(destino));

// Fluxo principal de um contrato novo (as interrupções ficam fora da sequência). D-98: sem "Assinado".
export const FLUXO_PRINCIPAL: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Vigente',
  'Planejamento de encerramento',
  'Em encerramento',
  'Encerrado',
];

// D-132: encerramento decidido e ainda não concluído, primeiro com o planejamento e depois com o checklist.
export const emEncerramento = (c: Pick<Contract, 'situacao'>): boolean =>
  c.situacao === 'Planejamento de encerramento' || c.situacao === 'Em encerramento';

/**
 * D-132: planejamento em uso. Se o contrato deixar o encerramento pelo cadastro, as obrigações saem das telas e voltam
 * quando o encerramento for retomado.
 */
export const planejamentoAtivo = (c: Pick<Contract, 'situacao' | 'planejamentoEncerramento'>): PlanejamentoDeEncerramento | undefined =>
  emEncerramento(c) || c.situacao === 'Encerrado' ? c.planejamentoEncerramento : undefined;

/**
 * D-132: no cadastro do contrato ninguém escolhe as situações do encerramento, que só mudam pelo planejamento e pelo
 * checklist. A situação em que o contrato já está pode ser mantida, e o contrato novo pode ser registrado já encerrado.
 */
export const encerramentoManualBloqueado = (c: Pick<Contract, 'situacao'> | null | undefined, destino: ContractStatus): boolean =>
  Boolean(c) && destino !== c?.situacao && (emEncerramento({ situacao: destino }) || destino === 'Encerrado');

/** D-132: o contrato que foi para o checklist antes do planejamento existir não mostra a etapa no caminho. */
export const semPlanejamento = (
  c: Pick<Contract, 'situacao' | 'planejamentoEncerramento' | 'processoEncerramento'>
): boolean =>
  !c.planejamentoEncerramento && (Boolean(c.processoEncerramento) || c.situacao === 'Em encerramento' || c.situacao === 'Encerrado');

// Interrupções do fluxo, que só se iniciam e terminam por ações próprias.
export const SITUACOES_DE_INTERRUPCAO: ContractStatus[] = ['Informações pendentes', 'Congelado'];

// Etapas do contrato enquanto a continuidade é tratada na Gestão de Contratos. D-116: as negociações de reajuste e de
// aditivo não são etapas gravadas; vêm dos processos ativos (utils/situacaoOperacional).
export const SITUACOES_DE_CONTINUIDADE: ContractStatus[] = ['Análise de continuidade', 'Solicitar encerramento'];

// Etapas de todo termo aditivo. D-106: todos começam em "Termo aditivo pendente" (continuidade e reajuste);
// de "Termo aditivo pendente" a "Em análise do cliente" aparecem em Pendentes como demanda do contrato original.
export const ETAPAS_DO_ADITIVO: AddendumStatus[] = [
  'Termo aditivo pendente',
  'Em análise',
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Assinado',
];
export const ETAPAS_DO_ADITIVO_EM_PENDENTES: AddendumStatus[] = ['Em análise', 'Em elaboração', 'Em análise do cliente'];

// D-101: no termo aditivo do reajuste, a Gestão decide o encaminhamento em "Termo aditivo pendente".
export const ETAPAS_DO_ADITIVO_DO_REAJUSTE: AddendumStatus[] = ETAPAS_DO_ADITIVO;

export const etapasDoAditivo = (_a?: Pick<ContractAddendum, 'reajusteId'>): AddendumStatus[] => ETAPAS_DO_ADITIVO;

export const proximaEtapaDoAditivo = (
  a: Pick<ContractAddendum, 'reajusteId' | 'situacaoFormalizacao'>
): AddendumStatus | undefined => {
  const etapas = etapasDoAditivo(a);
  const idx = etapas.indexOf(a.situacaoFormalizacao);
  return idx >= 0 ? etapas[idx + 1] : undefined;
};

// Encaminhamento do termo aditivo; os registros sem a decisão gravada já estavam em Pendentes.
// D-112: a mesma regra vale para todos os termos aditivos (continuidade e reajuste).
export const encaminhamentoDoAditivo = (a: Pick<ContractAddendum, 'encaminhamento'>): EncaminhamentoDoAditivo =>
  a.encaminhamento ?? 'Encaminhado';

// Situações finais do termo aditivo: continuam no histórico, sem ações.
export const aditivoFinalizado = (a: Pick<ContractAddendum, 'situacaoFormalizacao'>): boolean =>
  a.situacaoFormalizacao === 'Assinado' || a.situacaoFormalizacao === 'Cancelado';

// Antes da assinatura: de "Termo aditivo pendente" até "Em análise do cliente", com as interrupções.
const aditivoAntesDaAssinatura = (a: Pick<ContractAddendum, 'situacaoFormalizacao'>): boolean =>
  !aditivoFinalizado(a) && a.situacaoFormalizacao !== 'Pendente de assinatura';

// Em Contratos Pendentes: só o encaminhado, até "Em análise do cliente".
export const aditivoEmPendentes = (a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'encaminhamento'>): boolean =>
  encaminhamentoDoAditivo(a) === 'Encaminhado' && aditivoAntesDaAssinatura(a);

// D-112: o não encaminhado pode ser encaminhado depois, sem reiniciar etapa, responsável nem histórico.
export const podeEncaminharDepois = (a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'encaminhamento'>): boolean =>
  encaminhamentoDoAditivo(a) === 'Não encaminhado' && aditivoAntesDaAssinatura(a);

// D-112: sem responsável, nada avança, encaminhado ou não. A assunção vem depois da decisão de encaminhamento.
export const aditivoSemResponsavel = (a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'assumidoPor'>): boolean =>
  !a.assumidoPor && aditivoAntesDaAssinatura(a);
export const aditivoAguardaAssuncao = (
  a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'assumidoPor' | 'encaminhamento'>
): boolean => aditivoSemResponsavel(a) && encaminhamentoDoAditivo(a) !== 'Aguardando decisão';

// D-112: etapa do fluxo principal em que o termo está ou parou (interrupções e cancelamento guardam a etapa anterior).
export const etapaNoFluxoDoAditivo = (
  a: Pick<ContractAddendum, 'situacaoFormalizacao' | 'etapaAntesDaPendencia' | 'congelamentos' | 'cancelamento'>
): AddendumStatus => {
  let etapa = a.situacaoFormalizacao;
  if (etapa === 'Cancelado') etapa = a.cancelamento?.etapaAnterior ?? 'Termo aditivo pendente';
  if (etapa === 'Congelado') etapa = a.congelamentos?.[0]?.etapaAnterior ?? 'Em análise';
  if (etapa === 'Informações pendentes') etapa = a.etapaAntesDaPendencia ?? 'Em análise';
  return etapa;
};

// D-112: estado de responsabilidade, separado da situação do termo.
export type ResponsabilidadeDoAditivo =
  | 'Aguardando decisão de encaminhamento'
  | 'Não encaminhado'
  | 'Aguardando assunção'
  | 'Com responsável';
export const responsabilidadeDoAditivo = (
  a: Pick<ContractAddendum, 'assumidoPor' | 'encaminhamento'>
): ResponsabilidadeDoAditivo => {
  if (a.assumidoPor) return 'Com responsável';
  const encaminhamento = encaminhamentoDoAditivo(a);
  return encaminhamento === 'Aguardando decisão'
    ? 'Aguardando decisão de encaminhamento'
    : encaminhamento === 'Não encaminhado'
    ? 'Não encaminhado'
    : 'Aguardando assunção';
};

export const pendenciasAbertasDoAditivo = (a: Pick<ContractAddendum, 'pendencias'>) =>
  (a.pendencias || []).filter((p) => p.situacao === 'Aberta');

// D-106: documentos do termo aditivo (elaborados e assinados), guardados nos Arquivos do contrato, do mais recente
// ao mais antigo.
export const documentosDoAditivo = (
  c: Pick<Contract, 'arquivos'>,
  aditivoId: string,
  tipo?: TipoDoDocumentoDoAditivo
): AttachmentFile[] =>
  c.arquivos.filter((f) => f.aditivoId === aditivoId && (!tipo || f.tipoDocumentoDoAditivo === tipo));

// D-113: cada tipo de documento é anexado numa única etapa; o tipo gravado no arquivo diz a etapa do anexo.
// D-126: o do registro entra com o próprio termo (createAddendum) e não conta como elaborado, da análise nem assinado.
export const TIPOS_DE_DOCUMENTO_DO_ADITIVO: Record<TipoDoDocumentoDoAditivo, { nome: string; etapa: AddendumStatus | 'Registro' }> = {
  Registro: { nome: 'Documento anexo', etapa: 'Registro' },
  Elaborado: { nome: 'Documento elaborado', etapa: 'Em elaboração' },
  'Análise do cliente': { nome: 'Documento da análise do cliente', etapa: 'Em análise do cliente' },
  Assinado: { nome: 'Documento assinado', etapa: 'Pendente de assinatura' },
};

// D-111: decisão de continuidade por termo aditivo em andamento. Só os aditivos da continuidade contam: o gerado
// por reajuste não é decisão de continuidade.
export const aditivoDaContinuidadeEmAndamento = (aditivos: ContractAddendum[]): boolean =>
  aditivos.some((a) => !a.reajusteId && !aditivoFinalizado(a));

// D-111: fila do Controle › Continuidade em que o contrato é acompanhado. Uma só por contrato, pela decisão
// registrada: sem decisão, "Por vencimento"; a aba Aditivos também consulta todo contrato com termo aditivo gerado.
export type FilaDaContinuidade = 'vencimento' | 'aditivos' | 'encerramentos';
export const filaDaContinuidade = (c: Pick<Contract, 'situacao' | 'decisaoContinuidade'>): FilaDaContinuidade =>
  emEncerramento(c) || c.situacao === 'Encerrado'
    ? 'encerramentos'
    : c.decisaoContinuidade === 'Termo aditivo'
    ? 'aditivos'
    : 'vencimento';

/** Antes da assinatura: em Contratos Pendentes ou, no contrato de Suprimentos, até a aprovação da minuta (D-124). */
export const estaEmPendentes = (c: Pick<Contract, 'situacao'>): boolean =>
  SITUACOES_PENDENTES.includes(c.situacao) || SITUACOES_DA_VALIDACAO.includes(c.situacao);

// D-123: o contrato gerido por Suprimentos fica sempre na tela de Suprimentos
export const secaoDoContrato = (
  c: Pick<Contract, 'situacao' | 'gestao'>
): 'juridico-pendentes' | 'juridico-contratos' | 'suprimentos-contratos' =>
  c.gestao === 'Suprimentos' ? 'suprimentos-contratos' : estaEmPendentes(c) ? 'juridico-pendentes' : 'juridico-contratos';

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
  'Planejamento de encerramento',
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
