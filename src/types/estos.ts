export type GroupCompany = 'EBCO' | 'Techscan' | 'Seabox';

export type NavSection =
  | 'crm-clientes'
  | 'crm-fornecedores'
  | 'crm-propostas'
  | 'juridico-visao-geral'
  | 'juridico-pendentes'
  | 'juridico-contratos'
  | 'juridico-controle'
  | 'juridico-processos-ativos'
  | 'juridico-processos-encerrados';

export type EntityStatus = 'Ativo' | 'Inativo' | 'Em prospecção';

export interface ContactPerson {
  id: string;
  nome: string;
  cargo: string;
  email: string;
  telefone: string;
  principal: boolean;
}

export interface HistoryLog {
  id: string;
  data: string; // YYYY-MM-DD HH:mm
  usuario: string;
  acao: string;
  detalhe?: string;
}

export interface Opportunity {
  id: string;
  codigo: string;
  titulo: string;
  clienteId: string;
  empresaGrupo: GroupCompany;
  responsavel: string;
  valorEstimado: number;
  estagio: 'Qualificação' | 'Levantamento Técnico' | 'Proposta em Elaboração' | 'Negociação' | 'Ganha' | 'Perdida';
  dataAbertura: string;
  previsaoFechamento: string;
}

export interface Client {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  segmento: string;
  endereco: string;
  cidadeUf: string;
  situacao: EntityStatus;
  tambemFornecedorId?: string;
  contatos: ContactPerson[];
  historico: HistoryLog[];
}

export interface Supplier {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  categoria: string;
  endereco: string;
  cidadeUf: string;
  situacao: EntityStatus;
  tambemClienteId?: string;
  contatos: ContactPerson[];
  historico: HistoryLog[];
}

export type ProposalStatus =
  | 'Rascunho'
  | 'Em elaboração'
  | 'Enviada'
  | 'Em negociação'
  | 'Aprovada'
  | 'Recusada';

export type ItemCategory = 'Produto' | 'Equipamento' | 'Serviço';

export interface CommercialItem {
  id: string;
  categoria: ItemCategory;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  descontoPercentual: number;
  equipamentoEstOSId?: string; // optional link to EstOS equipment
}

export interface AttachmentFile {
  id: string;
  nome: string;
  categoria: string;
  versao: string;
  dataUpload: string;
  usuario: string;
  tamanho: string;
  observacao?: string;
  simuladoLocal: true;
}

export interface ProposalVersionSnapshot {
  versao: string;
  data: string;
  usuario: string;
  valorTotal: number;
  situacao: ProposalStatus;
  resumoAlteracao: string;
}

export interface Proposal {
  id: string;
  numero: string;
  versao: string;
  clienteId: string;
  oportunidadeId: string;
  empresaFornecedora: GroupCompany;
  responsavelComercial: string;
  dataEmissao: string;
  validade: string;
  situacao: ProposalStatus;
  // B. Objeto
  titulo: string;
  descricaoSolucao: string;
  // C. Itens
  itens: CommercialItem[];
  // D. Condições comerciais
  modeloPrecificacao: string;
  descontoGeralPercentual: number;
  condicoesPagamento: string;
  parcelas: string;
  prazosEntrega: string;
  garantias: string;
  condicoesEspecificas: string;
  // E. Documentos
  arquivos: AttachmentFile[];
  versoes: ProposalVersionSnapshot[];
  historico: HistoryLog[];
}

export type ContractPartyType = 'Cliente' | 'Fornecedor';

export type ContractStatus =
  | 'Solicitação pendente'
  | 'Em análise'
  | 'Em elaboração'
  | 'Pendente de assinatura'
  | 'Vigente'
  | 'Em encerramento'
  | 'Encerrado';

export interface ContractComplementaryPending {
  id: string;
  data: string;
  usuario: string;
  descricao: string;
  resolvida?: boolean;
}

export type ContinuityDecisionType =
  | 'Pendente de análise'
  | 'Em análise'
  | 'Novo contrato'
  | 'Termo aditivo'
  | 'Encerramento';

export type AdjustmentStatus = 'Programado' | 'Pendente de análise' | 'Em formalização' | 'Concluído';

export interface ContractAdjustment {
  id: string;
  contratoId: string;
  indice: string;
  modalidade: string;
  dataBase: string;
  proximoReajuste: string;
  valorAnterior: number;
  valorNovo?: number;
  percentualAplicado?: number;
  situacao: AdjustmentStatus;
  responsavel: string;
  observacao?: string;
}

export type ControlledDocStatus =
  | 'Ativo'
  | 'Próximo do vencimento'
  | 'Vencido'
  | 'Pendente de atualização'
  | 'Baixado'
  | 'Cancelado';

export interface ControlledDocument {
  id: string;
  contratoId: string;
  obrigacaoOrigemId?: string;
  documento: string;
  tipo: string;
  numero: string;
  emissao: string;
  validadeMeses: number;
  vencimento: string;
  responsavel: string;
  situacao: ControlledDocStatus;
  arquivoNome?: string;
  necessitaBaixaNoEncerramento?: boolean;
  observacao?: string;
  historico: HistoryLog[];
}

export type ObligationDepartment = 'Jurídico' | 'Engenharia' | 'Operações' | 'Financeiro' | 'Comercial';

export type ObligationStatus = 'Pendente' | 'Em andamento' | 'Concluída' | 'Atrasada';

