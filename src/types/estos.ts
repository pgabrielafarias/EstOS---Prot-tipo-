// D-92: empresas e coligadas do grupo. "Techscan" fica só nos registros anteriores (não é oferecida em cadastros novos).
export type GroupCompany =
  | 'Techscan Distribuidora'
  | 'Techscan Importadora'
  | 'Techscan Comércio'
  | 'Seabox'
  | 'EBCO'
  | 'LEDI'
  | 'Techscan';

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
  coligada?: GroupCompany; // coligada responsável pelo faturamento do item
  custos?: CostComponent[]; // composição de custos do item (informação interna, não vai ao cliente)
  prazos?: PrazosDoItem; // D-88: prazos em texto; mantidos como "texto anterior" à estrutura da D-91
  etapas?: EtapaDeExecucao[]; // D-91: prazos e condições de execução estruturados (opcionais)
  garantia?: GarantiaDoItem; // D-91: garantia estruturada do item (ausente = não informada)
  propostaOrigemId?: string; // no contrato: proposta vinculada de onde o item veio
}

// D-91: situação de cada condição de execução. Só "Definida" tem prazos; as outras não geram pendências.
export type DefinicaoDaCondicao = 'Definida' | 'A definir contratualmente' | 'Não aplicável';

export type TipoDeEtapa =
  | 'Entrega'
  | 'Instalação'
  | 'Treinamento'
  | 'Mobilização'
  | 'Operação'
  | 'Locação'
  | 'Outra etapa';

export type UnidadeDePrazo = 'dias úteis' | 'dias corridos' | 'dias' | 'meses' | 'anos';

// Etapa de execução de um item da proposta (D-91). Os campos usados dependem do tipo da etapa.
export interface EtapaDeExecucao {
  id: string;
  tipo: TipoDeEtapa;
  nomeOutra?: string; // nome da etapa quando o tipo é "Outra etapa"
  definicao: DefinicaoDaCondicao;
  duracao?: number;
  unidade?: UnidadeDePrazo;
  marco?: string; // marco inicial da contagem (MARCOS_INICIAIS)
  marcoOutro?: string; // quando o marco é "Outro evento"
  dataPrevistaInicio?: string; // YYYY-MM-DD
  dataPrevistaConclusao?: string; // YYYY-MM-DD
  periodoMinimo?: number; // locação: período mínimo de permanência
  unidadePeriodoMinimo?: UnidadeDePrazo;
  condicaoComplementar?: string; // D-94: condições adicionais, de execução ou de realização (opcional)
}

// Garantia do item (D-91): duração, unidade e marco, ou indicada como a definir / não aplicável.
export interface GarantiaDoItem {
  definicao: DefinicaoDaCondicao;
  duracao?: number;
  unidade?: UnidadeDePrazo; // dias, meses ou anos
  marco?: string; // MARCOS_DA_GARANTIA
  marcoOutro?: string; // quando o marco é "Outra condição"
  condicaoComplementar?: string;
}

// Parcela de pagamento (D-91): percentual ou valor fixo, evento que gera o faturamento e vencimento próprio.
export interface ParcelaDePagamento {
  id: string;
  tipoValor: 'Percentual' | 'Valor fixo';
  percentual?: number;
  valor?: number; // valor fixo, na moeda única da proposta (ou em reais no contrato de fornecedor)
  moeda?: Moeda;
  evento?: string; // EVENTOS_DE_FATURAMENTO
  eventoOutro?: string;
  vencimentoDias?: number; // vencimento específico da parcela (opcional)
  vencimentoUnidade?: 'dias úteis' | 'dias corridos';
  vencimentoReferencia?: string; // REFERENCIAS_DE_VENCIMENTO
  vencimentoReferenciaOutra?: string;
}

// Vencimento do pagamento da proposta (D-91), estruturado.
export interface VencimentoDoPagamento {
  dias?: number;
  unidade?: 'dias úteis' | 'dias corridos';
  referencia?: string; // REFERENCIAS_DE_VENCIMENTO
  referenciaOutra?: string;
  condicaoEspecifica?: string;
}

