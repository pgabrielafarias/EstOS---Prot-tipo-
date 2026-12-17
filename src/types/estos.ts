export type GroupCompany = 'EBCO' | 'Techscan' | 'Seabox';

export type NavSection =
  | 'crm-clientes'
  | 'crm-fornecedores'
  | 'crm-propostas'
  | 'crm-atividades'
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
  cpf?: string; // opcional; usado quando o contato é indicado como signatário
}

// Signatário indicado: vínculo com o contato do cliente (contatoId) e cópia dos dados no momento da
// indicação. A cópia garante que mudanças posteriores no cadastro do contato não alterem o registro.
export interface SignatarioIndicado {
  contatoId: string;
  nome: string;
  cpf?: string;
  email: string;
  telefone: string;
  cargo: string;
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

// Natureza jurídica do cliente: define se a negociação de aditivo gera proposta (privada) ou ofício (pública).
export type ClientNature = 'Privada' | 'Pública';

export interface Client {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  segmento: string;
  natureza?: ClientNature; // ausente nos registros antigos: tratado como 'Privada'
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
  | 'Necessário reavaliação' // devolvida pelo Jurídico para renegociação (contrato congelado)
  | 'Aprovada'
  | 'Recusada'
  | 'Cancelada'
  | 'Expirada'; // enviada ao cliente, sem aprovação até o fim da validade (automática, D-90)

export type ItemCategory = 'Produto' | 'Equipamento' | 'Serviço';

// Moeda de negociação do item, pelo código ISO 4217.
export type Moeda = 'BRL' | 'USD' | 'EUR' | 'GBP';

// Total de uma moeda. Valores em moedas diferentes nunca são somados entre si.
export interface TotalPorMoeda {
  moeda: Moeda;
  total: number;
}

export interface CommercialItem {
  id: string;
  categoria: ItemCategory;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  descontoPercentual: number;
  moeda?: Moeda; // moeda do item; itens antigos sem moeda estão em BRL
  equipamentoEstOSId?: string; // optional link to EstOS equipment
  coligada?: GroupCompany; // coligada responsável pelo fornecimento ou execução do item
  custos?: CostComponent[]; // composição de custos do item (informação interna, não vai ao cliente)
  prazos?: PrazosDoItem; // prazos do item informados na proposta (opcionais)
  propostaOrigemId?: string; // no contrato: proposta vinculada de onde o item veio
}


// Prazos de um item da proposta, em texto (ex.: "60 dias após a assinatura"). Todos opcionais.
export interface PrazosDoItem {
  execucao?: string;
  entrega?: string;
  mobilizacao?: string;
  instalacao?: string;
  treinamento?: string;
  outros?: string;
}
// Componente de custo de um item da proposta. Herda a coligada do item.
export interface CostComponent {
  id: string;
  categoria: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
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
  totaisPorMoeda?: TotalPorMoeda[]; // totais por moeda; valorTotal guarda só a parte em BRL
  situacao: ProposalStatus;
  resumoAlteracao: string;
  dados?: ProposalVersionData; // dados comerciais da versão, guardados quando outra versão a substitui
}

// Dados comerciais que mudam de uma versão para outra da mesma proposta.
export type ProposalVersionData = Pick<
  Proposal,
  | 'clienteId'
  | 'oportunidadeId'
  | 'empresaFornecedora'
  | 'responsavelComercial'
  | 'dataEmissao'
  | 'validade'
  | 'titulo'
  | 'descricaoSolucao'
  | 'itens'
  | 'modeloPrecificacao'
  | 'descontoGeralPercentual'
  | 'condicoesPagamento'
  | 'parcelas'
  | 'prazosEntrega'
  | 'garantias'
  | 'condicoesEspecificas'
  | 'arquivos'
  | 'signatarios'
  | 'dataPrimeiroFaturamento'
  | 'vencimentoPagamento'
  | 'periodicidadeFaturamento'
  | 'prazoVigenciaMeses'
  | 'periodoMinimoVigenciaMeses'
>;

// Expiração automática da proposta (D-90): quando, qual validade encerrou e a situação anterior.
export interface ExpiracaoDaProposta {
  em: string; // YYYY-MM-DD HH:mm da verificação automática
  validadeEncerrada: string; // YYYY-MM-DD
  situacaoAnterior: ProposalStatus;
  versao: string;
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
  dataPrimeiroFaturamento?: string; // YYYY-MM-DD
  vencimentoPagamento?: string; // ex.: "30 dias após o faturamento"
  periodicidadeFaturamento?: string; // ex.: "Mensal"
  prazoVigenciaMeses?: number;
  periodoMinimoVigenciaMeses?: number;
  // E. Documentos
  arquivos: AttachmentFile[];
  // Signatários do cliente indicados pelo Comercial (contatos do próprio cliente da proposta)
  signatarios?: SignatarioIndicado[];
  versoes: ProposalVersionSnapshot[];
  motivoCancelamento?: string;
  expiracao?: ExpiracaoDaProposta; // preenchida enquanto a proposta está Expirada
  historico: HistoryLog[];
}

export type ContractPartyType = 'Cliente' | 'Fornecedor';

export type ContractStatus =
  // Tela Pendentes
  | 'Solicitação pendente'
  | 'Em análise'
  | 'Informações pendentes'
  | 'Congelado'
  | 'Em elaboração'
  | 'Em análise do cliente'
  // Tela Gestão de Contratos
  | 'Pendente de assinatura'
  | 'Assinado'
  | 'Vigente'
  | 'Análise de continuidade'
  | 'Negociação do aditivo' // contrato de cliente com aditivo em tramitação
  | 'Aditivo em negociação' // contrato de fornecedor com aditivo em tramitação
  | 'Ofício em negociação' // contrato de fornecedor com ofício em tramitação
  | 'Solicitar encerramento' // negociação resultou em novo contrato
  | 'Em encerramento'
  | 'Encerrado'
  | 'Cancelado'; // contrato congelado cancelado junto com a proposta (nunca chegou a vigorar)

export interface ContractComplementaryPending {
  id: string;
  data: string;
  usuario: string;
  descricao: string;
  resolvida?: boolean;
  atividadeId?: string;
  resposta?: string;
  respondidaEm?: string;
  respondidaPor?: string;
}

// Tratativa: registro de uma interação, comunicação ou providência do Jurídico sobre o contrato.
// Independente das pendências; o histórico só cresce (nada é editado nem excluído).
export interface ContractTratativa {
  id: string;
  data: string; // YYYY-MM-DD HH:mm
  usuario: string;
  descricao: string;
  exemplo?: boolean; // registro demonstrativo do protótipo
}

// Atividade criada para o Comercial quando o Jurídico pede informações complementares.
export interface CommercialActivity {
  id: string;
  contratoId: string;
  pendenciaId: string;
  propostaId?: string;
  responsavel: string;
  descricao: string;
  situacao: 'Aberta' | 'Concluída';
  criadaEm: string;
  criadaPor: string;
  resposta?: string;
  concluidaEm?: string;
  concluidaPor?: string;
}

// Período em que o contrato ficou congelado aguardando renegociação da proposta.
export interface ContractFreezePeriod {
  id: string;
  inicio: string;
  iniciadoPor: string;
  motivo?: string; // motivo predefinido da renegociação
  justificativa: string;
  situacaoAnterior?: ContractStatus; // etapa em que o contrato estava ao ser congelado
  versaoProposta?: string;
  propostaId?: string; // proposta vinculada em renegociação (contratos com várias propostas)
  fim?: string;
  encerradoPor?: string;
  versaoRetorno?: string;
}

// Cada versão da proposta recebida pelo Jurídico para o mesmo registro contratual.
export interface ReceivedProposalVersion {
  versao: string;
  propostaId?: string; // contratos com várias propostas vinculadas (D-88)
  data: string;
  usuario: string;
  valorTotal: number;
  totaisPorMoeda?: TotalPorMoeda[];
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
  | 'Cancelado'
  | 'Substituído';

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
  /** Documento anterior que este substituiu. */
  substituiDocumentoId?: string;
  /** Documento que substituiu este (situação "Substituído"). */
  substituidoPorDocumentoId?: string;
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

export type AddendumStatus = 'Pendente' | 'Elaboração' | 'Análise' | 'Pendente de assinatura' | 'Assinado';

// Documento da negociação: cliente privado → Proposta; cliente público → Ofício;
// fornecedor → escolhido entre Aditivo e Ofício.
export type AddendumDocumentType = 'Proposta' | 'Ofício' | 'Aditivo';

export interface ContractAddendum {
  id: string;
  contratoOrigemId: string;
  identificacao: string;
  finalidade: 'Renovação de prazo' | 'Reajuste / Reequilíbrio' | 'Alteração de escopo' | 'Alteração societária' | 'Outros';
  objeto: string;
  novaDataTermino?: string;
  novoValor?: number;
  documentoVinculado: string;
  situacaoFormalizacao: AddendumStatus;
  tipoDocumento?: AddendumDocumentType;
  documentoNegociacao?: string;
  dataRegistro: string;
  responsavel: string;
  dataAssinatura?: string;
  alteracoesAplicadas?: string;
  historico?: HistoryLog[];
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
  // Presentes quando o signatário veio do CRM e foi confirmado pelo Jurídico
  contatoId?: string;
  email?: string;
  telefone?: string;
}

export type SituacaoConferenciaSignatarios = 'Aguardando confirmação' | 'Confirmado';

// Conferência, pelo Jurídico, dos signatários do cliente indicados pelo Comercial na proposta.
export interface ConferenciaSignatarios {
  situacao: SituacaoConferenciaSignatarios;
  // Como chegaram do CRM no último recebimento; nunca editados pelo Jurídico
  recebidos: SignatarioIndicado[];
  recebidosEm: string; // YYYY-MM-DD HH:mm
  recebidosDe: string; // proposta e versão de origem (ex.: PROP-2026-0170 v1.0)
  // Lista em conferência: igual à recebida ou com as correções do Jurídico
  // (signatário incluído pelo Jurídico fora dos contatos do cliente tem contatoId "manual-…")
  signatarios: SignatarioIndicado[];
  confirmadoPor?: string;
  confirmadoEm?: string;
  historico: HistoryLog[]; // recebimentos, correções e confirmações (mais recente primeiro)
}

export interface EstOSEquipment {
  id: string;
  patrimonio: string;
  nome: string;
  modelo: string;
  unidade: string;
}

// Vínculo de um contrato de cliente com uma proposta comercial do CRM. Cada proposta fica em no
// máximo um contrato (RN07); os dados são lidos da própria proposta, na versão vinculada.
export interface PropostaVinculada {
  propostaId: string;
  versao: string; // versão vinculada; muda só quando uma renegociação dessa proposta volta ao Jurídico
  vinculadaEm: string;
  vinculadaPor: string;
}

export interface Contract {
  id: string;
  numero: string; // gerado automaticamente quando formalizado ('' enquanto solicitação antes de Em elaboração)
  numeroSolicitacao?: string; // identificador próprio da solicitação originada do CRM (ex: SOL-2026-0001)
  dataAssuncao?: string; // quando o Jurídico assumiu a solicitação ("Assumir")
  // Cadastro do contrato salvo na janela pelo Jurídico. Enquanto não houver, o registro fica em
  // "cadastro pendente": em Pendentes só abre a janela, nunca a página do contrato.
  cadastroConcluido?: boolean;
  tipoParte: ContractPartyType;
  tipoContrato: string;
  // Origem & Partes
  propostaOrigemId?: string; // obrigatório na origem comercial de cliente
  propostaVersaoAprovada?: string;
  // Propostas comerciais vinculadas (só a referência: número e versão; nada é copiado do CRM).
  // propostaOrigemId e propostaVersaoAprovada acompanham a primeira da lista.
  propostasVinculadas?: PropostaVinculada[];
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
  // Signatários do cliente recebidos da proposta, em conferência pelo Jurídico. Ao confirmar, viram
  // os representantes do Contratante (cópia própria do contrato).
  conferenciaSignatarios?: ConferenciaSignatarios;
  // Objeto contratual
  titulo: string;
  descricaoFormal: string;
  escopoContratado: string;
  // Condições comerciais
  valorTotal: number;
  totaisPorMoeda?: TotalPorMoeda[]; // totais da proposta de origem por moeda; valorTotal guarda só a parte em BRL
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
  situacaoAntesDaPendencia?: ContractStatus; // etapa recuperada quando todas as pendências forem atendidas
  // Renegociação: períodos de congelamento e versões da proposta recebidas
  congelamentos?: ContractFreezePeriod[];
  versoesPropostaRecebidas?: ReceivedProposalVersion[];
  // Tratativas do Jurídico (mais recente primeiro)
  tratativas?: ContractTratativa[];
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
