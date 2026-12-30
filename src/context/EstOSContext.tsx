import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AddendumStatus,
  AdjustmentStatus,
  AnexoSelecionado,
  Apostilamento,
  AttachmentFile,
  AvisoDeAtividade,
  Client,
  ClosureChecklistTemplateItem,
  ContactPerson,
  CommercialActivity,
  Contract,
  ContractAddendum,
  ContractAdjustment,
  ContractClosureChecklistItem,
  ContractComplementaryPending,
  ContractObligation,
  ContractStatus,
  ContractTratativa,
  ControlledDocument,
  DadosDaDemanda,
  DadosDaObrigacaoDeEncerramento,
  DadosDaPendenciaDoAditivo,
  DadosDaPendenciaDoContrato,
  DadosDoApostilamento,
  DemandaJuridica,
  DadosDoComplementar,
  EncaminhamentoAosDepartamentos,
  EventoDaPendenciaDoContrato,
  Solicitacao,
  TemplateDeSolicitacao,
  FormaDeFormalizacao,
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
  NotificacaoDoDepartamento,
  ObligationDepartment,
  ObligationStatus,
  ObrigacaoDeEncerramento,
  Opportunity,
  PlanejamentoDeEncerramento,
  Proposal,
  ProposalStatus,
  ProposalVersionData,
  RegistroDeAtribuicao,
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
  contratoFinalizado,
  encerramentoManualBloqueado,
  estaEmPendentes,
  planejamentoAtivo,
  mudancaManualBloqueada,
  secaoDoContrato,
  aditivoAguardaAssuncao,
  aditivoDaContinuidadeEmAndamento,
  aditivoFinalizado,
  aditivoSemResponsavel,
  documentosDoAditivo,
  TIPOS_DE_DOCUMENTO_DO_ADITIVO,
  encaminhamentoDoAditivo,
  ETAPAS_DO_ADITIVO_EM_PENDENTES,
  pendenciasAbertasDoAditivo,
  podeEncaminharDepois,
  proximaEtapaDoAditivo,
} from '../utils/situacoesDoContrato';
import {
  migrarSituacaoOperacional,
  registrarMudancaDeSituacao,
  situacoesOperacionais,
  textoDasSituacoes,
} from '../utils/situacaoOperacional';
import {
  documentoAssinadoDoAditivo,
  prazoComNovoTermino,
  problemaNoDocumentoAssinado,
  valorMensalComNovoValor,
} from '../utils/formalizacaoDoAditivo';
import { departamentoDaPendencia, departamentosDaPendencia } from '../utils/pendenciasDoContrato';
import {
  editarObrigacao,
  encaminharObrigacao,
  errosDaObrigacao,
  movimentarObrigacao,
  novaObrigacao,
  obrigacaoResolvida,
  obrigacoesAEncaminhar,
  obrigacoesQueImpedem,
  type AcaoNaObrigacao,
  type ErrosDaObrigacao,
  type RegistroDoEncerramento,
} from '../utils/planejamentoDeEncerramento';
import {
  Atividade,
  atividadeEmAberto,
  atividadeExecutavel,
  atividadesDosRegistros,
  chave,
  chaveDaPendencia,
  daPessoa,
  operaModulos,
} from '../utils/minhasAtividades';
import { atividadesDosProcessos, chaveDoPedido } from '../utils/processosComResponsavel';
import { movimentacoesDe, type Movimentacao } from '../utils/movimentacoesDasAtividades';
import {
  departamentosPossiveis,
  erroAoAssumir,
  erroAoAtribuir,
  erroAoExecutar,
  erroDoResponsavelInicial,
  gerenciaDepartamento,
  gravarAtribuicao,
  historicoDaAtividade,
  registrarAtribuicoes,
  type DestinoDaAtribuicao,
  type LinhaDeAtribuicao,
} from '../utils/atribuicaoDeAtividades';
import { rotuloDoResponsavel } from '../utils/responsavelIndividual';
import { aplicarApostilamento, faltasDoApostilamento, identificacaoDoProximoApostilamento, podeCadastrarAlteracoes } from '../utils/apostilamento';
import {
  DadosDaComunicacao,
  ErrosDaComunicacao,
  errosDaComunicacao,
  identificacaoDoContrato,
  InstrumentoDoContrato,
  instrumentoParaEncaminhar,
} from '../utils/encaminhamentoAosDepartamentos';
import {
  aguardaFormalizacao,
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
  propostasResolvidas,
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
import {
  alteracoesDoCadastro,
  aplicarComplementar,
  complementarNaMudanca,
  entregaDaProposta,
  errosDoComplementar,
  exigeObrigatorios,
  garantiaDaProposta,
  progressoDoComplementar,
  rascunhoDosDados,
  usaCadastroComplementar,
  vigenciaBloqueada,
} from '../utils/cadastroComplementar';
import {
  agoraLocal,
  anexar,
  concluir,
  demandaEncerrada,
  dadosEditaveis,
  decidirMinuta,
  documentoAnexado,
  editarDados,
  errosDaDemanda,
  errosDaEdicao,
  mudarSituacao,
  novaDemanda,
  novaDemandaDeValidacao,
  podePassarPara,
  registrarTratativa,
  PRIORIDADES_DO_ENCAMINHAMENTO,
  UNIDADES_OPERACIONAIS,
  type ArquivoDaDemanda,
  type DadosDaConclusao,
} from '../utils/demandasJuridicas';
import {
  contratoDeSuprimentos,
  departamentoGestor,
  detalheDaDecisao,
  detalheDoEncaminhamento,
  EFEITO_DA_DECISAO,
  ehMinuta,
  erroDoPrazo,
  linhaDoHistorico,
  minutasParaEncaminhar,
  mudancaDeSituacao,
  nomeDaMinuta,
  OBRIGACAO_DE_VALIDACAO,
  podeDecidir,
  podeEncaminhar,
  RESPONSAVEL_A_DEFINIR,
  validacoesDoContrato,
  type DadosDaDecisao,
  type DadosDoEncaminhamento,
} from '../utils/validacaoDeMinuta';
import { atualizarDemandasSalvas, SEED_DEMANDAS } from '../data/demandasDeExemplo';
import { separarRodadasSalvas } from '../utils/rodadasSalvas';
import { incluirExemplosDeSuprimentos } from '../data/suprimentosDeExemplo';
import { incluirExemplosDeSolicitacoes, SEED_TEMPLATES } from '../data/solicitacoesDeExemplo';
import { errosDaSolicitacao, escreverNaSolicitacao, novaSolicitacao, type DadosDaSolicitacao } from '../utils/solicitacoes';
import {
  acompanhar,
  cancelarPeloSolicitante,
  registrarNoDepartamento,
  solicitacaoEncerrada,
  type SolicitacaoAcompanhada,
} from '../utils/controleDasSolicitacoes';
import {
  criarTemplate,
  departamentosConfiguraveis,
  editarTemplate,
  errosDoTemplate,
  type DadosDoTemplate,
} from '../utils/templatesDeSolicitacao';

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
  demandas: DemandaJuridica[]; // D-120
  // D-130: comunicações das alterações formalizadas e uma notificação por departamento destinatário
  encaminhamentos: EncaminhamentoAosDepartamentos[];
  notificacoes: NotificacaoDoDepartamento[];
  avisosDeAtividade: AvisoDeAtividade[]; // D-133
  atribuicoes: RegistroDeAtribuicao[]; // D-134: histórico central, o mais recente primeiro
  solicitacoes: Solicitacao[]; // D-138
  templates: TemplateDeSolicitacao[];
}

/** D-134: o que a pessoa em uso pode fazer com o responsável de uma atividade, e o histórico dela. */
export interface AtribuicaoDaAtividade {
  atividade: Atividade;
  podeAssumir: boolean;
  podeAtribuir: boolean; // definir ou alterar o responsável
  podeExecutar: boolean;
  departamentos: ObligationDepartment[]; // destinos possíveis; mais de um só para o Administrador
  historico: LinhaDeAtribuicao[];
}

/** D-133: registro original de uma atividade da pessoa, para abrir a execução dele. */
export interface RegistroDaAtividade {
  atividade: Atividade;
  contrato?: Contract;
  obrigacao?: ContractObligation;
  pendencia?: ContractComplementaryPending;
  encerramento?: ObrigacaoDeEncerramento;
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
  selectedDemandaId?: string | null; // D-120
  selectedSolicitacaoId?: string | null; // D-138
  planejamentoAberto?: boolean; // D-132: Planejamento de Encerramento do contrato selecionado
  selectedAtividadeId?: string | null; // D-133: em Minhas Atividades, a chave; em CRM › Atividades, o id
  contractsTab: 'Cliente' | 'Fornecedor';
  controlPartyTab: 'Cliente' | 'Fornecedor';
  controlSubTab: 'reajustes' | 'continuidade' | 'aditivos' | 'documentos' | 'obrigacoes';
  pendingProposalIdForContract: string | null;
  // Aba do registro do contrato a abrir (ex.: Reajustes, a partir de um alerta ou de Pendentes)
  abaDoContrato?: string | null;
  // D-111: termo aditivo a destacar na aba Continuidade e aditivos
  aditivoDoContrato?: string | null;
  // D-137: item a destacar na tela aberta (obrigação, pendência, reajuste, documento, oportunidade), pelo id do registro
  registroEmFoco?: string | null;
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
  // D-138: só as solicitações da pessoa em uso, com o andamento lido do registro do departamento
  solicitacoes: SolicitacaoAcompanhada[];
  currentUser: UserProfile;
  // Cadastro, complementação, edição e página do contrato são do Jurídico; o Comercial só acompanha pela proposta
  podeOperarContratos: boolean;
  // D-123: cada área opera só os contratos que gere (Suprimentos, os seus; o Jurídico, todos os outros)
  podeOperarContrato: (contractId: string) => boolean;
  podeOperarSuprimentos: boolean;
  // D-120: Demandas Jurídicas (consulta, cadastro e tratamento) só para o departamento Jurídico
  podeOperarDemandas: boolean;
  avisarAcessoRestrito: () => void;
  // Quem opera os módulos: as listas de responsáveis que já existiam. D-132: `pessoas` tem também os outros departamentos
  users: UserProfile[];
  pessoas: UserProfile[];
  soMinhasAtividades: boolean; // D-133: departamento sem módulo próprio
  setCurrentUser: (userId: string) => void;
  nav: NavigationState;
  navigateTo: (section: NavSection, options?: Partial<NavigationState>) => void;
  openClient: (clientId: string) => void;
  openSupplier: (supplierId: string) => void;
  openProposal: (proposalId: string) => void;
  openContract: (contractId: string, aba?: string, aditivoId?: string, registroId?: string) => void;
  openDemanda: (demandaId: string) => void;
  contratoDaDemanda: (d: Pick<DemandaJuridica, 'contratoId' | 'validacao'>) => Contract | undefined;
  consultarContratoDaDemanda: (demandaId: string) => void;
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
    dados: { prazoResposta: string }
  ) => string | undefined;
  // D-135: a resposta aceita documentos, sempre opcionais
  concluirPendenciaDoContrato: (
    contractId: string,
    pendingId: string,
    resposta: string,
    anexos?: AnexoSelecionado[]
  ) => string | undefined;
  addContractTratativa: (contractId: string, descricao: string) => void;
  concludeCommercialActivity: (atividadeId: string, resposta: string, anexos?: AnexoSelecionado[]) => string | undefined;
  sendContractToRenegotiation: (contractId: string, motivo: string, justificativa: string, propostaId?: string) => void;

  // Contract CRUD & Lifecycle
  saveContract: (
    contract: Omit<Contract, 'id' | 'numero' | 'aditivos' | 'historico'> & {
      id?: string;
      numero?: string;
    }
  ) => Contract | undefined;
  updateContractStatus: (contractId: string, situacao: ContractStatus, note?: string) => void;
  addContractAttachment: (contractId: string, file: Omit<AttachmentFile, 'id' | 'dataUpload' | 'usuario' | 'simuladoLocal'>) => string;
  // D-119: cadastro complementar do contrato de cliente (mesmo registro). Concluir devolve o que impede a conclusão.
  salvarRascunhoDoComplementar: (contractId: string, dados: DadosDoComplementar) => void;
  concluirComplementar: (contractId: string, dados: DadosDoComplementar) => string[];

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
      | 'encaminhamento'
    > & { encaminhamento: 'Encaminhado' | 'Não encaminhado' }, // D-112: decidido no registro do termo
    anexos?: AnexoSelecionado[] // D-126: documentos anexados no registro, opcionais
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
  // D-130: formalização do reajuste aprovado, sempre pela escolha do usuário. As ações do apostilamento e o
  // encaminhamento aos departamentos devolvem o motivo quando não são feitos.
  escolherFormalizacaoDoReajuste: (adjustmentId: string, forma: FormaDeFormalizacao) => string | undefined;
  confirmarRecebimentoDoApostilamento: (
    contractId: string,
    apostilamentoId: string,
    dados: { anexos: AnexoSelecionado[]; dataRecebimento: string; responsavel: string }
  ) => string | undefined;
  registrarAlteracoesDoApostilamento: (
    contractId: string,
    apostilamentoId: string,
    dados: DadosDoApostilamento
  ) => string | undefined;
  // Formulário único: abre sozinho depois da assinatura do termo aditivo ou do cadastro das alterações
  instrumentoEmEncaminhamento: InstrumentoDoContrato | null;
  abrirEncaminhamentoAosDepartamentos: (instrumento: InstrumentoDoContrato) => void;
  fecharEncaminhamentoAosDepartamentos: () => void;
  enviarEncaminhamentoAosDepartamentos: (dados: DadosDaComunicacao) => ErrosDaComunicacao | undefined;
  marcarNotificacaoComoLida: (notificacaoId: string) => void;
  decidirEncaminhamentoDoAditivo: (
    contractId: string,
    addendumId: string,
    decisao: 'Encaminhado' | 'Não encaminhado',
    nota?: string
  ) => void;
  registrarAssinaturaDoReajuste: (adjustmentId: string, dataAssinatura: string, dataAplicacao: string) => void;
  // D-106 e D-112: tramitação do termo aditivo, a mesma em Controle › Aditivos e no registro do contrato (assumir, também
  // em Contratos Pendentes): assunção, pendências, interrupções, documento elaborado, avanços, devolução e cancelamento;
  // Documento assinado e confirmação da assinatura (D-115: Controle › Aditivos e registro do contrato). Devolvem o
  // motivo quando a ação não é feita.
  assumirAditivo: (contractId: string, addendumId: string) => void;
  congelarAditivo: (contractId: string, addendumId: string, justificativa: string) => string | undefined;
  retomarAditivo: (contractId: string, addendumId: string) => void;
  cancelarAditivo: (contractId: string, addendumId: string, justificativa: string) => string | undefined;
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
  // D-132: a decisão de encerrar abre o planejamento; o checklist só começa depois dele. As ações devolvem o motivo quando
  // não são feitas
  iniciarPlanejamentoDeEncerramento: (contractId: string, motivo: string) => boolean;
  abrirPlanejamento: (contractId: string) => void;
  salvarObrigacaoDeEncerramento: (
    contractId: string,
    dados: DadosDaObrigacaoDeEncerramento,
    referencias: AnexoSelecionado[],
    obrigacaoId?: string
  ) => ErrosDaObrigacao | undefined;
  encaminharObrigacoesDeEncerramento: (contractId: string) => void;
  movimentarObrigacaoDeEncerramento: (contractId: string, obrigacaoId: string, acao: AcaoNaObrigacao) => string | undefined;
  iniciarChecklistDeEncerramento: (contractId: string, justificativaSemObrigacoes?: string) => string | undefined;
  // D-133: central individual
  minhasAtividades: Atividade[];
  movimentacoesDasAtividades: (atividades: Atividade[]) => Movimentacao[]; // D-142: a mais recente primeiro
  registroDaAtividade: (chave: string) => RegistroDaAtividade | undefined;
  abrirAtividade: (chave: string) => void;
  abrirRegistroDaAtividade: (chave: string) => void;
  marcarAvisoComoLido: (avisoId: string) => void;
  // D-134: gestão central de responsáveis, para as atividades de todos os módulos. As ações devolvem o que impediu
  atribuicaoDe: (chaveDaAtividade: string) => AtribuicaoDaAtividade | undefined;
  assumirAtividade: (chaveDaAtividade: string) => Promise<string | undefined>;
  atribuirAtividade: (chaveDaAtividade: string, destino: DestinoDaAtribuicao) => Promise<string | undefined>;
  updateClosureItem: (
    contractId: string,
    itemId: string,
    patch: Partial<ContractClosureChecklistItem>
  ) => void;
  toggleClosureDocBaixa: (contractId: string, docId: string) => void;
  finalizeClosureProcess: (contractId: string, decisaoRegistrada: string) => { ok: boolean; reason?: string };

  // D-120: Demandas Jurídicas. Só a decisão da minuta de Suprimentos (D-124) altera o contrato relacionado.
  cadastrarDemanda: (dados: DadosDaDemanda, arquivos: ArquivoDaDemanda[]) => string | null; // id da nova demanda
  editarDemanda: (demandaId: string, dados: DadosDaDemanda) => boolean;
  // D-121: fluxo sequencial, uma ação por etapa; nenhuma recebe a situação de destino
  iniciarTratativaDaDemanda: (demandaId: string) => void; // Pendente → Em análise
  avancarDemandaParaTratativa: (demandaId: string, observacao: string) => void; // Em análise → Em tratativa
  registrarTratativaNaDemanda: (demandaId: string, titulo: string, descricao: string) => boolean; // D-127: não muda a situação
  anexarNaDemanda: (demandaId: string, arquivo: ArquivoDaDemanda) => void;
  concluirDemanda: (demandaId: string, dados: DadosDaConclusao) => void; // Em tratativa → Concluída
  cancelarDemanda: (demandaId: string, motivo: string) => void;
  // D-124: validação de minuta. Cada encaminhamento de Suprimentos gera uma demanda; a decisão do Jurídico encerra a demanda
  // e muda a situação do contrato.
  encaminharMinuta: (contractId: string, dados: DadosDoEncaminhamento) => boolean;
  decidirValidacaoDaMinuta: (demandaId: string, dados: DadosDaDecisao) => boolean;

  // D-138: Solicitações. O solicitante só alcança as próprias; o departamento, a que originou o registro dele
  cadastrarSolicitacao: (templateId: string, dados: DadosDaSolicitacao) => string | null; // id da nova solicitação
  responderSolicitacao: (solicitacaoId: string, texto: string, anexos: AnexoSelecionado[]) => boolean;
  cancelarSolicitacao: (solicitacaoId: string, motivo: string) => boolean; // D-139
  solicitacaoDaDemanda: (d: Pick<DemandaJuridica, 'solicitacaoId'>) => SolicitacaoAcompanhada | undefined;
  escreverAoSolicitante: (
    demandaId: string,
    tipo: 'Pedido de informações' | 'Resposta do departamento',
    texto: string,
    anexos: AnexoSelecionado[]
  ) => boolean;
  salvarTemplate: (dados: DadosDoTemplate, templateId?: string) => boolean;

  // Parameterized Checklist Template
  saveChecklistTemplateItem: (item: Omit<ClosureChecklistTemplateItem, 'id'> & { id?: string }) => void;
  deleteChecklistTemplateItem: (id: string) => void;
}