// D-93: modalidade de faturamento e pagamento da proposta.
export type ModalidadeDeFaturamento = 'Parcelado' | 'Recorrente' | 'Ambos';

export type TerminoDaRecorrencia = 'Data de término' | 'Duração' | 'Prazo indeterminado';

// D-93: condições de faturamento recorrente (uma cobrança por proposta). Valor e moeda próprios, que não se
// somam às parcelas. Início da recorrência (início da prestação), primeiro faturamento e vencimento são
// informações distintas. O prazo de pagamento é opcional: vazio, vale o prazo padrão da proposta.
export interface FaturamentoRecorrente {
  valor?: number; // valor de cada cobrança
  moeda?: Moeda;
  periodicidade?: string; // PERIODICIDADES_RECORRENTES
  periodicidadeOutra?: string;
  formaPrimeiroFaturamento?: 'Data prevista' | 'Evento';
  dataPrimeiroFaturamento?: string; // YYYY-MM-DD
  eventoPrimeiroFaturamento?: string; // EVENTOS_DE_FATURAMENTO
  eventoPrimeiroFaturamentoOutro?: string;
  formaInicio?: 'Data prevista' | 'Evento';
  dataInicio?: string; // YYYY-MM-DD
  eventoInicio?: string; // EVENTOS_DE_FATURAMENTO
  eventoInicioOutro?: string;
  termino?: TerminoDaRecorrencia;
  dataTermino?: string; // YYYY-MM-DD
  duracaoMeses?: number;
  vencimentoDias?: number; // prazo próprio (exceção ao prazo padrão)
  vencimentoUnidade?: 'dias úteis' | 'dias corridos';
  vencimentoReferencia?: string; // REFERENCIAS_DE_VENCIMENTO
  vencimentoReferenciaOutra?: string;
}

// Parcela formalizada no contrato (D-91). As que vieram da proposta guardam a parcela como foi negociada.
export interface ParcelaDoContrato extends ParcelaDePagamento {
  propostaId?: string; // proposta de origem (ausente = incluída pelo Jurídico)
  parcelaOrigemId?: string;
  original?: ParcelaDePagamento; // como negociada na proposta, na versão vinculada
  alteradaPor?: string;
  alteradaEm?: string; // YYYY-MM-DD HH:mm
}

export type SituacaoDaExecucao = 'Não iniciada' | 'Em andamento' | 'Concluída';

// Etapa do cronograma de execução do contrato (D-91), independente da vigência jurídica.
export interface EtapaDoCronograma {
  id: string;
  itemId?: string;
  itemDescricao: string;
  coligada?: GroupCompany;
  propostaId?: string; // proposta de origem (ausente = incluída pelo Jurídico)
  etapaOrigemId?: string;
  etapa: string; // nome da etapa
  prazoNegociado: string; // descrição do prazo como negociado na proposta (versão vinculada)
  marco?: string;
  negociadoInicio?: string; // datas previstas como negociadas
  negociadoConclusao?: string;
  dataPrevistaInicio?: string; // datas formalizadas pelo Jurídico
  dataPrevistaConclusao?: string;
  dataEfetivaInicio?: string;
  dataEfetivaConclusao?: string;
  situacao: SituacaoDaExecucao;
  historico: HistoryLog[]; // ajustes do Jurídico e atualizações vindas da proposta (mais recente primeiro)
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
  // D-106: documento de um termo aditivo (o mesmo arquivo aparece na aba Arquivos e no termo aditivo, sem cópia)
  aditivoId?: string;
  tipoDocumentoDoAditivo?: TipoDoDocumentoDoAditivo;
}

