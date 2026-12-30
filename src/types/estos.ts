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
  | 'minhas-atividades' // D-133
  | 'solicitacoes' // D-138
  | 'crm-clientes'
  | 'crm-fornecedores'
  | 'crm-propostas'
  | 'crm-atividades'
  | 'juridico-visao-geral'
  | 'juridico-demandas'
  | 'juridico-pendentes'
  | 'juridico-contratos'
  | 'juridico-controle'
  | 'juridico-processos-ativos'
  | 'juridico-processos-encerrados'
  | 'suprimentos-contratos'; // D-123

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
  encerramento?: true; // D-132: evento do planejamento, do checklist ou da conclusão do encerramento
  anexoIds?: string[]; // D-135: documentos da resposta registrada no evento (guardados na pendência)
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
  horaUpload?: string; // D-115: HH:mm do anexo do termo aditivo (os anteriores têm só a data)
  usuario: string;
  tamanho: string;
  observacao?: string;
  simuladoLocal: true;
  // D-106: documento de um termo aditivo (o mesmo arquivo aparece na aba Arquivos e no termo aditivo, sem cópia)
  aditivoId?: string;
  tipoDocumentoDoAditivo?: TipoDoDocumentoDoAditivo;
  apostilamentoId?: string; // D-130: documento de um apostilamento (também na aba Arquivos, sem cópia)
}

// D-113: 'Análise do cliente' é o documento anexado enquanto o termo está em Em análise do cliente
// D-126: 'Registro' é o documento anexado junto com o registro do termo
export type TipoDoDocumentoDoAditivo = 'Registro' | 'Elaborado' | 'Análise do cliente' | 'Assinado';

/** D-126: arquivo escolhido no computador, ainda não gravado (anexo simulado: sem o conteúdo). */
export type AnexoSelecionado = Pick<AttachmentFile, 'nome' | 'tamanho'>;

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
  // D-124: contrato gerido por Suprimentos, do cadastro à aprovação da minuta. Só o encaminhamento ao Jurídico e a decisão
  // dele mudam estas situações
  | 'Pendente de análise'
  | 'Aguardando aprovação'
  | 'Em negociação'
  // Tela Gestão de Contratos
  | 'Pendente de assinatura' // D-98: sem "Assinado"; da assinatura o contrato vai direto a "Vigente"
  | 'Vigente'
  | 'Análise de continuidade'
  // D-116: as três negociações nunca são gravadas no contrato; vêm dos processos ativos (utils/situacaoOperacional)
  | 'Reajuste em negociação' // do início da análise até a assinatura do termo aditivo do reajuste
  | 'Aditivo em negociação' // do registro do termo aditivo até a assinatura
  | 'Ofício em negociação' // o mesmo, em contrato de fornecedor com Ofício
  | 'Solicitar encerramento' // negociação resultou em novo contrato
  | 'Planejamento de encerramento' // D-132: departamentos executando as obrigações, antes do checklist
  | 'Em encerramento' // checklist de encerramento em andamento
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
  anexos?: AttachmentFile[]; // D-135: documentos das respostas, mais recentes primeiro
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

export type SituacaoDaPendenciaDoContrato = 'Pendente' | 'Próxima do vencimento' | 'Vencida' | 'Concluída';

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
  situacao: 'Pendente' | 'Concluída'; // D-135: antes, "Aberta"
  criadaEm: string;
  criadaPor: string;
  contratoDeSuprimentos?: string; // D-128: código do contrato, quando a pendência é de Suprimentos (o Comercial não o abre)
  resposta?: string;
  anexos?: AttachmentFile[]; // D-135: documentos da resposta, os mesmos da pendência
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
// termina em Aprovado (D-130: segue para a escolha da formalização) ou Recusado. Não há "Concluído".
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

// D-130: depois da aprovação, o usuário escolhe o instrumento que formaliza o reajuste. Nada é gerado antes da escolha.
export type FormaDeFormalizacao = 'Termo aditivo' | 'Apostilamento';