// D-132: pessoas dos departamentos com módulo, as únicas nas listas de responsáveis que já existiam. D-134: o Administrador
// gerencia as atribuições, mas não é de um departamento que receba atividades
const OPERADORES = SEED_USERS.filter((u) => operaModulos(u) && !u.administrador);

const SEM_ACESSO_AS_PENDENCIAS = 'Seu perfil não tem acesso às pendências deste contrato.';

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
  demandas: SEED_DEMANDAS,
  encaminhamentos: [],
  notificacoes: [],
  avisosDeAtividade: [],
  atribuicoes: [],
  solicitacoes: [],
  templates: SEED_TEMPLATES,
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
  const adjustments = (saved.adjustments ?? []).map(migrarReajuste);
  const migrado = completarCondicoesEstruturadas({
    ...saved,
    // D-135: a atividade não respondida, antes "Aberta", é "Pendente"
    atividades: (saved.atividades ?? []).map((a) => ((a.situacao as string) === 'Aberta' ? { ...a, situacao: 'Pendente' } : a)),
    encaminhamentos: saved.encaminhamentos ?? [],
    notificacoes: saved.notificacoes ?? [],
    avisosDeAtividade: saved.avisosDeAtividade ?? [],
    atribuicoes: saved.atribuicoes ?? [],
    // D-120: dados salvos antes das Demandas Jurídicas recebem as demandas de demonstração. D-121: as já gravadas
    // passam ao fluxo sequencial
    demandas: saved.demandas
      ? atualizarDemandasSalvas(saved.demandas, { usuario: 'Sistema', data: agoraLocal(), novoId: uid })
      : SEED_DEMANDAS,
    adjustments,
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
    // D-116: a situação de reajuste e de aditivo vem dos processos ativos, já com os aditivos migrados
    contracts: saved.contracts.map((c) => migrarSituacaoOperacional({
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
      // D-111: decisão por termo aditivo já cumprida (todos os aditivos da continuidade assinados) antes desta regra
      ...(c.decisaoContinuidade === 'Termo aditivo' &&
      (c.aditivos ?? []).some((a) => !a.reajusteId) &&
      !aditivoDaContinuidadeEmAndamento(c.aditivos)
        ? {
            decisaoContinuidade: 'Pendente de análise' as const,
            decisaoContinuidadeNota: undefined,
            ...(c.aditivos.some((a) => !a.reajusteId && a.novaDataTermino && a.novaDataTermino === c.dataTermino)
              ? { manifestacaoAtendida: c.dataLimiteManifestacao }
              : {}),
          }
        : {}),
      // Tratativas de exemplo só entram em contrato que ainda não tem nenhuma (não substituem registros reais)
      tratativas: c.tratativas ?? SEED_TRATATIVAS_DE_EXEMPLO[c.id],
      aditivos: (c.aditivos ?? []).map((a) => ({
        ...a,
        situacaoFormalizacao: SITUACAO_ANTIGA_DO_ADITIVO[a.situacaoFormalizacao] ?? a.situacaoFormalizacao,
      })),
    }, adjustments, { data: nowTimestamp(), novoId: uid })),
  });
  // D-123: dados salvos antes de Suprimentos recebem os contratos e as demandas de demonstração. D-124: as rodadas gravadas
  // numa demanda só passam a ter uma demanda cada. D-125: a validação em tratativa volta para a análise
  const atual = separarRodadasSalvas(incluirExemplosDeSuprimentos(migrado, generateUniqueSequenceCode), generateUniqueSequenceCode, {
    usuario: 'Sistema',
    data: agoraLocal(),
    novoId: uid,
  });
  // D-138: dados salvos antes de Solicitações recebem os templates e as solicitações de demonstração
  return saved.solicitacoes ? atual : incluirExemplosDeSolicitacoes({ ...atual, templates: SEED_TEMPLATES }, generateUniqueSequenceCode, SEED_USERS);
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

// D-134: uma mudança de responsável por vez, inclusive entre abas abertas do mesmo navegador
const umaPorVez = <T,>(acao: () => T): Promise<T> =>
  navigator.locks
    ? (navigator.locks.request('estos-atribuicao', async () => acao()) as Promise<T>)
    : Promise.resolve().then(acao);

/** O estado gravado por último, que pode ser o de outra aba. */
const estadoGravado = (): EstOSState | undefined => {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    return salvo ? { ...initialState, ...(JSON.parse(salvo) as EstOSState) } : undefined;
  } catch {
    return undefined;
  }
};

const estadoInicial = (): EstOSState =>
  incluirExemplosDeSolicitacoes(
    incluirExemplosDeSuprimentos(completarCondicoesEstruturadas(initialState), generateUniqueSequenceCode),
    generateUniqueSequenceCode,
    SEED_USERS
  );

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
  'Solicitar encerramento',
  'Planejamento de encerramento',
  'Em encerramento',
  'Encerrado',
];

