import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AddendumStatus,
  AdjustmentStatus,
  AttachmentFile,
  Client,
  ClosureChecklistTemplateItem,
  ContactPerson,
  CommercialActivity,
  Contract,
  ContractAddendum,
  ContractAdjustment,
  ContractClosureChecklistItem,
  ContractObligation,
  ContractStatus,
  ContractTratativa,
  ControlledDocument,
  DadosDaPendenciaDoAditivo,
  DadosDaPendenciaDoContrato,
  EventoDaPendenciaDoContrato,
  JustificativaDoAditivo,
  PendenciaDoAditivo,
  TipoDoDocumentoDoAditivo,
  ControlledDocStatus,
  EstOSEquipment,
  GroupCompany,
  HistoryLog,
  LinhaDoReajuste,
  ModeloDoReajuste,
  NavSection,
  ObligationStatus,
  Opportunity,
  Proposal,
  ProposalStatus,
  ProposalVersionData,
  Supplier,
  UserProfile,
} from '../types/estos';
import {
  SEED_ADJUSTMENTS,
  SEED_CHECKLIST_TEMPLATE,
  SEED_CLIENTS,
  SEED_CONTRACTS,
  SEED_CONTROLLED_DOCS,
  SEED_EQUIPMENTS,
  SEED_OBLIGATIONS,
  SEED_OPPORTUNITIES,
  SEED_PROPOSALS,
  SEED_SUPPLIERS,
  SEED_TRATATIVAS_DE_EXEMPLO,
  SEED_USERS,
} from '../data/seedData';
import {
  formatarTotaisPorMoeda,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  GROUP_COMPANIES,
  hasValidDate,
  nowTimestamp,
  REFERENCE_TODAY,
  totaisPorMoeda,
  totalEmReais,
} from '../utils/formatters';
import {
  cadastroPendente,
  estaEmPendentes,
  secaoDoContrato,
  aditivoAguardaAssuncao,
  documentosDoAditivo,
  pendenciasAbertasDoAditivo,
  proximaEtapaDoAditivo,
  SITUACOES_COM_ADITIVO,
  situacaoPelosAditivos,
} from '../utils/situacoesDoContrato';
import { departamentoDaPendencia } from '../utils/pendenciasDoContrato';
import {
  aplicarReajusteNoContrato,
  CAMPOS_DA_VERSAO,
  ETAPAS_DO_REAJUSTE,
  fotoDaVersao,
  identificacaoDoProximoAditivo,
  identificacaoPrevistaDoManual,
  identificacaoSequencial,
  motivoParaNaoCadastrar,
  motivoParaNaoIniciar,
  nomeDaVersao,
  nomeDoDocumentoDoReajuste,
  numeroDaVersao,
  podeGerarNovaVersao,
  validarReajusteManual,
  type DadosDoReajusteManual,
  podeIniciarReajuste,
  reajusteNaoIniciado,
  sincronizarReajustes,
} from '../utils/reajustes';
import {
  dadosDaVersao,
  descreverAlteracoes,
  operacoesComerciaisBloqueadas,
  proximaVersao,
} from '../utils/versoesDaProposta';
import { aplicarValidadeDasPropostas } from '../utils/validadeDaProposta';
import {
  registrarAjustesDasParcelas,
  registrarAjustesDoCronograma,
  sincronizarComPropostas,
} from '../utils/cronogramaDoContrato';
import { condicoesPrincipaisDaProposta, resumoComercialDaProposta } from '../utils/parcelasDePagamento';
import {
  completarContratosComPropostas,
  completarModalidades,
  completarPropostasDeExemplo,
} from '../data/condicoesDosExemplos';
import { situacaoDoDocumento } from '../utils/prazosDeControle';
import { copiarItens } from '../utils/custosDaProposta';
import {
  camposDeOrigem,
  contratoTemProposta,
  itensParaOContrato,
  propostaEmRenegociacao,
  propostaNaVersao,
  propostasDoContrato,
  totaisDasPropostas,
} from '../utils/propostasVinculadas';
import {
  assinaturaBloqueadaPorSignatarios,
  contatoDuplicado,
  ETAPAS_QUE_RECEBEM_ATUALIZACAO,
  mesmosSignatarios,
  nomesDosSignatarios,
  receberSignatarios,
  signatariosCorrigidosPeloJuridico,
  signatariosDoCliente,
} from '../utils/signatarios';

interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}

interface EstOSState {
  clients: Client[];
  suppliers: Supplier[];
  opportunities: Opportunity[];
  proposals: Proposal[];
  contracts: Contract[];
  adjustments: ContractAdjustment[];
  controlledDocs: ControlledDocument[];
  obligations: ContractObligation[];
  checklistTemplate: ClosureChecklistTemplateItem[];
  equipments: EstOSEquipment[];
  atividades: CommercialActivity[];
}

export type ContractExpiryFilter =
  | 'todos'
  | 'vencidos'
  | 'ate-30'
  | '31-60'
  | '61-90'
  | 'acima-90'
  | 'ate-90';

interface NavigationState {
  section: NavSection;
  selectedClientId: string | null;
  selectedSupplierId: string | null;
  selectedProposalId: string | null;
  selectedContractId: string | null;
  contractsTab: 'Cliente' | 'Fornecedor';
  controlPartyTab: 'Cliente' | 'Fornecedor';
  controlSubTab: 'reajustes' | 'continuidade' | 'documentos' | 'obrigacoes';
  pendingProposalIdForContract: string | null;
  // Aba do registro do contrato a abrir (ex.: Reajustes, a partir de um alerta ou de Pendentes)
  abaDoContrato?: string | null;
  // Solicitação pendente cujo cadastro deve abrir em janela sobre Pendentes (sem página de detalhes)
  cadastroDaSolicitacaoId?: string | null;
  // Analytical deep-link filters from Visão Geral
  proposalFilterPreset?: 'Todas' | 'AprovadaSemContrato' | ProposalStatus;
  proposalCompanyFilter?: 'Todas' | GroupCompany;
  contractsStatusFilter?: 'Todos' | ContractStatus;
  contractsCompanyFilter?: 'Todas' | GroupCompany;
  contractsTypeFilter?: string;
  contractsExpiryFilter?: ContractExpiryFilter;
  controlAdjStatusFilter?: 'Todas' | 'AIniciar' | AdjustmentStatus; // D-102: AIniciar = próximos e vencidos
  controlDocStatusFilter?: 'Todas' | ControlledDocStatus;
  controlObrStatusFilter?: 'Todas' | 'PendentesTodas' | ObligationStatus;
  controlContOnlyDelayed?: boolean;
}

interface EstOSContextValue extends EstOSState {
  currentUser: UserProfile;
  // Cadastro, complementação, edição e página do contrato são do Jurídico; o Comercial só acompanha pela proposta
  podeOperarContratos: boolean;
  avisarAcessoRestrito: () => void;
  users: UserProfile[];
  setCurrentUser: (userId: string) => void;
  nav: NavigationState;
  navigateTo: (section: NavSection, options?: Partial<NavigationState>) => void;
  openClient: (clientId: string) => void;
  openSupplier: (supplierId: string) => void;
  openProposal: (proposalId: string) => void;
  openContract: (contractId: string, aba?: string) => void;
  startContractFromProposal: (proposalId: string) => void;
  clearPendingProposalForContract: () => void;
  limparCadastroDaSolicitacao: () => void;
  toasts: ToastMessage[];
  notify: (msg: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Client & Supplier & Opportunity CRUD
  saveClient: (client: Omit<Client, 'id' | 'historico'> & { id?: string }) => Client;
  // Contato novo na base do próprio cliente (cadastro único; recusa duplicidade)
  addClientContact: (
    clientId: string,
    dados: Omit<ContactPerson, 'id' | 'principal'>
  ) => { ok: boolean; contato?: ContactPerson; motivo?: string };
  saveSupplier: (supplier: Omit<Supplier, 'id' | 'historico'> & { id?: string }) => Supplier;
  addOpportunity: (opp: Omit<Opportunity, 'id' | 'codigo'>) => Opportunity;

  // Proposal CRUD & Lifecycle
  saveProposal: (
    proposal: Omit<Proposal, 'id' | 'numero' | 'versoes' | 'historico'> & {
      id?: string;
      numero?: string;
    }
  ) => Proposal;
  changeProposalStatus: (proposalId: string, situacao: ProposalStatus, note?: string) => void;
  createProposalNewVersion: (proposalId: string, dados: ProposalVersionData) => Proposal | undefined;
  cancelProposal: (proposalId: string, motivo: string) => void;
  addProposalAttachment: (proposalId: string, file: Omit<AttachmentFile, 'id' | 'dataUpload' | 'usuario' | 'simuladoLocal'>) => void;

  // Direct CRM -> Contracts Forwarding & Legal Intake
  forwardProposalToContracts: (proposalId: string) => {
    ok: boolean;
    contract?: Contract;
    reason?: string;
  };
  assumeContractRequest: (contractId: string) => void;
  // D-107: pendências do contrato direcionadas a qualquer departamento; devolvem a mensagem de erro, se houver
  addContractComplementaryPending: (contractId: string, dados: DadosDaPendenciaDoContrato) => string | undefined;
  toggleContractComplementaryPending: (contractId: string, pendingId: string) => void;
  atualizarPendenciaDoContrato: (
    contractId: string,
    pendingId: string,
    dados: { responsavel?: string; prazoResposta: string }
  ) => string | undefined;
  concluirPendenciaDoContrato: (contractId: string, pendingId: string, resposta: string) => string | undefined;
  addContractTratativa: (contractId: string, descricao: string) => void;
  concludeCommercialActivity: (atividadeId: string, resposta: string) => void;
  sendContractToRenegotiation: (contractId: string, motivo: string, justificativa: string, propostaId?: string) => void;

  // Contract CRUD & Lifecycle
  saveContract: (
    contract: Omit<Contract, 'id' | 'numero' | 'aditivos' | 'historico'> & {
      id?: string;
      numero?: string;
    }
  ) => Contract | undefined;
  updateContractStatus: (contractId: string, situacao: ContractStatus, note?: string) => void;
  addContractAttachment: (contractId: string, file: Omit<AttachmentFile, 'id' | 'dataUpload' | 'usuario' | 'simuladoLocal'>) => void;

  // Obligations & Auto Controlled Docs
  addObligation: (obr: Omit<ContractObligation, 'id'>) => void;
  completeObligation: (
    obligationId: string,
    payload: {
      observacao?: string;
      docData?: {
        documento: string;
        tipo: string;
        numero: string;
        emissao: string;
        validadeMeses: number;
        vencimento: string;
        arquivoNome: string;
        necessitaBaixaNoEncerramento: boolean;
      };
    }
  ) => void;

  // Controlled Docs lifecycle
  updateControlledDocStatus: (
    docId: string,
    payload: {
      situacao: ControlledDocStatus;
      numero?: string;
      emissao?: string;
      vencimento?: string;
      arquivoNome?: string;
      observacao?: string;
      acaoLabel: string;
    }
  ) => void;
  // Substituição: o documento anterior fica "Substituído" e um novo registro é criado, ligado a ele
  substituteControlledDoc: (
    docId: string,
    payload: {
      numero: string;
      emissao: string;
      vencimento: string;
      arquivoNome?: string;
      observacao?: string;
    }
  ) => void;

  // Adjustments
  updateAdjustment: (
    adjustmentId: string,
    payload: {
      situacao: ContractAdjustment['situacao'];
      percentualAplicado?: number;
      valorNovo?: number;
      observacao?: string;
    }
  ) => void;

  // Continuity: Addendums, New Contract, Closure
  startContinuityAnalysis: (contractId: string) => void;
  createAddendum: (
    contractId: string,
    addendum: Omit<
      ContractAddendum,
      | 'id'
      | 'contratoOrigemId'
      | 'dataRegistro'
      | 'responsavel'
      | 'situacaoFormalizacao'
      | 'historico'
      | 'dataAssinatura'
      | 'alteracoesAplicadas'
    >
  ) => void;
  advanceAddendum: (contractId: string, addendumId: string, proxima: AddendumStatus, nota?: string) => void;

  // Reajuste (pedido de 18/12/2026): documento Proposta/Ofício, decisão do cliente e assinatura do aditivo
  // D-102: "Iniciar reajuste" (aba Reajustes ou Controle) com o modelo escolhido; sem reajuste previsto, cria um
  // registro novo. As etapas avançam uma a uma; o documento é gerado em "Em elaboração".
  iniciarReajuste: (contractId: string, adjustmentId: string | null, modelo: ModeloDoReajuste) => void;
  avancarEtapaDoReajuste: (adjustmentId: string) => void;
  // D-103: reajuste cadastrado à mão ("Novo reajuste"); devolve a mensagem de validação ou '' quando salvo
  cadastrarReajusteManual: (contractId: string, dados: DadosDoReajusteManual) => string;
  // D-104: nova versão da proposta do reajuste recusado (mesmo registro; a versão recusada fica preservada)
  gerarNovaVersaoDoReajuste: (adjustmentId: string, modelo: ModeloDoReajuste) => void;
  gerarDocumentoDoReajuste: (
    contractId: string,
    dados: {
      adjustmentId: string; // reajuste em negociação, na etapa "Em elaboração"
      modelo: ModeloDoReajuste;
      indice: string;
      percentual: number;
      linhas: LinhaDoReajuste[];
      dataPrevistaAplicacao: string;
      condicoesComerciais?: string;
      justificativa?: string;
    }
  ) => void;
  registrarDecisaoDoReajuste: (adjustmentId: string, decisao: 'Aprovado' | 'Recusado', nota?: string) => void;
  decidirEncaminhamentoDoAditivo: (
    contractId: string,
    addendumId: string,
    decisao: 'Encaminhado' | 'Não encaminhado',
    nota?: string
  ) => void;
  registrarAssinaturaDoReajuste: (adjustmentId: string, dataAssinatura: string, dataAplicacao: string) => void;
  // D-106: tramitação do termo aditivo. Pendentes: assumir; Continuidade e aditivos: pendências, documento elaborado,
  // avanços e devolução; Gestão de Contratos: documento assinado e confirmação da assinatura. Devolvem o motivo
  // quando a ação não é feita.
  assumirAditivo: (contractId: string, addendumId: string) => void;
  registrarPendenciaDoAditivo: (contractId: string, addendumId: string, dados: DadosDaPendenciaDoAditivo) => string | undefined;
  atualizarPendenciaDoAditivo: (
    contractId: string,
    addendumId: string,
    pendenciaId: string,
    dados: DadosDaPendenciaDoAditivo
  ) => string | undefined;
  resolverPendenciaDoAditivo: (contractId: string, addendumId: string, pendenciaId: string, observacao?: string) => void;
  anexarDocumentoDoAditivo: (
    contractId: string,
    addendumId: string,
    tipo: TipoDoDocumentoDoAditivo,
    nome: string,
    observacao?: string
  ) => string | undefined;
  retornarAditivoParaElaboracao: (contractId: string, addendumId: string, justificativa: string) => string | undefined;
  confirmarAssinaturaDoAditivo: (
    contractId: string,
    addendumId: string,
    dataAssinatura: string,
    dataAplicacao?: string
  ) => string | undefined;
  startClosureProcess: (contractId: string, motivo: string) => void;
  updateClosureItem: (
    contractId: string,
    itemId: string,
    patch: Partial<ContractClosureChecklistItem>
  ) => void;
  toggleClosureDocBaixa: (contractId: string, docId: string) => void;
  finalizeClosureProcess: (contractId: string, decisaoRegistrada: string) => { ok: boolean; reason?: string };

  // Parameterized Checklist Template
  saveChecklistTemplateItem: (item: Omit<ClosureChecklistTemplateItem, 'id'> & { id?: string }) => void;
  deleteChecklistTemplateItem: (id: string) => void;
}

const STORAGE_KEY = 'estos_prototipo_v1';

const initialState: EstOSState = {
  clients: SEED_CLIENTS,
  suppliers: SEED_SUPPLIERS,
  opportunities: SEED_OPPORTUNITIES,
  proposals: SEED_PROPOSALS,
  contracts: SEED_CONTRACTS,
  adjustments: SEED_ADJUSTMENTS,
  controlledDocs: SEED_CONTROLLED_DOCS,
  obligations: SEED_OBLIGATIONS,
  checklistTemplate: SEED_CHECKLIST_TEMPLATE,
  equipments: SEED_EQUIPMENTS,
  atividades: [],
};

// Converte a situação antiga de formalização do aditivo para a tramitação atual, sem perder registros.
// Pedido de 18/12/2026: as etapas Pendente, Elaboração e Análise passaram a Em análise, Em elaboração e
// Em análise do cliente (as mesmas do ciclo jurídico do contrato).
const SITUACAO_ANTIGA_DO_ADITIVO: Record<string, AddendumStatus> = {
  Pendente: 'Em análise',
  Elaboração: 'Em elaboração',
  Análise: 'Em análise do cliente',
  'Em assinatura': 'Pendente de assinatura',
  Formalizado: 'Assinado',
};

// Completa dados salvos no navegador por versões anteriores do protótipo.
// D-102: situações do reajuste da D-100 passam às novas. O reajuste antigo concluído sem processo guardava em
// "próximo reajuste" a data do seguinte; a data prevista dele passa a ser a própria data-base.
function migrarReajuste(a: ContractAdjustment): ContractAdjustment {
  const s = a.situacao as string;
  if (s === 'Pendente de análise') return { ...a, situacao: 'Programado' };
  if (s === 'Aguardando aprovação do cliente')
    return { ...a, situacao: 'Reajuste em negociação', etapa: 'Em análise do cliente', dataInicioNegociacao: a.dataInicioNegociacao ?? a.dataElaboracao };
  if (s === 'Em formalização') return { ...a, situacao: 'Aprovado' };
  if (s === 'Concluído') return { ...a, situacao: 'Aprovado', ...(a.documentoGerado ? {} : { proximoReajuste: a.dataBase }) };
  if (s === 'Recusado pelo cliente') return { ...a, situacao: 'Recusado' };
  return a;
}

function migrarEstadoSalvo(saved: EstOSState): EstOSState {
  return completarCondicoesEstruturadas({
    ...saved,
    atividades: saved.atividades ?? [],
    adjustments: (saved.adjustments ?? []).map(migrarReajuste),
    // "Pendente de negociação" passou a se chamar "Necessário reavaliação" (devolução do Jurídico)
    proposals: saved.proposals.map((p) => {
      const renomear = (s: string): ProposalStatus =>
        (s === 'Pendente de negociação' ? 'Necessário reavaliação' : s) as ProposalStatus;
      return {
        ...p,
        situacao: renomear(p.situacao),
        versoes: (p.versoes ?? []).map((v) => ({ ...v, situacao: renomear(v.situacao) })),
      };
    }),
    // Contrato congelado que era "Encerrado" pelo cancelamento da proposta passa a "Cancelado"
    contracts: saved.contracts.map((c) => ({
      ...c,
      ...(c.situacao === 'Encerrado' &&
      c.historico?.[0]?.acao === 'Contrato encerrado · proposta cancelada pelo Comercial'
        ? {
            situacao: 'Cancelado' as ContractStatus,
            historico: c.historico.map((h, i) =>
              i === 0 ? { ...h, acao: 'Contrato cancelado · proposta cancelada pelo Comercial' } : h
            ),
          }
        : {}),
      // D-98: o contrato não tem mais a situação "Assinado"; o que estava nela passa a "Vigente"
      ...((c.situacao as string) === 'Assinado' ? { situacao: 'Vigente' as ContractStatus } : {}),
      // D-101: as situações de reajuste da D-100 passam a "Aditivo em negociação"
      ...(['Termo aditivo pendente', 'Em negociação do termo aditivo'].includes(c.situacao as string)
        ? { situacao: 'Aditivo em negociação' as ContractStatus }
        : {}),
      // Tratativas de exemplo só entram em contrato que ainda não tem nenhuma (não substituem registros reais)
      tratativas: c.tratativas ?? SEED_TRATATIVAS_DE_EXEMPLO[c.id],
      aditivos: (c.aditivos ?? []).map((a) => ({
        ...a,
        situacaoFormalizacao: SITUACAO_ANTIGA_DO_ADITIVO[a.situacaoFormalizacao] ?? a.situacaoFormalizacao,
      })),
    })),
  });
}

// D-91: propostas de exemplo convertidas para a estrutura nova e contratos com o cronograma da proposta.
// Só completa o que ainda não tem estrutura; nada gravado é substituído.
function completarCondicoesEstruturadas(estado: EstOSState): EstOSState {
  // D-93: depois da conversão dos exemplos, a modalidade de faturamento inferida das propostas sem modalidade
  const proposals = completarModalidades(completarPropostasDeExemplo(estado.proposals));
  return {
    ...estado,
    proposals,
    contracts: completarContratosComPropostas(estado.contracts, proposals, nowTimestamp()),
  };
}

const EstOSContext = createContext<EstOSContextValue | null>(null);

// Evita ponto duplo ao encaixar um texto digitado no meio de uma frase do histórico
const semPontoFinal = (texto: string): string => texto.trim().replace(/[.\s]+$/, '');

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function generateUniqueSequenceCode(
  prefix: string,
  existingCodes: string[],
  padLength: number
): string {
  const existingSet = new Set(existingCodes.filter(Boolean));
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${escaped}-(\\d+)$`);
  let maxNum = 0;
  existingCodes.forEach((code) => {
    const match = code.match(regex);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  });
  let seq = maxNum + 1;
  let candidate = `${prefix}-${String(seq).padStart(padLength, '0')}`;
  while (existingSet.has(candidate)) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(padLength, '0')}`;
  }
  return candidate;
}

