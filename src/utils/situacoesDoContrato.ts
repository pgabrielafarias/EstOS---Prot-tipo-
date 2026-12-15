import { Client, ClientNature, Contract, ContractStatus } from '../types/estos';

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
  'Assinado',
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

// Fluxo principal de um contrato novo (as interrupções ficam fora da sequência).
export const FLUXO_PRINCIPAL: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Assinado',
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

// Situação do contrato mostrada no CRM, ao lado da situação comercial da proposta (que não muda).
// Tudo até "Pendente de assinatura" e "Assinado" é "Contrato Pendente": só a situação "Vigente" no
// Jurídico vira "Contrato Vigente". Continuidade, aditivos e "Em encerramento" continuam vigentes;
// "Encerrado" mostra "Contrato Encerrado"; "Cancelado" (proposta cancelada) mostra "Contrato Cancelado".
export type SituacaoDoContratoNoCrm =
  | 'Contrato Pendente'
  | 'Contrato Vigente'
  | 'Contrato Encerrado'
  | 'Contrato Cancelado';

const VIGENTE_NO_CRM: ContractStatus[] = ['Vigente', ...SITUACOES_DE_CONTINUIDADE, 'Em encerramento'];

export const situacaoDoContratoNoCrm = (c: Pick<Contract, 'situacao'>): SituacaoDoContratoNoCrm =>
  c.situacao === 'Encerrado'
    ? 'Contrato Encerrado'
    : c.situacao === 'Cancelado'
    ? 'Contrato Cancelado'
    : VIGENTE_NO_CRM.includes(c.situacao)
      ? 'Contrato Vigente'
      : 'Contrato Pendente';

// Sequência obrigatória do atendimento em Pendentes: Solicitação pendente → Assumir → Em análise →
// cadastro na janela → registro do contrato. Não há cadastro parcial: ou o Jurídico salvou o cadastro
// (cadastrado), ou o cadastro está pendente. Com o cadastro pendente a página do contrato não abre.
// Situações finais: sem prazos, alertas nem ações de andamento. "Cancelado" não é "Encerrado":
// o encerramento passa pelo checklist; o cancelamento vem do cancelamento da proposta.
export const contratoFinalizado = (c: Pick<Contract, 'situacao'>): boolean =>
  c.situacao === 'Encerrado' || c.situacao === 'Cancelado';

export const cadastroPendente = (c: Pick<Contract, 'situacao' | 'cadastroConcluido'>): boolean =>
  c.situacao === 'Solicitação pendente' || (c.situacao === 'Em análise' && !c.cadastroConcluido);