export type TipoDoDocumentoDoAditivo = 'Elaborado' | 'Assinado';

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
  | 'parcelasPagamento'
  | 'formaPrimeiroFaturamento'
  | 'eventoPrimeiroFaturamento'
  | 'eventoPrimeiroFaturamentoOutro'
  | 'vencimento'
  | 'periodicidadeOutra'
  | 'eventoInicioFaturamento'
  | 'eventoInicioFaturamentoOutro'
  | 'modalidadeFaturamento'
  | 'faturamentoRecorrente'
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
  // Textos livres anteriores à D-91: guardados e exibidos só para leitura ("texto anterior")
  condicoesPagamento: string;
  parcelas: string;
  prazosEntrega: string;
  garantias: string;
  condicoesEspecificas: string;
  dataPrimeiroFaturamento?: string; // YYYY-MM-DD
  vencimentoPagamento?: string; // D-88, texto anterior (ex.: "30 dias após o faturamento")
  periodicidadeFaturamento?: string; // D-91: Único, Mensal, Trimestral, Semestral, Anual ou Outra periodicidade
  prazoVigenciaMeses?: number; // D-88, texto anterior: a vigência passou ao cadastro do contrato
  periodoMinimoVigenciaMeses?: number; // D-88, texto anterior: o período mínimo passou à etapa de locação
  // D-91: condições comerciais estruturadas
  parcelasPagamento?: ParcelaDePagamento[];
  formaPrimeiroFaturamento?: 'Data prevista' | 'Evento';
  eventoPrimeiroFaturamento?: string;
  eventoPrimeiroFaturamentoOutro?: string;
  vencimento?: VencimentoDoPagamento;
  periodicidadeOutra?: string;
  eventoInicioFaturamento?: string; // periodicidade recorrente: evento de início do faturamento
  eventoInicioFaturamentoOutro?: string;
  // D-93: modalidade de faturamento. Primeiro faturamento, periodicidade e início gerais (acima) ficam como
  // texto anterior; nas propostas convertidas, passaram ao bloco recorrente. vencimento = prazo padrão.
  modalidadeFaturamento?: ModalidadeDeFaturamento;
  faturamentoRecorrente?: FaturamentoRecorrente;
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
  | 'Pendente de assinatura' // D-98: sem "Assinado"; da assinatura o contrato vai direto a "Vigente"
  | 'Vigente'
  | 'Análise de continuidade'
  | 'Negociação do aditivo' // contrato de cliente com aditivo em tramitação
  // Fornecedor com aditivo da continuidade em tramitação; D-101: também cliente ou fornecedor com termo
  // aditivo de reajuste, encaminhado ou não para Pendentes
  | 'Aditivo em negociação'
  | 'Ofício em negociação' // contrato de fornecedor com ofício em tramitação
  | 'Solicitar encerramento' // negociação resultou em novo contrato
  | 'Em encerramento'
  | 'Encerrado'
  | 'Cancelado'; // contrato congelado cancelado junto com a proposta (nunca chegou a vigorar)

// Pendência do contrato (D-107): direcionada ao departamento que deve atendê-la, sem mudar a titularidade do contrato.
// O nome do campo no contrato (pendenciasComercial) foi mantido para preservar os registros já salvos; os registros
// anteriores à D-107 não têm departamento (eram todos do Comercial) nem prazo de resposta.
export interface ContractComplementaryPending {
  id: string;
  data: string; // abertura
  usuario: string; // quem registrou
  descricao: string;
  resolvida?: boolean; // concluída
  atividadeId?: string; // atividade no CRM, só nas pendências do Comercial
  resposta?: string;
  respondidaEm?: string; // data de conclusão
  respondidaPor?: string;
  departamento?: ObligationDepartment; // departamento destinatário
  responsavel?: string; // responsável pela tratativa, quando informado
  prazoResposta?: string; // prazo atual (YYYY-MM-DD)
  prazoOriginal?: string; // prazo definido na abertura
  historico?: EventoDaPendenciaDoContrato[]; // mais recente primeiro
}

export interface EventoDaPendenciaDoContrato {
  id: string;
  data: string;
  usuario: string;
  acao: string;
  detalhe?: string;
}

export interface DadosDaPendenciaDoContrato {
  descricao: string;
  departamento: ObligationDepartment | '';
  responsavel?: string;
  prazoResposta: string;
}

export type SituacaoDaPendenciaDoContrato = 'Em andamento' | 'Próxima do vencimento' | 'Vencida' | 'Concluída';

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