const CONTRACT_FORMALIZATION_STATUSES: ContractStatus[] = [
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Vigente',
  'Análise de continuidade',
  'Negociação do aditivo',
  'Aditivo em negociação',
  'Ofício em negociação',
  'Solicitar encerramento',
  'Em encerramento',
  'Encerrado',
];

// Status do contrato original durante a tramitação de um aditivo.
function situacaoDoAditivoEmNegociacao(c: Contract, tipo?: ContractAddendum['tipoDocumento']): ContractStatus {
  if (c.tipoParte === 'Fornecedor') {
    return tipo === 'Ofício' ? 'Ofício em negociação' : 'Aditivo em negociação';
  }
  return 'Negociação do aditivo';
}

export const EstOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<EstOSState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return migrarEstadoSalvo(JSON.parse(saved) as EstOSState);
      }
    } catch {
      // ignore storage errors
    }
    return completarCondicoesEstruturadas(initialState);
  });

  const [currentUserId, setCurrentUserId] = useState<string>(SEED_USERS[0].id);
  const currentUser = SEED_USERS.find((u) => u.id === currentUserId) || SEED_USERS[0];
  const podeOperarContratos = currentUser.area !== 'Comercial';

  const [nav, setNav] = useState<NavigationState>({
    section: 'juridico-visao-geral',
    selectedClientId: null,
    selectedSupplierId: null,
    selectedProposalId: null,
    selectedContractId: null,
    contractsTab: 'Cliente',
    controlPartyTab: 'Cliente',
    controlSubTab: 'continuidade',
    pendingProposalIdForContract: null,
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // D-90: validade das propostas verificada automaticamente, ao abrir o EstOS, a cada mudança nas propostas e
  // a cada minuto (virada do dia), sem depender de alguém abrir a proposta.
  useEffect(() => {
    const verificar = () =>
      setState((prev) => {
        const proposals = aplicarValidadeDasPropostas(prev.proposals);
        return proposals === prev.proposals ? prev : { ...prev, proposals };
      });
    verificar();
    const intervalo = setInterval(verificar, 60_000);
    return () => clearInterval(intervalo);
  }, [state.proposals]);

  // D-102: cronograma dos reajustes sincronizado com os contratos, sem depender de salvar o cadastro de novo:
  // gerado quando o contrato fica Vigente e recalculado (só os não iniciados) quando a vigência, a data-base ou a
  // periodicidade mudam. A situação exibida (Programado, Próximo do vencimento, Vencido) vem da data, a cada exibição.
  useEffect(() => {
    setState((prev) => {
      const agora = nowTimestamp();
      const { adjustments, alteracoes } = sincronizarReajustes(prev.contracts, prev.adjustments, { novoId: uid, agora });
      if (adjustments === prev.adjustments) return prev;
      const porContrato = new Map(alteracoes.map((a) => [a.contratoId, a]));
      return {
        ...prev,
        adjustments,
        contracts:
          porContrato.size === 0
            ? prev.contracts
            : prev.contracts.map((c) => {
                const alt = porContrato.get(c.id);
                if (!alt) return c;
                const detalhe = [
                  `${alt.previstos} ${alt.previstos === 1 ? 'reajuste previsto' : 'reajustes previstos'} na vigência (${c.periodicidadeReajuste}, data-base ${formatDateBR(c.dataBaseReajuste)})`,
                  alt.gerados.length > 0 ? `programados: ${alt.gerados.map((d) => formatDateBR(d)).join(', ')}` : '',
                  alt.removidos.length > 0
                    ? `retirados por não estarem mais na regra: ${alt.removidos.map((d) => formatDateBR(d)).join(', ')}`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ');
                return {
                  ...c,
                  historico: [
                    { id: uid('hc'), data: agora, usuario: 'EstOS', acao: 'Cronograma de reajustes atualizado automaticamente', detalhe },
                    ...c.historico,
                  ],
                };
              }),
      };
    });
  }, [state.contracts]);

  const notify = (msg: Omit<ToastMessage, 'id'>) => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { ...msg, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(completarCondicoesEstruturadas(initialState));
    notify({
      type: 'info',
      title: 'Dados demonstrativos restaurados',
      description: 'O ambiente local foi reiniciado com os registros padrão do EstOS.',
    });
  };

  const navigateTo = (section: NavSection, options?: Partial<NavigationState>) => {
    setNav((prev) => ({
      ...prev,
      section,
      selectedClientId: options?.selectedClientId !== undefined ? options.selectedClientId : null,
      selectedSupplierId: options?.selectedSupplierId !== undefined ? options.selectedSupplierId : null,
      selectedProposalId: options?.selectedProposalId !== undefined ? options.selectedProposalId : null,
      selectedContractId: options?.selectedContractId !== undefined ? options.selectedContractId : null,
      ...(options?.contractsTab ? { contractsTab: options.contractsTab } : {}),
      ...(options?.controlPartyTab ? { controlPartyTab: options.controlPartyTab } : {}),
      ...(options?.controlSubTab ? { controlSubTab: options.controlSubTab } : {}),
      ...(options?.pendingProposalIdForContract !== undefined
        ? { pendingProposalIdForContract: options.pendingProposalIdForContract }
        : {}),
      cadastroDaSolicitacaoId: options?.cadastroDaSolicitacaoId ?? null,
      proposalFilterPreset: options?.proposalFilterPreset,
      proposalCompanyFilter: options?.proposalCompanyFilter,
      contractsStatusFilter: options?.contractsStatusFilter,
      contractsCompanyFilter: options?.contractsCompanyFilter,
      contractsTypeFilter: options?.contractsTypeFilter,
      contractsExpiryFilter: options?.contractsExpiryFilter,
      controlAdjStatusFilter: options?.controlAdjStatusFilter,
      controlDocStatusFilter: options?.controlDocStatusFilter,
      controlObrStatusFilter: options?.controlObrStatusFilter,
      controlContOnlyDelayed: options?.controlContOnlyDelayed,
    }));
  };

  const openClient = (clientId: string) => {
    setNav((prev) => ({
      ...prev,
      section: 'crm-clientes',
      selectedClientId: clientId,
      selectedSupplierId: null,
      selectedProposalId: null,
      selectedContractId: null,
    }));
  };

  const openSupplier = (supplierId: string) => {
    setNav((prev) => ({
      ...prev,
      section: 'crm-fornecedores',
      selectedSupplierId: supplierId,
      selectedClientId: null,
      selectedProposalId: null,
      selectedContractId: null,
    }));
  };

  const openProposal = (proposalId: string) => {
    setNav((prev) => ({
      ...prev,
      section: 'crm-propostas',
      selectedProposalId: proposalId,
      selectedClientId: null,
      selectedSupplierId: null,
      selectedContractId: null,
    }));
  };

  // Permissão: o perfil Comercial não abre a página nem o cadastro do contrato, por nenhum caminho
  const avisarAcessoRestrito = () =>
    notify({
      type: 'warning',
      title: 'Acesso restrito ao Jurídico',
      description:
        'O Comercial acompanha a situação do contrato pela proposta. Cadastro, complementação e edição são feitos pelo Jurídico.',
    });

  const avisarSignatariosPendentes = () =>
    notify({
      type: 'warning',
      title: 'Signatários não confirmados',
      description:
        'Confirme os signatários do cliente no cadastro do contrato antes de seguir para a etapa de assinatura.',
    });

  const openContract = (contractId: string, aba?: string) => {
    if (!podeOperarContratos) {
      avisarAcessoRestrito();
      return;
    }
    const contract = state.contracts.find((c) => c.id === contractId);
    // Sequência obrigatória (vale para qualquer link do sistema): com o cadastro pendente a página do
    // contrato não abre. Vai para Pendentes; a solicitação ainda não assumida só pode ser assumida, e a
    // assumida ("Em análise") abre a janela de cadastro por cima da lista.
    if (contract && cadastroPendente(contract)) {
      const naoAssumida = contract.situacao === 'Solicitação pendente';
      setNav((prev) => ({
        ...prev,
        section: 'juridico-pendentes',
        contractsTab: contract.tipoParte,
        selectedContractId: null,
        selectedClientId: null,
        selectedSupplierId: null,
        selectedProposalId: null,
        cadastroDaSolicitacaoId: naoAssumida ? null : contract.id,
      }));
      if (naoAssumida) {
        notify({
          type: 'info',
          title: 'Solicitação ainda não assumida',
          description: `Assuma a solicitação ${getContractDisplayCode(contract)} em Pendentes para abrir o cadastro.`,
        });
      }
      return;
    }
    // A tela é decidida pelo status: até "Em análise do cliente" abre em Pendentes; depois, em Gestão de Contratos
    setNav((prev) => ({
      ...prev,
      section: contract ? secaoDoContrato(contract) : 'juridico-contratos',
      contractsTab: contract?.tipoParte || prev.contractsTab,
      selectedContractId: contractId,
      abaDoContrato: aba ?? null,
      cadastroDaSolicitacaoId: null,
      selectedClientId: null,
      selectedSupplierId: null,
      selectedProposalId: null,
    }));
  };

  const startContractFromProposal = (proposalId: string) => {
    const prop = state.proposals.find((p) => p.id === proposalId);
    if (!prop) return;
    if (prop.situacao !== 'Aprovada') {
      notify({
        type: 'warning',
        title: 'Proposta não aprovada',
        description: 'Somente propostas com situação "Aprovada" podem gerar contratos de clientes.',
      });
      return;
    }
    setNav((prev) => ({
      ...prev,
      section: 'juridico-contratos',
      contractsTab: 'Cliente',
      selectedContractId: null,
      selectedProposalId: null,
      pendingProposalIdForContract: proposalId,
    }));
  };

  const clearPendingProposalForContract = () => {
    setNav((prev) => ({ ...prev, pendingProposalIdForContract: null }));
  };

  const limparCadastroDaSolicitacao = () => {
    setNav((prev) => ({ ...prev, cadastroDaSolicitacaoId: null }));
  };

  // --- CRUD IMPLEMENTATIONS ---
  const saveClient = (payload: Omit<Client, 'id' | 'historico'> & { id?: string }): Client => {
    if (payload.id) {
      let updatedClient!: Client;
      setState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => {
          if (c.id !== payload.id) return c;
          updatedClient = {
            ...c,
            ...payload,
            historico: [
              { id: uid('h'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Dados cadastrais atualizados' },
              ...c.historico,
            ],
          };
          return updatedClient;
        }),
      }));
      notify({ type: 'success', title: 'Cliente atualizado', description: payload.razaoSocial });
      return updatedClient;
    }

    const newClient: Client = {
      ...payload,
      id: uid('cli'),
      historico: [
        { id: uid('h'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Cliente cadastrado no EstOS' },
      ],
    };
    setState((prev) => ({ ...prev, clients: [newClient, ...prev.clients] }));
    notify({ type: 'success', title: 'Cliente cadastrado', description: newClient.razaoSocial });
    return newClient;
  };

  // Inclusão de um contato na base do cliente a partir da proposta: não altera os contatos existentes
  const addClientContact: EstOSContextValue['addClientContact'] = (clientId, dados) => {
    const cliente = state.clients.find((c) => c.id === clientId);
    if (!cliente) return { ok: false, motivo: 'Cliente não encontrado.' };
    const nome = dados.nome.trim();
    if (!nome) return { ok: false, motivo: 'Informe o nome do contato.' };
    const duplicado = contatoDuplicado(cliente.contatos, dados);
    if (duplicado) {
      return {
        ok: false,
        motivo: `Já existe um contato deste cliente com o mesmo ${duplicado.campo}: ${duplicado.contato.nome}. Selecione-o na lista de signatários.`,
      };
    }
    const contato: ContactPerson = {
      id: uid('c'),
      nome,
      cargo: dados.cargo.trim(),
      email: dados.email.trim(),
      telefone: dados.telefone.trim(),
      cpf: dados.cpf?.trim() || undefined,
      principal: cliente.contatos.length === 0,
    };
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              contatos: [...c.contatos, contato],
              historico: [
                {
                  id: uid('h'),
                  data: nowTimestamp(),
                  usuario: currentUser.nome,
                  acao: 'Contato cadastrado pela proposta comercial',
                  detalhe: `${contato.nome}${contato.cargo ? ` · ${contato.cargo}` : ''}`,
                },
                ...c.historico,
              ],
            }
          : c
      ),
    }));
    notify({ type: 'success', title: 'Contato cadastrado no cliente', description: `${contato.nome} · ${cliente.razaoSocial}` });
    return { ok: true, contato };
  };

  const saveSupplier = (payload: Omit<Supplier, 'id' | 'historico'> & { id?: string }): Supplier => {
    if (payload.id) {
      let updatedSupplier!: Supplier;
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => {
          if (s.id !== payload.id) return s;
          updatedSupplier = {
            ...s,
            ...payload,
            historico: [
              { id: uid('h'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Dados do fornecedor atualizados' },
              ...s.historico,
            ],
          };
          return updatedSupplier;
        }),
      }));
      notify({ type: 'success', title: 'Fornecedor atualizado', description: payload.razaoSocial });
      return updatedSupplier;
    }

    const newSupplier: Supplier = {
      ...payload,
      id: uid('sup'),
      historico: [
        { id: uid('h'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Fornecedor cadastrado no EstOS' },
      ],
    };
    setState((prev) => ({ ...prev, suppliers: [newSupplier, ...prev.suppliers] }));
    notify({ type: 'success', title: 'Fornecedor cadastrado', description: newSupplier.razaoSocial });
    return newSupplier;
  };

  const addOpportunity = (opp: Omit<Opportunity, 'id' | 'codigo'>): Opportunity => {
    const codigo = generateUniqueSequenceCode(
      'OPP-2026',
      state.opportunities.map((o) => o.codigo),
      3
    );
    const created: Opportunity = {
      ...opp,
      id: uid('opp'),
      codigo,
    };
    setState((prev) => {
      const uniqueCodigo = generateUniqueSequenceCode(
        'OPP-2026',
        prev.opportunities.map((o) => o.codigo),
        3
      );
      created.codigo = uniqueCodigo;
      return { ...prev, opportunities: [created, ...prev.opportunities] };
    });
    notify({ type: 'success', title: 'Oportunidade criada', description: `${created.codigo} — ${created.titulo}` });
    return created;
  };

  const saveProposal: EstOSContextValue['saveProposal'] = (dadosRecebidos) => {
    // RN10: só contatos do cliente da proposta, com os dados atuais do cadastro do contato
    const signatarios = signatariosDoCliente(
      dadosRecebidos.signatarios,
      state.clients.find((c) => c.id === dadosRecebidos.clienteId)
    );
    const payload = { ...dadosRecebidos, signatarios };
    // Valor numérico único = só os itens em BRL; os totais por moeda acompanham a versão (sem conversão)
    const total = totalEmReais(payload.itens, payload.descontoGeralPercentual);
    const totais = totaisPorMoeda(payload.itens, payload.descontoGeralPercentual);
    if (payload.id) {
      const atual = state.proposals.find((p) => p.id === payload.id);
      // RN01: a versão devolvida pelo Jurídico (ou cancelada) não pode ser editada diretamente
      if (atual && operacoesComerciaisBloqueadas(atual)) {
        notify({
          type: 'warning',
          title: 'Edição bloqueada',
          description: `Proposta em "${atual.situacao}": crie uma nova versão para alterar os dados.`,
        });
        return atual;
      }
      let updated!: Proposal;
      const timestamp = nowTimestamp();
      const signatariosMudaram = Boolean(atual) && !mesmosSignatarios(atual?.signatarios, signatarios);
      // Atualização dos signatários pelo Comercial: chega ao contrato vinculado enquanto o Jurídico não
      // corrigiu nem confirmou a lista, para nova conferência (sem criar outra associação)
      const contratoAtualizado = state.contracts.find(
        (c) =>
          c.propostaOrigemId === payload.id &&
          ETAPAS_QUE_RECEBEM_ATUALIZACAO.includes(c.situacao) &&
          c.conferenciaSignatarios?.situacao !== 'Confirmado' &&
          !signatariosCorrigidosPeloJuridico(c.conferenciaSignatarios) &&
          signatarios.length > 0 &&
          !mesmosSignatarios(c.conferenciaSignatarios?.recebidos, signatarios)
      );
      setState((prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) => {
          if (p.id !== payload.id) return p;
          updated = {
            ...p,
            ...payload,
            // Preserve immutable identifiers on edit
            numero: p.numero,
            versao: p.versao,
            // D-90: os dados da expiração só valem enquanto a proposta continua Expirada
            expiracao: payload.situacao === 'Expirada' ? p.expiracao : undefined,
            // O bloco Versionamento acompanha o valor e a situação da versão ativa
            versoes: p.versoes.map((v) =>
              v.versao === p.versao ? { ...v, valorTotal: total, totaisPorMoeda: totais, situacao: payload.situacao } : v
            ),
            historico: [
              ...(signatariosMudaram
                ? [
                    {
                      id: uid('hp'),
                      data: timestamp,
                      usuario: currentUser.nome,
                      acao: `Signatários do cliente atualizados (${p.versao})`,
                      detalhe: `${nomesDosSignatarios(signatarios)}${
                        contratoAtualizado ? ` · Enviados ao Jurídico para nova conferência (${getContractDisplayCode(contratoAtualizado)}).` : ''
                      }`,
                    },
                  ]
                : []),
              { id: uid('hp'), data: timestamp, usuario: currentUser.nome, acao: `Proposta editada (${p.versao})`, detalhe: `Valor atual: ${formatarTotaisPorMoeda(totais)}` },
              ...p.historico,
            ],
          };
          return updated;
        }),
        contracts: contratoAtualizado
          ? prev.contracts.map((c) => {
              if (c.id !== contratoAtualizado.id) return c;
              const origem = `${atual?.numero || ''} ${atual?.versao || ''}`.trim();
              return {
                ...c,
                conferenciaSignatarios: receberSignatarios(
                  signatarios,
                  origem,
                  currentUser.nome,
                  timestamp,
                  'Signatários atualizados pelo Comercial',
                  c.conferenciaSignatarios
                ),
                historico: [
                  {
                    id: uid('hc'),
                    data: timestamp,
                    usuario: currentUser.nome,
                    acao: 'Signatários do cliente atualizados pelo Comercial',
                    detalhe: `${origem} · ${nomesDosSignatarios(signatarios)}. Aguardando nova conferência do Jurídico; os dados anteriores ficam no histórico da conferência.`,
                  },
                  ...c.historico,
                ],
              };
            })
          : prev.contracts,
      }));
      notify({ type: 'success', title: 'Proposta atualizada', description: updated?.numero || payload.titulo });
      if (contratoAtualizado) {
        notify({
          type: 'info',
          title: 'Signatários enviados ao Jurídico',
          description: `${getContractDisplayCode(contratoAtualizado)}: nova conferência dos signatários.`,
        });
      }
      return updated;
    }

    const generatedNumero = generateUniqueSequenceCode(
      'PROP-2026',
      state.proposals.map((p) => p.numero),
      4
    );
    const created: Proposal = {
      ...payload,
      id: uid('prop'),
      numero: generatedNumero,
      versao: payload.versao || 'v1.0',
      versoes: [
        {
          versao: payload.versao || 'v1.0',
          data: REFERENCE_TODAY,
          usuario: currentUser.nome,
          valorTotal: total,
          totaisPorMoeda: totais,
          situacao: payload.situacao,
          resumoAlteracao: 'Emissão inicial da proposta comercial.',
        },
      ],
      historico: [
        { id: uid('hp'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Proposta cadastrada', detalhe: `${generatedNumero} — ${payload.titulo}` },
      ],
    };
    setState((prev) => {
      const uniqueNumero = generateUniqueSequenceCode(
        'PROP-2026',
        prev.proposals.map((p) => p.numero),
        4
      );
      created.numero = uniqueNumero;
      created.historico[0].detalhe = `${uniqueNumero} — ${payload.titulo}`;
      return { ...prev, proposals: [created, ...prev.proposals] };
    });
    notify({ type: 'success', title: 'Proposta criada', description: `${created.numero} — ${created.titulo}` });
    return created;
  };

  const changeProposalStatus = (proposalId: string, situacao: ProposalStatus, note?: string) => {
    const atual = state.proposals.find((p) => p.id === proposalId);
    if (atual && operacoesComerciaisBloqueadas(atual)) {
      notify({
        type: 'warning',
        title: 'Operação bloqueada',
        description: `Proposta em "${atual.situacao}": só é possível criar nova versão ou cancelar.`,
      });
      return;
    }
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => {
        if (p.id !== proposalId) return p;
        return {
          ...p,
          situacao,
          expiracao: situacao === 'Expirada' ? p.expiracao : undefined,
          versoes: p.versoes.map((v) => (v.versao === p.versao ? { ...v, situacao } : v)),
          historico: [
            {
              id: uid('hp'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Situação alterada para ${situacao} (${p.versao})`,
              detalhe: note || undefined,
            },
            ...p.historico,
          ],
        };
      }),
    }));
    notify({
      type: situacao === 'Aprovada' ? 'success' : situacao === 'Recusada' ? 'warning' : 'info',
      title: `Proposta ${situacao.toLowerCase()}`,
      description: note,
    });
  };

  // Nova versão da mesma proposta: guarda os dados da versão anterior e inicia um novo ciclo comercial
  const createProposalNewVersion: EstOSContextValue['createProposalNewVersion'] = (proposalId, dados) => {
    const p = state.proposals.find((x) => x.id === proposalId);
    if (!p) return undefined;
    if (p.situacao === 'Cancelada') {
      notify({ type: 'warning', title: 'Proposta cancelada', description: 'Não é possível criar nova versão.' });
      return undefined;
    }
    const timestamp = nowTimestamp();
    const nextVersao = proximaVersao(p.versao);
    const anterior = dadosDaVersao(p);
    // Os vínculos com cliente, oportunidade e empresa fornecedora não mudam entre versões
    const novosDados: ProposalVersionData = {
      ...dadosDaVersao(dados),
      clienteId: p.clienteId,
      oportunidadeId: p.oportunidadeId,
      empresaFornecedora: p.empresaFornecedora,
      signatarios: signatariosDoCliente(
        dados.signatarios,
        state.clients.find((c) => c.id === p.clienteId)
      ),
    };
    const resumo = descreverAlteracoes(anterior, novosDados, p.versao);
    const totalAnterior = totalEmReais(anterior.itens, anterior.descontoGeralPercentual);
    const totaisAnterior = totaisPorMoeda(anterior.itens, anterior.descontoGeralPercentual);
    const total = totalEmReais(novosDados.itens, novosDados.descontoGeralPercentual);
    const totais = totaisPorMoeda(novosDados.itens, novosDados.descontoGeralPercentual);
    const versoesAnteriores = p.versoes.some((v) => v.versao === p.versao)
      ? p.versoes
      : [
          {
            versao: p.versao,
            data: p.dataEmissao,
            usuario: p.responsavelComercial,
            valorTotal: totalAnterior,
            totaisPorMoeda: totaisAnterior,
            situacao: p.situacao,
            resumoAlteracao: 'Versão registrada antes do versionamento.',
          },
          ...p.versoes,
        ];
    const criada: Proposal = {
      ...p,
      ...novosDados,
      versao: nextVersao,
      situacao: 'Em elaboração',
      expiracao: undefined, // a nova versão tem validade e envio próprios; a expirada fica nas versões
      versoes: [
        {
          versao: nextVersao,
          data: REFERENCE_TODAY,
          usuario: currentUser.nome,
          valorTotal: total,
          totaisPorMoeda: totais,
          situacao: 'Em elaboração',
          resumoAlteracao: resumo,
        },
        // A versão anterior fica com a situação final, o valor e todos os dados que tinha
        ...versoesAnteriores.map((v) =>
          v.versao === p.versao ? { ...v, situacao: p.situacao, valorTotal: totalAnterior, totaisPorMoeda: totaisAnterior, dados: anterior } : v
        ),
      ],
      historico: [
        {
          id: uid('hp'),
          data: timestamp,
          usuario: currentUser.nome,
          acao: `Nova versão criada (${nextVersao})`,
          detalhe: `${resumo} Versão ${p.versao} preservada (${p.situacao}). Novo ciclo comercial: Em elaboração.`,
        },
        ...p.historico,
      ],
    };
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((x) => (x.id === proposalId ? criada : x)),
    }));
    notify({
      type: 'success',
      title: `Nova versão criada (${nextVersao})`,
      description: `${p.numero}: versão ${p.versao} preservada no histórico.`,
    });
    return criada;
  };

  // Cancelamento da proposta (motivo obrigatório). O contrato congelado à espera dela é cancelado
// (situação "Cancelado", diferente de "Encerrado", que é o fim pelo checklist de encerramento).
  const cancelProposal: EstOSContextValue['cancelProposal'] = (proposalId, motivo) => {
    const clean = motivo.trim();
    const p = state.proposals.find((x) => x.id === proposalId);
    if (!clean || !p || p.situacao === 'Cancelada') return;
    const timestamp = nowTimestamp();
    const congelado = state.contracts.find(
      (c) => c.situacao === 'Congelado' && propostaEmRenegociacao(c) === p.id
    );
    const codigo = congelado ? getContractDisplayCode(congelado) : '';
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((x) =>
        x.id !== proposalId
          ? x
          : {
              ...x,
              situacao: 'Cancelada',
              motivoCancelamento: clean,
              versoes: x.versoes.map((v) => (v.versao === x.versao ? { ...v, situacao: 'Cancelada' } : v)),
              historico: [
                ...(congelado
                  ? [
                      {
                        id: uid('hp'),
                        data: timestamp,
                        usuario: currentUser.nome,
                        acao: `Contrato ${codigo} cancelado no Jurídico`,
                        detalhe: 'Cancelado junto com a proposta.',
                      },
                    ]
                  : []),
                {
                  id: uid('hp'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `Proposta cancelada (${x.versao})`,
                  detalhe: `Motivo: ${clean}`,
                },
                ...x.historico,
              ],
            }
      ),
      contracts: prev.contracts.map((c) =>
        !congelado || c.id !== congelado.id
          ? c
          : {
              ...c,
              situacao: 'Cancelado',
              congelamentos: (c.congelamentos || []).map((f) =>
                f.fim ? f : { ...f, fim: timestamp, encerradoPor: currentUser.nome }
              ),
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: 'Contrato cancelado · proposta cancelada pelo Comercial',
                  detalhe: `${p.numero} (${p.versao}) cancelada. Motivo: ${semPontoFinal(clean)}. Situação anterior: Congelado.`,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({
      type: 'warning',
      title: 'Proposta cancelada',
      description: congelado
        ? `${p.numero}: o contrato ${codigo}, que estava congelado, foi cancelado.`
        : `${p.numero}: motivo registrado no histórico.`,
    });
  };

  const addProposalAttachment = (
    proposalId: string,
    file: Omit<AttachmentFile, 'id' | 'dataUpload' | 'usuario' | 'simuladoLocal'>
  ) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => {
        if (p.id !== proposalId) return p;
        const newFile: AttachmentFile = {
          ...file,
          id: uid('pa'),
          dataUpload: REFERENCE_TODAY,
          usuario: currentUser.nome,
          simuladoLocal: true,
        };
        return {
          ...p,
          arquivos: [newFile, ...p.arquivos],
          historico: [
            {
              id: uid('hp'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Arquivo anexado (simulado): ${file.nome}`,
              detalhe: `${file.categoria} · ${file.versao}`,
            },
            ...p.historico,
          ],
        };
      }),
    }));
    notify({ type: 'success', title: 'Anexo registrado (simulação local)', description: file.nome });
  };

  // Atualiza o contrato congelado com a nova versão da proposta, sem criar outro registro
  const receiveRenegotiatedProposal = (prop: Proposal, contrato: Contract) => {
    // "Valor total" do contrato = só os itens em BRL; as demais moedas seguem em totaisPorMoeda, sem conversão
    const total = totalEmReais(prop.itens, prop.descontoGeralPercentual);
    const totais = totaisPorMoeda(prop.itens, prop.descontoGeralPercentual);
    const timestamp = nowTimestamp();
    const codigo = getContractDisplayCode(contrato);
    const versaoAnterior = contrato.propostaVersaoAprovada || '—';
    const approvalHistory = prop.historico.find((h) => h.acao.toLowerCase().includes('aprovad'));
    const commercialConditions = condicoesPrincipaisDaProposta(prop); // D-91: parcelas estruturadas ou texto anterior
    const commercialSummary = resumoComercialDaProposta(prop); // D-91: prazos e garantias ficam por item

    let atualizado: Contract = contrato;
    setState((prev) => {
      const atual = prev.contracts.find((c) => c.id === contrato.id);
      if (!atual || atual.situacao !== 'Congelado') return prev;
      // A primeira versão recebida é reconstruída a partir dos dados do encaminhamento original
      const recebidas =
        atual.versoesPropostaRecebidas && atual.versoesPropostaRecebidas.length > 0
          ? atual.versoesPropostaRecebidas
          : propostasDoContrato(atual).length > 1
          ? (() => {
              // Várias propostas: a versão anterior é a da própria proposta renegociada
              const v = propostasDoContrato(atual).find((x) => x.propostaId === prop.id);
              const anterior = propostaNaVersao(prop, v?.versao);
              const totaisAnteriores = totaisPorMoeda(anterior.itens, anterior.descontoGeralPercentual);
              return [
                {
                  versao: v?.versao || '—',
                  propostaId: prop.id,
                  data: v?.vinculadaEm || atual.dataEncaminhamento || '',
                  usuario: v?.vinculadaPor || atual.responsavelEncaminhamento || '',
                  valorTotal: totaisAnteriores.find((t) => t.moeda === 'BRL')?.total ?? 0,
                  totaisPorMoeda: totaisAnteriores,
                },
              ];
            })()
          : [
              {
                versao: atual.propostaVersaoAprovada || '—',
                data: atual.dataEncaminhamento || '',
                usuario: atual.responsavelEncaminhamento || '',
                valorTotal: atual.valorTotal,
              },
            ];
      // D-88: com várias propostas vinculadas, só o vínculo, os itens e os valores da proposta renegociada
      // mudam; os campos únicos do cadastro seguem com o Jurídico.
      const vinculosAtuais = propostasDoContrato(atual);
      const variasPropostas = vinculosAtuais.length > 1;
      const vinculoAnterior = vinculosAtuais.find((v) => v.propostaId === prop.id);
      const vinculosNovos = vinculosAtuais.map((v) => (v.propostaId === prop.id ? { ...v, versao: prop.versao } : v));
      const empresaAnterior = variasPropostas && vinculoAnterior
        ? propostaNaVersao(prop, vinculoAnterior.versao).empresaFornecedora
        : atual.empresaGrupo;
      const propostasNovas = vinculosNovos
        .map((v) => {
          if (v.propostaId === prop.id) return prop;
          const p = prev.proposals.find((x) => x.id === v.propostaId);
          return p ? propostaNaVersao(p, v.versao) : undefined;
        })
        .filter((p): p is Proposal => Boolean(p));
      const totaisContrato = variasPropostas ? totaisDasPropostas(propostasNovas) : totais;
      const totalContrato = variasPropostas ? totaisContrato.find((t) => t.moeda === 'BRL')?.total ?? 0 : total;
      const itensContrato = variasPropostas
        ? vinculosNovos.flatMap((v) =>
            v.propostaId === prop.id ? itensParaOContrato(prop) : atual.itens.filter((it) => it.propostaOrigemId === v.propostaId)
          )
        : itensParaOContrato(prop);
      const camposUnicos = variasPropostas
        ? {}
        : {
            responsavelComercialOrigem: prop.responsavelComercial,
            titulo: prop.titulo,
            principaisCondicoesPagamento: commercialConditions,
            informacoesComerciaisResumo: commercialSummary,
            prazosEntregaComercial: prop.prazosEntrega || undefined,
            garantiasComercial: prop.garantias || undefined,
            // Signatários da versão renegociada substituem os anteriores (mesma associação, histórico preservado)
            conferenciaSignatarios:
              prop.signatarios && prop.signatarios.length > 0
                ? receberSignatarios(
                    prop.signatarios,
                    `${prop.numero} ${prop.versao}`,
                    currentUser.nome,
                    timestamp,
                    'Signatários recebidos da proposta renegociada',
                    atual.conferenciaSignatarios
                  )
                : atual.conferenciaSignatarios,
          };
      const nomesExistentes = new Set(atual.arquivos.map((a) => a.nome));
      const novosAnexos = prop.arquivos
        .filter((a) => !nomesExistentes.has(a.nome))
        .map((a) => ({
          ...a,
          id: uid('ca'),
          observacao: `Anexo herdado da proposta ${prop.numero} (${prop.versao})`,
        }));
      atualizado = {
        ...atual,
        situacao: 'Solicitação pendente',
        // Novo ciclo de atendimento: o Jurídico assume e conclui o cadastro de novo.
        // Os dados jurídicos já preenchidos continuam no registro para revisão; o atendimento anterior fica no histórico.
        responsavelJuridico: '',
        dataAssuncao: undefined,
        cadastroConcluido: false,
        ...(atual.propostasVinculadas ? camposDeOrigem(vinculosNovos) : { propostaVersaoAprovada: prop.versao }),
        // Empresa representante (cabeçalho da página do contrato) acompanha a versão renegociada.
        // As partes do contrato (contratada) seguem com o Jurídico e não mudam aqui.
        empresaGrupo: propostasNovas[0]?.empresaFornecedora ?? prop.empresaFornecedora,
        dataAprovacaoProposta: approvalHistory ? approvalHistory.data.slice(0, 10) : prop.dataEmissao,
        dataEncaminhamento: timestamp,
        responsavelEncaminhamento: currentUser.nome,
        ...camposUnicos,
        valorTotal: totalContrato,
        totaisPorMoeda: totaisContrato,
        itens: itensContrato,
        // D-91: cronograma e parcelas acompanham a versão renegociada; datas e parcelas que o Jurídico
        // ajustou ficam, e a condição negociada nova entra no histórico de cada etapa
        ...sincronizarComPropostas(atual, propostasNovas, currentUser.nome, timestamp),
        arquivos: [...novosAnexos, ...atual.arquivos],
        versoesPropostaRecebidas: [
          {
            versao: prop.versao,
            ...(variasPropostas ? { propostaId: prop.id } : {}),
            data: timestamp,
            usuario: currentUser.nome,
            valorTotal: total,
            totaisPorMoeda: totais,
          },
          ...recebidas,
        ],
        congelamentos: (atual.congelamentos || []).map((p) =>
          p.fim ? p : { ...p, fim: timestamp, encerradoPor: currentUser.nome, versaoRetorno: prop.versao }
        ),
        historico: [
          {
            id: uid('hc'),
            data: timestamp,
            usuario: currentUser.nome,
            acao: `Proposta renegociada recebida (${prop.numero} ${prop.versao}) · contrato descongelado`,
            detalhe: `Mesmo registro e mesma solicitação (${atual.numeroSolicitacao || codigo}). Versão anterior ${vinculoAnterior?.versao || versaoAnterior} preservada no histórico.${
              prop.empresaFornecedora !== empresaAnterior
                ? ` Empresa representante alterada de ${empresaAnterior} para ${prop.empresaFornecedora}.`
                : ''
            } Situação retomada: Solicitação pendente; o Jurídico assume e conclui o cadastro de novo.`,
          },
          ...atual.historico,
        ],
      };
      return {
        ...prev,
        contracts: prev.contracts.map((c) => (c.id === atualizado.id ? atualizado : c)),
        proposals: prev.proposals.map((p) =>
          p.id === prop.id
            ? {
                ...p,
                historico: [
                  {
                    id: uid('hp'),
                    data: timestamp,
                    usuario: currentUser.nome,
                    acao: `Proposta renegociada reencaminhada ao Jurídico (${codigo})`,
                    detalhe: `Versão ${prop.versao} atualizou o contrato congelado, sem criar novo registro.`,
                  },
                  ...p.historico,
                ],
              }
            : p
        ),
      };
    });
    notify({
      type: 'success',
      title: `Contrato ${codigo} descongelado`,
      description: `Proposta ${prop.numero} (${prop.versao}) atualizou o mesmo registro, que voltou para Pendentes como "Solicitação pendente".`,
    });
    return { ok: true, contract: atualizado };
  };

  const forwardProposalToContracts: EstOSContextValue['forwardProposalToContracts'] = (
    proposalId
  ) => {
    const prop = state.proposals.find((p) => p.id === proposalId);
    if (!prop) {
      return { ok: false, reason: 'Proposta não encontrada.' };
    }
    if (prop.situacao !== 'Aprovada') {
      notify({
        type: 'warning',
        title: 'Encaminhamento bloqueado',
        description: 'Somente propostas com situação "Aprovada" podem ser encaminhadas para Contratos.',
      });
      return { ok: false, reason: 'Proposta não aprovada.' };
    }

    const existing = state.contracts.find((c) => contratoTemProposta(c, prop.id));
    // Retorno de proposta renegociada: reutiliza o mesmo registro contratual congelado (só a proposta em renegociação)
    if (existing && existing.situacao === 'Congelado' && propostaEmRenegociacao(existing) === prop.id) {
      return receiveRenegotiatedProposal(prop, existing);
    }
    if (existing) {
      notify({
        type: 'warning',
        title: 'Solicitação já encaminhada',
        description: `Esta proposta já possui o registro ${existing.numero || existing.numeroSolicitacao || existing.id} em Gestão de Contratos.`,
      });
      return {
        ok: false,
        contract: existing,
        reason: 'Já existe solicitação ou contrato vinculado a esta proposta.',
      };
    }

    const client = state.clients.find((c) => c.id === prop.clienteId);
    const opp = state.opportunities.find((o) => o.id === prop.oportunidadeId);
    const group = GROUP_COMPANIES[prop.empresaFornecedora];
    // "Valor total" do contrato = só os itens em BRL; as demais moedas seguem em totaisPorMoeda, sem conversão
    const total = totalEmReais(prop.itens, prop.descontoGeralPercentual);
    const totais = totaisPorMoeda(prop.itens, prop.descontoGeralPercentual);
    const timestamp = nowTimestamp();

    const approvalHistory = prop.historico.find((h) =>
      h.acao.toLowerCase().includes('aprovad')
    );
    const dataAprovacao = approvalHistory ? approvalHistory.data.slice(0, 10) : prop.dataEmissao;

    const commercialConditions = condicoesPrincipaisDaProposta(prop); // D-91: parcelas estruturadas ou texto anterior

    const commercialSummary = resumoComercialDaProposta(prop); // D-91: prazos e garantias ficam por item

    const requestCode = generateUniqueSequenceCode(
      'SOL-2026',
      state.contracts.map((c) => c.numeroSolicitacao || ''),
      4
    );

    const created: Contract = {
      id: uid('ct'),
      numero: '', // Gerado automaticamente apenas quando formalizado pelo Jurídico (Em elaboração)
      numeroSolicitacao: requestCode,
      tipoParte: 'Cliente',
      tipoContrato: '',
      propostaOrigemId: prop.id,
      propostaVersaoAprovada: prop.versao,
      oportunidadeOrigemId: opp?.id,
      clienteId: prop.clienteId,
      empresaGrupo: prop.empresaFornecedora,
      dataEncaminhamento: timestamp,
      responsavelEncaminhamento: currentUser.nome,
      responsavelComercialOrigem: prop.responsavelComercial,
      dataAprovacaoProposta: dataAprovacao,
      responsavelJuridico: '',
      gestorOperacional: '',
      situacao: 'Solicitação pendente',
      contratanteNome: client?.razaoSocial || '',
      contratanteCnpj: client?.cnpj || '',
      contratadaNome: group.razaoSocial,
      contratadaCnpj: group.cnpj,
      representantesContratante: [],
      representantesContratada: [],
      // RN05: os signatários indicados pelo Comercial acompanham a solicitação, para conferência do Jurídico
      conferenciaSignatarios:
        prop.signatarios && prop.signatarios.length > 0
          ? receberSignatarios(
              prop.signatarios,
              `${prop.numero} ${prop.versao}`,
              currentUser.nome,
              timestamp,
              'Signatários recebidos do CRM'
            )
          : undefined,
      titulo: prop.titulo,
      descricaoFormal: prop.descricaoSolucao || '',
      escopoContratado: prop.descricaoSolucao || '',
      valorTotal: total,
      totaisPorMoeda: totais,
      principaisCondicoesPagamento: commercialConditions,
      informacoesComerciaisResumo: commercialSummary,
      prazosEntregaComercial: prop.prazosEntrega || undefined,
      garantiasComercial: prop.garantias || undefined,
      itens: copiarItens(prop.itens, prop.empresaFornecedora),
      // D-91: cronograma de execução e parcelas recebidos da proposta (condição negociada preservada)
      ...sincronizarComPropostas({}, [prop], currentUser.nome, timestamp),
      dataInicio: '',
      dataTermino: '',
      prazoMeses: 0,
      dataEficacia: '',
      renovacaoPermitida: false,
      modalidadeRenovacao: 'Não definido',
      prazoAntecedenciaDias: 0,
      decisaoContinuidade: 'Pendente de análise',
      indiceReajuste: '',
      periodicidadeReajuste: 'Não definido',
      dataBaseReajuste: '',
      condicoesRescisao: '',
      motivosRescisao: '',
      procedimentosRescisao: '',
      multasPenalidades: '',
      condicoesAplicacaoPenalidades: '',
      pendenciasComercial: [],
      arquivos: prop.arquivos.map((a) => ({
        ...a,
        id: uid('ca'),
        observacao: `Anexo herdado da proposta ${prop.numero} (${prop.versao})`,
      })),
      aditivos: [],
      historico: [
        {
          id: uid('hc'),
          data: timestamp,
          usuario: currentUser.nome,
          acao: `Solicitação encaminhada do CRM (${requestCode})`,
          detalhe: `Origem: Proposta ${prop.numero} (${prop.versao})${
            opp ? ` · Oportunidade ${opp.codigo}` : ''
          }. Status inicial: Solicitação pendente.${
            prop.signatarios && prop.signatarios.length > 0
              ? ` Signatários indicados pelo Comercial: ${nomesDosSignatarios(prop.signatarios)}.`
              : ''
          }`,
        },
      ],
    };

    setState((prev) => {
      if (prev.contracts.some((c) => contratoTemProposta(c, prop.id))) {
        return prev;
      }
      const uniqueReqCode = generateUniqueSequenceCode(
        'SOL-2026',
        prev.contracts.map((c) => c.numeroSolicitacao || ''),
        4
      );
      created.numeroSolicitacao = uniqueReqCode;
      created.historico[0].acao = `Solicitação encaminhada do CRM (${uniqueReqCode})`;

      return {
        ...prev,
        contracts: [created, ...prev.contracts],
        proposals: prev.proposals.map((p) =>
          p.id === prop.id
            ? {
                ...p,
                historico: [
                  {
                    id: uid('hp'),
                    data: timestamp,
                    usuario: currentUser.nome,
                    acao: `Encaminhada para Gestão de Contratos (${uniqueReqCode})`,
                    detalhe: `Versão ${prop.versao} enviada ao Jurídico como Solicitação pendente.`,
                  },
                  ...p.historico,
                ],
              }
            : p
        ),
        clients: prev.clients.map((cl) =>
          cl.id === prop.clienteId
            ? {
                ...cl,
                historico: [
                  {
                    id: uid('h'),
                    data: timestamp,
                    usuario: currentUser.nome,
                    acao: `Solicitação contratual encaminhada (${uniqueReqCode})`,
                    detalhe: `Originada da proposta aprovada ${prop.numero} (${prop.versao}).`,
                  },
                  ...cl.historico,
                ],
              }
            : cl
        ),
      };
    });

    notify({
      type: 'success',
      title: `Solicitação ${created.numeroSolicitacao} encaminhada para Contratos`,
      description: `Proposta ${prop.numero} (${prop.versao}) recebida pelo Jurídico como "Solicitação pendente".`,
    });
    return { ok: true, contract: created };
  };

  const assumeContractRequest = (contractId: string) => {
    if (!podeOperarContratos) {
      avisarAcessoRestrito();
      return;
    }
    const quando = nowTimestamp();
    const responsavel =
      state.contracts.find((c) => c.id === contractId)?.responsavelJuridico || currentUser.nome;
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const assignedJur = c.responsavelJuridico || currentUser.nome;
        return {
          ...c,
          situacao: 'Em análise',
          responsavelJuridico: assignedJur,
          dataAssuncao: quando,
          historico: [
            {
              id: uid('hc'),
              data: quando,
              usuario: currentUser.nome,
              acao: 'Atendimento iniciado pelo Jurídico (Em análise)',
              detalhe: `Responsável jurídico atribuído: ${assignedJur}.`,
            },
            ...c.historico,
          ],
        };
      }),
    }));
    notify({
      type: 'success',
      title: 'Solicitação assumida',
      description: `Assumida por ${responsavel} em ${formatDateTimeBR(quando)}. Situação "Em análise": o cadastro já pode ser aberto.`,
    });
  };

  // Etapa recuperada quando todas as pendências ao Comercial forem atendidas
  const retomarSeSemPendencias = (c: Contract, quando: string): Contract => {
    if (c.situacao !== 'Informações pendentes') return c;
    const abertas = (c.pendenciasComercial || []).filter((p) => !p.resolvida);
    if (abertas.length > 0) return c;
    const etapa = c.situacaoAntesDaPendencia || 'Em análise';
    return {
      ...c,
      situacao: etapa,
      situacaoAntesDaPendencia: undefined,
      historico: [
        {
          id: uid('hc'),
          data: quando,
          usuario: currentUser.nome,
          acao: `Fluxo contratual retomado (${etapa})`,
          detalhe: 'Todas as pendências do contrato foram concluídas.',
        },
        ...c.historico,
      ],
    };
  };

  // D-107: evento do histórico próprio de cada pendência do contrato
  const eventoDaPendencia = (acao: string, detalhe: string | undefined, quando: string): EventoDaPendenciaDoContrato => ({
    id: uid('evp'),
    data: quando,
    usuario: currentUser.nome,
    acao,
    detalhe,
  });

  // D-107: a pendência vai para o departamento escolhido (qualquer um, em contratos de clientes e de fornecedores),
  // com prazo de resposta próprio; a titularidade e os responsáveis do contrato não mudam. Qualquer pendência aberta
  // interrompe o fluxo (Informações pendentes), como antes; só a do Comercial gera atividade no CRM.
  const addContractComplementaryPending: EstOSContextValue['addContractComplementaryPending'] = (contractId, dados) => {
    const clean = dados.descricao.trim();
    const departamento = dados.departamento;
    const prazo = dados.prazoResposta;
    if (!clean || !departamento || !prazo) {
      return 'Informe a descrição, o departamento responsável e o prazo de resposta.';
    }
    if (!hasValidDate(prazo)) return 'Informe um prazo de resposta válido.';
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato) return 'Contrato não encontrado.';
    const timestamp = nowTimestamp();
    const pendenciaId = uid('pend');
    let responsavel = dados.responsavel?.trim() || undefined;
    let atividade: CommercialActivity | undefined;
    if (departamento === 'Comercial') {
      // Sem responsável informado, a atividade vai para o responsável comercial da proposta, como antes
      const proposta = contrato.propostaOrigemId
        ? state.proposals.find((p) => p.id === contrato.propostaOrigemId)
        : undefined;
      responsavel = responsavel || proposta?.responsavelComercial || contrato.responsavelComercialOrigem || undefined;
      atividade = {
        id: uid('atv'),
        contratoId: contractId,
        pendenciaId,
        propostaId: proposta?.id,
        responsavel: responsavel || 'Comercial',
        descricao: clean,
        situacao: 'Aberta',
        criadaEm: timestamp,
        criadaPor: currentUser.nome,
      };
    }
    const destino = `${departamento}${responsavel ? ` (${responsavel})` : ''}`;
    const resumo = `Para ${destino} · prazo de resposta ${formatDateBR(prazo)}${
      atividade ? ` · atividade criada no CRM para ${atividade.responsavel}` : ''
    }`;
    setState((prev) => ({
      ...prev,
      atividades: atividade ? [atividade, ...prev.atividades] : prev.atividades,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const entry = {
          id: pendenciaId,
          data: timestamp,
          usuario: currentUser.nome,
          descricao: clean,
          resolvida: false,
          atividadeId: atividade?.id,
          departamento,
          responsavel,
          prazoResposta: prazo,
          prazoOriginal: prazo,
          historico: [eventoDaPendencia('Pendência aberta', resumo, timestamp)],
        };
        const jaPendente = c.situacao === 'Informações pendentes';
        return {
          ...c,
          situacao: 'Informações pendentes',
          situacaoAntesDaPendencia: jaPendente ? c.situacaoAntesDaPendencia : c.situacao,
          pendenciasComercial: [entry, ...(c.pendenciasComercial || [])],
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: `Pendência registrada para ${departamento}`,
              detalhe: `${clean} · ${resumo}.${jaPendente ? '' : ` Situação: ${c.situacao} → Informações pendentes.`}`,
            },
            ...c.historico,
          ],
        };
      }),
    }));
    notify({
      type: 'warning',
      title: `Pendência registrada para ${departamento}`,
      description: `${clean} · ${resumo}.`,
    });
    return undefined;
  };

  // D-107: alteração do prazo de resposta e do responsável pela tratativa, registrada no histórico da pendência
  const atualizarPendenciaDoContrato: EstOSContextValue['atualizarPendenciaDoContrato'] = (contractId, pendingId, dados) => {
    const prazo = dados.prazoResposta;
    if (!prazo || !hasValidDate(prazo)) return 'Informe um prazo de resposta válido.';
    const contrato = state.contracts.find((c) => c.id === contractId);
    const alvo = (contrato?.pendenciasComercial || []).find((p) => p.id === pendingId);
    if (!contrato || !alvo) return 'Pendência não encontrada.';
    if (alvo.resolvida) return 'A pendência já foi concluída.';
    const responsavel = dados.responsavel?.trim() || undefined;
    const mudancas: string[] = [];
    if (prazo !== alvo.prazoResposta) {
      mudancas.push(`Prazo: ${alvo.prazoResposta ? formatDateBR(alvo.prazoResposta) : 'não definido'} → ${formatDateBR(prazo)}`);
    }
    if ((responsavel || '') !== (alvo.responsavel || '')) {
      mudancas.push(`Responsável: ${alvo.responsavel || 'não informado'} → ${responsavel || 'não informado'}`);
    }
    if (mudancas.length === 0) return 'Nenhuma alteração no prazo ou no responsável.';
    const timestamp = nowTimestamp();
    const detalhe = mudancas.join(' · ');
    setState((prev) => ({
      ...prev,
      atividades:
        alvo.atividadeId && responsavel && responsavel !== alvo.responsavel
          ? prev.atividades.map((a) => (a.id === alvo.atividadeId ? { ...a, responsavel } : a))
          : prev.atividades,
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              pendenciasComercial: (c.pendenciasComercial || []).map((p) =>
                p.id !== pendingId
                  ? p
                  : {
                      ...p,
                      prazoResposta: prazo,
                      prazoOriginal: p.prazoOriginal ?? p.prazoResposta,
                      responsavel,
                      historico: [eventoDaPendencia('Pendência atualizada', detalhe, timestamp), ...(p.historico || [])],
                    }
              ),
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `Pendência atualizada (${departamentoDaPendencia(alvo)})`,
                  detalhe: `${alvo.descricao} · ${detalhe}`,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({ type: 'success', title: 'Pendência atualizada', description: detalhe });
    return undefined;
  };

  // D-107: conclusão com a resposta ou a tratativa realizada; a do Comercial conclui também a atividade no CRM.
  // Sem outras pendências abertas, o contrato volta para a etapa em que estava.
  const concluirPendenciaDoContrato: EstOSContextValue['concluirPendenciaDoContrato'] = (contractId, pendingId, resposta) => {
    const clean = resposta.trim();
    if (!clean) return 'Registre a resposta ou a tratativa realizada.';
    const contrato = state.contracts.find((c) => c.id === contractId);
    const alvo = (contrato?.pendenciasComercial || []).find((p) => p.id === pendingId);
    if (!contrato || !alvo) return 'Pendência não encontrada.';
    if (alvo.resolvida) return 'A pendência já foi concluída.';
    const timestamp = nowTimestamp();
    let retomou: ContractStatus | undefined;
    setState((prev) => ({
      ...prev,
      atividades: prev.atividades.map((a) =>
        a.id === alvo.atividadeId && a.situacao !== 'Concluída'
          ? { ...a, situacao: 'Concluída', resposta: clean, concluidaEm: timestamp, concluidaPor: currentUser.nome }
          : a
      ),
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const comResposta: Contract = {
          ...c,
          pendenciasComercial: (c.pendenciasComercial || []).map((p) =>
            p.id !== pendingId
              ? p
              : {
                  ...p,
                  resolvida: true,
                  resposta: clean,
                  respondidaEm: timestamp,
                  respondidaPor: currentUser.nome,
                  historico: [eventoDaPendencia('Pendência concluída', clean, timestamp), ...(p.historico || [])],
                }
          ),
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: `Pendência concluída (${departamentoDaPendencia(alvo)})`,
              detalhe: `${alvo.descricao} → ${clean}`,
            },
            ...c.historico,
          ],
        };
        const final = retomarSeSemPendencias(comResposta, timestamp);
        if (final.situacao !== comResposta.situacao) retomou = final.situacao;
        return final;
      }),
    }));
    notify({
      type: 'success',
      title: 'Pendência concluída',
      description: retomou
        ? `Resposta registrada. Sem outras pendências, o contrato voltou para "${retomou}".`
        : 'Resposta registrada no histórico da pendência e do contrato.',
    });
    return undefined;
  };

  // Tratativa do Jurídico: usuário e data/hora automáticos, descrição obrigatória, sempre acrescentada
  // no topo sem alterar as anteriores. Não mexe em pendências, situação nem histórico do contrato.
  const addContractTratativa = (contractId: string, descricao: string) => {
    const clean = descricao.trim();
    if (!clean) return;
    const tratativa: ContractTratativa = {
      id: uid('trt'),
      data: nowTimestamp(),
      usuario: currentUser.nome,
      descricao: clean,
    };
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id === contractId ? { ...c, tratativas: [tratativa, ...(c.tratativas || [])] } : c
      ),
    }));
    notify({ type: 'success', title: 'Tratativa registrada', description: `${currentUser.nome} · ${formatDateTimeBR(tratativa.data)}` });
  };

  // Atendimento marcado pelo próprio Jurídico (mantido do protótipo), sincronizado com a atividade
  const toggleContractComplementaryPending = (contractId: string, pendingId: string) => {
    const timestamp = nowTimestamp();
    setState((prev) => {
      const contrato = prev.contracts.find((c) => c.id === contractId);
      const target = (contrato?.pendenciasComercial || []).find((p) => p.id === pendingId);
      if (!contrato || !target) return prev;
      const nextResolved = !(target.resolvida ?? false);
      let atualizado: Contract = {
        ...contrato,
        pendenciasComercial: (contrato.pendenciasComercial || []).map((p) =>
          p.id === pendingId
            ? {
                ...p,
                resolvida: nextResolved,
                historico: [
                  eventoDaPendencia(nextResolved ? 'Pendência marcada como concluída' : 'Pendência reaberta', undefined, timestamp),
                  ...(p.historico || []),
                ],
              }
            : p
        ),
        historico: [
          {
            id: uid('hc'),
            data: timestamp,
            usuario: currentUser.nome,
            acao: `${nextResolved ? 'Pendência marcada como concluída' : 'Pendência reaberta'} (${departamentoDaPendencia(target)})`,
            detalhe: target.descricao,
          },
          ...contrato.historico,
        ],
      };
      if (nextResolved) {
        atualizado = retomarSeSemPendencias(atualizado, timestamp);
      } else if (atualizado.situacao !== 'Informações pendentes' && estaEmPendentes(atualizado)) {
        atualizado = {
          ...atualizado,
          situacaoAntesDaPendencia: atualizado.situacao,
          situacao: 'Informações pendentes',
        };
      }
      return {
        ...prev,
        contracts: prev.contracts.map((c) => (c.id === contractId ? atualizado : c)),
        atividades: prev.atividades.map((a) =>
          a.id !== target.atividadeId
            ? a
            : nextResolved
            ? { ...a, situacao: 'Concluída', concluidaEm: timestamp, concluidaPor: currentUser.nome }
            : { ...a, situacao: 'Aberta', concluidaEm: undefined, concluidaPor: undefined }
        ),
      };
    });
  };

  // Resposta do Comercial: conclui a atividade, atende a pendência e retoma o fluxo se não houver outras
  const concludeCommercialActivity = (atividadeId: string, resposta: string) => {
    const clean = resposta.trim();
    if (!clean) return;
    const atividade = state.atividades.find((a) => a.id === atividadeId);
    if (!atividade || atividade.situacao === 'Concluída') return;
    const timestamp = nowTimestamp();
    let retomou: ContractStatus | undefined;
    setState((prev) => ({
      ...prev,
      atividades: prev.atividades.map((a) =>
        a.id === atividadeId
          ? {
              ...a,
              situacao: 'Concluída',
              resposta: clean,
              concluidaEm: timestamp,
              concluidaPor: currentUser.nome,
            }
          : a
      ),
      contracts: prev.contracts.map((c) => {
        if (c.id !== atividade.contratoId) return c;
        const comResposta: Contract = {
          ...c,
          pendenciasComercial: (c.pendenciasComercial || []).map((p) =>
            p.id === atividade.pendenciaId
              ? {
                  ...p,
                  resolvida: true,
                  resposta: clean,
                  respondidaEm: timestamp,
                  respondidaPor: currentUser.nome,
                  historico: [
                    eventoDaPendencia('Pendência concluída', `Resposta do Comercial no CRM: ${clean}`, timestamp),
                    ...(p.historico || []),
                  ],
                }
              : p
          ),
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: 'Resposta do Comercial registrada',
              detalhe: `${atividade.descricao} → ${clean}`,
            },
            ...c.historico,
          ],
        };
        const final = retomarSeSemPendencias(comResposta, timestamp);
        if (final.situacao !== comResposta.situacao) retomou = final.situacao;
        return final;
      }),
    }));
    notify({
      type: 'success',
      title: 'Atividade concluída',
      description: retomou
        ? `Resposta registrada. Sem outras pendências, o contrato voltou para "${retomou}".`
        : 'Resposta registrada no histórico do contrato.',
    });
  };

  // Renegociação: congela o contrato e devolve a proposta ao CRM como "Necessário reavaliação"
  const sendContractToRenegotiation = (contractId: string, motivo: string, justificativa: string, propostaId?: string) => {
    const clean = justificativa.trim();
    if (!clean || !motivo.trim()) return;
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato || contrato.situacao === 'Congelado') return;
    const timestamp = nowTimestamp();
    const codigo = getContractDisplayCode(contrato);
    // D-88: com várias propostas vinculadas, o Jurídico escolhe a que vai para renegociação
    const vinculo = propostasDoContrato(contrato).find((v) => v.propostaId === (propostaId ?? contrato.propostaOrigemId));
    const propostaRenegociadaId = vinculo?.propostaId ?? contrato.propostaOrigemId;
    const proposta = state.proposals.find((p) => p.id === propostaRenegociadaId);
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              situacao: 'Congelado',
              congelamentos: [
                {
                  id: uid('cong'),
                  inicio: timestamp,
                  iniciadoPor: currentUser.nome,
                  motivo,
                  justificativa: clean,
                  situacaoAnterior: c.situacao,
                  versaoProposta: vinculo?.versao ?? c.propostaVersaoAprovada,
                  propostaId: propostaRenegociadaId,
                },
                ...(c.congelamentos || []),
              ],
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: 'Encaminhado para renegociação Comercial · contrato congelado',
                  detalhe: `Motivo: ${motivo}. Justificativa: ${semPontoFinal(clean)}. Situação anterior: ${c.situacao}. Contagem do período suspensa.${proposta ? ` Proposta ${proposta.numero} (${proposta.versao}) devolvida como "Necessário reavaliação".` : ''}`,
                },
                ...c.historico,
              ],
            }
      ),
      proposals: prev.proposals.map((p) =>
        !propostaRenegociadaId || p.id !== propostaRenegociadaId
          ? p
          : {
              ...p,
              situacao: 'Necessário reavaliação',
              versoes: p.versoes.map((v) =>
                v.versao === p.versao ? { ...v, situacao: 'Necessário reavaliação' } : v
              ),
              historico: [
                {
                  id: uid('hp'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `Situação alterada para Necessário reavaliação (${p.versao})`,
                  detalhe: 'Operações comerciais bloqueadas: crie uma nova versão ou cancele a proposta.',
                },
                {
                  id: uid('hp'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `Devolvida pelo Jurídico para renegociação (${codigo})`,
                  detalhe: `Versão ${p.versao} · Motivo: ${motivo} · Justificativa: ${clean}`,
                },
                ...p.historico,
              ],
            }
      ),
    }));
    notify({
      type: 'warning',
      title: `Contrato ${codigo} congelado`,
      description: 'Proposta devolvida ao CRM como "Necessário reavaliação".',
    });
  };

  const saveContract: EstOSContextValue['saveContract'] = (payload) => {
    if (!podeOperarContratos) {
      avisarAcessoRestrito();
      return undefined;
    }
    // A confirmação dos signatários recebidos do CRM vem antes da etapa de assinatura
    const registroAtual = payload.id ? state.contracts.find((c) => c.id === payload.id) : undefined;
    if (
      assinaturaBloqueadaPorSignatarios(
        { situacao: registroAtual?.situacao || 'Em elaboração', conferenciaSignatarios: registroAtual?.conferenciaSignatarios },
        payload.situacao,
        'conferenciaSignatarios' in payload ? payload.conferenciaSignatarios : registroAtual?.conferenciaSignatarios
      )
    ) {
      avisarSignatariosPendentes();
      return undefined;
    }
    if (payload.id) {
      let updated!: Contract;
      const concluiCadastroAgora =
        Boolean(payload.cadastroConcluido) &&
        !state.contracts.find((c) => c.id === payload.id)?.cadastroConcluido;
      setState((prev) => {
        let generatedNumeroOnFormalize: string | undefined;
        const nextContracts = prev.contracts.map((c) => {
          if (c.id !== payload.id) return c;
          let resolvedNumero = c.numero;
          if (!resolvedNumero && CONTRACT_FORMALIZATION_STATUSES.includes(payload.situacao)) {
            const prefix = c.tipoParte === 'Cliente' ? 'CT-2026' : 'CF-2026';
            generatedNumeroOnFormalize = generateUniqueSequenceCode(
              prefix,
              prev.contracts.map((item) => item.numero),
              4
            );
            resolvedNumero = generatedNumeroOnFormalize;
          }
          // Propostas vinculadas (D-88): o Jurídico acrescenta ou remove vínculos no cadastro, exceto com o
          // contrato congelado em renegociação. Propostas já em outro contrato não são aceitas (RN07).
          const vinculosAntes = propostasDoContrato(c);
          const vinculosPedidos =
            c.tipoParte === 'Cliente' && payload.propostasVinculadas && c.situacao !== 'Congelado'
              ? payload.propostasVinculadas.filter(
                  (v) =>
                    vinculosAntes.some((a) => a.propostaId === v.propostaId) ||
                    !prev.contracts.some((o) => o.id !== c.id && contratoTemProposta(o, v.propostaId))
                )
              : vinculosAntes;
          const mudouVinculo =
            vinculosPedidos.length !== vinculosAntes.length ||
            vinculosPedidos.some((v, i) => v.propostaId !== vinculosAntes[i]?.propostaId);
          const vinculos = mudouVinculo ? vinculosPedidos : vinculosAntes;
          const numeroDaProposta = (id: string) => prev.proposals.find((p) => p.id === id)?.numero || id;
          const incluidas = vinculos.filter((v) => !vinculosAntes.some((a) => a.propostaId === v.propostaId));
          const removidas = vinculosAntes.filter((a) => !vinculos.some((v) => v.propostaId === a.propostaId));
          const registrosDeVinculo = [
            ...removidas.map((v) => ({
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Vínculo com a proposta ${numeroDaProposta(v.propostaId)} removido`,
              detalhe: `Só o vínculo foi desfeito; a proposta ${numeroDaProposta(v.propostaId)} (${v.versao}) continua no CRM.`,
            })),
            ...incluidas.map((v) => ({
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Proposta ${numeroDaProposta(v.propostaId)} vinculada ao contrato`,
              detalhe: `Versão ${v.versao}. Dados comerciais lidos da proposta, sem cópia no Jurídico.`,
            })),
          ];
          updated = {
            ...c,
            ...payload,
            // Preserve immutable identifiers and origin links
            numero: resolvedNumero,
            numeroSolicitacao: c.numeroSolicitacao,
            ...(c.tipoParte === 'Cliente' && (c.propostasVinculadas || mudouVinculo)
              ? camposDeOrigem(vinculos)
              : {
                  propostasVinculadas: c.propostasVinculadas,
                  propostaOrigemId: c.propostaOrigemId,
                  propostaVersaoAprovada: c.propostaVersaoAprovada,
                }),
            // Itens e totais acompanham as propostas só quando os vínculos mudam
            itens: mudouVinculo ? payload.itens : c.tipoParte === 'Cliente' ? c.itens : payload.itens,
            totaisPorMoeda: mudouVinculo ? payload.totaisPorMoeda : c.totaisPorMoeda,
            oportunidadeOrigemId: mudouVinculo ? payload.oportunidadeOrigemId : c.oportunidadeOrigemId,
            dataEncaminhamento: c.dataEncaminhamento,
            responsavelEncaminhamento: c.responsavelEncaminhamento,
            responsavelComercialOrigem: mudouVinculo ? payload.responsavelComercialOrigem : c.responsavelComercialOrigem,
            dataAprovacaoProposta: c.dataAprovacaoProposta,
            historico: [
              ...registrosDeVinculo,
              {
                id: uid('hc'),
                data: nowTimestamp(),
                usuario: currentUser.nome,
                acao: generatedNumeroOnFormalize
                  ? `Complementação jurídica salva e contrato numerado (${generatedNumeroOnFormalize})`
                  : payload.cadastroConcluido && !c.cadastroConcluido
                  ? 'Cadastro do contrato concluído pelo Jurídico'
                  : 'Dados contratuais complementados / atualizados',
                detalhe: `Situação: ${payload.situacao}`,
              },
              ...c.historico,
            ],
          };
          // D-91: ajustes do Jurídico no cronograma e nas parcelas, com autor e data; o negociado fica preservado
          if (payload.cronograma || payload.parcelasPagamento) {
            const agora = nowTimestamp();
            const cron = registrarAjustesDoCronograma(c.cronograma || [], updated.cronograma || [], currentUser.nome, agora);
            const parc = registrarAjustesDasParcelas(
              c.parcelasPagamento || [],
              updated.parcelasPagamento || [],
              currentUser.nome,
              agora
            );
            updated = {
              ...updated,
              cronograma: cron.cronograma,
              parcelasPagamento: parc.parcelasPagamento,
              historico: [
                ...(parc.detalhes.length > 0
                  ? [
                      {
                        id: uid('hc'),
                        data: agora,
                        usuario: currentUser.nome,
                        acao: 'Condições de pagamento formalizadas pelo Jurídico',
                        detalhe: parc.detalhes.join(' '),
                      },
                    ]
                  : []),
                ...(cron.alteracoes > 0
                  ? [
                      {
                        id: uid('hc'),
                        data: agora,
                        usuario: currentUser.nome,
                        acao: 'Cronograma de execução ajustado pelo Jurídico',
                        detalhe: `${cron.alteracoes} ${cron.alteracoes === 1 ? 'alteração' : 'alterações'}; o detalhe fica no histórico de cada etapa. A condição negociada na proposta continua registrada.`,
                      },
                    ]
                  : []),
                ...updated.historico,
              ],
            };
          }
          return updated;
        });

        // D-102: os reajustes saem do cronograma da vigência (sincronização automática), não do salvamento
        return {
          ...prev,
          contracts: nextContracts,
        };
      });
      notify({
        type: 'success',
        title: concluiCadastroAgora ? 'Cadastro concluído' : 'Contrato atualizado',
        description: concluiCadastroAgora
          ? `${updated?.numero || updated?.numeroSolicitacao || payload.titulo} · registro do contrato liberado.`
          : updated?.numero || updated?.numeroSolicitacao || payload.titulo,
      });
      return updated;
    }

    // Prevent duplicate first-cycle contract per approved proposal (RN07)
    // D-88: vale para cada proposta vinculada
    if (!payload.contratoOrigemContinuacaoId) {
      for (const v of propostasDoContrato(payload)) {
        const existing = state.contracts.find((c) => contratoTemProposta(c, v.propostaId));
        if (existing) {
          const numero = state.proposals.find((p) => p.id === v.propostaId)?.numero;
          notify({
            type: 'warning',
            title: 'Proposta já possui vínculo contratual',
            description: `${numero ? `${numero} · ` : ''}Registro existente: ${existing.numero || existing.numeroSolicitacao}.`,
          });
          return existing;
        }
      }
    }

    const prefix = payload.tipoParte === 'Cliente' ? 'CT-2026' : 'CF-2026';
    const initialNumero =
      payload.situacao === 'Solicitação pendente' || payload.situacao === 'Em análise'
        ? ''
        : generateUniqueSequenceCode(
            prefix,
            state.contracts.map((c) => c.numero),
            4
          );

    // D-88: o histórico de criação lista as propostas vinculadas
    const sufixoPropostas =
      propostasDoContrato(payload).length > 0
        ? `. Propostas vinculadas: ${propostasDoContrato(payload)
            .map((v) => `${state.proposals.find((p) => p.id === v.propostaId)?.numero || v.propostaId} (${v.versao})`)
            .join(', ')}.`
        : '';
    // D-91: parcelas ajustadas ou incluídas pelo Jurídico já no primeiro cadastro guardam autor e data
    const parcelasIniciais = registrarAjustesDasParcelas([], payload.parcelasPagamento || [], currentUser.nome, nowTimestamp());
    // D-91: etapas incluídas pelo Jurídico no primeiro cadastro também entram no histórico da etapa
    const cronogramaInicial = registrarAjustesDoCronograma([], payload.cronograma || [], currentUser.nome, nowTimestamp());
    const created: Contract = {
      ...payload,
      ...(payload.parcelasPagamento ? { parcelasPagamento: parcelasIniciais.parcelasPagamento } : {}),
      ...(payload.cronograma ? { cronograma: cronogramaInicial.cronograma } : {}),
      id: uid('ct'),
      numero: initialNumero,
      aditivos: [],
      historico: [
        ...(parcelasIniciais.detalhes.length > 0
          ? [
              {
                id: uid('hc'),
                data: nowTimestamp(),
                usuario: currentUser.nome,
                acao: 'Condições de pagamento formalizadas pelo Jurídico',
                detalhe: parcelasIniciais.detalhes.join(' '),
              },
            ]
          : []),
        {
          id: uid('hc'),
          data: nowTimestamp(),
          usuario: currentUser.nome,
          acao: payload.propostaOrigemId
            ? propostasDoContrato(payload).length > 1
              ? `Contrato originado de ${propostasDoContrato(payload).length} propostas comerciais aprovadas`
              : 'Contrato originado de proposta comercial aprovada'
            : payload.contratoOrigemContinuacaoId
            ? 'Novo contrato criado a partir de análise de Continuidade'
            : 'Contrato cadastrado diretamente no Jurídico',
          detalhe: `${initialNumero || 'Sem numeração'} — ${payload.titulo}${sufixoPropostas}`,
        },
      ],
    };

    setState((prev) => {
      if (
        payload.situacao !== 'Solicitação pendente' &&
        payload.situacao !== 'Em análise'
      ) {
        const uniqueNumero = generateUniqueSequenceCode(
          prefix,
          prev.contracts.map((c) => c.numero),
          4
        );
        created.numero = uniqueNumero;
        created.historico[0].detalhe = `${uniqueNumero} — ${payload.titulo}${sufixoPropostas}`;
      } else if (payload.contratoOrigemContinuacaoId && !created.numeroSolicitacao) {
        // Novo contrato decorrente de negociação: tramitação própria a partir de "Solicitação pendente"
        const uniqueReqCode = generateUniqueSequenceCode(
          'SOL-2026',
          prev.contracts.map((c) => c.numeroSolicitacao || ''),
          4
        );
        created.numeroSolicitacao = uniqueReqCode;
        created.historico[0].detalhe = `${uniqueReqCode} — ${payload.titulo}${sufixoPropostas}`;
      }

      const nextContracts = [created, ...prev.contracts];
      const codigoNovo = getContractDisplayCode(created);
      // Negociação que resulta em nova contratação: o contrato anterior passa a "Solicitar encerramento"
      const finalContracts = payload.contratoOrigemContinuacaoId
        ? nextContracts.map((c) =>
            c.id === payload.contratoOrigemContinuacaoId
              ? {
                  ...c,
                  situacao: 'Solicitar encerramento' as const,
                  decisaoContinuidade: 'Novo contrato' as const,
                  decisaoContinuidadeNota: `Novo contrato ${codigoNovo} em substituição.`,
                  historico: [
                    {
                      id: uid('hc'),
                      data: nowTimestamp(),
                      usuario: currentUser.nome,
                      acao: `Novo contrato vinculado (${codigoNovo})`,
                      detalhe: `Originado na análise de continuidade. Situação: ${c.situacao} → Solicitar encerramento.`,
                    },
                    ...c.historico,
                  ],
                }
              : c
          )
        : nextContracts;

      // D-102: os reajustes saem do cronograma da vigência (sincronização automática), não do cadastro
      return {
        ...prev,
        contracts: finalContracts,
      };
    });

    notify({
      type: 'success',
      title: 'Contrato criado',
      description: `${created.numero || created.numeroSolicitacao} — ${created.titulo}`,
    });
    return created;
  };

  const updateContractStatus = (contractId: string, situacao: ContractStatus, note?: string) => {
    if (!podeOperarContratos) {
      avisarAcessoRestrito();
      return;
    }
    const contratoAtual = state.contracts.find((c) => c.id === contractId);
    if (contratoAtual && assinaturaBloqueadaPorSignatarios(contratoAtual, situacao)) {
      avisarSignatariosPendentes();
      return;
    }
    let generatedCode: string | undefined;
    setState((prev) => {
      const nextContracts = prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        let resolvedNumero = c.numero;
        if (!resolvedNumero && CONTRACT_FORMALIZATION_STATUSES.includes(situacao)) {
          const prefix = c.tipoParte === 'Cliente' ? 'CT-2026' : 'CF-2026';
          generatedCode = generateUniqueSequenceCode(
            prefix,
            prev.contracts.map((item) => item.numero),
            4
          );
          resolvedNumero = generatedCode;
        }
        const assignedJur =
          situacao === 'Em análise' || CONTRACT_FORMALIZATION_STATUSES.includes(situacao)
            ? c.responsavelJuridico || currentUser.nome
            : c.responsavelJuridico;

        return {
          ...c,
          numero: resolvedNumero,
          responsavelJuridico: assignedJur,
          situacao,
          historico: [
            {
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: generatedCode
                ? `Situação alterada para ${situacao} · Número ${generatedCode} gerado`
                : `Situação formal alterada para ${situacao}`,
              detalhe: note,
            },
            ...c.historico,
          ],
        };
      });

      return {
        ...prev,
        contracts: nextContracts,
      };
    });
    notify({
      type: 'info',
      title: generatedCode
        ? `Situação: ${situacao} (${generatedCode})`
        : `Situação atualizada: ${situacao}`,
      description: note,
    });
  };

  const addContractAttachment = (
    contractId: string,
    file: Omit<AttachmentFile, 'id' | 'dataUpload' | 'usuario' | 'simuladoLocal'>
  ) => {
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const newFile: AttachmentFile = {
          ...file,
          id: uid('ca'),
          dataUpload: REFERENCE_TODAY,
          usuario: currentUser.nome,
          simuladoLocal: true,
        };
        return {
          ...c,
          arquivos: [newFile, ...c.arquivos],
          historico: [
            {
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Arquivo anexado (simulado): ${file.nome}`,
              detalhe: `${file.categoria} · ${file.versao}`,
            },
            ...c.historico,
          ],
        };
      }),
    }));
    notify({ type: 'success', title: 'Documento anexado ao contrato (simulado)', description: `${file.nome} (${file.versao})` });
  };

  const addObligation = (obr: Omit<ContractObligation, 'id'>) => {
    const created: ContractObligation = { ...obr, id: uid('obr') };
    setState((prev) => ({
      ...prev,
      obligations: [created, ...prev.obligations],
      contracts: prev.contracts.map((c) =>
        c.id === obr.contratoId
          ? {
              ...c,
              historico: [
                {
                  id: uid('hc'),
                  data: nowTimestamp(),
                  usuario: currentUser.nome,
                  acao: `Obrigação cadastrada (${obr.departamento})`,
                  detalhe: obr.descricao,
                },
                ...c.historico,
              ],
            }
          : c
      ),
    }));
    notify({ type: 'success', title: 'Obrigação registrada', description: obr.descricao });
  };

  const completeObligation: EstOSContextValue['completeObligation'] = (obligationId, payload) => {
    const target = state.obligations.find((o) => o.id === obligationId);
    if (!target) return;

    let generatedDoc: ControlledDocument | null = null;
    if (target.exigeDocumento && payload.docData) {
      generatedDoc = {
        id: uid('doc'),
        contratoId: target.contratoId,
        obrigacaoOrigemId: target.id,
        documento: payload.docData.documento,
        tipo: payload.docData.tipo,
        numero: payload.docData.numero,
        emissao: payload.docData.emissao,
        validadeMeses: payload.docData.validadeMeses,
        vencimento: payload.docData.vencimento,
        responsavel: target.responsavel,
        situacao: 'Ativo',
        arquivoNome: payload.docData.arquivoNome,
        necessitaBaixaNoEncerramento: payload.docData.necessitaBaixaNoEncerramento,
        observacao: `Gerado automaticamente ao concluir a obrigação "${target.descricao}".`,
        historico: [
          {
            id: uid('hd'),
            data: nowTimestamp(),
            usuario: currentUser.nome,
            acao: 'Documento Controlado gerado automaticamente',
            detalhe: `Vinculado à obrigação "${target.descricao}" (${payload.docData.numero}).`,
          },
        ],
      };
    }

    setState((prev) => ({
      ...prev,
      obligations: prev.obligations.map((o) =>
        o.id === obligationId
          ? {
              ...o,
              situacao: 'Concluída',
              dataConclusao: REFERENCE_TODAY,
              observacao: payload.observacao || o.observacao,
              documentoGeradoId: generatedDoc ? generatedDoc.id : o.documentoGeradoId,
            }
          : o
      ),
      controlledDocs: generatedDoc ? [generatedDoc, ...prev.controlledDocs] : prev.controlledDocs,
      contracts: prev.contracts.map((c) => {
        if (c.id !== target.contratoId) return c;
        return {
          ...c,
          historico: [
            {
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: generatedDoc
                ? `Obrigação concluída com geração de Documento Controlado (${generatedDoc.numero})`
                : 'Obrigação contratual concluída',
              detalhe: target.descricao,
            },
            ...c.historico,
          ],
        };
      }),
    }));

    notify({
      type: 'success',
      title: generatedDoc
        ? 'Obrigação concluída e Documento Controlado criado!'
        : 'Obrigação concluída',
      description: generatedDoc
        ? `${generatedDoc.documento} (${generatedDoc.numero}) disponível em Documentos Controlados.`
        : target.descricao,
    });
  };

  const updateControlledDocStatus: EstOSContextValue['updateControlledDocStatus'] = (docId, payload) => {
    // Situação real após a operação (pela data de vencimento), a mesma exibida nas telas
    const aplicar = (d: ControlledDocument): ControlledDocument => ({
      ...d,
      situacao: payload.situacao,
      numero: payload.numero ?? d.numero,
      emissao: payload.emissao ?? d.emissao,
      vencimento: payload.vencimento ?? d.vencimento,
      arquivoNome: payload.arquivoNome ?? d.arquivoNome,
      observacao: payload.observacao ?? d.observacao,
    });
    const atual = state.controlledDocs.find((d) => d.id === docId);
    const situacaoReal = atual ? situacaoDoDocumento(aplicar(atual)) : payload.situacao;
    setState((prev) => ({
      ...prev,
      controlledDocs: prev.controlledDocs.map((d) => {
        if (d.id !== docId) return d;
        return {
          ...aplicar(d),
          historico: [
            {
              id: uid('hd'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: payload.acaoLabel,
              // Dados anteriores preservados no histórico (renovação sobrescreve o registro)
              detalhe: `Situação: ${situacaoDoDocumento(aplicar(d))}${payload.vencimento ? ` · Vencimento: ${formatDateBR(payload.vencimento)}` : ''}${payload.numero || payload.vencimento ? ` · Anterior: Nº ${d.numero}, emissão ${formatDateBR(d.emissao)}, vencimento ${formatDateBR(d.vencimento)}` : ''}`,
            },
            ...d.historico,
          ],
        };
      }),
    }));
    notify({ type: 'success', title: payload.acaoLabel, description: `Situação atualizada para ${situacaoReal}.` });
  };

  const substituteControlledDoc: EstOSContextValue['substituteControlledDoc'] = (docId, payload) => {
    const anterior = state.controlledDocs.find((d) => d.id === docId);
    if (!anterior) return;
    const novoId = uid('doc');
    const novo: ControlledDocument = {
      id: novoId,
      contratoId: anterior.contratoId,
      obrigacaoOrigemId: anterior.obrigacaoOrigemId,
      documento: anterior.documento,
      tipo: anterior.tipo,
      numero: payload.numero,
      emissao: payload.emissao,
      validadeMeses: anterior.validadeMeses,
      vencimento: payload.vencimento,
      responsavel: anterior.responsavel,
      situacao: 'Ativo',
      arquivoNome: payload.arquivoNome,
      necessitaBaixaNoEncerramento: anterior.necessitaBaixaNoEncerramento,
      observacao: payload.observacao,
      substituiDocumentoId: anterior.id,
      historico: [
        {
          id: uid('hd'),
          data: nowTimestamp(),
          usuario: currentUser.nome,
          acao: 'Documento cadastrado em substituição',
          detalhe: `Substitui o Nº ${anterior.numero} (vencimento ${formatDateBR(anterior.vencimento)}).`,
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      controlledDocs: [
        novo,
        ...prev.controlledDocs.map((d) =>
          d.id === docId
            ? {
                ...d,
                situacao: 'Substituído' as const,
                substituidoPorDocumentoId: novoId,
                historico: [
                  {
                    id: uid('hd'),
                    data: nowTimestamp(),
                    usuario: currentUser.nome,
                    acao: 'Documento substituído',
                    detalhe: `Substituído pelo Nº ${payload.numero} (vencimento ${formatDateBR(payload.vencimento)}).`,
                  },
                  ...d.historico,
                ],
              }
            : d
        ),
      ],
    }));
    notify({
      type: 'success',
      title: 'Documento substituído',
      description: `${anterior.numero} → ${payload.numero}. O registro anterior foi mantido no histórico.`,
    });
  };

  const updateAdjustment: EstOSContextValue['updateAdjustment'] = (adjustmentId, payload) => {
    const adj = state.adjustments.find((a) => a.id === adjustmentId);
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) =>
        a.id === adjustmentId
          ? {
              ...a,
              ...payload,
            }
          : a
      ),
      contracts:
        payload.situacao === 'Aprovado' && payload.valorNovo && adj
          ? prev.contracts.map((c) =>
              c.id === adj.contratoId
                ? {
                    ...c,
                    valorTotal: payload.valorNovo!,
                    historico: [
                      {
                        id: uid('hc'),
                        data: nowTimestamp(),
                        usuario: currentUser.nome,
                        acao: `Reajuste (${adj.indice}) formalizado`,
                        detalhe: `Novo valor contratual: R$ ${payload.valorNovo!.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
                      },
                      ...c.historico,
                    ],
                  }
                : c
            )
          : prev.contracts,
    }));
    notify({ type: 'success', title: 'Reajuste atualizado', description: `Situação: ${payload.situacao}` });
  };

  // Início da análise de continuidade: o contrato original segue na Gestão de Contratos
  const startContinuityAnalysis = (contractId: string) => {
    const timestamp = nowTimestamp();
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              situacao: 'Análise de continuidade',
              decisaoContinuidade: 'Em análise',
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: 'Análise de continuidade iniciada',
                  detalhe: `Situação anterior: ${c.situacao}.`,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({ type: 'info', title: 'Análise de continuidade iniciada' });
  };

  // Termo aditivo: abre uma tramitação própria vinculada ao contrato, sem criar novo contrato
  const createAddendum: EstOSContextValue['createAddendum'] = (contractId, addendum) => {
    const timestamp = nowTimestamp();
    const newAddendum: ContractAddendum = {
      ...addendum,
      id: uid('add'),
      contratoOrigemId: contractId,
      dataRegistro: REFERENCE_TODAY,
      responsavel: currentUser.nome,
      // D-106: todo termo aditivo começa em "Termo aditivo pendente" e é assumido em Contratos Pendentes
      situacaoFormalizacao: 'Termo aditivo pendente',
      historico: [
        {
          id: uid('ha'),
          data: timestamp,
          usuario: currentUser.nome,
          acao: 'Termo aditivo registrado (Termo aditivo pendente) · aguardando assunção em Contratos Pendentes',
          detalhe: addendum.tipoDocumento
            ? `Documento da negociação: ${addendum.tipoDocumento}${
                addendum.documentoNegociacao ? ` (${addendum.documentoNegociacao})` : ''
              }`
            : 'Documento da negociação sem tipo definido.',
        },
      ],
    };

    let novaSituacao: ContractStatus | undefined;
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        novaSituacao = situacaoDoAditivoEmNegociacao(c, addendum.tipoDocumento);
        return {
          ...c,
          situacao: novaSituacao,
          decisaoContinuidade: 'Termo aditivo',
          decisaoContinuidadeNota: `${newAddendum.identificacao} — ${newAddendum.finalidade}`,
          aditivos: [newAddendum, ...c.aditivos],
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: `Negociação de termo aditivo iniciada: ${newAddendum.identificacao}`,
              detalhe: `Finalidade: ${newAddendum.finalidade}${
                newAddendum.tipoDocumento ? ` · Documento: ${newAddendum.tipoDocumento}` : ''
              } · Situação do contrato: ${novaSituacao}`,
            },
            ...c.historico,
          ],
        };
      }),
    }));

    notify({
      type: 'success',
      title: 'Tramitação do termo aditivo iniciada',
      description: `${newAddendum.identificacao} (${newAddendum.finalidade}) · Termo aditivo pendente, em Contratos Pendentes (assumir para iniciar a análise)`,
    });
  };

  // Avança a tramitação do aditivo; na assinatura, atualiza o contrato original
  // D-106: regras de movimentação do termo aditivo pela aba Continuidade e aditivos. Só a etapa seguinte; assumir
  // antes da análise (quando passa por Pendentes); pendências abertas só com justificativa; documento elaborado
  // antes da análise do cliente; a assinatura é confirmada na Gestão de Contratos (confirmarAssinaturaDoAditivo).
  const advanceAddendum: EstOSContextValue['advanceAddendum'] = (contractId, addendumId, proxima, nota) => {
    const contratoAlvo = state.contracts.find((c) => c.id === contractId);
    const alvo = contratoAlvo?.aditivos.find((a) => a.id === addendumId);
    if (!contratoAlvo || !alvo) return;
    // D-101: o termo aditivo do reajuste só tramita depois da decisão de encaminhamento
    if (alvo.reajusteId && alvo.encaminhamento === 'Aguardando decisão') return;
    const aviso = (description: string) => notify({ type: 'warning', title: 'Etapa não alterada', description });
    if (proxima === 'Assinado') {
      aviso('A assinatura é confirmada na Gestão de Contratos, com o documento assinado anexado.');
      return;
    }
    if (proxima !== proximaEtapaDoAditivo(alvo)) return;
    if (aditivoAguardaAssuncao(alvo)) {
      aviso('Assuma o termo aditivo em Contratos Pendentes antes de iniciar a análise.');
      return;
    }
    let justificativa: JustificativaDoAditivo | undefined;
    if (alvo.situacaoFormalizacao === 'Em análise') {
      const abertas = pendenciasAbertasDoAditivo(alvo).length;
      if (abertas > 0) {
        if (!nota?.trim()) {
          aviso(
            'Existem pendências em aberto vinculadas a este termo aditivo. Resolva as pendências antes de avançar ou registre uma justificativa para continuar a tramitação.'
          );
          return;
        }
        justificativa = {
          id: uid('ja'),
          tipo: 'Avanço com pendências abertas',
          texto: nota.trim(),
          usuario: currentUser.nome,
          data: nowTimestamp(),
          pendenciasAbertas: abertas,
        };
      }
    }
    if (alvo.situacaoFormalizacao === 'Em elaboração' && documentosDoAditivo(contratoAlvo, alvo.id, 'Elaborado').length === 0) {
      aviso('Anexe o documento elaborado do termo aditivo antes de avançar para Em análise do cliente.');
      return;
    }
    avancarAditivo(
      contractId,
      addendumId,
      proxima,
      justificativa
        ? `Avanço autorizado com ${justificativa.pendenciasAbertas} pendência(s) aberta(s) · Justificativa: ${justificativa.texto}`
        : nota,
      { justificativa }
    );
  };

  // Avança a tramitação do aditivo; na assinatura (da continuidade), atualiza o contrato original
  const avancarAditivo = (
    contractId: string,
    addendumId: string,
    proxima: AddendumStatus,
    nota?: string,
    opcoes?: { justificativa?: JustificativaDoAditivo; dataAssinatura?: string }
  ) => {
    const timestamp = nowTimestamp();
    let resumo: string | undefined;
    setState((prev) => ({
      ...prev,
      // O processo de reajuste guarda as movimentações do seu termo aditivo
      adjustments:
        proxima === 'Assinado'
          ? prev.adjustments
          : prev.adjustments.map((a) =>
              a.aditivoId === addendumId
                ? {
                    ...a,
                    historico: [
                      {
                        id: uid('hr'),
                        data: timestamp,
                        usuario: currentUser.nome,
                        acao: `Termo aditivo: ${proxima}`,
                        detalhe: nota,
                      },
                      ...(a.historico || []),
                    ],
                  }
                : a
            ),
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const aditivo = c.aditivos.find((a) => a.id === addendumId);
        if (!aditivo || aditivo.situacaoFormalizacao === 'Assinado') return c;
        // O aditivo do reajuste é assinado por registrarAssinaturaDoReajuste (datas de assinatura e aplicação)
        if (aditivo.reajusteId && proxima === 'Assinado') return c;

        const registroDoAditivo = {
          id: uid('ha'),
          data: timestamp,
          usuario: currentUser.nome,
          acao: `Tramitação: ${aditivo.situacaoFormalizacao} → ${proxima}`,
          detalhe: nota,
        };

        if (proxima !== 'Assinado') {
          const aditivos = c.aditivos.map((a) =>
            a.id === addendumId
              ? {
                  ...a,
                  situacaoFormalizacao: proxima,
                  historico: [registroDoAditivo, ...(a.historico || [])],
                  justificativas: opcoes?.justificativa
                    ? [opcoes.justificativa, ...(a.justificativas || [])]
                    : a.justificativas,
                }
              : a
          );
          // A situação do contrato acompanha os aditivos em tramitação (reajuste: "Aditivo em negociação" até a assinatura)
          const situacao = SITUACOES_COM_ADITIVO.includes(c.situacao) ? situacaoPelosAditivos(c, aditivos) : c.situacao;
          return {
            ...c,
            situacao,
            aditivos,
            historico: [
              {
                id: uid('hc'),
                data: timestamp,
                usuario: currentUser.nome,
                acao: `${aditivo.identificacao}: ${proxima}`,
                detalhe: [nota, situacao !== c.situacao ? `Situação do contrato: ${c.situacao} → ${situacao}` : '']
                  .filter(Boolean)
                  .join(' · ') || undefined,
              },
              ...c.historico,
            ],
          };
        }

        // Assinatura: aplica somente as alterações formais previstas no documento
        const alteracoes: string[] = [];
        const prorroga =
          aditivo.finalidade === 'Renovação de prazo' &&
          Boolean(aditivo.novaDataTermino) &&
          aditivo.novaDataTermino !== c.dataTermino;
        if (prorroga) {
          alteracoes.push(
            `Término: ${c.dataTermino ? formatDateBR(c.dataTermino) : '—'} → ${formatDateBR(aditivo.novaDataTermino!)}`
          );
        }
        const revalora = Boolean(aditivo.novoValor) && aditivo.novoValor !== c.valorTotal;
        if (revalora) {
          alteracoes.push(`Valor: ${formatCurrency(c.valorTotal)} → ${formatCurrency(aditivo.novoValor!)}`);
        }
        resumo = alteracoes.length > 0 ? alteracoes.join(' · ') : 'Sem alteração de vigência ou valor prevista no documento.';

        // Volta a Vigente quando não resta aditivo em tramitação (mesma regra de antes, agora com os do reajuste)
        const situacaoFinal: ContractStatus = SITUACOES_COM_ADITIVO.includes(c.situacao)
          ? situacaoPelosAditivos(
              c,
              c.aditivos.filter((a) => a.id !== addendumId)
            )
          : c.situacao;

        return {
          ...c,
          situacao: situacaoFinal,
          dataTermino: prorroga ? aditivo.novaDataTermino! : c.dataTermino,
          valorTotal: revalora ? aditivo.novoValor! : c.valorTotal,
          aditivos: c.aditivos.map((a) =>
            a.id === addendumId
              ? {
                  ...a,
                  situacaoFormalizacao: 'Assinado',
                  dataAssinatura: opcoes?.dataAssinatura || timestamp,
                  confirmadoPor: currentUser.nome,
                  alteracoesAplicadas: resumo,
                  historico: [registroDoAditivo, ...(a.historico || [])],
                }
              : a
          ),
          // D-106: o documento assinado já foi anexado pela Gestão de Contratos (aba Arquivos); nada é copiado aqui
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: `Termo aditivo assinado: ${aditivo.identificacao} · contrato atualizado`,
              detalhe: `${resumo}${situacaoFinal !== c.situacao ? ` · Situação: ${c.situacao} → ${situacaoFinal}` : ''}`,
            },
            ...c.historico,
          ],
        };
      }),
    }));
    notify({
      type: proxima === 'Assinado' ? 'success' : 'info',
      title: proxima === 'Assinado' ? 'Termo aditivo assinado' : `Aditivo em ${proxima}`,
      description: proxima === 'Assinado' ? resumo : nota,
    });
  };

  // ---------- Reajuste (pedido de 18/12/2026) ----------
  // O processo pertence ao contrato original: nenhum contrato novo é criado em nenhuma etapa.

  // D-102: "Iniciar reajuste" na aba Reajustes ou no Controle: o mesmo registro previsto passa a "Reajuste em
  // negociação" (etapa Pendente), com o modelo escolhido, a data de início e o responsável. Nada é duplicado.
  const iniciarReajuste: EstOSContextValue['iniciarReajuste'] = (contractId, adjustmentId, modelo) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato) return;
    const motivo = motivoParaNaoIniciar(contrato, state.adjustments);
    const base = adjustmentId ? state.adjustments.find((a) => a.id === adjustmentId) : undefined;
    if (motivo || (adjustmentId && (!base || !reajusteNaoIniciado(base)))) {
      notify({ type: 'warning', title: 'Reajuste não iniciado', description: motivo || 'Este reajuste já foi iniciado.' });
      return;
    }
    const timestamp = nowTimestamp();
    const doContrato = state.adjustments.filter((a) => a.contratoId === contractId);
    const identificacao = base?.identificacao || identificacaoSequencial(doContrato.length + 1);
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `Reajuste iniciado (${modelo}) · Reajuste em negociação · etapa Pendente`,
      detalhe: base ? `Data prevista ${formatDateBR(base.proximoReajuste)}` : 'Reajuste fora do cronograma da vigência',
    };
    const processo: ContractAdjustment = {
      ...(base || {
        id: uid('adj'),
        contratoId: contractId,
        indice: contrato.indiceReajuste,
        modalidade: 'Reajuste por índice',
        dataBase: contrato.dataBaseReajuste,
        proximoReajuste: '',
        periodicidade: contrato.periodicidadeReajuste,
        valorAnterior: contrato.valorTotal,
      }),
      identificacao,
      situacao: 'Reajuste em negociação',
      etapa: 'Pendente',
      modelo,
      dataInicioNegociacao: REFERENCE_TODAY,
      responsavel: currentUser.nome,
      historico: [registro, ...(base?.historico || [])],
    } as ContractAdjustment;
    setState((prev) => ({
      ...prev,
      adjustments: base ? prev.adjustments.map((a) => (a.id === base.id ? processo : a)) : [processo, ...prev.adjustments],
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              historico: [
                { id: uid('hc'), data: timestamp, usuario: currentUser.nome, acao: `${identificacao}: ${registro.acao.charAt(0).toLowerCase()}${registro.acao.slice(1)}`, detalhe: registro.detalhe },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({ type: 'success', title: 'Reajuste iniciado', description: `${identificacao} · ${modelo} · Reajuste em negociação` });
  };

  // D-103: reajuste cadastrado à mão. Fica a iniciar (Programado, Próximo ou Vencido pela data prevista), entra na
  // sequência do contrato pela data e segue o mesmo fluxo dos gerados pelo cronograma.
  const cadastrarReajusteManual: EstOSContextValue['cadastrarReajusteManual'] = (contractId, dados) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato) return 'Contrato não encontrado.';
    const erro = motivoParaNaoCadastrar(contrato) || validarReajusteManual(contrato, state.adjustments, dados);
    if (erro) return erro;
    const timestamp = nowTimestamp();
    const identificacao = identificacaoPrevistaDoManual(state.adjustments, contractId, dados.proximoReajuste);
    const observacao = dados.observacao?.trim() || undefined;
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: 'Reajuste cadastrado manualmente',
      detalhe: [
        `Data prevista ${formatDateBR(dados.proximoReajuste)}`,
        `data-base ${formatDateBR(dados.dataBase)}`,
        dados.periodicidade,
        `índice ${dados.indice}`,
        `responsável ${dados.responsavel}`,
        observacao,
      ]
        .filter(Boolean)
        .join(' · '),
    };
    const novo: ContractAdjustment = {
      id: uid('adj'),
      contratoId: contractId,
      modalidade: 'Reajuste por índice',
      indice: dados.indice,
      dataBase: dados.dataBase,
      periodicidade: dados.periodicidade,
      proximoReajuste: dados.proximoReajuste,
      valorAnterior: contrato.valorTotal,
      situacao: 'Programado',
      responsavel: dados.responsavel,
      observacao,
      origem: 'Manual',
      identificacao,
      historico: [registro],
    };
    setState((prev) => ({
      ...prev,
      adjustments: [novo, ...prev.adjustments],
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              historico: [
                { id: uid('hc'), data: timestamp, usuario: currentUser.nome, acao: `${identificacao}: reajuste cadastrado manualmente`, detalhe: registro.detalhe },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({ type: 'success', title: 'Reajuste cadastrado', description: `${identificacao} · data prevista ${formatDateBR(dados.proximoReajuste)}` });
    return '';
  };

  // D-104: a recusa encerra só a versão atual da proposta. A nova versão fica no mesmo reajuste (mesma identificação
  // e data prevista), começa em "Reajuste em negociação", etapa Pendente, com o modelo escolhido, e passa pelo mesmo
  // ciclo. A versão recusada é copiada para versoesAnteriores sem alteração (valores, documento, decisão e histórico).
  const gerarNovaVersaoDoReajuste: EstOSContextValue['gerarNovaVersaoDoReajuste'] = (adjustmentId, modelo) => {
    const processo = state.adjustments.find((a) => a.id === adjustmentId);
    const contrato = processo ? state.contracts.find((c) => c.id === processo.contratoId) : undefined;
    if (!processo || !contrato) return;
    const motivo = !podeGerarNovaVersao(processo)
      ? 'A nova versão é gerada quando a versão atual da proposta está Recusada.'
      : motivoParaNaoIniciar(contrato, state.adjustments);
    if (motivo) {
      notify({ type: 'warning', title: 'Nova versão não gerada', description: motivo });
      return;
    }
    const timestamp = nowTimestamp();
    const anterior = numeroDaVersao(processo);
    const versao = anterior + 1;
    const identificacao = processo.identificacao || 'Reajuste';
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `Versão ${versao} da proposta gerada (${modelo}) · Reajuste em negociação · etapa Pendente`,
      detalhe: `Versão ${anterior} recusada${processo.dataDecisaoCliente ? ` em ${formatDateBR(processo.dataDecisaoCliente)}` : ''} e preservada`,
    };
    const semDadosDaVersao = { ...processo } as Record<string, unknown>;
    CAMPOS_DA_VERSAO.forEach((campo) => delete semDadosDaVersao[campo]);
    const novaVersao: ContractAdjustment = {
      ...(semDadosDaVersao as unknown as ContractAdjustment),
      indice: processo.indice,
      valorAnterior: contrato.valorTotal,
      situacao: 'Reajuste em negociação',
      etapa: 'Pendente',
      modelo,
      dataInicioNegociacao: REFERENCE_TODAY,
      responsavel: currentUser.nome,
      historico: [registro],
      versao,
      versoesAnteriores: [...(processo.versoesAnteriores || []), fotoDaVersao(processo)],
    };
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) => (a.id === processo.id ? novaVersao : a)),
      contracts: prev.contracts.map((c) =>
        c.id !== contrato.id
          ? c
          : {
              ...c,
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `${identificacao}: versão ${versao} da proposta gerada (${modelo}) · reajuste em negociação · etapa Pendente`,
                  detalhe: registro.detalhe,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({ type: 'success', title: 'Nova versão gerada', description: `${identificacao} · versão ${versao} · ${modelo} · Reajuste em negociação` });
  };

  // D-102/D-103: Pendente → Em análise → Em elaboração → Em análise do cliente → Pendente de aprovação, um passo por vez.
  // Em elaboração só avança com o documento gerado; em Pendente de aprovação o cliente aprova ou recusa.
  const avancarEtapaDoReajuste: EstOSContextValue['avancarEtapaDoReajuste'] = (adjustmentId) => {
    const processo = state.adjustments.find((a) => a.id === adjustmentId);
    if (!processo || processo.situacao !== 'Reajuste em negociação' || !processo.etapa) return;
    const idx = ETAPAS_DO_REAJUSTE.indexOf(processo.etapa);
    const proxima = ETAPAS_DO_REAJUSTE[idx + 1];
    if (!proxima) return;
    if (processo.etapa === 'Em elaboração' && !processo.documentoGerado) {
      notify({ type: 'warning', title: 'Etapa não avançada', description: 'Gere o documento do reajuste antes de enviá-lo ao cliente.' });
      return;
    }
    const timestamp = nowTimestamp();
    const nome = nomeDaVersao(processo);
    const acao = `Etapa: ${processo.etapa} → ${proxima}`;
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) =>
        a.id === adjustmentId
          ? { ...a, etapa: proxima, historico: [{ id: uid('hr'), data: timestamp, usuario: currentUser.nome, acao }, ...(a.historico || [])] }
          : a
      ),
      contracts: prev.contracts.map((c) =>
        c.id !== processo.contratoId
          ? c
          : { ...c, historico: [{ id: uid('hc'), data: timestamp, usuario: currentUser.nome, acao: `${nome}: ${acao.toLowerCase()}` }, ...c.historico] }
      ),
    }));
    notify({ type: 'success', title: 'Etapa avançada', description: `${nome} · ${proxima}` });
  };

  const gerarDocumentoDoReajuste: EstOSContextValue['gerarDocumentoDoReajuste'] = (contractId, dados) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato) return;
    const base = state.adjustments.find((a) => a.id === dados.adjustmentId);
    // D-102: o documento é gerado no reajuste em negociação, na etapa "Em elaboração"
    if (!base || base.situacao !== 'Reajuste em negociação' || base.etapa !== 'Em elaboração') {
      notify({ type: 'warning', title: 'Documento não gerado', description: 'O documento é gerado na etapa "Em elaboração" do reajuste.' });
      return;
    }
    const identificacao = base.identificacao || identificacaoSequencial(1);
    const documento = nomeDoDocumentoDoReajuste(contrato, identificacao, dados.modelo, numeroDaVersao(base));
    const timestamp = nowTimestamp();
    const { valorTotal: valorNovo } = aplicarReajusteNoContrato(contrato, dados.linhas);
    const artigo = dados.modelo === 'Ofício' ? 'Ofício de reajuste gerado' : 'Proposta de reajuste gerada';
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `${artigo} · etapa Em elaboração`,
      detalhe: `${documento} · Índice: ${dados.indice || 'não informado'} · Percentual: ${dados.percentual.toLocaleString('pt-BR')}% · Aplicação prevista: ${formatDateBR(dados.dataPrevistaAplicacao)}`,
    };
    const processo: ContractAdjustment = {
      ...base,
      // Reajuste iniciado fora do cronograma: a data prevista passa a ser a da aplicação informada
      proximoReajuste: base.proximoReajuste || dados.dataPrevistaAplicacao,
      indice: dados.indice,
      valorAnterior: contrato.valorTotal,
      valorNovo,
      percentualAplicado: dados.percentual,
      identificacao,
      modelo: dados.modelo,
      documentoGerado: documento,
      dataElaboracao: REFERENCE_TODAY,
      linhas: dados.linhas,
      dataPrevistaAplicacao: dados.dataPrevistaAplicacao,
      condicoesComerciais: dados.condicoesComerciais?.trim() || undefined,
      justificativa: dados.justificativa?.trim() || undefined,
      aprovacaoCliente: 'Aguardando',
      historico: [registro, ...(base.historico || [])],
    } as ContractAdjustment;
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) => (a.id === base.id ? processo : a)),
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `${nomeDaVersao(base)}: ${artigo.toLowerCase()} (${dados.modelo})`,
                  detalhe: registro.detalhe,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({ type: 'success', title: artigo, description: `${nomeDaVersao(base)} · ${documento}` });
  };

  const registrarDecisaoDoReajuste: EstOSContextValue['registrarDecisaoDoReajuste'] = (adjustmentId, decisao, nota) => {
    const processo = state.adjustments.find((a) => a.id === adjustmentId);
    const contrato = processo ? state.contracts.find((c) => c.id === processo.contratoId) : undefined;
    // D-102: o aceite formal do cliente é registrado na etapa "Pendente de aprovação"
    if (!processo || !contrato || processo.situacao !== 'Reajuste em negociação' || processo.etapa !== 'Pendente de aprovação')
      return;
    const timestamp = nowTimestamp();
    const nome = nomeDaVersao(processo);

    if (decisao === 'Recusado') {
      // A recusa preserva o documento e não altera o contrato nem gera termo aditivo
      const registro: HistoryLog = {
        id: uid('hr'),
        data: timestamp,
        usuario: currentUser.nome,
        acao: 'Recusado pelo cliente',
        detalhe: nota?.trim() || 'Documento e valores propostos preservados; contrato sem alteração.',
      };
      setState((prev) => ({
        ...prev,
        adjustments: prev.adjustments.map((a) =>
          a.id === adjustmentId
            ? {
                ...a,
                situacao: 'Recusado',
                aprovacaoCliente: 'Recusado',
                dataDecisaoCliente: REFERENCE_TODAY,
                historico: [registro, ...(a.historico || [])],
              }
            : a
        ),
        contracts: prev.contracts.map((c) =>
          c.id !== contrato.id
            ? c
            : {
                ...c,
                historico: [
                  { id: uid('hc'), data: timestamp, usuario: currentUser.nome, acao: `${nome}: recusado pelo cliente`, detalhe: registro.detalhe },
                  ...c.historico,
                ],
              }
        ),
      }));
      notify({ type: 'info', title: 'Recusa registrada', description: `${nome} · o contrato não foi alterado.` });
      return;
    }

    if (!podeIniciarReajuste(contrato)) {
      notify({
        type: 'warning',
        title: 'Aprovação não registrada',
        description: `A formalização do reajuste começa com o contrato Vigente (situação atual: ${contrato.situacao}).`,
      });
      return;
    }
    const identificacaoAditivo = identificacaoDoProximoAditivo(contrato);
    const seq = String(contrato.aditivos.length + 1).padStart(2, '0');
    const codigo = getContractDisplayCode(contrato);
    const aditivo: ContractAddendum = {
      id: uid('add'),
      contratoOrigemId: contrato.id,
      identificacao: identificacaoAditivo,
      finalidade: 'Reajuste / Reequilíbrio',
      objeto: `Reajuste contratual (${nome}) · ${processo.indice || 'índice não informado'} ${
        processo.percentualAplicado !== undefined ? `${processo.percentualAplicado.toLocaleString('pt-BR')}%` : ''
      } · aplicação prevista a partir de ${formatDateBR(processo.dataPrevistaAplicacao)}`.replace(/\s+·/g, ' ·'),
      novoValor: processo.valorNovo,
      documentoVinculado: `${codigo}_TA_${seq}_Reajuste.pdf`,
      situacaoFormalizacao: 'Termo aditivo pendente',
      encaminhamento: 'Aguardando decisão',
      tipoDocumento: processo.modelo,
      documentoNegociacao: processo.documentoGerado,
      dataRegistro: REFERENCE_TODAY,
      responsavel: currentUser.nome,
      reajusteId: processo.id,
      versaoDaProposta: numeroDaVersao(processo),
      historico: [
        {
          id: uid('ha'),
          data: timestamp,
          usuario: currentUser.nome,
          acao: 'Termo aditivo gerado pela aprovação do reajuste (Termo aditivo pendente) · aguardando decisão de encaminhamento',
          detalhe: `${nome} · ${processo.modelo} aprovada (versão ${numeroDaVersao(processo)}): ${processo.documentoGerado}`,
        },
      ],
    };
    const aditivos = [aditivo, ...contrato.aditivos];
    const situacao = situacaoPelosAditivos(contrato, aditivos);
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `Aprovado pelo cliente · ${identificacaoAditivo} aguardando decisão de encaminhamento`,
      detalhe: nota?.trim() || undefined,
    };
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) =>
        a.id === adjustmentId
          ? {
              ...a,
              situacao: 'Aprovado',
              aprovacaoCliente: 'Aprovado',
              dataDecisaoCliente: REFERENCE_TODAY,
              aditivoId: aditivo.id,
              historico: [registro, ...(a.historico || [])],
            }
          : a
      ),
      contracts: prev.contracts.map((c) =>
        c.id !== contrato.id
          ? c
          : {
              ...c,
              situacao,
              aditivos,
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `${nome}: aprovado pelo cliente · ${identificacaoAditivo} gerado`,
                  detalhe: [nota?.trim(), `Situação do contrato: ${c.situacao} → ${situacao}`].filter(Boolean).join(' · '),
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({
      type: 'success',
      title: 'Aprovação registrada',
      description: `${identificacaoAditivo} aguardando a decisão de encaminhamento · contrato em ${situacao}.`,
    });
  };

  // D-101: a Gestão de Contratos decide se o termo aditivo do reajuste vai para Contratos Pendentes (definitivo).
  // A situação do contrato não muda: "Aditivo em negociação" desde a aprovação, encaminhado ou não.
  const decidirEncaminhamentoDoAditivo: EstOSContextValue['decidirEncaminhamentoDoAditivo'] = (
    contractId,
    addendumId,
    decisao,
    nota
  ) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    const aditivo = contrato?.aditivos.find((a) => a.id === addendumId);
    if (!contrato || !aditivo?.reajusteId || aditivo.encaminhamento !== 'Aguardando decisão') return;
    const timestamp = nowTimestamp();
    const acao =
      decisao === 'Encaminhado' ? 'Encaminhado para Contratos Pendentes' : 'Não encaminhado para Contratos Pendentes';
    const detalhe = [
      nota?.trim(),
      decisao === 'Encaminhado'
        ? 'Em Contratos Pendentes, aguardando ser assumido para iniciar a análise; as etapas avançam na aba Continuidade e aditivos.'
        : 'Sem pendência jurídica e sem assunção; as etapas avançam na aba Continuidade e aditivos.',
    ]
      .filter(Boolean)
      .join(' · ');
    const registro = (prefixo: string): HistoryLog => ({
      id: uid(prefixo),
      data: timestamp,
      usuario: currentUser.nome,
      acao: prefixo === 'ha' ? acao : `${aditivo.identificacao}: ${acao}`,
      detalhe,
    });
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) =>
        a.id === aditivo.reajusteId ? { ...a, historico: [registro('hr'), ...(a.historico || [])] } : a
      ),
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              aditivos: c.aditivos.map((a) =>
                a.id === addendumId
                  ? {
                      ...a,
                      encaminhamento: decisao,
                      dataEncaminhamento: REFERENCE_TODAY,
                      historico: [registro('ha'), ...(a.historico || [])],
                    }
                  : a
              ),
              historico: [registro('hc'), ...c.historico],
            }
      ),
    }));
    notify({
      type: decisao === 'Encaminhado' ? 'success' : 'info',
      title: acao,
      description:
        decisao === 'Encaminhado'
          ? `${aditivo.identificacao} disponível em Contratos Pendentes, vinculado a ${getContractDisplayCode(contrato)}; etapas na aba Continuidade e aditivos.`
          : `${aditivo.identificacao} segue no registro do contrato, sem pendência jurídica; etapas na aba Continuidade e aditivos.`,
    });
  };

  const registrarAssinaturaDoReajuste: EstOSContextValue['registrarAssinaturaDoReajuste'] = (
    adjustmentId,
    dataAssinatura,
    dataAplicacao
  ) => {
    const processo = state.adjustments.find((a) => a.id === adjustmentId);
    const contrato = processo ? state.contracts.find((c) => c.id === processo.contratoId) : undefined;
    const aditivo = contrato?.aditivos.find((a) => a.id === processo?.aditivoId);
    if (!processo || !contrato || !aditivo || aditivo.situacaoFormalizacao !== 'Pendente de assinatura') return;
    // D-106: a confirmação só acontece com o documento assinado anexado (nada fica parcialmente concluído)
    if (documentosDoAditivo(contrato, aditivo.id, 'Assinado').length === 0) return;
    const timestamp = nowTimestamp();
    const nome = nomeDaVersao(processo);
    const { itens, valorTotal, totaisPorMoeda, anteriores, resumo } = aplicarReajusteNoContrato(
      contrato,
      processo.linhas || []
    );
    const alteracoes = [
      ...resumo,
      `Assinado em ${formatDateBR(dataAssinatura)}`,
      `Novos valores a partir de ${formatDateBR(dataAplicacao)}`,
    ].join(' · ');
    const aditivos = contrato.aditivos.map((a) =>
      a.id === aditivo.id
        ? {
            ...a,
            situacaoFormalizacao: 'Assinado' as const,
            dataAssinatura,
            confirmadoPor: currentUser.nome,
            alteracoesAplicadas: alteracoes,
            historico: [
              {
                id: uid('ha'),
                data: timestamp,
                usuario: currentUser.nome,
                acao: 'Tramitação: Pendente de assinatura → Assinado',
                detalhe: alteracoes,
              },
              ...(a.historico || []),
            ],
          }
        : a
    );
    const situacao = SITUACOES_COM_ADITIVO.includes(contrato.situacao)
      ? situacaoPelosAditivos(contrato, aditivos)
      : contrato.situacao;
    // D-102: os reajustes seguintes já estão no cronograma da vigência; nenhum é criado aqui. O reajuste
    // continua Aprovado (fim do ciclo); a assinatura só aplica os novos valores e guarda os anteriores.
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `${aditivo.identificacao} assinado · novos valores aplicados`,
      detalhe: alteracoes,
    };
    setState((prev) => ({
      ...prev,
      adjustments: prev.adjustments.map((a) =>
        a.id === adjustmentId
          ? {
              ...a,
              dataAssinatura,
              dataAplicacao,
              valoresAnteriores: anteriores,
              historico: [registro, ...(a.historico || [])],
            }
          : a
      ),
      contracts: prev.contracts.map((c) =>
        c.id !== contrato.id
          ? c
          : {
              ...c,
              situacao,
              itens,
              valorTotal,
              totaisPorMoeda,
              aditivos,
              // D-106: o documento assinado já foi anexado pela Gestão de Contratos (aba Arquivos); nada é copiado aqui
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `Termo aditivo assinado: ${aditivo.identificacao} · ${nome} aplicado`,
                  detalhe: `${alteracoes}${situacao !== c.situacao ? ` · Situação: ${c.situacao} → ${situacao}` : ''}`,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({
      type: 'success',
      title: 'Termo aditivo assinado',
      description: `${nome} · novos valores aplicados · contrato ${situacao}.`,
    });
  };

  // ---------- D-106: tramitação do termo aditivo ----------

  // Aplica a mudança no termo aditivo e registra a ação no histórico do termo, do processo de reajuste de origem
  // (quando houver) e do contrato, numa única atualização. O arquivo, quando houver, entra nos Arquivos do contrato.
  const atualizarAditivo = (
    contractId: string,
    addendumId: string,
    acao: string,
    detalhe: string | undefined,
    mudar: (a: ContractAddendum) => Partial<ContractAddendum>,
    arquivo?: AttachmentFile
  ) => {
    const aditivo = state.contracts.find((c) => c.id === contractId)?.aditivos.find((a) => a.id === addendumId);
    if (!aditivo) return;
    const timestamp = nowTimestamp();
    const registro = (prefixo: string): HistoryLog => ({
      id: uid(prefixo),
      data: timestamp,
      usuario: currentUser.nome,
      acao: prefixo === 'ha' ? acao : `${aditivo.identificacao}: ${acao}`,
      detalhe,
    });
    setState((prev) => ({
      ...prev,
      adjustments: aditivo.reajusteId
        ? prev.adjustments.map((a) =>
            a.id === aditivo.reajusteId ? { ...a, historico: [registro('hr'), ...(a.historico || [])] } : a
          )
        : prev.adjustments,
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              aditivos: c.aditivos.map((a) =>
                a.id === addendumId ? { ...a, ...mudar(a), historico: [registro('ha'), ...(a.historico || [])] } : a
              ),
              arquivos: arquivo ? [arquivo, ...c.arquivos] : c.arquivos,
              historico: [registro('hc'), ...c.historico],
            }
      ),
    }));
  };

  const buscarAditivo = (contractId: string, addendumId: string) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    return { contrato, aditivo: contrato?.aditivos.find((a) => a.id === addendumId) };
  };

  const ETAPAS_COM_PENDENCIAS: AddendumStatus[] = ['Em análise', 'Em elaboração', 'Em análise do cliente'];

  // Assumir em Contratos Pendentes: registra o responsável, a data e a hora; Termo aditivo pendente → Em análise
  const assumirAditivo: EstOSContextValue['assumirAditivo'] = (contractId, addendumId) => {
    if (!podeOperarContratos) {
      avisarAcessoRestrito();
      return;
    }
    const { contrato, aditivo } = buscarAditivo(contractId, addendumId);
    if (!contrato || !aditivo || !aditivoAguardaAssuncao(aditivo)) return;
    const quando = nowTimestamp();
    atualizarAditivo(
      contractId,
      addendumId,
      'Assumido em Contratos Pendentes · Tramitação: Termo aditivo pendente → Em análise',
      `Responsável: ${currentUser.nome}`,
      () => ({ situacaoFormalizacao: 'Em análise', assumidoPor: currentUser.nome, dataAssuncao: quando })
    );
    notify({
      type: 'success',
      title: 'Termo aditivo assumido',
      description: `${aditivo.identificacao} (${getContractDisplayCode(contrato)}) assumido por ${currentUser.nome} em ${formatDateTimeBR(
        quando
      )}. Etapa Em análise: o registro já pode ser aberto.`,
    });
  };

  const validarPendencia = (dados: DadosDaPendenciaDoAditivo) =>
    !dados.descricao.trim() || !dados.categoria ? 'Informe a descrição e a categoria da pendência.' : undefined;

  const registrarPendenciaDoAditivo: EstOSContextValue['registrarPendenciaDoAditivo'] = (contractId, addendumId, dados) => {
    const { aditivo } = buscarAditivo(contractId, addendumId);
    if (!aditivo) return 'Termo aditivo não encontrado.';
    if (!ETAPAS_COM_PENDENCIAS.includes(aditivo.situacaoFormalizacao))
      return 'As pendências do termo aditivo são registradas de Em análise até Em análise do cliente.';
    const erro = validarPendencia(dados);
    if (erro) return erro;
    const pendencia: PendenciaDoAditivo = {
      id: uid('pa'),
      descricao: dados.descricao.trim(),
      categoria: dados.categoria,
      responsavel: dados.responsavel?.trim() || undefined,
      observacoes: dados.observacoes?.trim() || undefined,
      dataRegistro: nowTimestamp(),
      registradoPor: currentUser.nome,
      situacao: 'Aberta',
    };
    atualizarAditivo(contractId, addendumId, `Pendência registrada: ${pendencia.descricao}`, pendencia.categoria, (a) => ({
      pendencias: [pendencia, ...(a.pendencias || [])],
    }));
    return undefined;
  };

  const atualizarPendenciaDoAditivo: EstOSContextValue['atualizarPendenciaDoAditivo'] = (
    contractId,
    addendumId,
    pendenciaId,
    dados
  ) => {
    const { aditivo } = buscarAditivo(contractId, addendumId);
    const atual = aditivo?.pendencias?.find((p) => p.id === pendenciaId);
    if (!aditivo || !atual) return 'Pendência não encontrada.';
    if (aditivo.situacaoFormalizacao === 'Assinado') return 'O termo aditivo já foi assinado.';
    const erro = validarPendencia(dados);
    if (erro) return erro;
    atualizarAditivo(contractId, addendumId, `Pendência editada: ${dados.descricao.trim()}`, dados.categoria, (a) => ({
      pendencias: (a.pendencias || []).map((p) =>
        p.id === pendenciaId
          ? {
              ...p,
              descricao: dados.descricao.trim(),
              categoria: dados.categoria,
              responsavel: dados.responsavel?.trim() || undefined,
              observacoes: dados.observacoes?.trim() || undefined,
            }
          : p
      ),
    }));
    return undefined;
  };

  const resolverPendenciaDoAditivo: EstOSContextValue['resolverPendenciaDoAditivo'] = (
    contractId,
    addendumId,
    pendenciaId,
    observacao
  ) => {
    const { aditivo } = buscarAditivo(contractId, addendumId);
    const atual = aditivo?.pendencias?.find((p) => p.id === pendenciaId);
    if (!aditivo || !atual || atual.situacao === 'Resolvida' || aditivo.situacaoFormalizacao === 'Assinado') return;
    const quando = nowTimestamp();
    atualizarAditivo(contractId, addendumId, `Pendência resolvida: ${atual.descricao}`, observacao?.trim() || undefined, (a) => ({
      pendencias: (a.pendencias || []).map((p) =>
        p.id === pendenciaId
          ? {
              ...p,
              situacao: 'Resolvida' as const,
              dataResolucao: quando,
              resolvidoPor: currentUser.nome,
              observacoes: [p.observacoes, observacao?.trim()].filter(Boolean).join(' · ') || undefined,
            }
          : p
      ),
    }));
  };

  // Documento elaborado (Em elaboração, pela Continuidade) ou assinado (Pendente de assinatura, pela Gestão). Fica nos
  // Arquivos do contrato, vinculado ao termo aditivo, com versão; os anteriores são preservados.
  const anexarDocumentoDoAditivo: EstOSContextValue['anexarDocumentoDoAditivo'] = (
    contractId,
    addendumId,
    tipo,
    nome,
    observacao
  ) => {
    const { contrato, aditivo } = buscarAditivo(contractId, addendumId);
    if (!contrato || !aditivo) return 'Termo aditivo não encontrado.';
    const etapa: AddendumStatus = tipo === 'Elaborado' ? 'Em elaboração' : 'Pendente de assinatura';
    if (aditivo.situacaoFormalizacao !== etapa)
      return `O documento ${tipo.toLowerCase()} do termo aditivo é anexado na etapa ${etapa}.`;
    if (!nome.trim()) return 'Informe o nome do arquivo.';
    const anteriores = documentosDoAditivo(contrato, aditivo.id, tipo).length;
    const versao = tipo === 'Elaborado' ? `Versão ${anteriores + 1}` : anteriores > 0 ? `Assinado (versão ${anteriores + 1})` : 'Assinado';
    const arquivo: AttachmentFile = {
      id: uid('ca'),
      nome: nome.trim(),
      categoria: 'Aditivos',
      versao,
      dataUpload: REFERENCE_TODAY,
      usuario: currentUser.nome,
      tamanho: tipo === 'Elaborado' ? '950 KB' : '910 KB',
      observacao: [`${aditivo.identificacao} · documento ${tipo === 'Elaborado' ? 'elaborado' : 'assinado'} do termo aditivo`, observacao?.trim()]
        .filter(Boolean)
        .join(' · '),
      simuladoLocal: true,
      aditivoId: aditivo.id,
      tipoDocumentoDoAditivo: tipo,
    };
    atualizarAditivo(
      contractId,
      addendumId,
      `Documento ${tipo === 'Elaborado' ? 'elaborado' : 'assinado'} anexado: ${arquivo.nome} (${versao})`,
      observacao?.trim() || undefined,
      () => ({}),
      arquivo
    );
    notify({
      type: 'success',
      title: tipo === 'Elaborado' ? 'Documento do termo aditivo anexado' : 'Termo aditivo assinado anexado',
      description: `${arquivo.nome} · ${versao} · também na aba Arquivos do contrato.`,
    });
    return undefined;
  };

  // Em análise do cliente → Em elaboração (o cliente pediu alterações): justificativa obrigatória; o documento enviado
  // fica preservado e uma nova versão pode ser anexada.
  const retornarAditivoParaElaboracao: EstOSContextValue['retornarAditivoParaElaboracao'] = (
    contractId,
    addendumId,
    justificativa
  ) => {
    const { aditivo } = buscarAditivo(contractId, addendumId);
    if (!aditivo || aditivo.situacaoFormalizacao !== 'Em análise do cliente')
      return 'O retorno para Em elaboração é feito na etapa Em análise do cliente.';
    if (!justificativa.trim()) return 'Informe a justificativa da devolução.';
    const registro: JustificativaDoAditivo = {
      id: uid('ja'),
      tipo: 'Retorno para Em elaboração',
      texto: justificativa.trim(),
      usuario: currentUser.nome,
      data: nowTimestamp(),
    };
    atualizarAditivo(
      contractId,
      addendumId,
      'Tramitação: Em análise do cliente → Em elaboração (devolução)',
      `Justificativa: ${registro.texto}`,
      (a) => ({ situacaoFormalizacao: 'Em elaboração', justificativas: [registro, ...(a.justificativas || [])] })
    );
    notify({ type: 'info', title: 'Termo aditivo devolvido para Em elaboração', description: registro.texto });
    return undefined;
  };

  // Confirmação explícita da assinatura pela Gestão de Contratos: exige o documento assinado anexado. Só então o termo
  // passa a Assinado e o contrato é atualizado (valores do reajuste ou vigência/valor da continuidade) e volta a Vigente.
  const confirmarAssinaturaDoAditivo: EstOSContextValue['confirmarAssinaturaDoAditivo'] = (
    contractId,
    addendumId,
    dataAssinatura,
    dataAplicacao
  ) => {
    if (!podeOperarContratos) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    const { contrato, aditivo } = buscarAditivo(contractId, addendumId);
    if (!contrato || !aditivo) return 'Termo aditivo não encontrado.';
    if (aditivo.situacaoFormalizacao !== 'Pendente de assinatura')
      return 'A assinatura é confirmada com o termo aditivo em Pendente de assinatura.';
    if (documentosDoAditivo(contrato, aditivo.id, 'Assinado').length === 0)
      return 'Anexe o documento assinado do termo aditivo antes de confirmar a assinatura.';
    if (aditivo.reajusteId) {
      if (!dataAssinatura || !dataAplicacao)
        return 'Informe a data da assinatura e a data efetiva de aplicação dos novos valores.';
      registrarAssinaturaDoReajuste(aditivo.reajusteId, dataAssinatura, dataAplicacao);
      return undefined;
    }
    if (!dataAssinatura) return 'Informe a data da assinatura.';
    avancarAditivo(contractId, addendumId, 'Assinado', `Assinatura confirmada · assinado em ${formatDateBR(dataAssinatura)}`, {
      dataAssinatura,
    });
    return undefined;
  };

  const startClosureProcess = (contractId: string, motivo: string) => {
    setState((prev) => {
      const activeTemplateItems = prev.checklistTemplate.filter((t) => t.ativo);
      return {
        ...prev,
        contracts: prev.contracts.map((c) => {
          if (c.id !== contractId) return c;
          if (c.processoEncerramento) {
            return {
              ...c,
              situacao: 'Em encerramento',
              decisaoContinuidade: 'Encerramento',
            };
          }
          const itens: ContractClosureChecklistItem[] = activeTemplateItems.map((tpl) => ({
            id: uid('chk'),
            templateItemId: tpl.id,
            descricao: tpl.descricao,
            obrigatorio: tpl.obrigatorio,
            responsavel: tpl.departamentoSugerido === 'Jurídico' ? c.responsavelJuridico : tpl.departamentoSugerido,
            situacao: 'Pendente',
          }));

          return {
            ...c,
            situacao: 'Em encerramento',
            decisaoContinuidade: 'Encerramento',
            decisaoContinuidadeNota: motivo,
            processoEncerramento: {
              iniciadoEm: REFERENCE_TODAY,
              iniciadoPor: currentUser.nome,
              motivo,
              itens,
              documentosBaixadosIds: [],
            },
            historico: [
              {
                id: uid('hc'),
                data: nowTimestamp(),
                usuario: currentUser.nome,
                acao: 'Processo formal de encerramento iniciado',
                detalhe: `Checklist gerado com ${itens.length} verificações (${itens.filter((i) => i.obrigatorio).length} obrigatórias).`,
              },
              ...c.historico,
            ],
          };
        }),
      };
    });

    notify({
      type: 'warning',
      title: 'Processo de encerramento iniciado',
      description: 'O contrato não é encerrado automaticamente; conclua os itens obrigatórios do checklist.',
    });
  };

  const updateClosureItem = (
    contractId: string,
    itemId: string,
    patch: Partial<ContractClosureChecklistItem>
  ) => {
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId || !c.processoEncerramento) return c;
        return {
          ...c,
          processoEncerramento: {
            ...c.processoEncerramento,
            itens: c.processoEncerramento.itens.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    ...patch,
                    dataConclusao:
                      patch.situacao === 'Concluído' || patch.situacao === 'Não aplicável'
                        ? patch.dataConclusao || REFERENCE_TODAY
                        : undefined,
                  }
                : item
            ),
          },
        };
      }),
    }));
  };

  const toggleClosureDocBaixa = (contractId: string, docId: string) => {
    const doc = state.controlledDocs.find((d) => d.id === docId);
    // Documento substituído não tem baixa própria: a baixa cabe ao documento que o substituiu
    if (!doc || doc.situacao === 'Substituído') return;
    const isAlreadyBaixado = doc.situacao === 'Baixado' || doc.situacao === 'Cancelado';
    const nextStatus: ControlledDocStatus = isAlreadyBaixado ? 'Ativo' : 'Baixado';
    updateControlledDocStatus(docId, {
      situacao: nextStatus,
      acaoLabel: isAlreadyBaixado ? 'Baixa revertida no encerramento' : 'Baixa de documento registrada no encerramento',
      observacao: isAlreadyBaixado ? undefined : 'Baixado formalmente no checklist de encerramento.',
    });

    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId || !c.processoEncerramento) return c;
        const curr = c.processoEncerramento.documentosBaixadosIds;
        const nextIds = isAlreadyBaixado ? curr.filter((id) => id !== docId) : [...curr, docId];
        return {
          ...c,
          processoEncerramento: {
            ...c.processoEncerramento,
            documentosBaixadosIds: nextIds,
          },
        };
      }),
    }));
  };

  const finalizeClosureProcess = (contractId: string, decisaoRegistrada: string) => {
    const contract = state.contracts.find((c) => c.id === contractId);
    if (!contract || !contract.processoEncerramento) {
      return { ok: false, reason: 'Processo de encerramento não encontrado.' };
    }

    const pendingMandatory = contract.processoEncerramento.itens.filter(
      (i) => i.obrigatorio && i.situacao === 'Pendente'
    );

    if (pendingMandatory.length > 0) {
      notify({
        type: 'error',
        title: 'Encerramento bloqueado por pendências obrigatórias',
        description: `Existem ${pendingMandatory.length} item(ns) obrigatório(s) pendente(s) no checklist.`,
      });
      return {
        ok: false,
        reason: `Existem ${pendingMandatory.length} item(ns) obrigatório(s) pendente(s) no checklist.`,
      };
    }

    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId || !c.processoEncerramento) return c;
        return {
          ...c,
          situacao: 'Encerrado',
          decisaoContinuidade: 'Encerramento',
          decisaoContinuidadeNota: decisaoRegistrada,
          processoEncerramento: {
            ...c.processoEncerramento,
            concluidoEm: REFERENCE_TODAY,
            concluidoPor: currentUser.nome,
            decisaoRegistrada,
          },
          historico: [
            {
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: 'Contrato formalmente ENCERRADO',
              detalhe: decisaoRegistrada,
            },
            ...c.historico,
          ],
        };
      }),
    }));

    notify({
      type: 'success',
      title: 'Encerramento contratual concluído',
      description: `Contrato ${contract.numero} alterado para Encerrado com histórico preservado.`,
    });
    return { ok: true };
  };

  const saveChecklistTemplateItem = (
    item: Omit<ClosureChecklistTemplateItem, 'id'> & { id?: string }
  ) => {
    if (item.id) {
      setState((prev) => ({
        ...prev,
        checklistTemplate: prev.checklistTemplate.map((t) =>
          t.id === item.id ? { ...t, ...item } : t
        ),
      }));
      notify({ type: 'success', title: 'Item do checklist atualizado' });
    } else {
      const created: ClosureChecklistTemplateItem = { ...item, id: uid('tpl') };
      setState((prev) => ({
        ...prev,
        checklistTemplate: [...prev.checklistTemplate, created],
      }));
      notify({ type: 'success', title: 'Novo item adicionado ao checklist padrão' });
    }
  };

  const deleteChecklistTemplateItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      checklistTemplate: prev.checklistTemplate.filter((t) => t.id !== id),
    }));
    notify({ type: 'info', title: 'Item removido do checklist padrão' });
  };

  return (
    <EstOSContext.Provider
      value={{
        ...state,
        currentUser,
        podeOperarContratos,
        avisarAcessoRestrito,
        users: SEED_USERS,
        setCurrentUser: setCurrentUserId,
        nav,
        navigateTo,
        openClient,
        openSupplier,
        openProposal,
        openContract,
        startContractFromProposal,
        clearPendingProposalForContract,
        limparCadastroDaSolicitacao,
        toasts,
        notify,
        dismissToast,
        resetDemoData,
        saveClient,
        addClientContact,
        saveSupplier,
        addOpportunity,
        saveProposal,
        changeProposalStatus,
        cancelProposal,
        createProposalNewVersion,
        addProposalAttachment,
        forwardProposalToContracts,
        assumeContractRequest,
        addContractComplementaryPending,
        toggleContractComplementaryPending,
        atualizarPendenciaDoContrato,
        concluirPendenciaDoContrato,
        addContractTratativa,
        concludeCommercialActivity,
        sendContractToRenegotiation,
        saveContract,
        updateContractStatus,
        addContractAttachment,
        addObligation,
        completeObligation,
        updateControlledDocStatus,
        substituteControlledDoc,
        updateAdjustment,
        startContinuityAnalysis,
        createAddendum,
        advanceAddendum,
        iniciarReajuste,
        cadastrarReajusteManual,
        gerarNovaVersaoDoReajuste,
        avancarEtapaDoReajuste,
        gerarDocumentoDoReajuste,
        registrarDecisaoDoReajuste,
        decidirEncaminhamentoDoAditivo,
        registrarAssinaturaDoReajuste,
        assumirAditivo,
        registrarPendenciaDoAditivo,
        atualizarPendenciaDoAditivo,
        resolverPendenciaDoAditivo,
        anexarDocumentoDoAditivo,
        retornarAditivoParaElaboracao,
        confirmarAssinaturaDoAditivo,
        startClosureProcess,
        updateClosureItem,
        toggleClosureDocBaixa,
        finalizeClosureProcess,
        saveChecklistTemplateItem,
        deleteChecklistTemplateItem,
      }}
    >
      {children}
    </EstOSContext.Provider>
  );
};

export function useEstOS(): EstOSContextValue {
  const ctx = useContext(EstOSContext);
  if (!ctx) throw new Error('useEstOS must be used within EstOSProvider');
  return ctx;
}