// D-130: o apostilamento vem do cliente. Só tem estas três situações, sempre mudadas pelas ações do próprio fluxo.
export type SituacaoDoApostilamento = 'Aguardando apostilamento' | 'Atualização pendente' | 'Concluído';

export interface Apostilamento {
  id: string;
  contratoId: string;
  reajusteId: string;
  versaoDaProposta: number; // versão aprovada da proposta ou do ofício
  identificacao: string; // ex.: "1º Apostilamento" (sequência do contrato)
  situacao: SituacaoDoApostilamento;
  dataRegistro: string;
  responsavel: string; // quem escolheu a formalização
  dataRecebimento?: string;
  responsavelRecebimento?: string;
  alteracoes?: AlteracoesDoApostilamento;
  dataConclusao?: string; // data e hora do encaminhamento aos departamentos
  concluidoPor?: string;
  historico: HistoryLog[];
}

/** O que o usuário informa ao cadastrar as alterações do apostilamento. */
export interface DadosDoApostilamento {
  numero: string;
  dataDocumento: string;
  indice: string;
  percentual: number | null;
  linhas: LinhaDoReajuste[]; // valores anteriores e formalizados dos itens (ou do total)
  dataInicioEfeitos: string;
  demaisCondicoes: string;
}

export interface AlteracoesDoApostilamento extends DadosDoApostilamento {
  percentual: number;
  totaisAnteriores: TotalPorMoeda[];
  totaisNovos: TotalPorMoeda[];
  indiceAnterior: string;
  valorMensalAnterior?: number;
  resumo: string; // o que mudou no contrato
  data: string;
  usuario: string;
}

// D-130: comunicação das alterações formalizadas aos departamentos. Guarda a identificação do contrato e os dados do
// documento, porque quem recebe pode não ter acesso ao contrato.
export interface EncaminhamentoAosDepartamentos {
  id: string;
  contratoId: string;
  numeroDoContrato: string;
  tituloDoContrato: string;
  tipoParte: ContractPartyType;
  parte: string; // cliente ou fornecedor
  formalizacao: FormaDeFormalizacao;
  instrumentoId: string; // termo aditivo ou apostilamento
  instrumento: string; // ex.: "2º Termo Aditivo"
  origem?: { reajusteId: string; reajuste: string; modelo?: ModeloDoReajuste; documento?: string };
  descricao: string;
  departamentos: ObligationDepartment[];
  documentos: AttachmentFile[];
  data: string; // data e hora do envio
  usuario: string;
}

export interface NotificacaoDoDepartamento {
  id: string;
  encaminhamentoId: string;
  departamento: ObligationDepartment;
  data: string;
  lidaPor: string[]; // ids dos usuários que já abriram a comunicação
}

// D-133: aviso no sino de que uma atividade foi atribuída à pessoa. Guarda só a referência; o texto vem do registro original
export interface AvisoDeAtividade {
  id: string;
  atividade: string; // chave da atividade em Minhas Atividades
  responsavel: string;
  // D-134; os avisos anteriores são de atribuição. D-138: os três últimos são de uma solicitação
  tipo?: 'Atribuída' | 'Assumida' | 'Transferida' | 'Informações solicitadas' | 'Mensagem do solicitante' | 'Cancelada pelo solicitante';
  usuario: string; // quem atribuiu
  data: string;
  lido: boolean;
}

// D-134: histórico central de atribuições, de todos os módulos. Só recebe acréscimos: nada nele é editado nem excluído.
export type TipoDeAtribuicao = 'Criação' | 'Atribuição' | 'Assunção' | 'Transferência';

export interface RegistroDeAtribuicao {
  id: string;
  atividade: string; // chave da atividade: categoria e id do registro original
  tipo: TipoDeAtribuicao;
  departamento: ObligationDepartment;
  departamentoAnterior?: ObligationDepartment; // transferência entre departamentos
  de?: string; // responsável anterior; vazio, a atividade estava sem responsável
  para?: string; // responsável definido; vazio, ficou para o departamento assumir
  usuario: string;
  data: string; // YYYY-MM-DD HH:mm
  motivo?: string;
}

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
  // D-130: forma de formalização, a escolher depois da aprovação. Sem valor: reajuste anterior a esta regra
  formalizacao?: 'Aguardando escolha' | FormaDeFormalizacao;
  aditivoId?: string; // termo aditivo do reajuste (D-130: só com a escolha; antes, gerado pela aprovação)
  apostilamentoId?: string;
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

