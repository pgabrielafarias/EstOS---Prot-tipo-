import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AttachmentFile,
  Client,
  ClosureChecklistTemplateItem,
  Contract,
  ContractAddendum,
  ContractAdjustment,
  ContractClosureChecklistItem,
  ContractObligation,
  ContractStatus,
  ControlledDocument,
  ControlledDocStatus,
  EstOSEquipment,
  NavSection,
  Opportunity,
  Proposal,
  ProposalStatus,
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
  SEED_USERS,
} from '../data/seedData';
import { calculateProposalItemsTotal, REFERENCE_TODAY } from '../utils/formatters';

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
}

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
}

interface EstOSContextValue extends EstOSState {
  currentUser: UserProfile;
  users: UserProfile[];
  setCurrentUser: (userId: string) => void;
  nav: NavigationState;
  navigateTo: (section: NavSection, options?: Partial<NavigationState>) => void;
  openClient: (clientId: string) => void;
  openSupplier: (supplierId: string) => void;
  openProposal: (proposalId: string) => void;
  openContract: (contractId: string) => void;
  startContractFromProposal: (proposalId: string) => void;
  clearPendingProposalForContract: () => void;
  toasts: ToastMessage[];
  notify: (msg: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;

  // Client & Supplier & Opportunity CRUD
  saveClient: (client: Omit<Client, 'id' | 'historico'> & { id?: string }) => Client;
  saveSupplier: (supplier: Omit<Supplier, 'id' | 'historico'> & { id?: string }) => Supplier;
  addOpportunity: (opp: Omit<Opportunity, 'id' | 'codigo'>) => Opportunity;

  // Proposal CRUD & Lifecycle
  saveProposal: (proposal: Omit<Proposal, 'id' | 'versoes' | 'historico'> & { id?: string }) => Proposal;
  changeProposalStatus: (proposalId: string, situacao: ProposalStatus, note?: string) => void;
  createProposalNewVersion: (proposalId: string, resumoAlteracao: string) => void;
  addProposalAttachment: (proposalId: string, file: Omit<AttachmentFile, 'id' | 'dataUpload' | 'usuario' | 'simuladoLocal'>) => void;

  // Contract CRUD & Lifecycle
  saveContract: (contract: Omit<Contract, 'id' | 'aditivos' | 'historico'> & { id?: string }) => Contract;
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
  createAddendum: (
    contractId: string,
    addendum: Omit<ContractAddendum, 'id' | 'contratoOrigemId' | 'dataRegistro' | 'responsavel'>
  ) => void;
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
};

const EstOSContext = createContext<EstOSContextValue | null>(null);

function nowTimestamp(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${REFERENCE_TODAY} ${hh}:${mm}`;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const EstOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<EstOSState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as EstOSState;
      }
    } catch {
      // ignore storage errors
    }
    return initialState;
  });

  const [currentUserId, setCurrentUserId] = useState<string>(SEED_USERS[0].id);
  const currentUser = SEED_USERS.find((u) => u.id === currentUserId) || SEED_USERS[0];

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
    setState(initialState);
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

  const openContract = (contractId: string) => {
    const contract = state.contracts.find((c) => c.id === contractId);
    setNav((prev) => ({
      ...prev,
      section: 'juridico-contratos',
      contractsTab: contract?.tipoParte || prev.contractsTab,
      selectedContractId: contractId,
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
    const num = String(130 + state.opportunities.length + 1).padStart(3, '0');
    const created: Opportunity = {
      ...opp,
      id: uid('opp'),
      codigo: `OPP-2026-${num}`,
    };
    setState((prev) => ({ ...prev, opportunities: [created, ...prev.opportunities] }));
    notify({ type: 'success', title: 'Oportunidade criada', description: `${created.codigo} — ${created.titulo}` });
    return created;
  };

  const saveProposal = (payload: Omit<Proposal, 'id' | 'versoes' | 'historico'> & { id?: string }): Proposal => {
    const total = calculateProposalItemsTotal(payload.itens, payload.descontoGeralPercentual);
    if (payload.id) {
      let updated!: Proposal;
      setState((prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) => {
          if (p.id !== payload.id) return p;
          updated = {
            ...p,
            ...payload,
            historico: [
              { id: uid('hp'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Proposta editada', detalhe: `Valor atual: R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` },
              ...p.historico,
            ],
          };
          return updated;
        }),
      }));
      notify({ type: 'success', title: 'Proposta atualizada', description: payload.numero });
      return updated;
    }

    const created: Proposal = {
      ...payload,
      id: uid('prop'),
      versoes: [
        {
          versao: payload.versao || 'v1.0',
          data: REFERENCE_TODAY,
          usuario: currentUser.nome,
          valorTotal: total,
          situacao: payload.situacao,
          resumoAlteracao: 'Emissão inicial da proposta comercial.',
        },
      ],
      historico: [
        { id: uid('hp'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Proposta cadastrada', detalhe: `${payload.numero} — ${payload.titulo}` },
      ],
    };
    setState((prev) => ({ ...prev, proposals: [created, ...prev.proposals] }));
    notify({ type: 'success', title: 'Proposta criada', description: `${created.numero} — ${created.titulo}` });
    return created;
  };

  const changeProposalStatus = (proposalId: string, situacao: ProposalStatus, note?: string) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => {
        if (p.id !== proposalId) return p;
        return {
          ...p,
          situacao,
          historico: [
            {
              id: uid('hp'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Situação alterada para ${situacao}`,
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

  const createProposalNewVersion = (proposalId: string, resumoAlteracao: string) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => {
        if (p.id !== proposalId) return p;
        const currNum = parseFloat(p.versao.replace('v', '')) || 1;
        const nextVersao = `v${(currNum + 1).toFixed(1)}`;
        const total = calculateProposalItemsTotal(p.itens, p.descontoGeralPercentual);
        return {
          ...p,
          versao: nextVersao,
          situacao: 'Em elaboração',
          versoes: [
            {
              versao: nextVersao,
              data: REFERENCE_TODAY,
              usuario: currentUser.nome,
              valorTotal: total,
              situacao: 'Em elaboração',
              resumoAlteracao,
            },
            ...p.versoes,
          ],
          historico: [
            {
              id: uid('hp'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Nova versão criada (${nextVersao})`,
              detalhe: resumoAlteracao,
            },
            ...p.historico,
          ],
        };
      }),
    }));
    notify({ type: 'info', title: 'Nova versão gerada', description: 'Versão anterior preservada no histórico.' });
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

  const saveContract = (payload: Omit<Contract, 'id' | 'aditivos' | 'historico'> & { id?: string }): Contract => {
    if (payload.id) {
      let updated!: Contract;
      setState((prev) => ({
        ...prev,
        contracts: prev.contracts.map((c) => {
          if (c.id !== payload.id) return c;
          updated = {
            ...c,
            ...payload,
            historico: [
              { id: uid('hc'), data: nowTimestamp(), usuario: currentUser.nome, acao: 'Dados contratuais atualizados' },
              ...c.historico,
            ],
          };
          return updated;
        }),
      }));
      notify({ type: 'success', title: 'Contrato atualizado', description: payload.numero });
      return updated;
    }

    const created: Contract = {
      ...payload,
      id: uid('ct'),
      aditivos: [],
      historico: [
        {
          id: uid('hc'),
          data: nowTimestamp(),
          usuario: currentUser.nome,
          acao: payload.propostaOrigemId
            ? 'Contrato originado de proposta comercial aprovada'
            : payload.contratoOrigemContinuacaoId
            ? 'Novo contrato criado a partir de análise de Continuidade'
            : 'Contrato cadastrado manualmente no Jurídico',
          detalhe: `${payload.numero} — ${payload.titulo}`,
        },
      ],
    };

    setState((prev) => {
      const nextContracts = [created, ...prev.contracts];
      // If originated from continuity "Novo contrato", update origin contract's continuity decision
      const finalContracts = payload.contratoOrigemContinuacaoId
        ? nextContracts.map((c) =>
            c.id === payload.contratoOrigemContinuacaoId
              ? {
                  ...c,
                  decisaoContinuidade: 'Novo contrato' as const,
                  decisaoContinuidadeNota: `Novo contrato ${created.numero} formalizado em substituição.`,
                  historico: [
                    {
                      id: uid('hc'),
                      data: nowTimestamp(),
                      usuario: currentUser.nome,
                      acao: `Novo contrato vinculado (${created.numero})`,
                      detalhe: 'Originado na análise de continuidade.',
                    },
                    ...c.historico,
                  ],
                }
              : c
          )
        : nextContracts;

      // Schedule default adjustment entry if annual
      const newAdj: ContractAdjustment[] =
        created.periodicidadeReajuste !== 'Sem reajuste'
          ? [
              {
                id: uid('adj'),
                contratoId: created.id,
                indice: created.indiceReajuste,
                modalidade: 'Reajuste por índice',
                dataBase: created.dataBaseReajuste,
                proximoReajuste: created.dataBaseReajuste,
                valorAnterior: created.valorTotal,
                situacao: 'Programado',
                responsavel: created.responsavelJuridico,
              },
              ...prev.adjustments,
            ]
          : prev.adjustments;

      return {
        ...prev,
        contracts: finalContracts,
        adjustments: newAdj,
      };
    });

    notify({ type: 'success', title: 'Contrato criado', description: `${created.numero} — ${created.titulo}` });
    return created;
  };

  const updateContractStatus = (contractId: string, situacao: ContractStatus, note?: string) => {
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        return {
          ...c,
          situacao,
          historico: [
            {
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Situação formal alterada para ${situacao}`,
              detalhe: note,
            },
            ...c.historico,
          ],
        };
      }),
    }));
    notify({ type: 'info', title: `Situação atualizada: ${situacao}`, description: note });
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
    setState((prev) => ({
      ...prev,
      controlledDocs: prev.controlledDocs.map((d) => {
        if (d.id !== docId) return d;
        return {
          ...d,
          situacao: payload.situacao,
          numero: payload.numero ?? d.numero,
          emissao: payload.emissao ?? d.emissao,
          vencimento: payload.vencimento ?? d.vencimento,
          arquivoNome: payload.arquivoNome ?? d.arquivoNome,
          observacao: payload.observacao ?? d.observacao,
          historico: [
            {
              id: uid('hd'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: payload.acaoLabel,
              detalhe: `Situação: ${payload.situacao}${payload.vencimento ? ` · Vencimento: ${payload.vencimento}` : ''}`,
            },
            ...d.historico,
          ],
        };
      }),
    }));
    notify({ type: 'success', title: payload.acaoLabel, description: `Situação atualizada para ${payload.situacao}.` });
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
        payload.situacao === 'Concluído' && payload.valorNovo && adj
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

  const createAddendum: EstOSContextValue['createAddendum'] = (contractId, addendum) => {
    const newAddendum: ContractAddendum = {
      ...addendum,
      id: uid('add'),
      contratoOrigemId: contractId,
      dataRegistro: REFERENCE_TODAY,
      responsavel: currentUser.nome,
    };

    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const shouldExtend =
          addendum.finalidade === 'Renovação de prazo' &&
          addendum.novaDataTermino &&
          addendum.situacaoFormalizacao === 'Formalizado';
        const shouldUpdateValue =
          addendum.novoValor && addendum.situacaoFormalizacao === 'Formalizado';

        return {
          ...c,
          decisaoContinuidade: 'Termo aditivo',
          decisaoContinuidadeNota: `${newAddendum.identificacao} — ${newAddendum.finalidade}`,
          dataTermino: shouldExtend ? addendum.novaDataTermino! : c.dataTermino,
          valorTotal: shouldUpdateValue ? addendum.novoValor! : c.valorTotal,
          aditivos: [newAddendum, ...c.aditivos],
          arquivos: addendum.documentoVinculado
            ? [
                {
                  id: uid('ca'),
                  nome: addendum.documentoVinculado,
                  categoria: 'Aditivos',
                  versao: 'v1.0',
                  dataUpload: REFERENCE_TODAY,
                  usuario: currentUser.nome,
                  tamanho: '910 KB',
                  observacao: `${newAddendum.identificacao} (${newAddendum.finalidade})`,
                  simuladoLocal: true,
                },
                ...c.arquivos,
              ]
            : c.arquivos,
          historico: [
            {
              id: uid('hc'),
              data: nowTimestamp(),
              usuario: currentUser.nome,
              acao: `Termo aditivo registrado: ${newAddendum.identificacao}`,
              detalhe: `Finalidade: ${newAddendum.finalidade} · Situação: ${newAddendum.situacaoFormalizacao}`,
            },
            ...c.historico,
          ],
        };
      }),
    }));

    notify({
      type: 'success',
      title: 'Termo Aditivo vinculado ao contrato',
      description: `${newAddendum.identificacao} (${newAddendum.finalidade})`,
    });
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
    if (!doc) return;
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
        toasts,
        notify,
        dismissToast,
        resetDemoData,
        saveClient,
        saveSupplier,
        addOpportunity,
        saveProposal,
        changeProposalStatus,
        createProposalNewVersion,
        addProposalAttachment,
        saveContract,
        updateContractStatus,
        addContractAttachment,
        addObligation,
        completeObligation,
        updateControlledDocStatus,
        updateAdjustment,
        createAddendum,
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