export interface ContractObligation {
  id: string;
  contratoId: string;
  descricao: string;
  departamento: ObligationDepartment;
  responsavel: string;
  prazo: string;
  periodicidade: 'Única' | 'Mensal' | 'Trimestral' | 'Anual';
  situacao: ObligationStatus;
  exigeDocumento: boolean;
  tipoDocumentoExigido?: string;
  documentoGeradoId?: string;
  dataConclusao?: string;
  observacao?: string;
}

export interface ContractAddendum {
  id: string;
  contratoOrigemId: string;
  identificacao: string;
  finalidade: 'Renovação de prazo' | 'Reajuste / Reequilíbrio' | 'Alteração de escopo' | 'Alteração societária' | 'Outros';
  objeto: string;
  novaDataTermino?: string;
  novoValor?: number;
  documentoVinculado: string;
  situacaoFormalizacao: 'Em elaboração' | 'Em assinatura' | 'Formalizado';
  dataRegistro: string;
  responsavel: string;
}

export interface ClosureChecklistTemplateItem {
  id: string;
  descricao: string;
  obrigatorio: boolean;
  ativo: boolean;
  departamentoSugerido: ObligationDepartment;
}

export interface ContractClosureChecklistItem {
  id: string;
  templateItemId: string;
  descricao: string;
  obrigatorio: boolean;
  responsavel: string;
  situacao: 'Pendente' | 'Concluído' | 'Não aplicável';
  evidenciaDocumento?: string;
  observacao?: string;
  dataConclusao?: string;
}

export interface ContractClosureProcess {
  iniciadoEm: string;
  iniciadoPor: string;
  motivo: string;
  itens: ContractClosureChecklistItem[];
  documentosBaixadosIds: string[];
  concluidoEm?: string;
  concluidoPor?: string;
  decisaoRegistrada?: string;
}

export interface LegalRepresentative {
  nome: string;
  cargo: string;
  cpfMascarado: string;
  tipo: 'Representante Legal' | 'Signatário' | 'Testemunha';
}

export interface EstOSEquipment {
  id: string;
  patrimonio: string;
  nome: string;
  modelo: string;
  unidade: string;
}

export interface Contract {
  id: string;
  numero: string; // gerado automaticamente quando formalizado ('' enquanto solicitação antes de Em elaboração)
  numeroSolicitacao?: string; // identificador próprio da solicitação originada do CRM (ex: SOL-2026-0001)
  tipoParte: ContractPartyType;
  tipoContrato: string;
  // Origem & Partes
  propostaOrigemId?: string; // obrigatório na origem comercial de cliente
  propostaVersaoAprovada?: string;
  oportunidadeOrigemId?: string;
  clienteId?: string;
  fornecedorId?: string;
  empresaGrupo: GroupCompany;
  contratoOrigemContinuacaoId?: string; // se originado de "Novo contrato" na Continuidade
  // Rastreabilidade de encaminhamento CRM
  dataEncaminhamento?: string;
  responsavelEncaminhamento?: string;
  responsavelComercialOrigem?: string;
  dataAprovacaoProposta?: string;
  // Identificação & Responsáveis
  responsavelJuridico: string;
  gestorOperacional: string;
  situacao: ContractStatus;
  // Partes e representantes
  contratanteNome: string;
  contratanteCnpj: string;
  contratadaNome: string;
  contratadaCnpj: string;
  representantesContratante: LegalRepresentative[];
  representantesContratada: LegalRepresentative[];
  // Objeto contratual
  titulo: string;
  descricaoFormal: string;
  escopoContratado: string;
  // Condições comerciais
  valorTotal: number;
  valorMensalEstimado?: number;
  principaisCondicoesPagamento: string;
  informacoesComerciaisResumo: string;
  prazosEntregaComercial?: string;
  garantiasComercial?: string;
  // Itens (usado diretamente em Fornecedor; em Cliente referencia proposta ou resumo)
  itens: CommercialItem[];
  // Vigência
  dataInicio: string;
  dataTermino: string;
  prazoMeses: number;
  dataEficacia: string;
  // Renovação & Continuidade
  renovacaoPermitida: boolean;
  modalidadeRenovacao: 'Não definido' | 'Automática' | 'Mediante aditivo expresso' | 'Não renovável';
  prazoAntecedenciaDias: number;
  decisaoContinuidade: ContinuityDecisionType;
  decisaoContinuidadeNota?: string;
  dataLimiteManifestacao?: string;
  // Reajuste
  indiceReajuste: string;
  periodicidadeReajuste: 'Não definido' | 'Anual' | 'Semestral' | 'Sem reajuste';
  dataBaseReajuste: string;
  // Rescisão & Penalidades
  condicoesRescisao: string;
  motivosRescisao: string;
  procedimentosRescisao: string;
  multasPenalidades: string;
  condicoesAplicacaoPenalidades: string;
  // Pendências de complementação ao Comercial
  pendenciasComercial?: ContractComplementaryPending[];
  // Arquivos, Aditivos, Encerramento & Histórico
  arquivos: AttachmentFile[];
  aditivos: ContractAddendum[];
  processoEncerramento?: ContractClosureProcess;
  historico: HistoryLog[];
}

export interface UserProfile {
  id: string;
  nome: string;
  cargo: string;
  area: 'Jurídico' | 'Comercial' | 'Gestão';
}