// D-107: lista única de departamentos do EstOS (obrigações, checklist de encerramento e pendências do contrato).
// D-130: incluídos os departamentos que recebem as alterações contratuais.
export type ObligationDepartment =
  | 'Jurídico'
  | 'Engenharia'
  | 'Operações'
  | 'Financeiro'
  | 'Comercial'
  | 'Suprimentos'
  | 'Controladoria'
  | 'Faturamento'
  | 'PCM'
  | 'Manutenção'
  | 'Segurança do Trabalho'
  | 'Qualidade'
  | 'DHO'
  | 'TI';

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
  // D-123: obrigação de validação de minuta, uma por contrato; aqui fica a demanda da rodada mais recente
  demandaId?: string;
}

// Pedido de 18/12/2026 (reajuste): todo termo aditivo usa as etapas do ciclo jurídico. As três primeiras
// aparecem em Pendentes. D-115: Pendente de assinatura é concluída em Controle › Aditivos ou no registro do contrato; a
// Gestão de Contratos mostra só o alerta "Aditivo a assinar".
// D-101: o termo aditivo do reajuste começa em "Termo aditivo pendente", aguardando a decisão de encaminhamento.
// D-112: "Informações pendentes" e "Congelado" interrompem o fluxo, como no contrato; "Cancelado" é final.
export type AddendumStatus =
  | 'Informações pendentes'
  | 'Congelado'
  | 'Cancelado'
  | 'Termo aditivo pendente'
  | 'Em análise'
  | 'Em elaboração'
  | 'Em análise do cliente'
  | 'Pendente de assinatura'
  | 'Assinado';

// Documento da negociação: cliente privado → Proposta; cliente público → Ofício;
// fornecedor → escolhido entre Aditivo e Ofício.
export type AddendumDocumentType = 'Proposta' | 'Ofício' | 'Aditivo';

// D-112: encaminhamento do termo aditivo (continuidade e reajuste). Encaminhado: disponível em Contratos Pendentes
// até a análise do cliente. Não encaminhado: só em Controle › Aditivos e no registro; pode ser encaminhado depois.
// Encaminhar não atribui responsável: a assunção é outro evento e vale para os dois casos.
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
  encaminhamento?: EncaminhamentoDoAditivo; // sem valor = encaminhado (registros anteriores à decisão)
  dataEncaminhamento?: string;
  // D-106: tramitação do termo aditivo
  versaoDaProposta?: number; // versão da proposta de reajuste aprovada que gerou o termo
  assumidoPor?: string; // responsável pelo termo aditivo (quem assumiu); "responsavel" é quem o registrou
  dataAssuncao?: string;
  // D-112: interrupções e cancelamento
  etapaAntesDaPendencia?: AddendumStatus; // etapa recuperada quando todas as pendências forem resolvidas
  congelamentos?: CongelamentoDoAditivo[]; // mais recente primeiro
  cancelamento?: { data: string; usuario: string; justificativa: string; etapaAnterior: AddendumStatus };
  pendencias?: PendenciaDoAditivo[]; // pendências do termo aditivo (não são as do contrato original)
  justificativas?: JustificativaDoAditivo[]; // avanço com pendências abertas e devoluções para Em elaboração
  confirmadoPor?: string; // quem confirmou a assinatura
  dataConfirmacao?: string; // D-115: data e hora da confirmação (dataAssinatura é a data informada no documento)
  // D-130: comunicação aos departamentos, depois de Assinado. Sem valor: assinado antes desta regra
  informacoesAosDepartamentos?: 'Pendente' | 'Enviadas';
}