// D-102: cada reajuste previsto na vigência é um registro próprio. Antes do início fica gravado como
// "Programado" e é exibido como Programado, Próximo do vencimento ou Vencido pela data prevista (calculado a
// cada exibição). "Iniciar reajuste" passa a "Reajuste em negociação", com as etapas do processo; o ciclo
// termina em Aprovado (gera o termo aditivo) ou Recusado. Não há "Concluído".
export type AdjustmentStatus =
  | 'Programado'
  | 'Próximo do vencimento'
  | 'Vencido'
  | 'Reajuste em negociação'
  | 'Aprovado'
  | 'Recusado';

// D-102: etapas do reajuste em negociação, avançadas uma a uma no registro do contrato.
// D-103: etapa "Em análise" entre Pendente e Em elaboração
export type EtapaDoReajuste = 'Pendente' | 'Em análise' | 'Em elaboração' | 'Em análise do cliente' | 'Pendente de aprovação';

// Modelo documental do reajuste: muda só a apresentação do documento, não o fluxo.
export type ModeloDoReajuste = 'Proposta' | 'Ofício';

export type DecisaoDoCliente = 'Aguardando' | 'Aprovado' | 'Recusado';

// Linha do reajuste: um item do contrato ou, no contrato sem itens, o valor total de uma moeda.
export interface LinhaDoReajuste {
  itemId?: string;
  descricao: string;
  moeda: Moeda;
  quantidade?: number;
  valorUnitarioAtual?: number;
  valorUnitarioProposto?: number;
  valorAtual: number;
  valorProposto: number;
}

// Valores do contrato antes da aplicação do reajuste (guardados na assinatura do termo aditivo).
export interface ValoresAnterioresDoReajuste {
  valorTotal: number;
  totaisPorMoeda?: TotalPorMoeda[];
  itens: Array<{ id: string; descricao: string; moeda: Moeda; valorUnitario: number }>;
}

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
  responsavel: string; // responsável pela negociação (quem iniciou o reajuste; antes, o responsável jurídico)
  observacao?: string;
  // D-102: cronograma gerado pela vigência do contrato
  periodicidade?: string; // periodicidade do contrato no momento da geração (Anual, Semestral)
  etapa?: EtapaDoReajuste; // etapa do reajuste em negociação
  dataInicioNegociacao?: string; // data em que o reajuste foi iniciado
  origem?: 'Automático' | 'Manual'; // D-103: o manual é cadastrado em "Novo reajuste" e não é recalculado pelo cronograma
  // Processo de reajuste
  identificacao?: string; // ex.: "1º reajuste" (sequência do contrato)
  modelo?: ModeloDoReajuste;
  documentoGerado?: string; // nome do arquivo simulado
  dataElaboracao?: string;
  linhas?: LinhaDoReajuste[];
  dataPrevistaAplicacao?: string;
  condicoesComerciais?: string;
  justificativa?: string;
  aprovacaoCliente?: DecisaoDoCliente;
  dataDecisaoCliente?: string;
  aditivoId?: string; // termo aditivo gerado pela aprovação
  dataAssinatura?: string;
  dataAplicacao?: string; // data efetiva de aplicação dos novos valores (formalizada no aditivo)
  valoresAnteriores?: ValoresAnterioresDoReajuste;
  historico?: HistoryLog[];
  // D-104: versões da proposta. Os campos acima são os da versão atual; cada versão recusada fica preservada,
  // sem alteração, em versoesAnteriores. Uma nova versão não cria outro reajuste (mesmo registro e identificação).
  versao?: number; // número da versão atual (sem valor, versão 1)
  versoesAnteriores?: VersaoDaPropostaDeReajuste[];
}

// D-104: dados próprios de cada versão da proposta de reajuste (valores, índice e percentual, documento,
// situação, decisão e histórico).
export type CampoDaVersaoDoReajuste =
  | 'situacao'
  | 'etapa'
  | 'modelo'
  | 'documentoGerado'
  | 'dataElaboracao'
  | 'indice'
  | 'percentualAplicado'
  | 'valorAnterior'
  | 'valorNovo'
  | 'linhas'
  | 'dataPrevistaAplicacao'
  | 'condicoesComerciais'
  | 'justificativa'
  | 'aprovacaoCliente'
  | 'dataDecisaoCliente'
  | 'dataInicioNegociacao'
  | 'responsavel'
  | 'historico';