export const EstOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setEstado] = useState<EstOSState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return migrarEstadoSalvo(JSON.parse(saved) as EstOSState);
      }
    } catch {
      // ignore storage errors
    }
    return estadoInicial();
  });

  const [currentUserId, setCurrentUserId] = useState<string>(SEED_USERS[0].id);
  const currentUser = SEED_USERS.find((u) => u.id === currentUserId) || SEED_USERS[0];
  const soMinhasAtividades = !operaModulos(currentUser);
  const podeOperarContratos = !soMinhasAtividades && currentUser.area !== 'Comercial';
  const administrador = Boolean(currentUser.administrador); // D-134: opera as telas de todos os departamentos
  const podeOperarDemandas = currentUser.area === 'Jurídico' || administrador;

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
  // O Administrador vê os contratos de Suprimentos na tela de Suprimentos, sem misturá-los às do Jurídico
  const podeOperarSuprimentos = currentUser.area === 'Suprimentos' || (administrador && nav.section === 'suprimentos-contratos');

  // D-134: toda mudança nos registros passa por aqui. Se o responsável de alguma atividade mudou, em qualquer módulo, o
  // histórico central e o aviso do sino entram no mesmo passo
  const setState = (mudanca: EstOSState | ((prev: EstOSState) => EstOSState)) =>
    setEstado((prev) =>
      registrarAtribuicoes(
        prev,
        typeof mudanca === 'function' ? mudanca(prev) : mudanca,
        { usuario: currentUser.nome, data: agoraLocal(), novoId: uid },
        SEED_USERS
      )
    );

  // D-123: os contratos geridos por Suprimentos não aparecem nas telas das outras áreas, nem as obrigações, os reajustes
  // e os documentos deles. O Jurídico consulta só o contrato encaminhado, pela demanda (contratoDaDemanda).
  const visiveis = useMemo(() => {
    if (podeOperarSuprimentos) return {};
    const ocultos = new Set(state.contracts.filter(contratoDeSuprimentos).map((c) => c.id));
    if (ocultos.size === 0) return {};
    const daArea = (x: { contratoId: string }) => !ocultos.has(x.contratoId);
    return {
      contracts: state.contracts.filter((c) => !ocultos.has(c.id)),
      obligations: state.obligations.filter(daArea),
      adjustments: state.adjustments.filter(daArea),
      controlledDocs: state.controlledDocs.filter(daArea),
    };
  }, [state, podeOperarSuprimentos]);

  const geridoPorOutraArea = (contractId: string): boolean => {
    const c = state.contracts.find((x) => x.id === contractId);
    return !administrador && Boolean(c) && contratoDeSuprimentos(c) !== podeOperarSuprimentos;
  };
  const podeOperarContrato = (contractId: string): boolean => podeOperarContratos && !geridoPorOutraArea(contractId);

  // D-133: as atividades de todos os módulos, lidas dos registros. Cada pessoa só recebe as próprias
  const todasAsAtividades = useMemo(
    () => atividadesDosRegistros(state),
    [state.contracts, state.obligations, state.demandas, state.atividades]
  );
  // D-137: e os processos em que a pessoa já é a responsável. Estes não entram na gestão de atribuições
  const dosProcessos = useMemo(
    () => atividadesDosProcessos(state),
    [state.contracts, state.adjustments, state.controlledDocs, state.proposals, state.opportunities, state.clients, state.solicitacoes, state.demandas]
  );
  // D-138: cada pessoa só recebe as solicitações que ela mesma cadastrou
  const minhasSolicitacoes = useMemo(
    () => state.solicitacoes.filter((s) => s.solicitanteId === currentUser.id).map((s) => acompanhar(s, state)),
    [state.solicitacoes, state.demandas, currentUser]
  );
  const minhasAtividades = useMemo(
    () => daPessoa([...todasAsAtividades, ...dosProcessos], currentUser),
    [todasAsAtividades, dosProcessos, currentUser]
  );
  const porChave = useMemo(() => new Map(todasAsAtividades.map((a) => [a.chave, a])), [todasAsAtividades]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  // D-130: instrumento com o formulário de encaminhamento aos departamentos aberto
  const [instrumentoEmEncaminhamento, setInstrumentoEmEncaminhamento] = useState<InstrumentoDoContrato | null>(null);

  const recebido = useRef<EstOSState | null>(null);
  useEffect(() => {
    if (state === recebido.current) return; // já gravado pela aba que fez a mudança
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // D-134: o que é gravado em outra aba do EstOS aparece aqui na hora (ex.: a atividade que alguém acabou de assumir)
  useEffect(() => {
    const receber = (e: StorageEvent) => {
      const salvo = e.key === STORAGE_KEY && e.newValue ? estadoGravado() : undefined;
      if (!salvo) return;
      recebido.current = salvo;
      setEstado(salvo);
    };
    window.addEventListener('storage', receber);
    return () => window.removeEventListener('storage', receber);
  }, []);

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

  // D-116: toda movimentação de reajuste ou de termo aditivo passa por aqui; se a situação do contrato mudar, o
  // histórico recebe um evento próprio
  const comSituacaoRegistrada = (
    antes: EstOSState,
    depois: EstOSState,
    contratoId: string,
    processo: string,
    data: string
  ): EstOSState => registrarMudancaDeSituacao(antes, depois, contratoId, { processo, usuario: currentUser.nome, data, novoId: uid });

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

  // ---------- D-134: gestão central de responsáveis ----------

  const atribuicaoDe: EstOSContextValue['atribuicaoDe'] = (chaveDaAtividade) => {
    const atividade = porChave.get(chaveDaAtividade);
    if (!atividade) return undefined;
    const contrato = state.contracts.find((c) => c.id === atividade.contratoId);
    const aberta = atividadeEmAberto(atividade);
    return {
      atividade,
      podeAssumir: !erroAoAssumir(currentUser, atividade),
      podeAtribuir: aberta && gerenciaDepartamento(currentUser, atividade.departamento),
      podeExecutar: aberta && !erroAoExecutar(currentUser, atividade),
      departamentos: administrador ? departamentosPossiveis(atividade, contrato) : [atividade.departamento],
      historico: historicoDaAtividade(atividade, state.atribuicoes),
    };
  };

  /** O que impede a pessoa de executar a atividade. Conferido na ação, e não só na tela. */
  const impedeExecucao = (chaveDaAtividade: string): string | undefined => {
    const atividade = porChave.get(chaveDaAtividade);
    return atividade ? erroAoExecutar(currentUser, atividade) : undefined;
  };
  const avisarSemPermissao = (description: string) => notify({ type: 'warning', title: 'Ação não permitida', description });

  // Caminho único da mudança de responsável. Confere e grava sobre o estado mais recente, uma mudança por vez: se duas
  // pessoas assumirem ao mesmo tempo, a segunda encontra a atividade já com responsável. Só o responsável (e, na
  // transferência do Administrador, o departamento) muda no registro original.
  const mudarResponsavel = (
    chaveDaAtividade: string,
    destinoDe: (a: Atividade) => DestinoDaAtribuicao,
    impedeEm: (a: Atividade, destino: DestinoDaAtribuicao, contrato?: Contract) => string | undefined,
    titulo: (a: Atividade) => string
  ): Promise<string | undefined> =>
    umaPorVez(() => {
      const atual = estadoGravado() ?? state;
      const atividade = atividadesDosRegistros(atual).find((a) => a.chave === chaveDaAtividade);
      const destino = atividade && destinoDe(atividade);
      const erro =
        atividade && destino
          ? impedeEm(atividade, destino, atual.contracts.find((c) => c.id === atividade.contratoId))
          : 'Atividade não encontrada.';
      if (!atividade || !destino || erro) {
        setEstado(atual); // a tela passa a mostrar quem ficou com a atividade
        notify({ type: 'warning', title: 'Responsável não alterado', description: erro });
        return erro;
      }
      const autor = { usuario: currentUser.nome, data: agoraLocal(), novoId: uid };
      const novo = registrarAtribuicoes(
        atual,
        { ...atual, ...gravarAtribuicao(atual, atividade, destino, autor) },
        autor,
        SEED_USERS,
        destino.motivo
      );
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(novo));
      } catch {
        // ignore storage quota errors
      }
      setEstado(novo);
      notify({
        type: 'success',
        title: titulo(atividade),
        description: `${atividade.descricao} · ${
          destino.responsavel ? `responsável: ${destino.responsavel}` : `disponível para ${destino.departamento} assumir`
        }`,
      });
      return undefined;
    });

  const assumirAtividade: EstOSContextValue['assumirAtividade'] = (chaveDaAtividade) =>
    mudarResponsavel(
      chaveDaAtividade,
      (a) => ({ departamento: a.departamento, responsavel: currentUser.nome }),
      (a) => erroAoAssumir(currentUser, a),
      () => 'Atividade assumida'
    );

  const atribuirAtividade: EstOSContextValue['atribuirAtividade'] = (chaveDaAtividade, destino) => {
    const limpo = { ...destino, responsavel: destino.responsavel || undefined, motivo: destino.motivo?.trim() || undefined };
    return mudarResponsavel(
      chaveDaAtividade,
      () => limpo,
      (a, d, contrato) => erroAoAtribuir(currentUser, a, d, SEED_USERS, contrato),
      (a) => (a.responsavel || a.departamento !== limpo.departamento ? 'Atividade transferida' : 'Responsável atribuído')
    );
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setEstado(estadoInicial()); // os dados iniciais não são atribuições novas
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
      selectedDemandaId: options?.selectedDemandaId ?? null,
      selectedSolicitacaoId: options?.selectedSolicitacaoId ?? null,
      planejamentoAberto: options?.planejamentoAberto ?? false,
      selectedAtividadeId: options?.selectedAtividadeId ?? null,
      registroEmFoco: options?.registroEmFoco ?? null,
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
      registroEmFoco: null,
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
    notify(
      soMinhasAtividades
        ? {
            type: 'warning',
            title: 'Acesso restrito',
            description: 'Seu departamento acompanha as próprias tarefas em Minhas Atividades.',
          }
        : currentUser.area === 'Comercial'
        ? {
            type: 'warning',
            title: 'Acesso restrito ao Jurídico',
            description:
              'O Comercial acompanha a situação do contrato pela proposta. Cadastro, complementação e edição são feitos pelo Jurídico.',
          }
        : {
            // D-123
            type: 'warning',
            title: podeOperarSuprimentos ? 'Contrato gerido pelo Jurídico' : 'Contrato gerido por Suprimentos',
            description: podeOperarSuprimentos
              ? 'Suprimentos opera só os contratos cadastrados em Contratos de Fornecedores.'
              : 'O Jurídico consulta os dados e a minuta pela demanda encaminhada, sem alterar o contrato.',
          }
    );

  const avisarSignatariosPendentes = () =>
    notify({
      type: 'warning',
      title: 'Signatários não confirmados',
      description:
        'Confirme os signatários do cliente no cadastro do contrato antes de seguir para a etapa de assinatura.',
    });

  // D-124: até a assinatura, a situação do contrato de Suprimentos não é escolhida por ninguém
  const avisarSituacaoAutomatica = () =>
    notify({
      type: 'warning',
      title: 'Situação automática',
      description: 'Até a assinatura, a situação muda só pelo encaminhamento ao Jurídico e pela decisão dele sobre a minuta.',
    });

  // D-132
  const avisarEncerramentoPorEtapas = () =>
    notify({
      type: 'warning',
      title: 'Encerramento por etapas',
      description: 'O encerramento começa na Análise de Continuidade e passa pelo planejamento e pelo checklist.',
    });

  // D-119 e D-128: o contrato de cliente e o de Suprimentos só passam a Vigente com o cadastro complementar concluído
  const avisarComplementarPendente = (c: Contract) => {
    const { faltando } = progressoDoComplementar(c);
    notify({
      type: 'warning',
      title: 'Cadastro complementar pendente',
      description:
        faltando.length > 0
          ? `O contrato não pode avançar para Vigente. Falta: ${faltando.map((r) => r.rotulo).join(', ')}.`
          : 'As informações estão preenchidas. Conclua o cadastro complementar para avançar para Vigente.',
    });
  };

  const openContract = (contractId: string, aba?: string, aditivoId?: string, registroId?: string) => {
    if (!podeOperarContrato(contractId)) {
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
      // Recém-cadastrado, o contrato ainda não está no estado desta função
      section: contract ? secaoDoContrato(contract) : podeOperarSuprimentos ? 'suprimentos-contratos' : 'juridico-contratos',
      contractsTab: contract?.tipoParte || prev.contractsTab,
      selectedContractId: contractId,
      abaDoContrato: aba ?? null,
      aditivoDoContrato: aditivoId ?? null,
      registroEmFoco: registroId ?? null,
      cadastroDaSolicitacaoId: null,
      planejamentoAberto: false,
      selectedDemandaId: null,
      selectedClientId: null,
      selectedSupplierId: null,
      selectedProposalId: null,
    }));
  };

  // D-124: Suprimentos consulta as demandas dos próprios contratos sem sair de Contratos de Fornecedores
  const openDemanda = (demandaId: string) => {
    const demanda = state.demandas.find((d) => d.id === demandaId);
    if (podeOperarSuprimentos && !podeOperarDemandas && demanda?.validacao)
      navigateTo('suprimentos-contratos', { selectedContractId: demanda.contratoId, selectedDemandaId: demandaId });
    else navigateTo('juridico-demandas', { selectedDemandaId: demandaId });
  };

  // D-123: o contrato relacionado à demanda. O de Suprimentos só é lido quando a demanda veio dele.
  const contratoDaDemanda: EstOSContextValue['contratoDaDemanda'] = (d) => {
    const c = d.contratoId ? state.contracts.find((x) => x.id === d.contratoId) : undefined;
    return c && (!contratoDeSuprimentos(c) || (d.validacao && (podeOperarDemandas || podeOperarSuprimentos))) ? c : undefined;
  };

  // Registro original do contrato encaminhado, em consulta, sem sair de Demandas Jurídicas
  const consultarContratoDaDemanda = (demandaId: string) => {
    const demanda = state.demandas.find((d) => d.id === demandaId);
    if (!demanda?.validacao || !contratoDaDemanda(demanda)) return avisarAcessoRestrito();
    navigateTo('juridico-demandas', { selectedDemandaId: demanda.id, selectedContractId: demanda.contratoId });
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
            prazosEntregaComercial: entregaDaProposta(prop) || undefined,
            garantiasComercial: garantiaDaProposta(prop) || undefined,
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
      prazosEntregaComercial: entregaDaProposta(prop) || undefined,
      garantiasComercial: garantiaDaProposta(prop) || undefined,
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
    if (!podeOperarContrato(contractId)) {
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
  // D-128: no contrato de Suprimentos a pendência pode ser aberta em qualquer situação e não a altera: a minuta segue
  // para o Jurídico mesmo com pendências abertas.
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
    if (geridoPorOutraArea(contractId)) return SEM_ACESSO_AS_PENDENCIAS;
    if (!departamentosDaPendencia(contrato).includes(departamento)) {
      return 'O que depende do Jurídico vai pelo encaminhamento da minuta.';
    }
    // D-134: o responsável é opcional; sem ele, a pendência fica disponível para o departamento assumir
    const responsavel = dados.responsavel?.trim() || undefined;
    const foraDoDepartamento = erroDoResponsavelInicial(responsavel, departamento, SEED_USERS);
    if (foraDoDepartamento) return foraDoDepartamento;
    const interrompe = !contratoDeSuprimentos(contrato);
    const timestamp = nowTimestamp();
    const pendenciaId = uid('pend');
    let atividade: CommercialActivity | undefined;
    if (departamento === 'Comercial') {
      atividade = {
        id: uid('atv'),
        contratoId: contractId,
        pendenciaId,
        propostaId: contrato.propostaOrigemId && state.proposals.find((p) => p.id === contrato.propostaOrigemId)?.id,
        responsavel: responsavel ?? '',
        descricao: clean,
        situacao: 'Pendente', // D-135
        criadaEm: timestamp,
        criadaPor: currentUser.nome,
        ...(interrompe ? {} : { contratoDeSuprimentos: getContractDisplayCode(contrato) }),
      };
    }
    const destino = `${departamento} (${rotuloDoResponsavel(responsavel)})`;
    const resumo = `Para ${destino} · prazo de resposta ${formatDateBR(prazo)}${
      atividade ? ' · atividade criada no CRM' : ''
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
          historico: [eventoDaPendencia('Pendência registrada', `${resumo}\nStatus: Pendente`, timestamp)],
        };
        const jaPendente = c.situacao === 'Informações pendentes';
        return {
          ...c,
          ...(interrompe
            ? {
                situacao: 'Informações pendentes' as const,
                situacaoAntesDaPendencia: jaPendente ? c.situacaoAntesDaPendencia : c.situacao,
              }
            : {}),
          pendenciasComercial: [entry, ...(c.pendenciasComercial || [])],
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: `Pendência registrada para ${departamento}`,
              detalhe: `${clean} · ${resumo}.${jaPendente || !interrompe ? '' : ` Situação: ${c.situacao} → Informações pendentes.`}`,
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

  // D-107: alteração do prazo de resposta, registrada no histórico da pendência. D-134: o responsável muda só pela gestão
  // central (atribuirAtividade)
  const atualizarPendenciaDoContrato: EstOSContextValue['atualizarPendenciaDoContrato'] = (contractId, pendingId, dados) => {
    const prazo = dados.prazoResposta;
    if (!prazo || !hasValidDate(prazo)) return 'Informe um prazo de resposta válido.';
    const contrato = state.contracts.find((c) => c.id === contractId);
    const alvo = (contrato?.pendenciasComercial || []).find((p) => p.id === pendingId);
    if (!contrato || !alvo) return 'Pendência não encontrada.';
    if (geridoPorOutraArea(contractId)) return SEM_ACESSO_AS_PENDENCIAS;
    if (alvo.resolvida) return 'A pendência já foi concluída.';
    if (prazo === alvo.prazoResposta) return 'Nenhuma alteração no prazo.';
    const timestamp = nowTimestamp();
    const detalhe = `Prazo: ${alvo.prazoResposta ? formatDateBR(alvo.prazoResposta) : 'não definido'} → ${formatDateBR(prazo)}`;
    setState((prev) => ({
      ...prev,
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
  // Sem outras pendências abertas, o contrato volta para a etapa em que estava. D-135: caminho único das duas janelas de
  // resposta (atividade do CRM e pendência), com documentos opcionais
  const responderPendencia = (
    contractId: string,
    pendingId: string,
    resposta: string,
    anexos: AnexoSelecionado[],
    peloCrm: boolean
  ): string | undefined => {
    const clean = resposta.trim();
    if (!clean) return 'O campo Resposta é obrigatório.';
    const contrato = state.contracts.find((c) => c.id === contractId);
    const alvo = (contrato?.pendenciasComercial || []).find((p) => p.id === pendingId);
    if (!contrato || !alvo) return 'Pendência não encontrada.';
    if (alvo.resolvida) return 'A pendência já foi concluída.';
    // D-133 e D-134: responde quem é responsável, mesmo sem abrir o contrato, o gestor do departamento ou o Administrador
    const impede = impedeExecucao(chaveDaPendencia(alvo));
    if (impede) return impede;
    const timestamp = nowTimestamp();
    const autor = { usuario: currentUser.nome, data: timestamp, novoId: uid };
    const documentos = anexos.map((a) => documentoAnexado(a, 'Documento da resposta', alvo.anexos ?? [], autor));
    const evento = [
      peloCrm ? `Resposta do Comercial no CRM: ${clean}` : clean,
      ...(documentos.length > 0 ? [`Documentos: ${documentos.map((d) => d.nome).join(', ')}`] : []),
      'Status: Pendente → Concluída',
    ].join('\n');
    // Se a pendência foi reaberta, os documentos da resposta anterior continuam guardados
    const comDocumentos = (anteriores?: AttachmentFile[]) =>
      documentos.length > 0 ? { anexos: [...documentos, ...(anteriores ?? [])] } : {};
    let retomou: ContractStatus | undefined;
    setState((prev) => ({
      ...prev,
      atividades: prev.atividades.map((a) =>
        a.id === alvo.atividadeId && a.situacao !== 'Concluída'
          ? {
              ...a,
              situacao: 'Concluída',
              resposta: clean,
              ...comDocumentos(a.anexos),
              concluidaEm: timestamp,
              concluidaPor: currentUser.nome,
            }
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
                  ...comDocumentos(p.anexos),
                  respondidaEm: timestamp,
                  respondidaPor: currentUser.nome,
                  historico: [eventoDaPendencia('Pendência concluída', evento, timestamp), ...(p.historico || [])],
                }
          ),
          historico: [
            {
              id: uid('hc'),
              data: timestamp,
              usuario: currentUser.nome,
              acao: peloCrm ? 'Resposta do Comercial registrada' : `Pendência concluída (${departamentoDaPendencia(alvo)})`,
              detalhe: `${alvo.descricao} → ${clean}`,
              ...(documentos.length > 0 ? { anexoIds: documentos.map((d) => d.id) } : {}),
            },
            ...c.historico,
          ],
        };
        const final = retomarSeSemPendencias(comResposta, timestamp);
        if (final.situacao !== comResposta.situacao) retomou = final.situacao;
        return final;
      }),
    }));
    const registrado =
      documentos.length === 0
        ? 'Resposta registrada'
        : `Resposta registrada com ${documentos.length} ${documentos.length === 1 ? 'documento' : 'documentos'}`;
    notify({
      type: 'success',
      title: peloCrm ? 'Atividade concluída' : 'Pendência concluída',
      description: retomou
        ? `${registrado}. Sem outras pendências, o contrato voltou para "${retomou}".`
        : `${registrado} no histórico ${peloCrm ? '' : 'da pendência e '}do contrato.`,
    });
    return undefined;
  };

  const concluirPendenciaDoContrato: EstOSContextValue['concluirPendenciaDoContrato'] = (
    contractId,
    pendingId,
    resposta,
    anexos = []
  ) => responderPendencia(contractId, pendingId, resposta, anexos, false);

  // Resposta do Comercial, pela tela Atividades
  const concludeCommercialActivity: EstOSContextValue['concludeCommercialActivity'] = (atividadeId, resposta, anexos = []) => {
    const atividade = state.atividades.find((a) => a.id === atividadeId);
    return atividade
      ? responderPendencia(atividade.contratoId, atividade.pendenciaId, resposta, anexos, true)
      : 'Atividade não encontrada.';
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
    if (geridoPorOutraArea(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    // D-134: reabrir continua com quem gere o contrato; marcar como concluída é execução
    const alvo = state.contracts.find((c) => c.id === contractId)?.pendenciasComercial?.find((p) => p.id === pendingId);
    const impede = alvo && !alvo.resolvida ? impedeExecucao(chaveDaPendencia(alvo)) : undefined;
    if (impede) return avisarSemPermissao(impede);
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
                  eventoDaPendencia(
                    nextResolved ? 'Pendência marcada como concluída' : 'Pendência reaberta',
                    nextResolved ? 'Status: Pendente → Concluída' : 'Status: Concluída → Pendente',
                    timestamp
                  ),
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
      } else if (
        !contratoDeSuprimentos(atualizado) &&
        atualizado.situacao !== 'Informações pendentes' &&
        estaEmPendentes(atualizado)
      ) {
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
            : { ...a, situacao: 'Pendente', concluidaEm: undefined, concluidaPor: undefined }
        ),
      };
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

  const registroDoArquivo = (a: AttachmentFile): HistoryLog => ({
    id: uid('hc'),
    data: nowTimestamp(),
    usuario: currentUser.nome,
    acao: `Arquivo anexado (simulado): ${a.nome}`,
    detalhe: `${a.categoria} · ${a.versao}`,
  });

  const saveContract: EstOSContextValue['saveContract'] = (payload) => {
    if (payload.id ? !podeOperarContrato(payload.id) : !podeOperarContratos) {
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
    if (registroAtual && vigenciaBloqueada(registroAtual, payload.situacao)) {
      avisarComplementarPendente(registroAtual);
      return undefined;
    }
    if (registroAtual && mudancaManualBloqueada(registroAtual, payload.situacao)) {
      avisarSituacaoAutomatica();
      return undefined;
    }
    if (registroAtual && encerramentoManualBloqueado(registroAtual, payload.situacao)) {
      avisarEncerramentoPorEtapas();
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
          // D-119: documentos anexados no pré-cadastro
          const registrosDeArquivo = payload.arquivos
            .filter((a) => !c.arquivos.some((x) => x.id === a.id))
            .map(registroDoArquivo);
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
            // Itens e totais acompanham as propostas só quando os vínculos mudam. D-119: sem proposta, no pré-cadastro,
            // os itens são os informados pelo Jurídico
            itens:
              mudouVinculo || c.tipoParte !== 'Cliente' || (vinculos.length === 0 && estaEmPendentes(c))
                ? payload.itens
                : c.itens,
            totaisPorMoeda: mudouVinculo ? payload.totaisPorMoeda : c.totaisPorMoeda,
            // D-119: com proposta vinculada, a oportunidade é a da proposta; sem proposta, a escolhida no pré-cadastro
            oportunidadeOrigemId:
              mudouVinculo || (c.tipoParte === 'Cliente' && vinculos.length === 0)
                ? payload.oportunidadeOrigemId
                : c.oportunidadeOrigemId,
            dataEncaminhamento: c.dataEncaminhamento,
            responsavelEncaminhamento: c.responsavelEncaminhamento,
            responsavelComercialOrigem:
              mudouVinculo || c.tipoParte === 'Cliente' ? payload.responsavelComercialOrigem : c.responsavelComercialOrigem,
            cadastroComplementar: complementarNaMudanca(c, payload.situacao),
            dataAprovacaoProposta: c.dataAprovacaoProposta,
            historico: [
              ...registrosDeVinculo,
              ...registrosDeArquivo,
              {
                id: uid('hc'),
                data: nowTimestamp(),
                usuario: currentUser.nome,
                acao: generatedNumeroOnFormalize
                  ? `Complementação jurídica salva e contrato numerado (${generatedNumeroOnFormalize})`
                  : payload.cadastroConcluido && !c.cadastroConcluido
                  ? c.tipoParte === 'Cliente'
                    ? 'Pré-cadastro do contrato concluído pelo Jurídico'
                    : 'Cadastro do contrato concluído pelo Jurídico'
                  : 'Dados contratuais complementados / atualizados',
                detalhe: [`Situação: ${payload.situacao}`, ...alteracoesDoCadastro(c, { ...c, ...payload })].join(' · '),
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
                        acao: `Condições de pagamento formalizadas ${contratoDeSuprimentos(c) ? 'por Suprimentos' : 'pelo Jurídico'}`,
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
        title: !concluiCadastroAgora
          ? 'Contrato atualizado'
          : payload.tipoParte === 'Cliente'
          ? 'Pré-cadastro concluído'
          : 'Cadastro concluído',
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

    // D-118: todo contrato cadastrado manualmente nasce em "Solicitação pendente", com o código da solicitação.
    // O número CT/CF só é gerado quando o contrato avança para "Em elaboração".
    // D-124: o de Suprimentos não passa pela solicitação ao Jurídico; nasce em "Pendente de análise", já com o número CF.
    const porSuprimentos = podeOperarSuprimentos;
    const codigoDoCadastro = porSuprimentos
      ? generateUniqueSequenceCode('CF-2026', state.contracts.map((c) => c.numero), 4)
      : generateUniqueSequenceCode(
          'SOL-2026',
          state.contracts.map((c) => c.numeroSolicitacao || ''),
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
      ...(porSuprimentos
        ? { gestao: 'Suprimentos' as const, situacao: 'Pendente de análise' as const, numero: codigoDoCadastro, cadastroConcluido: true }
        : { situacao: 'Solicitação pendente' as const, numero: '', numeroSolicitacao: codigoDoCadastro }),
      aditivos: [],
      historico: [
        ...(parcelasIniciais.detalhes.length > 0
          ? [
              {
                id: uid('hc'),
                data: nowTimestamp(),
                usuario: currentUser.nome,
                acao: `Condições de pagamento formalizadas ${porSuprimentos ? 'por Suprimentos' : 'pelo Jurídico'}`,
                detalhe: parcelasIniciais.detalhes.join(' '),
              },
            ]
          : []),
        ...payload.arquivos.map(registroDoArquivo),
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
            : porSuprimentos
            ? 'Contrato cadastrado por Suprimentos'
            : 'Contrato cadastrado diretamente no Jurídico',
          detalhe: `${codigoDoCadastro} — ${payload.titulo}${sufixoPropostas}`,
        },
      ],
    };

    setState((prev) => {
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
      description: `${codigoDoCadastro} — ${created.titulo}`,
    });
    return created;
  };

  const updateContractStatus = (contractId: string, situacao: ContractStatus, note?: string) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    const contratoAtual = state.contracts.find((c) => c.id === contractId);
    if (contratoAtual && assinaturaBloqueadaPorSignatarios(contratoAtual, situacao)) {
      avisarSignatariosPendentes();
      return;
    }
    if (contratoAtual && vigenciaBloqueada(contratoAtual, situacao)) {
      avisarComplementarPendente(contratoAtual);
      return;
    }
    if (contratoAtual && mudancaManualBloqueada(contratoAtual, situacao)) {
      avisarSituacaoAutomatica();
      return;
    }
    if (encerramentoManualBloqueado(contratoAtual, situacao)) {
      avisarEncerramentoPorEtapas();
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
          !contratoDeSuprimentos(c) && (situacao === 'Em análise' || CONTRACT_FORMALIZATION_STATUSES.includes(situacao))
            ? c.responsavelJuridico || currentUser.nome
            : c.responsavelJuridico;

        return {
          ...c,
          numero: resolvedNumero,
          responsavelJuridico: assignedJur,
          situacao,
          cadastroComplementar: complementarNaMudanca(c, situacao),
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
  ): string => {
    if (geridoPorOutraArea(contractId)) {
      avisarAcessoRestrito();
      return '';
    }
    const id = uid('ca');
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) => {
        if (c.id !== contractId) return c;
        const newFile: AttachmentFile = {
          ...file,
          id,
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
    return id;
  };

  // ---------- D-119: cadastro complementar do contrato de cliente e, na D-128, do contrato de Suprimentos ----------

  // O rascunho fica no próprio contrato e não muda os dados dele; a situação continua a mesma.
  const salvarRascunhoDoComplementar: EstOSContextValue['salvarRascunhoDoComplementar'] = (contractId, dados) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato || !usaCadastroComplementar(contrato)) return;
    const agora = nowTimestamp();
    const { feitos, total } = progressoDoComplementar(contrato, dados);
    const progresso = `${feitos} de ${total} informações obrigatórias preenchidas.`;
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              cadastroComplementar: {
                situacao: 'Rascunho',
                rascunho: rascunhoDosDados(c, dados),
                salvoEm: agora,
                salvoPor: currentUser.nome,
              },
              historico: [
                {
                  id: uid('hc'),
                  data: agora,
                  usuario: currentUser.nome,
                  acao: 'Cadastro complementar salvo como rascunho',
                  detalhe: progresso,
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({
      type: 'success',
      title: 'Rascunho salvo',
      description: `${getContractDisplayCode(contrato)} · ${progresso}`,
    });
  };

  // Conclui o cadastro complementar (exigido para a vigência) ou, depois dela, atualiza os dados definitivos. O contrato
  // é o mesmo registro; os valores substituídos ficam no histórico e a condição negociada, em referenciaComercial.
  // D-128 e D-143: em Pendente de assinatura, a conclusão é a própria passagem para Vigente, na mesma gravação.
  const concluirComplementar: EstOSContextValue['concluirComplementar'] = (contractId, dados) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return ['Seu perfil não tem acesso ao cadastro do contrato.'];
    }
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato || !usaCadastroComplementar(contrato)) return ['Contrato não encontrado.'];
    const propostas = propostasResolvidas(contrato, state.proposals);
    const { faltando } = progressoDoComplementar(contrato, dados);
    const jaConcluido = contrato.cadastroComplementar?.situacao === 'Concluído';
    const erros = [
      ...(exigeObrigatorios(contrato) ? faltando.map((r) => `${r.secao}: ${r.rotulo}`) : []),
      ...errosDoComplementar(contrato, dados, propostas),
    ];
    if (erros.length > 0) return erros;
    const agora = nowTimestamp();
    const { campos, alteracoes } = aplicarComplementar(contrato, dados, propostas, { usuario: currentUser.nome, agora });
    const concluiAgora = !jaConcluido && faltando.length === 0;
    const passaAVigente = concluiAgora && contrato.situacao === 'Pendente de assinatura';
    const deSuprimentos = contratoDeSuprimentos(contrato);
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id !== contractId
          ? c
          : {
              ...c,
              ...campos,
              ...(passaAVigente ? { situacao: 'Vigente' as const } : {}),
              // Como em qualquer avanço feito pelo Jurídico: sem responsável definido, assume quem avançou
              ...(passaAVigente && !deSuprimentos
                ? { responsavelJuridico: campos.responsavelJuridico || currentUser.nome }
                : {}),
              cadastroComplementar:
                faltando.length === 0
                  ? {
                      situacao: 'Concluído',
                      concluidoEm: (jaConcluido && c.cadastroComplementar?.concluidoEm) || agora,
                      concluidoPor: (jaConcluido && c.cadastroComplementar?.concluidoPor) || currentUser.nome,
                    }
                  : undefined,
              historico: [
                ...(passaAVigente
                  ? [
                      {
                        id: uid('hc'),
                        data: agora,
                        usuario: currentUser.nome,
                        acao: 'Situação formal alterada para Vigente',
                        detalhe: `${
                          deSuprimentos ? 'Vigência, renovação e reajuste definidos.' : 'Cadastro complementar concluído.'
                        } ${mudancaDeSituacao(contrato.situacao, 'Vigente')}`,
                      },
                    ]
                  : []),
                {
                  id: uid('hc'),
                  data: agora,
                  usuario: currentUser.nome,
                  acao: concluiAgora ? 'Cadastro complementar concluído' : 'Dados definitivos do contrato atualizados',
                  detalhe: alteracoes.join(' · ') || 'Nenhum dado do contrato foi alterado.',
                },
                ...c.historico,
              ],
            }
      ),
    }));
    notify({
      type: 'success',
      title: passaAVigente
        ? 'Contrato Vigente'
        : concluiAgora
        ? 'Cadastro complementar concluído'
        : 'Dados definitivos atualizados',
      description: `${getContractDisplayCode(contrato)}${
        passaAVigente ? ' · cadastro complementar concluído.' : contrato.situacao === 'Pendente de assinatura' ? ' · avanço para Vigente liberado.' : ''
      }`,
    });
    return [];
  };

  const addObligation = (obr: Omit<ContractObligation, 'id'>) => {
    if (geridoPorOutraArea(obr.contratoId)) {
      avisarAcessoRestrito();
      return;
    }
    const foraDoDepartamento = erroDoResponsavelInicial(obr.responsavel, obr.departamento, SEED_USERS);
    if (foraDoDepartamento) return avisarSemPermissao(foraDoDepartamento);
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
                  detalhe: `${obr.descricao} · Responsável: ${rotuloDoResponsavel(obr.responsavel)}`,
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
    // D-123: a obrigação de validação só é concluída pela aprovação do Jurídico, na demanda
    if (!target || target.demandaId) return;
    // D-133 e D-134: conclui quem é responsável, mesmo sem abrir o contrato, o gestor do departamento ou o Administrador
    const impede = impedeExecucao(chave('obrigacoes', obligationId));
    if (impede) return avisarSemPermissao(impede);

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

  // Termo aditivo: abre uma tramitação própria vinculada ao contrato, sem criar novo contrato.
  // D-112: só registra o termo, a decisão de continuidade e o encaminhamento escolhido. Não atribui responsável nem
  // inicia a análise. D-116: o termo registrado já conta como aditivo em negociação na situação do contrato.
  const createAddendum: EstOSContextValue['createAddendum'] = (contractId, addendum, anexos = []) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    const timestamp = nowTimestamp();
    const encaminhado = addendum.encaminhamento === 'Encaminhado';
    const destino = encaminhado ? 'Encaminhado para Contratos Pendentes' : 'Não encaminhado para Contratos Pendentes';
    const newAddendum: ContractAddendum = {
      ...addendum,
      id: uid('add'),
      contratoOrigemId: contractId,
      dataRegistro: REFERENCE_TODAY,
      responsavel: currentUser.nome,
      dataEncaminhamento: REFERENCE_TODAY,
      situacaoFormalizacao: 'Termo aditivo pendente',
      historico: [
        {
          id: uid('ha'),
          data: timestamp,
          usuario: currentUser.nome,
          acao: `Termo aditivo registrado · ${destino} · sem responsável`,
          detalhe: [
            addendum.tipoDocumento
              ? `Documento da negociação: ${addendum.tipoDocumento}${
                  addendum.documentoNegociacao ? ` (${addendum.documentoNegociacao})` : ''
                }`
              : 'Documento da negociação sem tipo definido.',
            anexos.length > 0 && `Documentos anexos: ${anexos.map((a) => a.nome).join(', ')}`,
          ]
            .filter(Boolean)
            .join(' · '),
        },
      ],
    };
    // D-126: ficam nos Arquivos do contrato, vinculados só a este termo, como os demais documentos do aditivo
    const documentos = anexos.map(
      (a): AttachmentFile => ({
        ...a,
        id: uid('ca'),
        categoria: 'Aditivos',
        versao: 'v1.0',
        dataUpload: REFERENCE_TODAY,
        horaUpload: timestamp.slice(11),
        usuario: currentUser.nome,
        observacao: `${newAddendum.identificacao} · documento anexado no registro do termo aditivo`,
        simuladoLocal: true,
        aditivoId: newAddendum.id,
        tipoDocumentoDoAditivo: 'Registro',
      })
    );

    setState((prev) =>
      comSituacaoRegistrada(prev, {
        ...prev,
        contracts: prev.contracts.map((c) => {
          if (c.id !== contractId) return c;
          return {
            ...c,
            decisaoContinuidade: 'Termo aditivo',
            decisaoContinuidadeNota: `${newAddendum.identificacao} — ${newAddendum.finalidade}`,
            aditivos: [newAddendum, ...c.aditivos],
            arquivos: [...documentos, ...c.arquivos],
            historico: [
              {
                id: uid('hc'),
                data: timestamp,
                usuario: currentUser.nome,
                acao: `Termo aditivo registrado: ${newAddendum.identificacao}`,
                detalhe: `Finalidade: ${newAddendum.finalidade}${
                  newAddendum.tipoDocumento ? ` · Documento: ${newAddendum.tipoDocumento}` : ''
                } · ${destino}${documentos.length > 0 ? ` · Documentos anexos: ${documentos.length}` : ''}`,
              },
              ...c.historico,
            ],
          };
        }),
      }, contractId, `${newAddendum.identificacao} (${newAddendum.finalidade}) registrado`, timestamp)
    );

    notify({
      type: 'success',
      title: 'Termo aditivo registrado',
      description: `${newAddendum.identificacao} (${newAddendum.finalidade}) · ${
        encaminhado ? 'aguardando assunção em Contratos Pendentes' : 'não encaminhado; disponível em Controle › Aditivos'
      }`,
    });
  };

  // Avança a tramitação do aditivo; na assinatura, atualiza o contrato original
  // D-106: regras de movimentação do termo aditivo pela aba Continuidade e aditivos. Só a etapa seguinte; assumir
  // antes da análise (quando passa por Pendentes); pendências abertas só com justificativa; documento elaborado
  // antes da análise do cliente; a assinatura tem confirmação própria (confirmarAssinaturaDoAditivo).
  // D-112: sem responsável assumido nada avança, encaminhado ou não. Interrompido (Informações pendentes ou Congelado)
  // também não: a exceção é a da D-106, seguir de Em análise para Em elaboração com a justificativa registrada.
  const advanceAddendum: EstOSContextValue['advanceAddendum'] = (contractId, addendumId, proxima, nota) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    const contratoAlvo = state.contracts.find((c) => c.id === contractId);
    const alvo = contratoAlvo?.aditivos.find((a) => a.id === addendumId);
    if (!contratoAlvo || !alvo) return;
    const aviso = (description: string) => notify({ type: 'warning', title: 'Etapa não alterada', description });
    if (proxima === 'Assinado') {
      aviso('A assinatura é confirmada em "Confirmar assinatura", com o documento assinado anexado.');
      return;
    }
    if (aditivoSemResponsavel(alvo)) {
      aviso('Assuma a responsabilidade pelo termo aditivo antes de iniciar a análise ou avançar.');
      return;
    }
    const interrompidoNaAnalise =
      alvo.situacaoFormalizacao === 'Informações pendentes' && alvo.etapaAntesDaPendencia === 'Em análise';
    if (proxima !== (interrompidoNaAnalise ? 'Em elaboração' : proximaEtapaDoAditivo(alvo))) return;
    let justificativa: JustificativaDoAditivo | undefined;
    if (alvo.situacaoFormalizacao === 'Em análise' || interrompidoNaAnalise) {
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

  // D-115: a confirmação da assinatura é um evento próprio no histórico do termo
  const ACAO_DA_CONFIRMACAO = 'Assinatura confirmada: Pendente de assinatura → Assinado';

  // Avança a tramitação do aditivo; na assinatura (da continuidade), atualiza o contrato original
  const avancarAditivo = (
    contractId: string,
    addendumId: string,
    proxima: AddendumStatus,
    nota?: string,
    opcoes?: { justificativa?: JustificativaDoAditivo; dataAssinatura?: string }
  ) => {
    const timestamp = nowTimestamp();
    const alvo = buscarAditivo(contractId, addendumId).aditivo;
    const processoDoAditivo = alvo ? `${alvo.identificacao} (${alvo.finalidade}): ${proxima}` : proxima;
    let resumo: string | undefined;
    setState((prev) =>
      comSituacaoRegistrada(prev, {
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
          if (!aditivo || aditivoFinalizado(aditivo)) return c;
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
                    etapaAntesDaPendencia: undefined,
                    historico: [registroDoAditivo, ...(a.historico || [])],
                    justificativas: opcoes?.justificativa
                      ? [opcoes.justificativa, ...(a.justificativas || [])]
                      : a.justificativas,
                  }
                : a
            );
            return {
              ...c,
              aditivos,
              historico: [
                {
                  id: uid('hc'),
                  data: timestamp,
                  usuario: currentUser.nome,
                  acao: `${aditivo.identificacao}: ${proxima}`,
                  detalhe: nota || undefined,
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
          // D-115: o prazo em meses acompanha o novo término
          const prazoMeses = prorroga ? prazoComNovoTermino(c, aditivo.novaDataTermino!) : c.prazoMeses;
          if (prazoMeses !== c.prazoMeses) alteracoes.push(`Prazo: ${c.prazoMeses} → ${prazoMeses} meses`);
          const revalora = Boolean(aditivo.novoValor) && aditivo.novoValor !== c.valorTotal;
          if (revalora) {
            alteracoes.push(`Valor: ${formatCurrency(c.valorTotal)} → ${formatCurrency(aditivo.novoValor!)}`);
          }
          // D-115: o valor mensal só muda quando o aditivo prevê novo valor
          const valorMensal = revalora ? valorMensalComNovoValor(c, aditivo.novoValor!, prazoMeses) : c.valorMensalEstimado;
          if (valorMensal && c.valorMensalEstimado && valorMensal !== c.valorMensalEstimado) {
            alteracoes.push(`Valor mensal: ${formatCurrency(c.valorMensalEstimado)} → ${formatCurrency(valorMensal)}`);
          }
          resumo = alteracoes.length > 0 ? alteracoes.join(' · ') : 'Sem alteração de vigência ou valor prevista no documento.';

          // D-111: assinado o último aditivo da continuidade, a decisão foi cumprida e o contrato volta a ser
          // acompanhado em "Por vencimento", sem decisão, pelo vencimento atual. O aditivo continua no histórico.
          const decisaoCumprida =
            !aditivo.reajusteId &&
            c.decisaoContinuidade === 'Termo aditivo' &&
            !aditivoDaContinuidadeEmAndamento(c.aditivos.filter((a) => a.id !== addendumId));

          return {
            ...c,
            dataTermino: prorroga ? aditivo.novaDataTermino! : c.dataTermino,
            prazoMeses,
            ...(prorroga && hasValidDate(c.dataTermino)
              ? { dataTerminoOriginal: c.dataTerminoOriginal ?? c.dataTermino }
              : {}),
            ...(decisaoCumprida
              ? { decisaoContinuidade: 'Pendente de análise' as const, decisaoContinuidadeNota: undefined }
              : {}),
            ...(prorroga && !aditivo.reajusteId ? { manifestacaoAtendida: c.dataLimiteManifestacao } : {}),
            valorTotal: revalora ? aditivo.novoValor! : c.valorTotal,
            valorMensalEstimado: valorMensal,
            ...(revalora && c.totaisPorMoeda
              ? { totaisPorMoeda: c.totaisPorMoeda.map((t) => (t.moeda === 'BRL' ? { ...t, total: aditivo.novoValor! } : t)) }
              : {}),
            aditivos: c.aditivos.map((a) =>
              a.id === addendumId
                ? {
                    ...a,
                    situacaoFormalizacao: 'Assinado',
                    dataAssinatura: opcoes?.dataAssinatura || timestamp,
                    informacoesAosDepartamentos: 'Pendente' as const,
                    confirmadoPor: currentUser.nome,
                    dataConfirmacao: timestamp,
                    alteracoesAplicadas: resumo,
                    historico: [
                      { ...registroDoAditivo, acao: ACAO_DA_CONFIRMACAO, detalhe: [nota, resumo].filter(Boolean).join(' · ') },
                      ...(a.historico || []),
                    ],
                  }
                : a
            ),
            // D-106: o documento assinado já foi anexado (aba Arquivos); nada é copiado aqui
            historico: [
              {
                id: uid('hc'),
                data: timestamp,
                usuario: currentUser.nome,
                acao: `Termo aditivo assinado: ${aditivo.identificacao} · contrato atualizado`,
                detalhe: `${[nota, resumo].filter(Boolean).join(' · ')}${
                  decisaoCumprida ? ' · Continuidade: decisão por termo aditivo concluída' : ''
                }`,
              },
              ...c.historico,
            ],
          };
        }),
      }, contractId, processoDoAditivo, timestamp)
    );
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
    setState((prev) =>
      comSituacaoRegistrada(prev, {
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
      }, contractId, `${identificacao} iniciado`, timestamp)
    );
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
    setState((prev) =>
      comSituacaoRegistrada(prev, {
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
      }, contrato.id, `${identificacao} · versão ${versao} iniciada`, timestamp)
    );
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
      setState((prev) =>
        comSituacaoRegistrada(prev, {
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
        }, contrato.id, `${nome} recusado`, timestamp)
      );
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
    // D-130: a aprovação não gera nenhum instrumento; falta o usuário escolher a forma de formalização
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: 'Aprovado pelo cliente · aguardando a escolha da forma de formalização',
      detalhe: nota?.trim() || undefined,
    };
    setState((prev) =>
      comSituacaoRegistrada(prev, {
        ...prev,
        adjustments: prev.adjustments.map((a) =>
          a.id === adjustmentId
            ? {
                ...a,
                situacao: 'Aprovado',
                aprovacaoCliente: 'Aprovado',
                dataDecisaoCliente: REFERENCE_TODAY,
                formalizacao: 'Aguardando escolha',
                historico: [registro, ...(a.historico || [])],
              }
            : a
        ),
        contracts: prev.contracts.map((c) =>
          c.id !== contrato.id
            ? c
            : { ...c, historico: [{ ...registro, id: uid('hc'), acao: `${nome}: aprovado pelo cliente · aguardando a escolha da forma de formalização` }, ...c.historico] }
        ),
      }, contrato.id, `${nome} aprovado`, timestamp)
    );
    notify({
      type: 'success',
      title: 'Aprovação registrada',
      description: `${nome} · escolha a forma de formalização: termo aditivo ou apostilamento.`,
    });
  };

  // D-130: cria o instrumento escolhido, vinculado ao contrato e ao reajuste. O termo aditivo segue o ciclo de sempre;
  // o apostilamento começa em "Aguardando apostilamento".
  const escolherFormalizacaoDoReajuste: EstOSContextValue['escolherFormalizacaoDoReajuste'] = (adjustmentId, forma) => {
    const processo = state.adjustments.find((a) => a.id === adjustmentId);
    const contrato = processo ? state.contracts.find((c) => c.id === processo.contratoId) : undefined;
    if (!processo || !contrato) return 'Reajuste não encontrado.';
    if (!podeOperarContrato(contrato.id)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    if (!aguardaFormalizacao(processo)) return 'A forma de formalização é escolhida uma vez, depois da aprovação do reajuste.';
    if (!podeIniciarReajuste(contrato))
      return `A formalização do reajuste começa com o contrato Vigente (situação atual: ${contrato.situacao}).`;
    const timestamp = nowTimestamp();
    const nome = nomeDaVersao(processo);
    if (forma === 'Apostilamento') {
      const identificacao = identificacaoDoProximoApostilamento(contrato);
      const acao = `Formalização escolhida: Apostilamento · ${identificacao} (Aguardando apostilamento)`;
      const registro = (prefixo: string): HistoryLog => ({
        id: uid(prefixo),
        data: timestamp,
        usuario: currentUser.nome,
        acao: prefixo === 'hc' ? `${nome}: formalização por apostilamento · ${identificacao} (Aguardando apostilamento)` : acao,
        detalhe: `Documento aprovado: ${processo.modelo}, versão ${numeroDaVersao(processo)} (${processo.documentoGerado})`,
      });
      const apostilamento: Apostilamento = {
        id: uid('apo'),
        contratoId: contrato.id,
        reajusteId: processo.id,
        versaoDaProposta: numeroDaVersao(processo),
        identificacao,
        situacao: 'Aguardando apostilamento',
        dataRegistro: REFERENCE_TODAY,
        responsavel: currentUser.nome,
        historico: [registro('hap')],
      };
      setState((prev) =>
        comSituacaoRegistrada(prev, {
          ...prev,
          adjustments: prev.adjustments.map((a) =>
            a.id === adjustmentId
              ? { ...a, formalizacao: forma, apostilamentoId: apostilamento.id, historico: [registro('hr'), ...(a.historico || [])] }
              : a
          ),
          contracts: prev.contracts.map((c) =>
            c.id !== contrato.id
              ? c
              : {
                  ...c,
                  apostilamentos: [apostilamento, ...(c.apostilamentos || [])],
                  historico: [registro('hc'), ...c.historico],
                }
          ),
        }, contrato.id, `${identificacao} (${nome})`, timestamp)
      );
      notify({ type: 'success', title: 'Formalização por apostilamento', description: `${identificacao} · Aguardando apostilamento` });
      return undefined;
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
      // D-123: o contrato de Suprimentos não passa por Contratos Pendentes; não há encaminhamento a decidir
      encaminhamento: contratoDeSuprimentos(contrato) ? 'Não encaminhado' : 'Aguardando decisão',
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
          acao: 'Termo aditivo escolhido para formalizar o reajuste aprovado (Termo aditivo pendente) · aguardando decisão de encaminhamento',
          detalhe: `${nome} · ${processo.modelo} aprovada (versão ${numeroDaVersao(processo)}): ${processo.documentoGerado}`,
        },
      ],
    };
    const aditivos = [aditivo, ...contrato.aditivos];
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `Formalização escolhida: Termo aditivo · ${identificacaoAditivo} aguardando decisão de encaminhamento`,
    };
    setState((prev) =>
      comSituacaoRegistrada(prev, {
        ...prev,
        adjustments: prev.adjustments.map((a) =>
          a.id === adjustmentId
            ? {
                ...a,
                formalizacao: forma,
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
                aditivos,
                historico: [
                  {
                    id: uid('hc'),
                    data: timestamp,
                    usuario: currentUser.nome,
                    acao: `${nome}: formalização por termo aditivo · ${identificacaoAditivo} criado`,
                  },
                  ...c.historico,
                ],
              }
        ),
      }, contrato.id, `${identificacaoAditivo} (${nome})`, timestamp)
    );
    notify({
      type: 'success',
      title: 'Formalização por termo aditivo',
      description: `${identificacaoAditivo} aguardando a decisão de encaminhamento.`,
    });
    return undefined;
  };

  // ---------- D-130: apostilamento e encaminhamento aos departamentos ----------

  // Aplica a mudança no apostilamento e registra a ação no histórico dele, do reajuste de origem e do contrato
  const atualizarApostilamento = (
    contrato: Contract,
    apostilamento: Apostilamento,
    { acao, detalhe }: { acao: string; detalhe?: string },
    mudar: Partial<Apostilamento>,
    outros: { contrato?: (c: Contract) => Contract; reajuste?: Partial<ContractAdjustment>; estado?: (prev: EstOSState) => Partial<EstOSState> } = {}
  ) => {
    const timestamp = nowTimestamp();
    const registro = (prefixo: string): HistoryLog => ({
      id: uid(prefixo),
      data: timestamp,
      usuario: currentUser.nome,
      acao: prefixo === 'hap' ? acao : `${apostilamento.identificacao}: ${acao.charAt(0).toLowerCase()}${acao.slice(1)}`,
      detalhe,
    });
    setState((prev) =>
      comSituacaoRegistrada(prev, {
        ...prev,
        ...outros.estado?.(prev),
        adjustments: prev.adjustments.map((a) =>
          a.id === apostilamento.reajusteId ? { ...a, ...outros.reajuste, historico: [registro('hr'), ...(a.historico || [])] } : a
        ),
        contracts: prev.contracts.map((c) => {
          if (c.id !== contrato.id) return c;
          const atual = outros.contrato ? outros.contrato(c) : c;
          return {
            ...atual,
            apostilamentos: (atual.apostilamentos || []).map((a) =>
              a.id === apostilamento.id ? { ...a, ...mudar, historico: [registro('hap'), ...a.historico] } : a
            ),
            historico: [registro('hc'), ...atual.historico],
          };
        }),
      }, contrato.id, `${apostilamento.identificacao}: ${acao}`, timestamp)
    );
  };

  const buscarApostilamento = (contractId: string, apostilamentoId: string) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    return { contrato, apostilamento: contrato?.apostilamentos?.find((a) => a.id === apostilamentoId) };
  };

  // Aguardando apostilamento → Atualização pendente: só com o documento do cliente, a data e o responsável
  const confirmarRecebimentoDoApostilamento: EstOSContextValue['confirmarRecebimentoDoApostilamento'] = (
    contractId,
    apostilamentoId,
    { anexos, dataRecebimento, responsavel }
  ) => {
    const { contrato, apostilamento } = buscarApostilamento(contractId, apostilamentoId);
    if (!contrato || !apostilamento) return 'Apostilamento não encontrado.';
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    if (apostilamento.situacao !== 'Aguardando apostilamento') return 'O recebimento deste apostilamento já foi confirmado.';
    if (anexos.length === 0) return 'Anexe o apostilamento recebido do cliente.';
    if (!hasValidDate(dataRecebimento)) return 'Informe a data de recebimento.';
    if (!responsavel) return 'Informe o responsável pelo recebimento.';
    const hora = nowTimestamp().slice(11);
    const documentos = anexos.map(
      (a): AttachmentFile => ({
        ...a,
        id: uid('ca'),
        categoria: 'Apostilamento',
        versao: 'v1.0',
        dataUpload: REFERENCE_TODAY,
        horaUpload: hora,
        usuario: currentUser.nome,
        observacao: `${apostilamento.identificacao} · recebido em ${formatDateBR(dataRecebimento)} por ${responsavel}`,
        simuladoLocal: true,
        apostilamentoId,
      })
    );
    atualizarApostilamento(
      contrato,
      apostilamento,
      {
        acao: 'Recebimento confirmado: Aguardando apostilamento → Atualização pendente',
        detalhe: `Recebido em ${formatDateBR(dataRecebimento)} por ${responsavel} · ${documentos.map((d) => d.nome).join(', ')}`,
      },
      { situacao: 'Atualização pendente', dataRecebimento, responsavelRecebimento: responsavel },
      { contrato: (c) => ({ ...c, arquivos: [...documentos, ...c.arquivos] }) }
    );
    notify({
      type: 'success',
      title: 'Recebimento do apostilamento confirmado',
      description: `${apostilamento.identificacao} · Atualização pendente: cadastre as alterações formalizadas.`,
    });
    return undefined;
  };

  // As alterações passam ao contrato, mas o apostilamento continua em Atualização pendente até o encaminhamento. Antes
  // dele, o cadastro pode ser corrigido: o novo substitui o anterior, sem somar os dois.
  const registrarAlteracoesDoApostilamento: EstOSContextValue['registrarAlteracoesDoApostilamento'] = (
    contractId,
    apostilamentoId,
    dados
  ) => {
    const { contrato, apostilamento } = buscarApostilamento(contractId, apostilamentoId);
    if (!contrato || !apostilamento) return 'Apostilamento não encontrado.';
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    if (!podeCadastrarAlteracoes(apostilamento))
      return 'As alterações são cadastradas depois do recebimento e antes do encaminhamento aos departamentos.';
    const faltas = faltasDoApostilamento(dados);
    const { percentual } = dados;
    if (faltas.length > 0 || percentual === null) return `Preencha: ${faltas.join(', ')}.`;
    const { alteracoes, anteriores } = aplicarApostilamento(contrato, apostilamento, { ...dados, percentual }, {
      data: nowTimestamp(),
      usuario: currentUser.nome,
    });
    const correcao = Boolean(apostilamento.alteracoes);
    atualizarApostilamento(
      contrato,
      apostilamento,
      {
        acao: correcao ? 'Alterações contratuais corrigidas' : 'Alterações contratuais cadastradas',
        detalhe: `Apostilamento nº ${alteracoes.numero}, de ${formatDateBR(alteracoes.dataDocumento)} · ${alteracoes.resumo}`,
      },
      { alteracoes },
      {
        contrato: (c) => aplicarApostilamento(c, apostilamento, { ...dados, percentual }, alteracoes).contrato,
        reajuste: { dataAplicacao: alteracoes.dataInicioEfeitos, valoresAnteriores: anteriores },
      }
    );
    notify({
      type: 'success',
      title: correcao ? 'Alterações corrigidas' : 'Alterações cadastradas',
      description: `${apostilamento.identificacao} continua em Atualização pendente até o encaminhamento aos departamentos.`,
    });
    setInstrumentoEmEncaminhamento({ contratoId: contractId, forma: 'Apostilamento', id: apostilamentoId });
    return undefined;
  };

  const enviarEncaminhamentoAosDepartamentos: EstOSContextValue['enviarEncaminhamentoAosDepartamentos'] = (dados) => {
    const alvo = instrumentoEmEncaminhamento;
    const contrato = alvo ? state.contracts.find((c) => c.id === alvo.contratoId) : undefined;
    if (!alvo || !contrato) return { geral: 'Contrato não encontrado.' };
    if (!podeOperarContrato(contrato.id)) {
      avisarAcessoRestrito();
      return { geral: 'Acesso restrito.' };
    }
    const instrumento = instrumentoParaEncaminhar(contrato, alvo, state.adjustments);
    if (!instrumento) return { geral: 'Este encaminhamento já foi enviado ou ainda não está liberado.' };
    const erros = errosDaComunicacao(dados);
    if (erros) return erros;
    const timestamp = nowTimestamp();
    const { alteracoes: _resumo, ...doInstrumento } = instrumento;
    const encaminhamento: EncaminhamentoAosDepartamentos = {
      ...identificacaoDoContrato(contrato),
      ...doInstrumento,
      id: uid('enc'),
      formalizacao: alvo.forma,
      instrumentoId: alvo.id,
      descricao: dados.descricao.trim(),
      departamentos: dados.departamentos,
      data: timestamp,
      usuario: currentUser.nome,
    };
    const comComunicacao = (prev: EstOSState) => ({
      encaminhamentos: [encaminhamento, ...prev.encaminhamentos],
      notificacoes: [
        ...dados.departamentos.map(
          (departamento): NotificacaoDoDepartamento => ({
            id: uid('not'),
            encaminhamentoId: encaminhamento.id,
            departamento,
            data: timestamp,
            lidaPor: [],
          })
        ),
        ...prev.notificacoes,
      ],
    });
    const destinatarios = `Departamentos notificados: ${dados.departamentos.join(', ')}`;
    const { apostilamento } = buscarApostilamento(contrato.id, alvo.id);
    if (alvo.forma === 'Apostilamento' && apostilamento) {
      atualizarApostilamento(
        contrato,
        apostilamento,
        { acao: 'Encaminhamento aos departamentos enviado: Atualização pendente → Concluído', detalhe: destinatarios },
        { situacao: 'Concluído', dataConclusao: timestamp, concluidoPor: currentUser.nome },
        { estado: comComunicacao }
      );
    } else {
      // O termo aditivo continua Assinado; só recebe a comunicação no histórico
      atualizarAditivo(
        contrato.id,
        alvo.id,
        'Encaminhamento aos departamentos enviado',
        destinatarios,
        () => ({ informacoesAosDepartamentos: 'Enviadas' })
      );
      setState((prev) => ({ ...prev, ...comComunicacao(prev) }));
    }
    setInstrumentoEmEncaminhamento(null);
    notify({
      type: 'success',
      title: 'Encaminhamento enviado',
      description: `${encaminhamento.instrumento} · ${dados.departamentos.length} ${
        dados.departamentos.length === 1 ? 'departamento notificado' : 'departamentos notificados'
      }.`,
    });
    return undefined;
  };

  const marcarNotificacaoComoLida: EstOSContextValue['marcarNotificacaoComoLida'] = (notificacaoId) =>
    setState((prev) => ({
      ...prev,
      notificacoes: prev.notificacoes.map((n) =>
        n.id === notificacaoId && !n.lidaPor.includes(currentUser.id) ? { ...n, lidaPor: [...n.lidaPor, currentUser.id] } : n
      ),
    }));

  // Encaminhamento do termo aditivo para Contratos Pendentes: a decisão do termo do reajuste (D-101) e, para qualquer
  // termo não encaminhado, o encaminhamento posterior (D-112). Não muda etapa, responsável nem histórico anterior.
  const decidirEncaminhamentoDoAditivo: EstOSContextValue['decidirEncaminhamentoDoAditivo'] = (
    contractId,
    addendumId,
    decisao,
    nota
  ) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    const aditivo = contrato?.aditivos.find((a) => a.id === addendumId);
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    if (!contrato || !aditivo || aditivoFinalizado(aditivo)) return;
    const posterior = decisao === 'Encaminhado' && podeEncaminharDepois(aditivo);
    if (encaminhamentoDoAditivo(aditivo) !== 'Aguardando decisão' && !posterior) return;
    const timestamp = nowTimestamp();
    const acao =
      decisao === 'Encaminhado' ? 'Encaminhado para Contratos Pendentes' : 'Não encaminhado para Contratos Pendentes';
    const detalhe = [
      nota?.trim(),
      posterior ? 'Encaminhamento posterior ao registro.' : '',
      aditivo.assumidoPor
        ? `Responsável mantido: ${aditivo.assumidoPor}.`
        : 'Sem responsável: a assunção é obrigatória para iniciar a análise.',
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
          ? `${aditivo.identificacao} disponível em Contratos Pendentes, vinculado a ${getContractDisplayCode(contrato)}.`
          : `${aditivo.identificacao} segue em Controle › Aditivos e no registro do contrato.`,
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
    const documento = documentoAssinadoDoAditivo(contrato, aditivo.id);
    if (!documento || problemaNoDocumentoAssinado(contrato, aditivo)) return;
    const timestamp = nowTimestamp();
    const nome = nomeDaVersao(processo);
    const { itens, valorTotal, totaisPorMoeda, anteriores, resumo } = aplicarReajusteNoContrato(
      contrato,
      processo.linhas || []
    );
    // D-115: o valor mensal acompanha o novo valor total
    const valorMensalEstimado =
      valorTotal !== contrato.valorTotal
        ? valorMensalComNovoValor(contrato, valorTotal, contrato.prazoMeses)
        : contrato.valorMensalEstimado;
    if (valorMensalEstimado && contrato.valorMensalEstimado && valorMensalEstimado !== contrato.valorMensalEstimado) {
      resumo.push(`Valor mensal: ${formatCurrency(contrato.valorMensalEstimado)} → ${formatCurrency(valorMensalEstimado)}`);
    }
    // D-116: o índice formalizado no reajuste passa ao contrato (o cronograma dos próximos acompanha)
    const indiceReajuste = processo.indice || contrato.indiceReajuste;
    if (indiceReajuste !== contrato.indiceReajuste) {
      resumo.push(`Índice: ${contrato.indiceReajuste || 'não definido'} → ${indiceReajuste}`);
    }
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
            informacoesAosDepartamentos: 'Pendente' as const,
            dataAssinatura,
            confirmadoPor: currentUser.nome,
            dataConfirmacao: timestamp,
            alteracoesAplicadas: alteracoes,
            historico: [
              {
                id: uid('ha'),
                data: timestamp,
                usuario: currentUser.nome,
                acao: ACAO_DA_CONFIRMACAO,
                detalhe: `Documento: ${documento.nome} (${documento.versao}) · ${alteracoes}`,
              },
              ...(a.historico || []),
            ],
          }
        : a
    );
    const situacao = textoDasSituacoes(situacoesOperacionais({ ...contrato, aditivos }, state.adjustments));
    // D-102: os reajustes seguintes já estão no cronograma da vigência; nenhum é criado aqui. O reajuste
    // continua Aprovado (fim do ciclo); a assinatura só aplica os novos valores e guarda os anteriores.
    const registro: HistoryLog = {
      id: uid('hr'),
      data: timestamp,
      usuario: currentUser.nome,
      acao: `${aditivo.identificacao} assinado · novos valores aplicados`,
      detalhe: alteracoes,
    };
    setState((prev) =>
      comSituacaoRegistrada(prev, {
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
                indiceReajuste,
                itens,
                valorTotal,
                valorMensalEstimado,
                totaisPorMoeda,
                aditivos,
                // D-106: o documento assinado já foi anexado (aba Arquivos); nada é copiado aqui
                historico: [
                  {
                    id: uid('hc'),
                    data: timestamp,
                    usuario: currentUser.nome,
                    acao: `Termo aditivo assinado: ${aditivo.identificacao} · ${nome} aplicado`,
                    detalhe: alteracoes,
                  },
                  ...c.historico,
                ],
              }
        ),
      }, contrato.id, `${aditivo.identificacao} (${nome}) assinado`, timestamp)
    );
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
    arquivo?: AttachmentFile,
    mudarContrato?: (c: Contract) => Partial<Contract> // recebe o contrato com o termo já atualizado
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
    setState((prev) =>
      comSituacaoRegistrada(prev, {
        ...prev,
        adjustments: aditivo.reajusteId
          ? prev.adjustments.map((a) =>
              a.id === aditivo.reajusteId ? { ...a, historico: [registro('hr'), ...(a.historico || [])] } : a
            )
          : prev.adjustments,
        contracts: prev.contracts.map((c) => {
          if (c.id !== contractId) return c;
          const atualizado: Contract = {
            ...c,
            aditivos: c.aditivos.map((a) =>
              a.id === addendumId ? { ...a, ...mudar(a), historico: [registro('ha'), ...(a.historico || [])] } : a
            ),
            arquivos: arquivo ? [arquivo, ...c.arquivos] : c.arquivos,
            historico: [registro('hc'), ...c.historico],
          };
          return mudarContrato ? { ...atualizado, ...mudarContrato(atualizado) } : atualizado;
        }),
      }, contractId, `${aditivo.identificacao} (${aditivo.finalidade}): ${acao}`, timestamp)
    );
  };

  const buscarAditivo = (contractId: string, addendumId: string) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    return { contrato, aditivo: contrato?.aditivos.find((a) => a.id === addendumId) };
  };

  // D-112: assumir registra o responsável, a data e a hora, em Contratos Pendentes, em Controle › Aditivos ou no registro
  // do contrato (o mesmo termo). Não inicia a análise: o termo fica em "Termo aditivo pendente", com o avanço liberado.
  // Registro antigo já em andamento sem responsável também é assumido, na etapa em que está.
  const assumirAditivo: EstOSContextValue['assumirAditivo'] = (contractId, addendumId) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    const { contrato, aditivo } = buscarAditivo(contractId, addendumId);
    if (!contrato || !aditivo) return;
    if (aditivo.assumidoPor) {
      notify({
        type: 'warning',
        title: 'Termo aditivo já assumido',
        description: `${aditivo.identificacao}: responsável ${aditivo.assumidoPor}.`,
      });
      return;
    }
    if (!aditivoAguardaAssuncao(aditivo)) return;
    const quando = nowTimestamp();
    atualizarAditivo(
      contractId,
      addendumId,
      'Responsabilidade assumida',
      `Responsável: ${currentUser.nome} · Situação: ${aditivo.situacaoFormalizacao}`,
      () => ({ assumidoPor: currentUser.nome, dataAssuncao: quando })
    );
    notify({
      type: 'success',
      title: 'Responsabilidade assumida',
      description: `${aditivo.identificacao} (${getContractDisplayCode(contrato)}) assumido por ${currentUser.nome} em ${formatDateTimeBR(
        quando
      )}. A análise já pode ser iniciada.`,
    });
  };

  const validarPendencia = (dados: DadosDaPendenciaDoAditivo) =>
    !dados.descricao.trim() || !dados.categoria ? 'Informe a descrição e a categoria da pendência.' : undefined;
  // D-134: a pendência do termo aditivo é do departamento que gere o contrato
  const foraDaAreaDoContrato = (contractId: string, responsavel?: string) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    return contrato && erroDoResponsavelInicial(responsavel?.trim() || undefined, departamentoGestor(contrato), SEED_USERS);
  };

  const registrarPendenciaDoAditivo: EstOSContextValue['registrarPendenciaDoAditivo'] = (contractId, addendumId, dados) => {
    const { aditivo } = buscarAditivo(contractId, addendumId);
    if (!aditivo) return 'Termo aditivo não encontrado.';
    if (aditivoSemResponsavel(aditivo)) return 'Assuma a responsabilidade pelo termo aditivo antes de registrar pendências.';
    const interrompido = aditivo.situacaoFormalizacao === 'Informações pendentes';
    if (!interrompido && !ETAPAS_DO_ADITIVO_EM_PENDENTES.includes(aditivo.situacaoFormalizacao))
      return 'As pendências do termo aditivo são registradas de Em análise até Em análise do cliente.';
    const erro = validarPendencia(dados) ?? foraDaAreaDoContrato(contractId, dados.responsavel);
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
    // D-112: a pendência interrompe o fluxo do termo (Informações pendentes), como no contrato
    atualizarAditivo(
      contractId,
      addendumId,
      `Pendência registrada: ${pendencia.descricao}`,
      interrompido
        ? pendencia.categoria
        : `${pendencia.categoria} · Situação: ${aditivo.situacaoFormalizacao} → Informações pendentes`,
      (a) => ({
        pendencias: [pendencia, ...(a.pendencias || [])],
        ...(interrompido
          ? {}
          : { situacaoFormalizacao: 'Informações pendentes' as const, etapaAntesDaPendencia: a.situacaoFormalizacao }),
      })
    );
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
    if (aditivoFinalizado(aditivo)) return `O termo aditivo está ${aditivo.situacaoFormalizacao}.`;
    if (aditivo.situacaoFormalizacao === 'Congelado') return 'Retome o termo aditivo congelado antes de tratar as pendências.';
    const erro = validarPendencia(dados);
    if (erro) return erro;
    atualizarAditivo(contractId, addendumId, `Pendência editada: ${dados.descricao.trim()}`, dados.categoria, (a) => ({
      pendencias: (a.pendencias || []).map((p) =>
        p.id === pendenciaId
          ? {
              ...p,
              descricao: dados.descricao.trim(),
              categoria: dados.categoria, // D-134: o responsável muda só pela gestão central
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
    if (!aditivo || !atual || atual.situacao === 'Resolvida' || aditivoFinalizado(aditivo)) return;
    if (!podeOperarContratos || aditivo.situacaoFormalizacao === 'Congelado') return;
    const impede = impedeExecucao(chave('pendencias', pendenciaId)); // D-134
    if (impede) return avisarSemPermissao(impede);
    const quando = nowTimestamp();
    // D-112: resolvida a última pendência aberta, o termo volta à etapa em que estava
    const volta =
      aditivo.situacaoFormalizacao === 'Informações pendentes' &&
      pendenciasAbertasDoAditivo(aditivo).every((p) => p.id === pendenciaId)
        ? aditivo.etapaAntesDaPendencia ?? 'Em análise'
        : undefined;
    const detalhe = [observacao?.trim(), volta ? `Situação: Informações pendentes → ${volta}` : ''].filter(Boolean).join(' · ');
    atualizarAditivo(contractId, addendumId, `Pendência resolvida: ${atual.descricao}`, detalhe || undefined, (a) => ({
      ...(volta ? { situacaoFormalizacao: volta, etapaAntesDaPendencia: undefined } : {}),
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

  // Documento elaborado (Em elaboração, pela Continuidade), da análise do cliente (D-113, na etapa de mesmo nome) ou
  // assinado (Pendente de assinatura). Fica nos Arquivos do contrato, vinculado ao termo aditivo, com versão, data e hora;
  // os anteriores são preservados. D-115: o mesmo documento assinado não é anexado duas vezes, e anexar não muda a situação.
  const anexarDocumentoDoAditivo: EstOSContextValue['anexarDocumentoDoAditivo'] = (
    contractId,
    addendumId,
    tipo,
    nome,
    observacao
  ) => {
    const { contrato, aditivo } = buscarAditivo(contractId, addendumId);
    if (!contrato || !aditivo) return 'Termo aditivo não encontrado.';
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    const { nome: nomeDoTipo, etapa } = TIPOS_DE_DOCUMENTO_DO_ADITIVO[tipo];
    if (aditivo.situacaoFormalizacao !== etapa) return `${nomeDoTipo}: o anexo é feito na etapa ${etapa}.`;
    if (tipo === 'Análise do cliente' && !aditivo.assumidoPor)
      return 'Assuma a responsabilidade pelo termo aditivo antes de anexar o documento.';
    if (!nome.trim()) return 'Informe o nome do arquivo.';
    const doMesmoTipo = documentosDoAditivo(contrato, aditivo.id, tipo);
    if (tipo === 'Assinado' && doMesmoTipo.some((f) => f.nome.toLowerCase() === nome.trim().toLowerCase()))
      return 'Este documento assinado já está anexado ao termo aditivo. Para uma nova versão, use outro nome de arquivo.';
    const anteriores = doMesmoTipo.length;
    const versao =
      tipo === 'Elaborado'
        ? `Versão ${anteriores + 1}`
        : tipo === 'Análise do cliente'
        ? `${tipo} · versão ${anteriores + 1}`
        : anteriores > 0
        ? `Assinado (versão ${anteriores + 1})`
        : 'Assinado';
    const arquivo: AttachmentFile = {
      id: uid('ca'),
      nome: nome.trim(),
      categoria: 'Aditivos',
      versao,
      dataUpload: REFERENCE_TODAY,
      horaUpload: nowTimestamp().slice(11),
      usuario: currentUser.nome,
      tamanho: tipo === 'Assinado' ? '910 KB' : '950 KB',
      observacao: [`${aditivo.identificacao} · ${nomeDoTipo.toLowerCase()} do termo aditivo`, observacao?.trim()]
        .filter(Boolean)
        .join(' · '),
      simuladoLocal: true,
      aditivoId: aditivo.id,
      tipoDocumentoDoAditivo: tipo,
    };
    atualizarAditivo(
      contractId,
      addendumId,
      `${nomeDoTipo} anexado: ${arquivo.nome} (${versao})`,
      observacao?.trim() || undefined,
      () => ({}),
      arquivo
    );
    notify({
      type: 'success',
      title: tipo === 'Assinado' ? 'Termo aditivo assinado anexado' : 'Documento do termo aditivo anexado',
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

  // D-112: congelar interrompe o termo na etapa em que está; retomar devolve à mesma etapa
  const congelarAditivo: EstOSContextValue['congelarAditivo'] = (contractId, addendumId, justificativa) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    const { aditivo } = buscarAditivo(contractId, addendumId);
    if (!aditivo) return 'Termo aditivo não encontrado.';
    const etapa = aditivo.situacaoFormalizacao;
    if (aditivoSemResponsavel(aditivo)) return 'Assuma a responsabilidade pelo termo aditivo antes de congelá-lo.';
    if (etapa !== 'Informações pendentes' && !ETAPAS_DO_ADITIVO_EM_PENDENTES.includes(etapa))
      return 'O termo aditivo é congelado de Em análise até Em análise do cliente.';
    const texto = justificativa.trim();
    if (!texto) return 'Informe a justificativa do congelamento.';
    const inicio = nowTimestamp();
    atualizarAditivo(
      contractId,
      addendumId,
      `Termo aditivo congelado (estava em ${etapa})`,
      `Justificativa: ${texto}`,
      (a) => ({
        situacaoFormalizacao: 'Congelado',
        congelamentos: [
          { id: uid('cga'), inicio, iniciadoPor: currentUser.nome, justificativa: texto, etapaAnterior: etapa },
          ...(a.congelamentos || []),
        ],
      })
    );
    notify({ type: 'info', title: 'Termo aditivo congelado', description: texto });
    return undefined;
  };

  const retomarAditivo: EstOSContextValue['retomarAditivo'] = (contractId, addendumId) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return;
    }
    const { aditivo } = buscarAditivo(contractId, addendumId);
    if (!aditivo || aditivo.situacaoFormalizacao !== 'Congelado') return;
    const etapa = aditivo.congelamentos?.[0]?.etapaAnterior ?? 'Em análise';
    const fim = nowTimestamp();
    atualizarAditivo(contractId, addendumId, `Termo aditivo retomado (${etapa})`, undefined, (a) => ({
      situacaoFormalizacao: etapa,
      congelamentos: (a.congelamentos || []).map((g, i) => (i === 0 ? { ...g, fim, encerradoPor: currentUser.nome } : g)),
    }));
    notify({ type: 'success', title: 'Termo aditivo retomado', description: `${aditivo.identificacao} em ${etapa}.` });
  };

  // D-112: cancelamento, final e com justificativa, em qualquer etapa antes de Assinado. O termo, os documentos e o
  // histórico ficam preservados. Sem outro termo da continuidade em aberto, o contrato volta a ficar sem decisão.
  const cancelarAditivo: EstOSContextValue['cancelarAditivo'] = (contractId, addendumId, justificativa) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    const { aditivo } = buscarAditivo(contractId, addendumId);
    if (!aditivo) return 'Termo aditivo não encontrado.';
    if (aditivoFinalizado(aditivo)) return `O termo aditivo está ${aditivo.situacaoFormalizacao}.`;
    const texto = justificativa.trim();
    if (!texto) return 'Informe a justificativa do cancelamento.';
    const etapaAnterior = aditivo.situacaoFormalizacao;
    const data = nowTimestamp();
    atualizarAditivo(
      contractId,
      addendumId,
      `Termo aditivo cancelado (estava em ${etapaAnterior})`,
      `Justificativa: ${texto}`,
      () => ({
        situacaoFormalizacao: 'Cancelado',
        cancelamento: { data, usuario: currentUser.nome, justificativa: texto, etapaAnterior },
      }),
      undefined,
      (c) => ({
        ...(!aditivo.reajusteId &&
        c.decisaoContinuidade === 'Termo aditivo' &&
        !aditivoDaContinuidadeEmAndamento(c.aditivos)
          ? { decisaoContinuidade: 'Pendente de análise' as const, decisaoContinuidadeNota: undefined }
          : {}),
      })
    );
    notify({
      type: 'info',
      title: 'Termo aditivo cancelado',
      description: `${aditivo.identificacao} continua no histórico, em Controle › Aditivos.`,
    });
    return undefined;
  };

  // Confirmação explícita da assinatura (D-115: em Controle › Aditivos ou no registro do contrato): exige o documento
  // assinado deste termo. Só então o termo passa a Assinado e o contrato recebe o que o aditivo prevê. Depois de
  // Assinado não há outra confirmação.
  const confirmarAssinaturaDoAditivo: EstOSContextValue['confirmarAssinaturaDoAditivo'] = (
    contractId,
    addendumId,
    dataAssinatura,
    dataAplicacao
  ) => {
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return 'Acesso restrito.';
    }
    const { contrato, aditivo } = buscarAditivo(contractId, addendumId);
    if (!contrato || !aditivo) return 'Termo aditivo não encontrado.';
    if (aditivo.situacaoFormalizacao !== 'Pendente de assinatura')
      return 'A assinatura é confirmada com o termo aditivo em Pendente de assinatura.';
    const documento = documentoAssinadoDoAditivo(contrato, aditivo.id);
    const problema = problemaNoDocumentoAssinado(contrato, aditivo);
    if (!documento || problema) return problema;
    // D-130: concluído o termo, abre o formulário de encaminhamento das informações aos departamentos
    const abrirEncaminhamento = () =>
      setInstrumentoEmEncaminhamento({ contratoId: contractId, forma: 'Termo aditivo', id: addendumId });
    if (aditivo.reajusteId) {
      if (!dataAssinatura || !dataAplicacao)
        return 'Informe a data da assinatura e a data efetiva de aplicação dos novos valores.';
      registrarAssinaturaDoReajuste(aditivo.reajusteId, dataAssinatura, dataAplicacao);
      abrirEncaminhamento();
      return undefined;
    }
    if (!dataAssinatura) return 'Informe a data da assinatura.';
    avancarAditivo(
      contractId,
      addendumId,
      'Assinado',
      `Documento: ${documento.nome} (${documento.versao}) · Assinado em ${formatDateBR(dataAssinatura)}`,
      { dataAssinatura }
    );
    abrirEncaminhamento();
    return undefined;
  };

  // ---------- D-132: Planejamento de Encerramento ----------

  const autorDoEncerramento = () => ({ usuario: currentUser.nome, data: agoraLocal(), novoId: uid });

  /** Eventos do encerramento no histórico do contrato, na ordem em que aconteceram (o mais recente no topo). */
  const registrosDoEncerramento = (registros: RegistroDoEncerramento[]): HistoryLog[] =>
    registros
      .map((r): HistoryLog => ({ id: uid('hc'), data: agoraLocal(), usuario: currentUser.nome, encerramento: true, ...r }))
      .reverse();

  /** Contrato com planejamento e quem o gere: a área que gere o contrato, como nas outras ações dele. */
  const planejamentoDoGestor = (contractId: string) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    const planejamento = contrato && planejamentoAtivo(contrato);
    if (!planejamento) return undefined;
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return undefined;
    }
    return { contrato, planejamento };
  };

  const gravarPlanejamento = (
    contractId: string,
    mudar: (p: PlanejamentoDeEncerramento) => PlanejamentoDeEncerramento,
    registros: RegistroDoEncerramento[]
  ) => {
    const eventos = registrosDoEncerramento(registros);
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id === contractId && c.planejamentoEncerramento
          ? { ...c, planejamentoEncerramento: mudar(c.planejamentoEncerramento), historico: [...eventos, ...c.historico] }
          : c
      ),
    }));
  };

  const trocarObrigacao = (o: ObrigacaoDeEncerramento) => (p: PlanejamentoDeEncerramento): PlanejamentoDeEncerramento => ({
    ...p,
    obrigacoes: p.obrigacoes.map((x) => (x.id === o.id ? o : x)),
  });

  const abrirPlanejamento = (contractId: string, registroId?: string) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato || !podeOperarContrato(contractId)) return avisarAcessoRestrito();
    navigateTo(secaoDoContrato(contrato), {
      selectedContractId: contractId,
      planejamentoAberto: true,
      contractsTab: contrato.tipoParte,
      registroEmFoco: registroId,
    });
  };

  // Decisão "Encerrar contrato": o contrato passa a Planejamento de encerramento e o checklist ainda não existe. Num
  // contrato que saiu do planejamento pelo cadastro, retoma as obrigações que já tinha.
  const iniciarPlanejamentoDeEncerramento: EstOSContextValue['iniciarPlanejamentoDeEncerramento'] = (contractId, motivo) => {
    const texto = motivo.trim();
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return false;
    }
    if (!texto || !contrato || contratoFinalizado(contrato) || contrato.processoEncerramento) return false;
    const { usuario, data } = autorDoEncerramento();
    const anterior = contrato.planejamentoEncerramento;
    const eventos = registrosDoEncerramento([
      { acao: `Planejamento de encerramento ${anterior ? 'retomado' : 'iniciado'}`, detalhe: `Motivo: ${texto}` },
    ]);
    setState((prev) =>
      comSituacaoRegistrada(
        prev,
        {
          ...prev,
          contracts: prev.contracts.map((c) =>
            c.id === contractId
              ? {
                  ...c,
                  situacao: 'Planejamento de encerramento',
                  decisaoContinuidade: 'Encerramento',
                  decisaoContinuidadeNota: texto,
                  planejamentoEncerramento: anterior
                    ? { ...anterior, motivo: texto }
                    : { iniciadoEm: data, iniciadoPor: usuario, motivo: texto, obrigacoes: [] },
                  historico: [...eventos, ...c.historico],
                }
              : c
          ),
        },
        contractId,
        'Planejamento de encerramento',
        nowTimestamp()
      )
    );
    notify({
      type: 'info',
      title: 'Planejamento de encerramento iniciado',
      description: 'O contrato não está encerrado. Cadastre as obrigações dos departamentos; o checklist vem depois delas.',
    });
    return true;
  };

  const salvarObrigacaoDeEncerramento: EstOSContextValue['salvarObrigacaoDeEncerramento'] = (
    contractId,
    dados,
    referencias,
    obrigacaoId
  ) => {
    const alvo = planejamentoDoGestor(contractId);
    if (!alvo) return { geral: 'Planejamento não encontrado.' };
    if (alvo.planejamento.checklistIniciadoEm) return { geral: 'O checklist já foi iniciado: as obrigações não mudam mais.' };
    const foraDoDepartamento = erroDoResponsavelInicial(dados.responsavel, dados.departamento, SEED_USERS);
    const erros = errosDaObrigacao(dados) ?? (!obrigacaoId && foraDoDepartamento ? { responsavel: foraDoDepartamento } : undefined);
    if (erros) return erros;
    if (!obrigacaoId) {
      const { obrigacao, registros } = novaObrigacao(dados, referencias, autorDoEncerramento());
      gravarPlanejamento(contractId, (p) => ({ ...p, obrigacoes: [...p.obrigacoes, obrigacao] }), registros);
      notify({ type: 'success', title: 'Obrigação cadastrada', description: `${obrigacao.titulo} · falta encaminhar para ${obrigacao.departamento}.` });
      return undefined;
    }
    const atual = alvo.planejamento.obrigacoes.find((o) => o.id === obrigacaoId);
    if (!atual || obrigacaoResolvida(atual)) return { geral: 'Esta obrigação já foi encerrada.' };
    // D-134: encaminhada, a obrigação é uma atividade do departamento, e o responsável muda só pela gestão central
    if (!atual.encaminhadaEm && foraDoDepartamento) return { responsavel: foraDoDepartamento };
    const novosDados = atual.encaminhadaEm ? { ...dados, departamento: atual.departamento, responsavel: atual.responsavel } : dados;
    const mudanca = editarObrigacao(atual, novosDados, referencias, autorDoEncerramento());
    if (!mudanca) return { geral: 'Nenhuma alteração nos dados da obrigação.' };
    gravarPlanejamento(contractId, trocarObrigacao(mudanca.obrigacao), mudanca.registros);
    notify({ type: 'success', title: 'Obrigação alterada', description: mudanca.obrigacao.titulo });
    return undefined;
  };

  // Cada obrigação segue sozinha para o departamento dela; a atribuição gera o aviso do responsável (D-133)
  const encaminharObrigacoesDeEncerramento = (contractId: string) => {
    const alvo = planejamentoDoGestor(contractId);
    const pendentes = alvo ? obrigacoesAEncaminhar(alvo.planejamento) : [];
    if (pendentes.length === 0) return;
    const encaminhadas = new Map(pendentes.map((o) => [o.id, encaminharObrigacao(o, autorDoEncerramento())]));
    gravarPlanejamento(
      contractId,
      (p) => ({ ...p, obrigacoes: p.obrigacoes.map((o) => encaminhadas.get(o.id) ?? o) }),
      pendentes.map((o) => ({
        acao: `Obrigação de encerramento encaminhada para ${o.departamento}`,
        detalhe: `${o.titulo} · responsável: ${rotuloDoResponsavel(o.responsavel)} · prazo ${formatDateBR(o.prazo)}`,
      }))
    );
    const pessoas = [...new Set(pendentes.map((o) => o.responsavel).filter(Boolean))].join(', ');
    const departamentos = [...new Set(pendentes.filter((o) => !o.responsavel).map((o) => o.departamento))].join(', ');
    notify({
      type: 'success',
      title: pendentes.length === 1 ? 'Obrigação encaminhada' : `${pendentes.length} obrigações encaminhadas`,
      description: [
        pessoas && `Já estão em Minhas Atividades de: ${pessoas}.`,
        departamentos && `Sem responsável, para o departamento: ${departamentos}.`,
      ]
        .filter(Boolean)
        .join(' '),
    });
  };

  const movimentarObrigacaoDeEncerramento: EstOSContextValue['movimentarObrigacaoDeEncerramento'] = (
    contractId,
    obrigacaoId,
    acao
  ) => {
    const obrigacao = state.contracts
      .find((c) => c.id === contractId)
      ?.planejamentoEncerramento?.obrigacoes.find((o) => o.id === obrigacaoId);
    if (!obrigacao) return 'Obrigação não encontrada.';
    const resultado = movimentarObrigacao(obrigacao, acao, autorDoEncerramento(), {
      gestor: podeOperarContrato(contractId),
      executor: Boolean(atribuicaoDe(chave('encerramento', obrigacaoId))?.podeExecutar), // D-134
    });
    if ('erro' in resultado) return resultado.erro;
    gravarPlanejamento(contractId, trocarObrigacao(resultado.obrigacao), resultado.registros);
    notify({ type: 'success', title: resultado.registros[0].acao, description: obrigacao.titulo });
    return undefined;
  };

  // O checklist parametrizado é o mesmo de antes; só o momento em que ele é criado mudou
  const iniciarChecklistDeEncerramento: EstOSContextValue['iniciarChecklistDeEncerramento'] = (contractId, justificativa) => {
    const alvo = planejamentoDoGestor(contractId);
    if (!alvo) return 'Planejamento não encontrado.';
    const { contrato, planejamento } = alvo;
    if (contrato.processoEncerramento) return 'O checklist deste contrato já foi iniciado.';
    const impedem = obrigacoesQueImpedem(planejamento);
    if (impedem.length > 0) {
      return `Faltam obrigações obrigatórias: ${impedem.map((o) => `${o.titulo} (${o.departamento})`).join(', ')}.`;
    }
    const semObrigacoes = planejamento.obrigacoes.length === 0;
    const texto = justificativa?.trim();
    if (semObrigacoes && !texto) return 'Informe por que nenhum departamento precisa atuar neste encerramento.';
    const { usuario, data } = autorDoEncerramento();
    const itens: ContractClosureChecklistItem[] = state.checklistTemplate
      .filter((t) => t.ativo)
      .map((tpl) => ({
        id: uid('chk'),
        templateItemId: tpl.id,
        descricao: tpl.descricao,
        obrigatorio: tpl.obrigatorio,
        responsavel:
          tpl.departamentoSugerido === 'Jurídico' && contrato.responsavelJuridico ? contrato.responsavelJuridico : tpl.departamentoSugerido,
        situacao: 'Pendente',
      }));
    const emAberto = planejamento.obrigacoes.filter((o) => !obrigacaoResolvida(o)).length;
    const eventos = registrosDoEncerramento([
      {
        acao: 'Checklist de encerramento iniciado',
        detalhe: [
          `${itens.length} verificações, ${itens.filter((i) => i.obrigatorio).length} obrigatórias`,
          semObrigacoes && `sem obrigações no planejamento. Justificativa: ${texto}`,
          emAberto > 0 && `${emAberto} ${emAberto === 1 ? 'obrigação não obrigatória continua' : 'obrigações não obrigatórias continuam'} em aberto`,
        ]
          .filter(Boolean)
          .join(' · '),
      },
    ]);
    setState((prev) =>
      comSituacaoRegistrada(
        prev,
        {
          ...prev,
          contracts: prev.contracts.map((c) =>
            c.id === contractId && c.planejamentoEncerramento
              ? {
                  ...c,
                  situacao: 'Em encerramento',
                  decisaoContinuidade: 'Encerramento',
                  planejamentoEncerramento: {
                    ...c.planejamentoEncerramento,
                    checklistIniciadoEm: data,
                    checklistIniciadoPor: usuario,
                    justificativaSemObrigacoes: semObrigacoes ? texto : undefined,
                  },
                  processoEncerramento: {
                    iniciadoEm: REFERENCE_TODAY,
                    iniciadoPor: usuario,
                    motivo: c.planejamentoEncerramento.motivo,
                    itens,
                    documentosBaixadosIds: [],
                  },
                  historico: [...eventos, ...c.historico],
                }
              : c
          ),
        },
        contractId,
        'Checklist de encerramento iniciado',
        nowTimestamp()
      )
    );
    notify({
      type: 'warning',
      title: 'Encerramento em andamento',
      description: 'O contrato não é encerrado automaticamente; conclua os itens obrigatórios do checklist.',
    });
    return undefined;
  };

  // ---------- D-133: Minhas Atividades ----------

  // Só as atividades da própria pessoa, lidas do registro original, inclusive as de contratos que ela não abre
  const registroDaAtividade: EstOSContextValue['registroDaAtividade'] = (chave) => {
    const atividade = minhasAtividades.find((a) => a.chave === chave);
    if (!atividade) return undefined;
    const contrato = state.contracts.find((c) => c.id === atividade.contratoId);
    const { registroId } = atividade;
    return {
      atividade,
      contrato,
      obrigacao: state.obligations.find((o) => o.id === registroId),
      pendencia: contrato?.pendenciasComercial?.find((p) => p.id === registroId),
      encerramento: contrato?.planejamentoEncerramento?.obrigacoes.find((o) => o.id === registroId),
    };
  };

  // D-137: abre o registro de origem, na etapa e no item da atividade. Quem não tem acesso a essa tela vê a atividade em
  // janela, por cima da central, como antes.
  const abrirRegistroDaAtividade = (chave: string) => {
    const destino = minhasAtividades.find((x) => x.chave === chave)?.destino;
    if (!destino) return;
    // D-138: Solicitações é de todos os departamentos, com ou sem módulo
    if (destino.tela === 'solicitacao') return navigateTo('solicitacoes', { selectedSolicitacaoId: destino.id });
    const semAcesso = soMinhasAtividades || ('contratoId' in destino && !podeOperarContrato(destino.contratoId));
    if (semAcesso) return navigateTo('minhas-atividades', { selectedAtividadeId: chave });
    switch (destino.tela) {
      case 'contrato':
        return openContract(destino.contratoId, destino.aba, destino.aditivoId, destino.registroId);
      case 'planejamento':
        return abrirPlanejamento(destino.contratoId, destino.registroId);
      case 'cliente':
        return navigateTo('crm-clientes', { selectedClientId: destino.clienteId, registroEmFoco: destino.registroId });
      case 'demanda':
        return openDemanda(destino.id);
      case 'proposta':
        return openProposal(destino.id);
      case 'atividade':
        return navigateTo('crm-atividades', { selectedAtividadeId: destino.id });
    }
  };

  // Abre a execução na funcionalidade de origem. A da obrigação e a da pendência são janelas, por cima da central; a da
  // atividade comercial é a janela de CRM › Atividades. As demais são tratadas no próprio registro.
  const abrirAtividade = (chave: string) => {
    const a = minhasAtividades.find((x) => x.chave === chave);
    if (!a) return;
    if (atividadeExecutavel(a) && a.categoria !== 'comerciais') navigateTo('minhas-atividades', { selectedAtividadeId: chave });
    else abrirRegistroDaAtividade(chave);
  };

  const marcarAvisoComoLido = (avisoId: string) =>
    setState((prev) => ({
      ...prev,
      avisosDeAtividade: prev.avisosDeAtividade.map((a) => (a.id === avisoId ? { ...a, lido: true } : a)),
    }));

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
              encerramento: true as const,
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

  // ---------- D-120: Demandas Jurídicas ----------

  const autorDaDemanda = () => ({ usuario: currentUser.nome, data: agoraLocal(), novoId: uid });

  const avisarDemandaRestrita = () =>
    notify({
      type: 'warning',
      title: 'Acesso restrito ao Jurídico',
      description: 'As demandas jurídicas são cadastradas e acompanhadas só pelo departamento Jurídico.',
    });

  // Caminho único das movimentações: confere a permissão e a demanda, aplica a mudança (que sempre acrescenta um
  // evento ao histórico) e grava só a própria demanda.
  // D-123: `noContrato` leva o mesmo fato ao histórico do contrato de Suprimentos que originou a demanda. D-124: a decisão da
  // minuta também muda a situação do contrato que aguardava por ela e, aprovada, conclui a obrigação. As demandas das outras
  // rodadas nunca são tocadas.
  const movimentarDemanda = (
    demandaId: string,
    mudar: (d: DemandaJuridica) => DemandaJuridica,
    aviso: string,
    permitido: (d: DemandaJuridica) => boolean = (d) => !demandaEncerrada(d),
    noContrato?: (d: DemandaJuridica) => { acao: string; detalhe?: string },
    execucao = true // D-134: só quem responde pela demanda a executa; os dados do cadastro continuam abertos ao Jurídico
  ): boolean => {
    if (!podeOperarDemandas) {
      avisarDemandaRestrita();
      return false;
    }
    const atual = state.demandas.find((d) => d.id === demandaId);
    if (!atual) return false;
    if (!permitido(atual)) {
      notify({
        type: 'warning',
        title: 'Movimentação não permitida',
        description: `${atual.codigo} está na situação "${atual.situacao}".`,
      });
      return false;
    }
    const impede = execucao ? impedeExecucao(chave('demandas', demandaId)) : undefined;
    if (impede) {
      avisarSemPermissao(impede);
      return false;
    }
    const nova = mudar(atual);
    if (nova === atual) {
      notify({ type: 'info', title: 'Nenhuma alteração', description: `Os dados de ${atual.codigo} continuam os mesmos.` });
      return true;
    }
    const validacao = nova.validacao;
    const evento = validacao && noContrato?.(nova);
    const decisao = atual.validacao?.resultado ? undefined : validacao?.resultado;
    setState((prev) => ({
      ...prev,
      demandas: prev.demandas.map((d) => (d.id === demandaId ? nova : d)),
      ...(evento
        ? {
            contracts: prev.contracts.map((c) =>
              c.id === nova.contratoId
                ? {
                    ...c,
                    ...(decisao && c.situacao === 'Aguardando aprovação'
                      ? {
                          situacao: EFEITO_DA_DECISAO[decisao].contrato,
                          cadastroComplementar: complementarNaMudanca(c, EFEITO_DA_DECISAO[decisao].contrato),
                        }
                      : {}),
                    historico: [{ id: uid('hc'), data: agoraLocal(), usuario: currentUser.nome, ...evento }, ...c.historico],
                  }
                : c
            ),
          }
        : {}),
      ...(decisao === 'Aprovada' && validacao
        ? {
            obligations: prev.obligations.map((o) =>
              o.id === validacao.obrigacaoId
                ? { ...o, situacao: 'Concluída' as const, dataConclusao: validacao.decididaEm?.slice(0, 10) }
                : o
            ),
          }
        : {}),
    }));
    notify({ type: 'success', title: aviso, description: `${nova.codigo} · ${nova.assunto}` });
    return true;
  };

  const contratoDaValidacao = (d: DemandaJuridica) => state.contracts.find((c) => c.id === d.contratoId);

  const cadastrarDemanda: EstOSContextValue['cadastrarDemanda'] = (dados, arquivos) => {
    if (!podeOperarDemandas) {
      avisarDemandaRestrita();
      return null;
    }
    const autor = autorDaDemanda();
    if (Object.keys(errosDaDemanda(dados, autor.data)).length > 0) return null;
    if (erroDoResponsavelInicial(dados.responsavel, 'Jurídico', SEED_USERS)) return null;
    const codigo = generateUniqueSequenceCode(
      `DJ-${autor.data.slice(0, 4)}`,
      state.demandas.map((d) => d.codigo),
      4
    );
    const demanda = novaDemanda(dados, arquivos, codigo, state.contracts, autor);
    setState((prev) => ({ ...prev, demandas: [demanda, ...prev.demandas] }));
    notify({ type: 'success', title: 'Demanda cadastrada', description: `${codigo} · ${demanda.assunto}` });
    return demanda.id;
  };

  const editarDemanda: EstOSContextValue['editarDemanda'] = (demandaId, dados) => {
    const autor = autorDaDemanda();
    const atual = state.demandas.find((d) => d.id === demandaId);
    if (!atual || Object.keys(errosDaEdicao(atual, dados, autor.data)).length > 0) return false;
    return movimentarDemanda(
      demandaId,
      (d) => editarDados(d, dadosEditaveis(d, dados), state.contracts, autor),
      'Demanda atualizada',
      undefined,
      undefined,
      false
    );
  };

  const iniciarTratativaDaDemanda: EstOSContextValue['iniciarTratativaDaDemanda'] = (demandaId) => {
    movimentarDemanda(
      demandaId,
      (d) => mudarSituacao(d, 'Em análise', '', autorDaDemanda()),
      state.demandas.find((d) => d.id === demandaId)?.validacao ? 'Análise iniciada' : 'Tratativa iniciada',
      (d) => podePassarPara(d, 'Em análise'),
      (d) => ({ acao: 'Análise da minuta iniciada pelo Jurídico', detalhe: `${d.codigo} · Responsável: ${d.responsavel}` })
    );
  };

  const avancarDemandaParaTratativa: EstOSContextValue['avancarDemandaParaTratativa'] = (demandaId, observacao) => {
    movimentarDemanda(
      demandaId,
      (d) => mudarSituacao(d, 'Em tratativa', observacao, autorDaDemanda()),
      'Demanda em tratativa',
      (d) => podePassarPara(d, 'Em tratativa')
    );
  };

  const registrarTratativaNaDemanda: EstOSContextValue['registrarTratativaNaDemanda'] = (demandaId, titulo, descricao) => {
    if (!titulo.trim() || !descricao.trim()) return false;
    return movimentarDemanda(demandaId, (d) => registrarTratativa(d, titulo, descricao, autorDaDemanda()), 'Tratativa registrada');
  };

  const anexarNaDemanda: EstOSContextValue['anexarNaDemanda'] = (demandaId, arquivo) => {
    if (!arquivo.nome.trim()) return;
    movimentarDemanda(demandaId, (d) => anexar(d, arquivo, autorDaDemanda()), 'Documento anexado (simulado)');
  };

  const concluirDemanda: EstOSContextValue['concluirDemanda'] = (demandaId, dados) => {
    if (!dados.solucao.trim()) return;
    movimentarDemanda(
      demandaId,
      (d) => concluir(d, dados, autorDaDemanda()),
      'Demanda concluída',
      (d) => podePassarPara(d, 'Concluída')
    );
  };

  // D-124: cada encaminhamento gera uma demanda para a versão enviada e muda o contrato para "Aguardando aprovação". A
  // obrigação de validação é uma só por contrato: criada no primeiro envio, passa à demanda da rodada mais recente. As
  // demandas anteriores não mudam. Os demais arquivos do contrato seguem com a minuta.
  // D-128: a unidade operacional é obrigatória, e os documentos anexados aqui entram também em Arquivos do contrato.
  const encaminharMinuta: EstOSContextValue['encaminharMinuta'] = (contractId, dados) => {
    const contrato = state.contracts.find((c) => c.id === contractId);
    if (!contrato) return false;
    if (!podeOperarSuprimentos || !podeOperarContrato(contractId)) {
      avisarAcessoRestrito();
      return false;
    }
    if (
      !podeEncaminhar(contrato) ||
      !UNIDADES_OPERACIONAIS.includes(dados.unidade) ||
      !PRIORIDADES_DO_ENCAMINHAMENTO.includes(dados.prioridade) ||
      dados.documentos.some(ehMinuta) ||
      erroDoPrazo(dados.prazo) ||
      !minutasParaEncaminhar(contrato, state.demandas).some((a) => a.id === dados.minutaId)
    )
      return false;

    const autor = autorDaDemanda();
    const [anterior] = validacoesDoContrato(state.demandas, contractId);
    const obrigacao = state.obligations.find((o) => o.id === anterior?.validacao.obrigacaoId);
    const obrigacaoId = obrigacao?.id ?? uid('obr');
    const comDocumentos: Contract = { ...contrato, arquivos: [...dados.documentos, ...contrato.arquivos] };
    const envio = { prioridade: dados.prioridade, prazo: dados.prazo, unidade: dados.unidade };
    const validacao = {
      rodada: (anterior?.validacao.rodada ?? 0) + 1,
      obrigacaoId,
      minutaId: dados.minutaId,
      complementaresIds: comDocumentos.arquivos.filter((a) => !ehMinuta(a)).map((a) => a.id),
      observacoes: dados.observacoes.trim() || undefined,
      observacoesComplementares: dados.observacoesComplementares.trim() || undefined,
    };
    const demanda = novaDemandaDeValidacao(
      comDocumentos,
      validacao,
      envio,
      generateUniqueSequenceCode(`DJ-${autor.data.slice(0, 4)}`, state.demandas.map((d) => d.codigo), 4),
      currentUser,
      autor
    );
    const minuta = nomeDaMinuta(validacao, contrato);
    const daValidacao = {
      responsavel: RESPONSAVEL_A_DEFINIR,
      prazo: dados.prazo,
      situacao: 'Em andamento' as const,
      dataConclusao: undefined,
      demandaId: demanda.id,
    };

    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id === contractId
          ? {
              ...c,
              situacao: 'Aguardando aprovação' as const,
              arquivos: [...dados.documentos, ...c.arquivos],
              historico: [
                {
                  id: uid('hc'),
                  data: autor.data,
                  usuario: currentUser.nome,
                  acao: `${minuta} encaminhada ao Jurídico`,
                  detalhe: linhaDoHistorico(
                    `Demanda ${demanda.codigo}`,
                    `Rodada ${validacao.rodada}`,
                    detalheDoEncaminhamento(validacao, envio, comDocumentos),
                    mudancaDeSituacao(contrato.situacao, 'Aguardando aprovação')
                  ),
                },
                ...dados.documentos.map(registroDoArquivo),
                ...c.historico,
              ],
            }
          : c
      ),
      obligations: obrigacao
        ? prev.obligations.map((o) => (o.id === obrigacaoId ? { ...o, ...daValidacao } : o))
        : [
            {
              id: obrigacaoId,
              contratoId: contractId,
              descricao: OBRIGACAO_DE_VALIDACAO,
              departamento: 'Jurídico' as const,
              periodicidade: 'Única' as const,
              exigeDocumento: false,
              ...daValidacao,
            },
            ...prev.obligations,
          ],
      demandas: [demanda, ...prev.demandas],
    }));
    notify({ type: 'success', title: 'Minuta encaminhada ao Jurídico', description: `${minuta} · demanda ${demanda.codigo}` });
    return true;
  };

  const decidirValidacaoDaMinuta: EstOSContextValue['decidirValidacaoDaMinuta'] = (demandaId, dados) => {
    if (!dados.justificativa.trim()) return false;
    return movimentarDemanda(
      demandaId,
      (d) => decidirMinuta(d, contratoDaValidacao(d), dados, autorDaDemanda()),
      dados.resultado === 'Aprovada' ? 'Minuta aprovada' : 'Minuta reprovada',
      podeDecidir,
      (d) => {
        const contrato = contratoDaValidacao(d);
        const v = d.validacao!;
        return {
          acao: `${nomeDaMinuta(v, contrato)} ${dados.resultado.toLowerCase()} pelo Jurídico`,
          detalhe: linhaDoHistorico(
            `Demanda ${d.codigo}`,
            detalheDaDecisao(v, d.arquivos.filter((a) => v.documentosIds?.includes(a.id))),
            contrato?.situacao === 'Aguardando aprovação' &&
              mudancaDeSituacao(contrato.situacao, EFEITO_DA_DECISAO[dados.resultado].contrato)
          ),
        };
      }
    );
  };

  const cancelarDemanda: EstOSContextValue['cancelarDemanda'] = (demandaId, motivo) => {
    if (!motivo.trim()) return;
    movimentarDemanda(demandaId, (d) => mudarSituacao(d, 'Cancelada', motivo, autorDaDemanda()), 'Demanda cancelada');
  };

  // ---------- D-138: Solicitações ----------

  const cadastrarSolicitacao: EstOSContextValue['cadastrarSolicitacao'] = (templateId, dados) => {
    const template = state.templates.find((t) => t.id === templateId && t.ativo && t.departamento !== currentUser.area);
    if (!template || Object.keys(errosDaSolicitacao(template, dados)).length > 0) return null;
    const autor = autorDaDemanda();
    const codigo = generateUniqueSequenceCode(
      `SOL-${autor.data.slice(0, 4)}`,
      state.solicitacoes.map((s) => s.codigo),
      4
    );
    // O registro na tela de controle do destinatário nasce no mesmo passo, já vinculado
    const { solicitacao, gravar } = registrarNoDepartamento(
      novaSolicitacao(template, dados, codigo, currentUser, autor),
      state,
      generateUniqueSequenceCode,
      autor
    );
    setState((prev) => ({ ...prev, ...gravar(prev), solicitacoes: [solicitacao, ...prev.solicitacoes] }));
    notify({ type: 'success', title: `Solicitação enviada: ${template.departamento}`, description: `${codigo} · ${solicitacao.assunto}` });
    return solicitacao.id;
  };

  type AvisoDaSolicitacao = Pick<AvisoDeAtividade, 'atividade' | 'responsavel' | 'tipo'>;

  // Aviso no sino de quem precisa agir. Um por atividade e pessoa, como na D-134
  const comAviso = (avisos: AvisoDeAtividade[], aviso: AvisoDaSolicitacao | undefined, usuario: string, data: string): AvisoDeAtividade[] =>
    aviso
      ? [
          { ...aviso, id: uid('av'), usuario, data, lido: false },
          ...avisos.filter((a) => a.atividade !== aviso.atividade || a.responsavel !== aviso.responsavel),
        ]
      : avisos;

  /** Para quem atende a solicitação. Sem responsável, o departamento a encontra na própria tela. */
  const avisoAoResponsavel = ({ andamento }: SolicitacaoAcompanhada, tipo: AvisoDeAtividade['tipo']): AvisoDaSolicitacao | undefined =>
    andamento?.responsavel ? { atividade: andamento.atividade, responsavel: andamento.responsavel, tipo } : undefined;

  /** A solicitação da própria pessoa, se ainda estiver aberta. */
  const minhaSolicitacaoAberta = (solicitacaoId: string) => {
    const minha = minhasSolicitacoes.find((s) => s.id === solicitacaoId);
    const original = state.solicitacoes.find((s) => s.id === solicitacaoId);
    if (!minha || !original) return undefined;
    if (solicitacaoEncerrada(minha.situacao)) {
      notify({ type: 'warning', title: 'Solicitação encerrada', description: `${minha.codigo} está na situação "${minha.situacao}".` });
      return undefined;
    }
    return { minha, original };
  };

  // Mensagem de um dos lados
  const gravarMensagem = (
    solicitacao: Solicitacao,
    tipo: Parameters<typeof escreverNaSolicitacao>[1],
    texto: string,
    anexos: AnexoSelecionado[],
    aviso?: AvisoDaSolicitacao
  ) => {
    const autor = autorDaDemanda();
    const nova = escreverNaSolicitacao(solicitacao, tipo, texto, anexos, autor);
    setState((prev) => ({
      ...prev,
      solicitacoes: prev.solicitacoes.map((s) => (s.id === nova.id ? nova : s)),
      avisosDeAtividade: comAviso(prev.avisosDeAtividade, aviso, autor.usuario, autor.data),
    }));
  };

  const responderSolicitacao: EstOSContextValue['responderSolicitacao'] = (solicitacaoId, texto, anexos) => {
    if (!texto.trim() && anexos.length === 0) return false;
    const aberta = minhaSolicitacaoAberta(solicitacaoId);
    if (!aberta) return false;
    const { minha, original } = aberta;
    gravarMensagem(
      original,
      minha.pedido ? 'Resposta do solicitante' : 'Comentário do solicitante',
      texto,
      anexos,
      avisoAoResponsavel(minha, 'Mensagem do solicitante')
    );
    notify({ type: 'success', title: minha.pedido ? 'Informações enviadas' : 'Comentário enviado', description: `${minha.codigo} · ${minha.assunto}` });
    return true;
  };

  // D-139: quem pediu cancela a própria solicitação enquanto ela estiver aberta, e o registro do departamento acompanha
  const cancelarSolicitacao: EstOSContextValue['cancelarSolicitacao'] = (solicitacaoId, motivo) => {
    if (!motivo.trim()) return false;
    const aberta = minhaSolicitacaoAberta(solicitacaoId);
    if (!aberta) return false;
    const { minha, original } = aberta;
    const autor = autorDaDemanda();
    const { solicitacao, gravar } = cancelarPeloSolicitante(original, motivo, state, autor);
    setState((prev) => ({
      ...prev,
      ...gravar(prev),
      solicitacoes: prev.solicitacoes.map((s) => (s.id === solicitacao.id ? solicitacao : s)),
      avisosDeAtividade: comAviso(
        prev.avisosDeAtividade,
        avisoAoResponsavel(minha, 'Cancelada pelo solicitante'),
        autor.usuario,
        autor.data
      ),
    }));
    notify({ type: 'success', title: 'Solicitação cancelada', description: `${minha.codigo} · ${minha.assunto}` });
    return true;
  };

  const solicitacaoDaDemanda: EstOSContextValue['solicitacaoDaDemanda'] = (d) => {
    const original = podeOperarDemandas && d.solicitacaoId ? state.solicitacoes.find((s) => s.id === d.solicitacaoId) : undefined;
    return original && acompanhar(original, state);
  };

  const escreverAoSolicitante: EstOSContextValue['escreverAoSolicitante'] = (demandaId, tipo, texto, anexos) => {
    if (!podeOperarDemandas) {
      avisarDemandaRestrita();
      return false;
    }
    const demanda = state.demandas.find((d) => d.id === demandaId);
    const original = state.solicitacoes.find((s) => s.id === demanda?.solicitacaoId);
    if (!demanda || !original || !texto.trim()) return false;
    const impede = demandaEncerrada(demanda) ? 'A demanda já foi encerrada.' : impedeExecucao(chave('demandas', demandaId));
    if (impede) {
      avisarSemPermissao(impede);
      return false;
    }
    const pede = tipo === 'Pedido de informações';
    gravarMensagem(
      original,
      tipo,
      texto,
      anexos,
      pede ? { atividade: chaveDoPedido(original.id), responsavel: original.solicitanteNome, tipo: 'Informações solicitadas' } : undefined
    );
    notify({
      type: 'success',
      title: pede ? 'Informações solicitadas' : 'Resposta enviada ao solicitante',
      description: `${original.codigo} · ${original.solicitanteNome}`,
    });
    return true;
  };

  const salvarTemplate: EstOSContextValue['salvarTemplate'] = (dados, templateId) => {
    const atual = templateId ? state.templates.find((t) => t.id === templateId) : undefined;
    const permitidos = departamentosConfiguraveis(currentUser);
    if (!permitidos.includes(dados.departamento) || (atual && !permitidos.includes(atual.departamento)) || (templateId && !atual)) {
      avisarSemPermissao('Os templates são configurados pelo gestor do departamento ou pelo Administrador.');
      return false;
    }
    if (Object.keys(errosDoTemplate(dados)).length > 0) return false;
    const autor = autorDaDemanda();
    const novo = atual ? editarTemplate(atual, dados, autor) : criarTemplate(dados, uid('tp'), autor);
    if (novo === atual) {
      notify({ type: 'info', title: 'Nenhuma alteração', description: `O template "${novo.nome}" continua o mesmo.` });
      return true;
    }
    setState((prev) => ({
      ...prev,
      templates: atual ? prev.templates.map((t) => (t.id === novo.id ? novo : t)) : [novo, ...prev.templates],
    }));
    notify({
      type: 'success',
      title: !atual ? 'Template criado' : novo.versao > atual.versao ? `Template atualizado: versão ${novo.versao}` : novo.ativo ? 'Template ativado' : 'Template desativado',
      description: `${novo.nome} · ${novo.departamento}`,
    });
    return true;
  };

  return (
    <EstOSContext.Provider
      value={{
        ...state,
        ...visiveis,
        solicitacoes: minhasSolicitacoes,
        currentUser,
        podeOperarContratos,
        podeOperarContrato,
        podeOperarSuprimentos,
        podeOperarDemandas,
        avisarAcessoRestrito,
        users: OPERADORES,
        pessoas: SEED_USERS,
        soMinhasAtividades,
        setCurrentUser: (userId) => {
          setInstrumentoEmEncaminhamento(null); // D-130: o formulário aberto é de quem o abriu
          setCurrentUserId(userId);
          // D-133: a janela de atividade aberta é de quem a abriu, e o departamento sem módulo começa na própria central
          const novo = SEED_USERS.find((u) => u.id === userId);
          // D-138: Solicitações é de todos; a que estava aberta é de quem a cadastrou
          if (nav.section === 'solicitacoes') navigateTo('solicitacoes');
          else if (nav.section === 'minhas-atividades' || (novo && !operaModulos(novo))) navigateTo('minhas-atividades');
        },
        nav,
        navigateTo,
        openClient,
        openSupplier,
        openProposal,
        openContract,
        openDemanda,
        contratoDaDemanda,
        consultarContratoDaDemanda,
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
        salvarRascunhoDoComplementar,
        concluirComplementar,
        addObligation,
        completeObligation,
        updateControlledDocStatus,
        substituteControlledDoc,
        updateAdjustment,
        createAddendum,
        advanceAddendum,
        iniciarReajuste,
        cadastrarReajusteManual,
        gerarNovaVersaoDoReajuste,
        avancarEtapaDoReajuste,
        gerarDocumentoDoReajuste,
        registrarDecisaoDoReajuste,
        escolherFormalizacaoDoReajuste,
        confirmarRecebimentoDoApostilamento,
        registrarAlteracoesDoApostilamento,
        instrumentoEmEncaminhamento,
        abrirEncaminhamentoAosDepartamentos: setInstrumentoEmEncaminhamento,
        fecharEncaminhamentoAosDepartamentos: () => setInstrumentoEmEncaminhamento(null),
        enviarEncaminhamentoAosDepartamentos,
        marcarNotificacaoComoLida,
        decidirEncaminhamentoDoAditivo,
        registrarAssinaturaDoReajuste,
        assumirAditivo,
        congelarAditivo,
        retomarAditivo,
        cancelarAditivo,
        registrarPendenciaDoAditivo,
        atualizarPendenciaDoAditivo,
        resolverPendenciaDoAditivo,
        anexarDocumentoDoAditivo,
        retornarAditivoParaElaboracao,
        confirmarAssinaturaDoAditivo,
        iniciarPlanejamentoDeEncerramento,
        abrirPlanejamento,
        salvarObrigacaoDeEncerramento,
        encaminharObrigacoesDeEncerramento,
        movimentarObrigacaoDeEncerramento,
        iniciarChecklistDeEncerramento,
        minhasAtividades,
        movimentacoesDasAtividades: (atividades) => movimentacoesDe(atividades, state),
        registroDaAtividade,
        abrirAtividade,
        abrirRegistroDaAtividade,
        marcarAvisoComoLido,
        atribuicaoDe,
        assumirAtividade,
        atribuirAtividade,
        updateClosureItem,
        toggleClosureDocBaixa,
        finalizeClosureProcess,
        cadastrarDemanda,
        editarDemanda,
        iniciarTratativaDaDemanda,
        avancarDemandaParaTratativa,
        registrarTratativaNaDemanda,
        anexarNaDemanda,
        concluirDemanda,
        cancelarDemanda,
        encaminharMinuta,
        decidirValidacaoDaMinuta,
        cadastrarSolicitacao,
        responderSolicitacao,
        cancelarSolicitacao,
        solicitacaoDaDemanda,
        escreverAoSolicitante,
        salvarTemplate,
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