// D-112: período em que o termo aditivo ficou congelado
export interface CongelamentoDoAditivo {
  id: string;
  inicio: string;
  iniciadoPor: string;
  justificativa: string;
  etapaAnterior: AddendumStatus;
  fim?: string;
  encerradoPor?: string;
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

// ---------- D-132: Planejamento de Encerramento ----------
// Etapa obrigatória entre a Análise de Continuidade e o checklist. Cada obrigação é um registro próprio, executado pelo
// departamento; não se mistura com as obrigações do contrato nem com os itens parametrizados do checklist.
export type StatusDaObrigacaoDeEncerramento = 'Pendente' | 'Em andamento' | 'Concluída' | 'Não aplicável';

export interface DadosDaObrigacaoDeEncerramento {
  titulo: string;
  descricao: string;
  departamento: ObligationDepartment | '';
  responsavel: string;
  prazo: string; // YYYY-MM-DD
  obrigatoria: boolean;
  orientacoes: string;
}

export interface ObrigacaoDeEncerramento extends DadosDaObrigacaoDeEncerramento {
  id: string;
  departamento: ObligationDepartment;
  status: StatusDaObrigacaoDeEncerramento;
  cadastradaEm: string;
  cadastradaPor: string;
  encaminhadaEm?: string; // sem valor: só o gestor vê
  encaminhadaPor?: string;
  dataConclusao?: string; // data e hora da conclusão ou da autorização de "Não aplicável"
  referencias: AttachmentFile[]; // documentos anexados pelo gestor
  comprovantes: AttachmentFile[]; // documentos anexados pelo departamento
  pedidoDeNaoAplicavel?: { justificativa: string; usuario: string; data: string }; // aguarda o gestor
  naoAplicavel?: { justificativa: string; solicitadoPor: string; autorizadoPor: string; data: string };
  historico: EventoDaDemanda[]; // mais recente primeiro; só cresce
}

export interface PlanejamentoDeEncerramento {
  iniciadoEm: string;
  iniciadoPor: string;
  motivo: string;
  obrigacoes: ObrigacaoDeEncerramento[];
  checklistIniciadoEm?: string;
  checklistIniciadoPor?: string;
  justificativaSemObrigacoes?: string; // checklist iniciado sem nenhuma obrigação cadastrada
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

// D-119: segunda etapa do cadastro do contrato de cliente. O contrato é sempre o mesmo registro: o rascunho guarda só o
// que foi preenchido e ainda não foi concluído; ao concluir, os dados passam para os campos do contrato.
export interface DadosDoComplementar {
  // Dados recuperados do pré-cadastro, atualizáveis se mudaram na negociação
  tipoContrato: string;
  titulo: string;
  descricaoFormal: string;
  escopoContratado: string;
  localExecucao: string;
  prazosEntregaComercial: string;
  garantiasComercial: string;
  responsavelJuridico: string;
  responsavelComercialOrigem: string;
  contratanteNome: string;
  contratanteCnpj: string;
  contratadaNome: string;
  contratadaCnpj: string;
  // Formalização e vigência
  assinaturaConfirmada: boolean;
  dataAssinatura: string;
  documentoAssinadoId: string;
  dataInicio: string;
  dataTermino: string;
  prazoMeses: number | null;
  dataEficacia: string;
  // Condições financeiras definitivas
  valorTotal: number;
  principaisCondicoesPagamento: string;
  parcelasPagamento: ParcelaDoContrato[];
  marcosFaturamento: string;
  condicoesFinanceiras: string;
  // Renovação e continuidade
  renovacao: '' | 'Sim' | 'Não';
  modalidadeRenovacao: '' | 'Automática' | 'Mediante aditivo expresso';
  prazoAntecedenciaDias: number | null;
  dataLimiteManifestacao: string;
  responsavelRenovacao: string;
  // Reajuste
  reajuste: '' | 'Sim' | 'Não';
  indiceReajuste: string;
  periodicidadeReajuste: '' | 'Anual' | 'Semestral';
  dataBaseReajuste: string;
  // Gestão operacional
  gestorOperacional: string;
  departamentoResponsavel: ObligationDepartment | '';
  condicoesExecucao: string;
  observacoesGestao: string;
}

export interface CadastroComplementar {
  situacao: 'Pendente' | 'Rascunho' | 'Concluído';
  rascunho?: Partial<DadosDoComplementar>; // só o que difere do que já está no contrato
  salvoEm?: string;
  salvoPor?: string;
  concluidoEm?: string;
  concluidoPor?: string;
}

// Condições comerciais como estavam antes da primeira conclusão do cadastro complementar
export interface ReferenciaComercial {
  valorTotal: number;
  principaisCondicoesPagamento: string;
  prazosEntregaComercial?: string;
  garantiasComercial?: string;
  registradaEm: string;
}

export interface Contract {
  id: string;
  numero: string; // gerado automaticamente quando formalizado ('' enquanto solicitação antes de Em elaboração)
  numeroSolicitacao?: string; // identificador próprio da solicitação originada do CRM (ex: SOL-2026-0001)
  dataAssuncao?: string; // quando o Jurídico assumiu a solicitação ("Assumir")
  // Cadastro do contrato salvo na janela pelo Jurídico. Enquanto não houver, o registro fica em
  // "cadastro pendente": em Pendentes só abre a janela, nunca a página do contrato.
  cadastroConcluido?: boolean;
  // D-123: contrato de fornecedor cadastrado e gerido por Suprimentos. Sem valor: gerido pelo Jurídico, como antes.
  gestao?: 'Suprimentos';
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
  departamentoResponsavel?: ObligationDepartment; // D-108: departamento responsável (fornecedor: no cadastro; cliente: no cadastro complementar, D-119)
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
  // D-119: pré-cadastro do contrato de cliente
  localExecucao?: string;
  prazoEstimadoExecucao?: string; // estimativa comercial; o prazo definitivo vem do cadastro complementar
  // D-119: dados definitivos do contrato de cliente, preenchidos no cadastro complementar. D-128: no contrato de
  // Suprimentos, a vigência, a renovação e o reajuste
  cadastroComplementar?: CadastroComplementar;
  dataAssinatura?: string;
  documentoAssinadoId?: string; // arquivo da aba Arquivos do contrato (sem cópia)
  marcosFaturamento?: string;
  condicoesFinanceiras?: string;
  responsavelRenovacao?: string;
  condicoesExecucao?: string;
  observacoesGestao?: string;
  referenciaComercial?: ReferenciaComercial;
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
  // D-112: término da vigência antes do primeiro termo aditivo que a prorrogou
  dataTerminoOriginal?: string;
  // D-111: data-limite já atendida pelo termo aditivo que prorrogou a vigência (não gera novo atraso)
  manifestacaoAtendida?: string;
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
  apostilamentos?: Apostilamento[]; // D-130: mais recente primeiro
  planejamentoEncerramento?: PlanejamentoDeEncerramento; // D-132
  processoEncerramento?: ContractClosureProcess;
  historico: HistoryLog[];
}

// ---------- D-120: Demandas Jurídicas ----------
// Solicitações recebidas pelo Jurídico fora do fluxo de contratos. O vínculo com o contrato é só o `contratoId`:
// os dados do contrato são lidos do registro original e a demanda nunca altera o contrato.

export type TipoDeDemanda =
  | 'Notificação'
  | 'Solicitação de esclarecimento'
  | 'Análise documental'
  | 'Parecer'
  | 'Defesa'
  | 'Análise e validação de contrato' // D-123: só nas demandas geradas por Suprimentos
  | 'Outros';

export type CanalDaDemanda = 'E-mail' | 'Telefone' | 'WhatsApp' | 'Presencial' | 'Outros';

export type PrioridadeDaDemanda = 'Baixa' | 'Média' | 'Alta' | 'Urgente';

// D-121: fluxo sequencial Pendente → Em análise → Em tratativa → Concluída. Cancelada encerra à parte, com motivo.
// D-124: Congelada encerra só a validação de minuta reprovada; não é Concluída e não é retomada.
// D-125: a validação pedida por Suprimentos não passa por Em tratativa: Pendente → Em análise → Concluída.
export type SituacaoDaDemanda = 'Pendente' | 'Em análise' | 'Em tratativa' | 'Concluída' | 'Congelada' | 'Cancelada';

// Movimentações da demanda, registradas pelas próprias ações
export type TipoDeMovimentacao = 'Cadastro' | 'Dados' | 'Situação' | 'Responsável' | 'Documento' | 'Validação';

// Registros do Jurídico anteriores à D-127, com tipo. Continuam no histórico, junto das tratativas; não são mais criados
export type TipoDeAcompanhamento =
  | 'Solicitação de informações'
  | 'Aguardando retorno'
  | 'Resposta recebida'
  | 'Resposta encaminhada'
  | 'Providência adotada'
  | 'Observação interna';

export interface EventoDaDemanda {
  id: string;
  data: string; // YYYY-MM-DD HH:mm
  usuario: string;
  tipo: TipoDeMovimentacao | 'Tratativa' | TipoDeAcompanhamento;
  acao: string; // na tratativa, o título
  detalhe?: string; // na tratativa, a descrição
  situacao?: SituacaoDaDemanda; // situação a que a demanda chegou neste evento
}

// Campos do cadastro. O solicitante é só referência: não precisa ter usuário no EstOS.
export interface DadosDaDemanda {
  assunto: string;
  tipo: string; // no cadastro do Jurídico, um TipoDeDemanda; na que vem de Solicitações, o tipo do formulário (D-138)
  descricao: string;
  recebidaEm: string; // YYYY-MM-DD HH:mm
  canal: CanalDaDemanda | '';
  prioridade: PrioridadeDaDemanda | '';
  prazo: string; // YYYY-MM-DD; vazio só na demanda que Suprimentos encaminhou sem prazo (D-124)
  empresa: GroupCompany | '';
  unidade: string; // vazio quando não se aplica; obrigatória no encaminhamento de Suprimentos (D-128)
  departamento: UserProfile['area'] | '';
  solicitanteNome: string;
  solicitanteCargo: string;
  solicitanteContato: string; // e-mail ou telefone
  responsavel: string;
  contratoId: string; // vazio quando não há contrato relacionado
}

export interface ConclusaoDaDemanda {
  solucao: string;
  respostaEncaminhada?: string;
  documentoFinalId?: string; // arquivo da própria demanda
  data: string;
  usuario: string;
}

// D-123 e D-124: validação de minuta de fornecedor pedida por Suprimentos. Cada encaminhamento é uma rodada e gera a própria
// demanda; o contrato é sempre o mesmo. A minuta e os complementares são os arquivos do contrato (só a referência); os
// documentos do Jurídico ficam na demanda. Quem encaminhou e quando são o cadastro da demanda.
export type ResultadoDaValidacao = 'Aprovada' | 'Reprovada';

export interface ValidacaoDeMinuta {
  rodada: number; // sequência no contrato, a partir de 1
  obrigacaoId: string;
  minutaId: string; // arquivo do contrato: a versão encaminhada
  complementaresIds: string[]; // arquivos do contrato
  observacoes?: string; // orientações de Suprimentos
  observacoesComplementares?: string; // D-128
  resultado?: ResultadoDaValidacao; // sem valor: aguardando a decisão do Jurídico
  decididaEm?: string; // YYYY-MM-DD HH:mm
  decididaPor?: string;
  justificativa?: string; // observação da aprovação ou motivo da reprovação com os ajustes necessários
  documentosIds?: string[]; // arquivos da demanda, produzidos pelo Jurídico
}

export interface DemandaJuridica extends DadosDaDemanda {
  id: string;
  codigo: string; // DJ-AAAA-0000
  situacao: SituacaoDaDemanda;
  criadaEm: string;
  criadaPor: string;
  atribuidaEm: string;
  arquivos: AttachmentFile[];
  conclusao?: ConclusaoDaDemanda;
  validacao?: ValidacaoDeMinuta; // D-123: demanda gerada pelo encaminhamento de Suprimentos
  solicitacaoId?: string; // D-138: solicitação que originou a demanda; o vínculo não muda
  historico: EventoDaDemanda[]; // mais recente primeiro; só cresce
}

// ---------- D-138: Solicitações ----------
// Porta de entrada comum dos pedidos entre departamentos. A solicitação guarda o pedido original e a conversa com o
// departamento; a situação, o responsável e o prazo são lidos do registro que ela gerou na tela de controle do destinatário.

export type TipoDeCampo =
  | 'Texto curto'
  | 'Texto longo'
  | 'Número'
  | 'Data'
  | 'Seleção única'
  | 'Seleção múltipla'
  | 'Lista suspensa'
  | 'Anexos'
  | 'Informação complementar';

export interface CampoDoTemplate {
  id: string;
  pergunta: string;
  orientacao: string;
  tipo: TipoDeCampo;
  obrigatorio: boolean;
  opcoes: string[]; // só nas seleções e na lista suspensa
}

export type ExigenciaDoCampo = 'Não pedir' | 'Opcional' | 'Obrigatório';

/** Campos comuns a qualquer formulário, que cada template pede ou não. */
export type CampoPadrao = 'prioridade' | 'prazo' | 'empresa' | 'unidade';

/** O que o solicitante preenche. A solicitação guarda uma cópia: mudar o template não muda o que já foi enviado. */
export interface FormularioDeSolicitacao {
  nome: string;
  descricao: string;
  departamento: ObligationDepartment; // destinatário
  tipo: string; // tipo de solicitação
  campos: CampoDoTemplate[]; // na ordem de apresentação
  padrao: Record<CampoPadrao, ExigenciaDoCampo>;
}

export interface TemplateDeSolicitacao extends FormularioDeSolicitacao {
  id: string;
  ativo: boolean;
  versao: number; // sobe a cada mudança no formulário
  atualizadoEm: string; // YYYY-MM-DD HH:mm
  atualizadoPor: string;
}

export interface EventoDaSolicitacao {
  id: string;
  data: string; // YYYY-MM-DD HH:mm
  usuario: string;
  tipo:
    | 'Cadastro'
    | 'Pedido de informações'
    | 'Resposta do departamento'
    | 'Resposta do solicitante'
    | 'Comentário do solicitante'
    | 'Cancelamento'; // D-139: só sem tela de controle; com ela, o cancelamento está no registro do departamento
  acao: string;
  detalhe?: string;
  anexoIds?: string[]; // arquivos da solicitação
}

export interface Solicitacao {
  id: string;
  codigo: string; // SOL-AAAA-0000
  solicitanteId: string; // só esta pessoa consulta a solicitação
  solicitanteNome: string;
  solicitanteCargo: string;
  solicitanteArea: UserProfile['area'];
  templateId: string;
  templateVersao: number;
  formulario: FormularioDeSolicitacao; // como estava no envio
  assunto: string;
  respostas: Record<string, string | string[]>; // por id do campo; nos anexos, os ids dos arquivos
  informacoes: string;
  prioridade: PrioridadeDaDemanda | '';
  prazo: string; // desejado; YYYY-MM-DD ou vazio
  empresa: GroupCompany | '';
  unidade: string;
  criadaEm: string;
  registroId?: string; // registro na tela de controle do departamento; vazio quando ele ainda não tem uma
  arquivos: AttachmentFile[]; // enviados com o pedido e na conversa
  historico: EventoDaSolicitacao[]; // mais recente primeiro; só cresce
}

export interface UserProfile {
  id: string;
  nome: string;
  cargo: string;
  area: ObligationDepartment | 'Gestão'; // D-132: um usuário fictício, ao menos, em cada departamento
  gestor?: boolean; // D-134: define e altera os responsáveis no próprio departamento. D-127: no Jurídico, o menu soma todos
  administrador?: boolean; // D-134: gerencia as atribuições de todos os departamentos
}