export type VersaoDaPropostaDeReajuste = Pick<ContractAdjustment, CampoDaVersaoDoReajuste> & { versao: number };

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

// D-107: lista única de departamentos do EstOS (obrigações, checklist de encerramento e pendências do contrato)
export type ObligationDepartment =
  | 'Jurídico'
  | 'Engenharia'
  | 'Operações'
  | 'Financeiro'
  | 'Comercial'
  | 'Suprimentos'
  | 'Controladoria';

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

// Pedido de 18/12/2026 (reajuste): todo termo aditivo usa as etapas do ciclo jurídico. As três primeiras
// aparecem em Pendentes; a partir de Pendente de assinatura, o acompanhamento é na Gestão de Contratos.
// D-101: o termo aditivo do reajuste começa em "Termo aditivo pendente", aguardando a decisão de encaminhamento.
export type AddendumStatus =
  | 'Termo aditivo pendente'
  | 'Em análise'
  | 'Em elaboração'
  | 'Em análise do cliente'
  | 'Pendente de assinatura'
  | 'Assinado';

// Documento da negociação: cliente privado → Proposta; cliente público → Ofício;
// fornecedor → escolhido entre Aditivo e Ofício.
export type AddendumDocumentType = 'Proposta' | 'Ofício' | 'Aditivo';

// D-101: decisão da Gestão de Contratos sobre o termo aditivo do reajuste (definitiva). Encaminhado: tramita em
// Contratos Pendentes até a análise do cliente. Não encaminhado: tramita no registro do contrato, na Gestão.
export type EncaminhamentoDoAditivo = 'Aguardando decisão' | 'Encaminhado' | 'Não encaminhado';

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
  reajusteId?: string; // aditivo gerado por um processo de reajuste
  encaminhamento?: EncaminhamentoDoAditivo; // só no aditivo do reajuste; sem valor = encaminhado (dados da D-100)
  dataEncaminhamento?: string;
  // D-106: tramitação do termo aditivo
  versaoDaProposta?: number; // versão da proposta de reajuste aprovada que gerou o termo
  assumidoPor?: string; // quem assumiu a demanda em Contratos Pendentes
  dataAssuncao?: string;
  pendencias?: PendenciaDoAditivo[]; // pendências do termo aditivo (não são as do contrato original)
  justificativas?: JustificativaDoAditivo[]; // avanço com pendências abertas e devoluções para Em elaboração
  confirmadoPor?: string; // quem confirmou a assinatura
}

// D-106: pendência registrada na análise do termo aditivo
export type CategoriaDaPendenciaDoAditivo =
  | 'Informações comerciais incompletas'
  | 'Divergência de valores'
  | 'Documentação ausente'
  | 'Esclarecimento jurídico'
  | 'Informações contratuais inconsistentes'
  | 'Outros';

export interface PendenciaDoAditivo {
  id: string;
  descricao: string;
  categoria: CategoriaDaPendenciaDoAditivo;
  responsavel?: string;
  dataRegistro: string;
  registradoPor: string;
  situacao: 'Aberta' | 'Resolvida';
  observacoes?: string;
  dataResolucao?: string;
  resolvidoPor?: string;
}

export type DadosDaPendenciaDoAditivo = Pick<PendenciaDoAditivo, 'descricao' | 'categoria' | 'responsavel' | 'observacoes'>;

export interface JustificativaDoAditivo {
  id: string;
  tipo: 'Avanço com pendências abertas' | 'Retorno para Em elaboração';
  texto: string;
  usuario: string;
  data: string;
  pendenciasAbertas?: number;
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
  departamentoResponsavel?: ObligationDepartment; // D-108: departamento responsável pelo contrato de fornecedor (obrigatório no cadastro)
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
  // D-91: condições de pagamento formalizadas e cronograma de execução (independente da vigência)
  parcelasPagamento?: ParcelaDoContrato[];
  cronograma?: EtapaDoCronograma[];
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
