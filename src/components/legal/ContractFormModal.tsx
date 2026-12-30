import React, { useEffect, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  CommercialItem,
  ConferenciaSignatarios,
  Contract,
  ContractPartyType,
  ContractStatus,
  AttachmentFile,
  EtapaDoCronograma,
  GroupCompany,
  ItemCategory,
  LegalRepresentative,
  ObligationDepartment,
  ParcelaDoContrato,
  Proposal,
  PropostaVinculada,
  TotalPorMoeda,
} from '../../types/estos';
import {
  calculateProposalItemsTotal,
  EMPRESAS_DO_GRUPO,
  formatarTotaisPorMoeda,
  formatCurrency,
  getContractDisplayCode,
  GROUP_COMPANIES,
  mesesDeVigencia,
  nowTimestamp,
  opcoesDeEmpresa,
  REFERENCE_TODAY,
  rotuloDaEmpresa,
  temMoedaEstrangeira,
  totaisDoContrato,
  totaisPorMoeda,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';
import { cadastroPendente, encerramentoManualBloqueado, estaEmPendentes, mudancaManualBloqueada, SITUACOES_DA_VALIDACAO } from '../../utils/situacoesDoContrato';
import { DEPARTAMENTOS_DO_ESTOS } from '../../utils/pendenciasDoContrato';
import {
  camposDeOrigem,
  contratoTemProposta,
  empresasDasPropostas,
  itensParaOContrato,
  propostaNaVersao,
  propostasDoContrato,
  propostasResolvidas,
  totaisDasPropostas,
} from '../../utils/propostasVinculadas';
import { sincronizarComPropostas } from '../../utils/cronogramaDoContrato';
import {
  condicoesPrincipaisDaProposta,

  resumoComercialDaProposta,
} from '../../utils/parcelasDePagamento';
import { situacoesOperacionais, textoDasSituacoes } from '../../utils/situacaoOperacional';
import {
  entregaDaProposta,
  errosDosGrupos,
  garantiaDaProposta,
  gruposDeParcelas as montarGruposDeParcelas,
  gruposDoComplementar,
  limparParcelasDoContrato,
  usaCadastroComplementar,
  vigenciaBloqueada,
} from '../../utils/cadastroComplementar';
import { CATEGORIAS_DO_CADASTRO, contratoDeSuprimentos, versaoNoCadastro } from '../../utils/validacaoDeMinuta';
import { DocumentosDoPreCadastro } from './DocumentosDoPreCadastro';
import { ParcelasPorOrigem } from './ParcelasPorOrigem';
import { PropostasVinculadas } from './PropostasVinculadas';
import {
  assinaturaBloqueadaPorSignatarios,
  ETAPAS_QUE_RECEBEM_ATUALIZACAO,
  receberSignatarios,
  representantesDaConferencia,
} from '../../utils/signatarios';
import { ConferenciaDeSignatarios } from './ConferenciaDeSignatarios';

// Situações escolhidas diretamente no formulário
const SITUACOES_DO_FORMULARIO: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Em elaboração',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Vigente',
  'Em encerramento',
  'Encerrado',
];

const CAMPO = 'mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card disabled:opacity-70';

// D-119: no contrato de cliente este formulário é o pré-cadastro (primeira etapa). Vigência, renovação, reajuste e gestor
// são informações preliminares, opcionais; os dados definitivos entram em CadastroComplementarModal, no mesmo registro.
// O contrato de fornecedor continua com o cadastro único.
interface ContractFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultPartyType: ContractPartyType;
  editingContract?: Contract | null;
  presetProposalId?: string | null;
  presetContinuityOriginId?: string | null;
}

export const ContractFormModal: React.FC<ContractFormModalProps> = ({
  open,
  onClose,
  defaultPartyType,
  editingContract,
  presetProposalId,
  presetContinuityOriginId,
}) => {
  const {
    clients,
    suppliers,
    opportunities,
    proposals,
    contracts,
    adjustments,
    equipments,
    users,
    currentUser,
    podeOperarContratos,
    podeOperarSuprimentos,
    avisarAcessoRestrito,
    saveContract,
    openContract,
  } = useEstOS();
  // D-123: cadastro feito por Suprimentos, em Contratos de Fornecedores
  const deSuprimentos = editingContract ? contratoDeSuprimentos(editingContract) : podeOperarSuprimentos;
  // D-116: em negociação, o contrato segue na etapa Vigente; o nome mostrado é o das outras telas
  const rotuloDeVigente =
    editingContract?.situacao === 'Vigente'
      ? textoDasSituacoes(situacoesOperacionais(editingContract, adjustments))
      : 'Vigente';

  const [tipoParte, setTipoParte] = useState<ContractPartyType>(defaultPartyType);
  const [tipoContrato, setTipoContrato] = useState('Fornecimento de Equipamento e Serviços');
  // Propostas comerciais vinculadas (D-88): nenhuma, uma ou várias; só a referência e a versão
  const [vinculos, setVinculos] = useState<PropostaVinculada[]>([]);
  const [buscaProposta, setBuscaProposta] = useState('');
  const [oportunidadeOrigemId, setOportunidadeOrigemId] = useState('');
  const [responsavelComercialOrigem, setResponsavelComercialOrigem] = useState('');
  const [prazosEntregaComercial, setPrazosEntregaComercial] = useState('');
  const [garantiasComercial, setGarantiasComercial] = useState('');
  const [localExecucao, setLocalExecucao] = useState('');
  const [prazoEstimadoExecucao, setPrazoEstimadoExecucao] = useState('');
  const [novosArquivos, setNovosArquivos] = useState<AttachmentFile[]>([]);
  const [clienteId, setClienteId] = useState('');
  const [fornecedorId, setFornecedorId] = useState('');
  const [empresaGrupo, setEmpresaGrupo] = useState<GroupCompany | ''>(EMPRESAS_DO_GRUPO[0]);
  const [responsavelJuridico, setResponsavelJuridico] = useState('Renata Moura');
  const [gestorOperacional, setGestorOperacional] = useState('Eng. Marcos Vieira');
  // D-108: departamento responsável pelo contrato de fornecedor (obrigatório)
  const [departamentoResponsavel, setDepartamentoResponsavel] = useState<ObligationDepartment | ''>('');
  const [situacao, setSituacao] = useState<ContractStatus>('Em elaboração');

  // Partes e representantes
  const [contratanteNome, setContratanteNome] = useState('');
  const [contratanteCnpj, setContratanteCnpj] = useState('');
  const [contratadaNome, setContratadaNome] = useState('');
  const [contratadaCnpj, setContratadaCnpj] = useState('');
  const [repContratanteNome, setRepContratanteNome] = useState('');
  const [repContratanteCargo, setRepContratanteCargo] = useState('Diretor de Operações');
  const [repContratadaNome, setRepContratadaNome] = useState('Renata Moura');
  const [repContratadaCargo, setRepContratadaCargo] = useState('Procuradora Jurídica');

  // Objeto & Comercial
  const [titulo, setTitulo] = useState('');
  const [descricaoFormal, setDescricaoFormal] = useState('');
  const [escopoContratado, setEscopoContratado] = useState('');
  const [valorTotal, setValorTotal] = useState(0);
  const [principaisCondicoesPagamento, setPrincipaisCondicoesPagamento] = useState('');
  const [informacoesComerciaisResumo, setInformacoesComerciaisResumo] = useState('');
  const [itens, setItens] = useState<CommercialItem[]>([]);
  // Totais por moeda da proposta de origem: o Valor total acima guarda só a parte em reais (sem conversão)
  const [totaisOrigem, setTotaisOrigem] = useState<TotalPorMoeda[] | undefined>(undefined);
  // Signatários do cliente recebidos do CRM, em conferência pelo Jurídico (gravada ao salvar)
  const [conferencia, setConferencia] = useState<ConferenciaSignatarios | undefined>(undefined);
  // D-91: parcelas formalizadas e cronograma de execução (os que vêm da proposta guardam o negociado)
  const [parcelasPagamento, setParcelasPagamento] = useState<ParcelaDoContrato[]>([]);
  const [cronograma, setCronograma] = useState<EtapaDoCronograma[]>([]);

  // Vigência & Renovação & Reajuste
  const [dataInicio, setDataInicio] = useState(REFERENCE_TODAY);
  const [dataTermino, setDataTermino] = useState('2027-12-08');
  // Calculado a partir das datas de início e término; vazio se uma delas faltar ou for inválida
  const [prazoMeses, setPrazoMeses] = useState<number | null>(12);
  const [dataEficacia, setDataEficacia] = useState(REFERENCE_TODAY);
  const [renovacaoPermitida, setRenovacaoPermitida] = useState(true);
  const [modalidadeRenovacao, setModalidadeRenovacao] = useState<Contract['modalidadeRenovacao']>(
    'Mediante aditivo expresso'
  );
  const [prazoAntecedenciaDias, setPrazoAntecedenciaDias] = useState<number | null>(60);
  const [indiceReajuste, setIndiceReajuste] = useState('IPCA');
  const [periodicidadeReajuste, setPeriodicidadeReajuste] =
    useState<Contract['periodicidadeReajuste']>('Anual');
  const [dataBaseReajuste, setDataBaseReajuste] = useState('2027-12-09');

  // Rescisão & Penalidades: não são mais informadas no cadastro (constam da minuta contratual).
  // Os valores já gravados em contratos existentes são mantidos ao editar; contratos novos ficam em branco.
  const [condicoesRescisao, setCondicoesRescisao] = useState('');
  const [motivosRescisao, setMotivosRescisao] = useState('');
  const [procedimentosRescisao, setProcedimentosRescisao] = useState('');
  const [multasPenalidades, setMultasPenalidades] = useState('');
  const [condicoesAplicacaoPenalidades, setCondicoesAplicacaoPenalidades] = useState('');

  const [error, setError] = useState('');

  const alterarVigencia = (inicio: string, termino: string) => {
    setDataInicio(inicio);
    setDataTermino(termino);
    setPrazoMeses(mesesDeVigencia(inicio, termino));
  };

  // Contrato de cliente: "A definir" enquanto a renovação não foi negociada
  const alterarRenovacao = (valor: string) => {
    setRenovacaoPermitida(valor === 'sim');
    if (tipoParte !== 'Cliente') return;
    if (valor === 'sim') setModalidadeRenovacao((m) => (m === 'Não renovável' ? 'Não definido' : m));
    else {
      setModalidadeRenovacao(valor === 'nao' ? 'Não renovável' : 'Não definido');
      setPrazoAntecedenciaDias(null);
    }
  };

  // Propostas vinculadas, já na versão do vínculo
  const propostasSelecionadas = vinculos
    .map((v) => {
      const p = proposals.find((x) => x.id === v.propostaId);
      return p ? propostaNaVersao(p, v.versao) : undefined;
    })
    .filter((p): p is Proposal => Boolean(p));

  // Disponíveis para vincular: aprovadas, sem contrato (RN07) e do mesmo cliente das já vinculadas
  const clienteDaSelecao = propostasSelecionadas[0]?.clienteId || clienteId || undefined;
  const termoBusca = buscaProposta.trim().toLowerCase();
  const propostasDisponiveis = proposals.filter((p) => {
    if (p.situacao !== 'Aprovada') return false;
    if (vinculos.some((v) => v.propostaId === p.id)) return false;
    if (contracts.some((c) => c.id !== editingContract?.id && contratoTemProposta(c, p.id))) return false;
    if (clienteDaSelecao && p.clienteId !== clienteDaSelecao) return false;
    if (!termoBusca) return true;
    const cli = clients.find((c) => c.id === p.clienteId);
    return [p.numero, p.titulo, cli?.nomeFantasia, cli?.razaoSocial].some((t) =>
      (t || '').toLowerCase().includes(termoBusca)
    );
  });

  // Recalcula o que vem das propostas: itens (cada um com sua proposta), totais por moeda e origem.
  // Contrato novo: com uma proposta, o formulário é preenchido por ela, como antes; com duas ou mais,
  // os campos únicos ficam em branco para o Jurídico. Na edição, os campos já preenchidos não mudam.
  // base: cronograma e parcelas de partida (padrão: os do formulário; contrato novo: vazio)
  const aplicarVinculos = (
    novos: PropostaVinculada[],
    base: Pick<Contract, 'cronograma' | 'parcelasPagamento'> = { cronograma, parcelasPagamento }
  ) => {
    setVinculos(novos);
    const props = novos
      .map((v) => {
        const p = proposals.find((x) => x.id === v.propostaId);
        return p ? propostaNaVersao(p, v.versao) : undefined;
      })
      .filter((p): p is Proposal => Boolean(p));
    const primeira = props[0];
    setItens(props.flatMap(itensParaOContrato));
    // D-91: etapas e parcelas das propostas vinculadas (as incluídas pelo Jurídico ficam)
    const sinc = sincronizarComPropostas(base, props, currentUser.nome, nowTimestamp());
    setCronograma(sinc.cronograma);
    setParcelasPagamento(sinc.parcelasPagamento);
    if (props.length > 0) {
      const totais = totaisDasPropostas(props);
      setValorTotal(totais.find((t) => t.moeda === 'BRL')?.total ?? 0);
      setTotaisOrigem(totais);
    } else {
      setValorTotal(0);
      setTotaisOrigem(undefined);
    }
    setOportunidadeOrigemId(primeira?.oportunidadeId || '');
    // D-119: visíveis e editáveis no pré-cadastro. Na edição, o que já está preenchido não muda.
    const unica = props.length === 1 ? primeira : undefined;
    const manter = (novo: string) => (atual: string) => (editingContract && atual ? atual : novo);
    setResponsavelComercialOrigem(manter(primeira?.responsavelComercial || ''));
    setPrazosEntregaComercial(manter(entregaDaProposta(unica)));
    setGarantiasComercial(manter(garantiaDaProposta(unica)));
    if (primeira) {
      setClienteId(primeira.clienteId);
      setEmpresaGrupo(primeira.empresaFornecedora);
    }
    if (editingContract) return;

    const cli = primeira ? clients.find((c) => c.id === primeira.clienteId) : undefined;
    setContratanteNome(cli?.razaoSocial || '');
    setContratanteCnpj(cli?.cnpj || '');
    if (!primeira) {
      setClienteId('');
      setEmpresaGrupo('');
    }
    if (props.length === 1) {
      preencherComAProposta(primeira);
      return;
    }
    // Nenhuma ou várias propostas: campos únicos para o Jurídico preencher
    const empresas = empresasDasPropostas(props);
    const contratada = empresas.length === 1 ? GROUP_COMPANIES[empresas[0]] : undefined;
    setContratadaNome(contratada?.razaoSocial || '');
    setContratadaCnpj(contratada?.cnpj || '');
    setRepContratanteNome('');
    setRepContratanteCargo('');
    setTitulo('');
    setDescricaoFormal('');
    setEscopoContratado('');
    setPrincipaisCondicoesPagamento('');
    setInformacoesComerciaisResumo('');
    setConferencia(undefined);
  };

  const vincularProposta = (prop: Proposal) =>
    aplicarVinculos([
      ...vinculos,
      { propostaId: prop.id, versao: prop.versao, vinculadaEm: nowTimestamp(), vinculadaPor: currentUser.nome },
    ]);

  const removerVinculo = (propostaId: string) => aplicarVinculos(vinculos.filter((v) => v.propostaId !== propostaId));

  // Campos únicos do formulário preenchidos por uma proposta (contrato com uma proposta só)
  const preencherComAProposta = (prop: Proposal) => {
    const cli = clients.find((c) => c.id === prop.clienteId);
    const group = GROUP_COMPANIES[prop.empresaFornecedora];
    const primaryContact = cli?.contatos.find((c) => c.principal) || cli?.contatos[0];

    setContratadaNome(group.razaoSocial);
    setContratadaCnpj(group.cnpj);
    setRepContratanteNome(primaryContact?.nome || '');
    setRepContratanteCargo(primaryContact?.cargo || 'Representante Legal');
    setTitulo(prop.titulo);
    setDescricaoFormal(prop.descricaoSolucao);
    setEscopoContratado(
      `${prop.itens.length} item(ns) conforme proposta aprovada ${prop.numero} (${prop.versao}).`
    );
    setConferencia(
      prop.signatarios && prop.signatarios.length > 0
        ? receberSignatarios(
            prop.signatarios,
            `${prop.numero} ${prop.versao}`,
            currentUser.nome,
            nowTimestamp(),
            'Signatários recebidos do CRM'
          )
        : undefined
    );
    // D-91: com condições estruturadas, o resumo vem delas; sem estrutura, os textos anteriores (como antes).
    // D-93: a modalidade de faturamento também conta como estrutura (parcelas e/ou cobrança recorrente).
    const pagamentoEstruturado = (prop.parcelasPagamento || []).length > 0 || Boolean(prop.modalidadeFaturamento);
    const estruturada =
      pagamentoEstruturado || prop.itens.some((it) => (it.etapas || []).length > 0 || it.garantia);
    setPrincipaisCondicoesPagamento(
      pagamentoEstruturado
        ? condicoesPrincipaisDaProposta(prop)
        : `${prop.condicoesPagamento} (${prop.parcelas})`
    );
    setInformacoesComerciaisResumo(
      estruturada
        ? resumoComercialDaProposta(prop)
        : `Entrega: ${prop.prazosEntrega} · Garantias: ${prop.garantias}${
            prop.condicoesEspecificas ? ` · ${prop.condicoesEspecificas}` : ''
          }`
    );
  };

  useEffect(() => {
    if (!open) return;
    setError('');
    setConferencia(undefined);
    setBuscaProposta('');
    setNovosArquivos([]);
    setLocalExecucao(editingContract?.localExecucao || '');
    setPrazoEstimadoExecucao(editingContract?.prazoEstimadoExecucao || '');
    setCronograma([]);
    setParcelasPagamento([]);
    if (editingContract) {
      // D-91: cronograma e parcelas gravados, completados com o que vier das propostas vinculadas
      const propsDoContrato = editingContract.tipoParte === 'Cliente' ? propostasResolvidas(editingContract, proposals) : [];
      const sinc =
        propsDoContrato.length > 0
          ? sincronizarComPropostas(editingContract, propsDoContrato, currentUser.nome, nowTimestamp())
          : { cronograma: editingContract.cronograma || [], parcelasPagamento: editingContract.parcelasPagamento || [] };
      setCronograma(sinc.cronograma);
      setParcelasPagamento(sinc.parcelasPagamento);
      setTipoParte(editingContract.tipoParte);
      setTipoContrato(editingContract.tipoContrato);
      setVinculos(propostasDoContrato(editingContract));
      setOportunidadeOrigemId(editingContract.oportunidadeOrigemId || '');
      setResponsavelComercialOrigem(editingContract.responsavelComercialOrigem || '');
      // D-119: solicitação ainda sem cadastro recupera da proposta o que não veio preenchido
      const daProposta = cadastroPendente(editingContract) && propsDoContrato.length === 1 ? propsDoContrato[0] : undefined;
      setPrazosEntregaComercial(editingContract.prazosEntregaComercial || entregaDaProposta(daProposta));
      setGarantiasComercial(editingContract.garantiasComercial || garantiaDaProposta(daProposta));
      setClienteId(editingContract.clienteId || '');
      setFornecedorId(editingContract.fornecedorId || '');
      setEmpresaGrupo(editingContract.empresaGrupo);
      setResponsavelJuridico(editingContract.responsavelJuridico);
      setGestorOperacional(editingContract.gestorOperacional);
      setDepartamentoResponsavel(editingContract.departamentoResponsavel || '');
      setSituacao(editingContract.situacao);
      setContratanteNome(editingContract.contratanteNome);
      setContratanteCnpj(editingContract.contratanteCnpj);
      setContratadaNome(editingContract.contratadaNome);
      setContratadaCnpj(editingContract.contratadaCnpj);
      setRepContratanteNome(editingContract.representantesContratante[0]?.nome || '');
      setRepContratanteCargo(editingContract.representantesContratante[0]?.cargo || '');
      setRepContratadaNome(editingContract.representantesContratada[0]?.nome || '');
      setRepContratadaCargo(editingContract.representantesContratada[0]?.cargo || '');
      setTitulo(editingContract.titulo);
      setDescricaoFormal(editingContract.descricaoFormal);
      setEscopoContratado(editingContract.escopoContratado);
      setValorTotal(editingContract.valorTotal);
      setTotaisOrigem(editingContract.totaisPorMoeda);
      setConferencia(editingContract.conferenciaSignatarios);
      setPrincipaisCondicoesPagamento(editingContract.principaisCondicoesPagamento);
      setInformacoesComerciaisResumo(editingContract.informacoesComerciaisResumo);
      setItens(editingContract.itens);
      setDataInicio(editingContract.dataInicio);
      setDataTermino(editingContract.dataTermino);
      // D-119 e D-128: com o cadastro complementar, o prazo é o definido nele (pode ter ajuste)
      setPrazoMeses(
        (usaCadastroComplementar(editingContract) && !estaEmPendentes(editingContract)
          ? null
          : mesesDeVigencia(editingContract.dataInicio, editingContract.dataTermino)) ?? editingContract.prazoMeses
      );
      setDataEficacia(editingContract.dataEficacia);
      setRenovacaoPermitida(editingContract.renovacaoPermitida);
      setModalidadeRenovacao(editingContract.modalidadeRenovacao);
      setPrazoAntecedenciaDias(editingContract.prazoAntecedenciaDias);
      setIndiceReajuste(editingContract.indiceReajuste);
      setPeriodicidadeReajuste(editingContract.periodicidadeReajuste);
      setDataBaseReajuste(editingContract.dataBaseReajuste);
      setCondicoesRescisao(editingContract.condicoesRescisao);
      setMotivosRescisao(editingContract.motivosRescisao);
      setProcedimentosRescisao(editingContract.procedimentosRescisao);
      setMultasPenalidades(editingContract.multasPenalidades);
      setCondicoesAplicacaoPenalidades(editingContract.condicoesAplicacaoPenalidades);
      return;
    }

    // Creating new contract
    setCondicoesRescisao('');
    setMotivosRescisao('');
    setProcedimentosRescisao('');
    setMultasPenalidades('');
    setCondicoesAplicacaoPenalidades('');
    const originContract = presetContinuityOriginId
      ? contracts.find((c) => c.id === presetContinuityOriginId)
      : null;

    const pType = originContract ? originContract.tipoParte : defaultPartyType;
    setTipoParte(pType);
    // D-118: todo cadastro manual começa em "Solicitação pendente" (o campo fica bloqueado)
    // D-124: o de Suprimentos não é uma solicitação ao Jurídico; começa em "Pendente de análise"
    setSituacao(deSuprimentos ? 'Pendente de análise' : 'Solicitação pendente');
    setResponsavelJuridico(deSuprimentos ? '' : 'Renata Moura');
    // Novo contrato decorrente da continuidade mantém o departamento do contrato de origem
    setDepartamentoResponsavel(originContract?.departamentoResponsavel || (deSuprimentos ? 'Suprimentos' : ''));
    const presetProposal = presetProposalId ? proposals.find((p) => p.id === presetProposalId) : undefined;
    if (pType === 'Cliente' || presetProposal || deSuprimentos) {
      // D-119 e D-128: antes do cadastro complementar, nada disso é presumido
      alterarVigencia('', '');
      setDataEficacia('');
      setDataBaseReajuste('');
      setRenovacaoPermitida(false);
      setModalidadeRenovacao('Não definido');
      setIndiceReajuste('');
      setPeriodicidadeReajuste('Não definido');
      setPrazoAntecedenciaDias(null);
      setGestorOperacional(originContract?.gestorOperacional || (deSuprimentos ? 'Eng. Marcos Vieira' : ''));
    } else {
      alterarVigencia(REFERENCE_TODAY, '2027-12-08');
      setDataEficacia(REFERENCE_TODAY);
      setDataBaseReajuste('2027-12-09');
      setRenovacaoPermitida(true);
      setModalidadeRenovacao('Mediante aditivo expresso');
      setIndiceReajuste('IPCA');
      setPeriodicidadeReajuste('Anual');
      setPrazoAntecedenciaDias(60);
      setGestorOperacional('Eng. Marcos Vieira');
    }

    if (presetProposal) {
      setTipoParte('Cliente');
      setTipoContrato('Fornecimento de Equipamento e Serviços');
      aplicarVinculos(
        [
          {
            propostaId: presetProposal.id,
            versao: presetProposal.versao,
            vinculadaEm: nowTimestamp(),
            vinculadaPor: currentUser.nome,
          },
        ],
        {}
      );
    } else if (originContract) {
      setTipoContrato(originContract.tipoContrato);
      setVinculos(propostasDoContrato(originContract));
      setOportunidadeOrigemId(originContract.oportunidadeOrigemId || '');
      setResponsavelComercialOrigem(originContract.responsavelComercialOrigem || '');
      setPrazosEntregaComercial(originContract.prazosEntregaComercial || '');
      setGarantiasComercial(originContract.garantiasComercial || '');
      setLocalExecucao(originContract.localExecucao || '');
      setClienteId(originContract.clienteId || '');
      setFornecedorId(originContract.fornecedorId || '');
      setEmpresaGrupo(originContract.empresaGrupo);
      setContratanteNome(originContract.contratanteNome);
      setContratanteCnpj(originContract.contratanteCnpj);
      setContratadaNome(originContract.contratadaNome);
      setContratadaCnpj(originContract.contratadaCnpj);
      setRepContratanteNome(originContract.representantesContratante[0]?.nome || '');
      setRepContratanteCargo(originContract.representantesContratante[0]?.cargo || '');
      setRepContratadaNome(originContract.representantesContratada[0]?.nome || '');
      setRepContratadaCargo(originContract.representantesContratada[0]?.cargo || '');
      setTitulo(`Novo ciclo — ${originContract.titulo}`);
      setDescricaoFormal(originContract.descricaoFormal);
      setEscopoContratado(originContract.escopoContratado);
      setValorTotal(originContract.valorTotal);
      setTotaisOrigem(originContract.totaisPorMoeda);
      setPrincipaisCondicoesPagamento(originContract.principaisCondicoesPagamento);
      setInformacoesComerciaisResumo(`Novo contrato originado do contrato anterior ${originContract.numero}.`);
      setItens(originContract.itens);
      // D-91: novo ciclo começa com o cronograma e as parcelas negociados nas propostas, sem a execução anterior
      const sincOrigem = sincronizarComPropostas({}, propostasResolvidas(originContract, proposals), currentUser.nome, nowTimestamp());
      setCronograma(sincOrigem.cronograma);
      setParcelasPagamento(sincOrigem.parcelasPagamento);
    } else if (pType === 'Cliente') {
      // Cadastro manual de cliente: a vinculação de propostas é opcional e começa vazia (D-88)
      setTipoContrato('Fornecimento de Equipamento e Serviços');
      aplicarVinculos([], {});
    } else {
      // Manual supplier contract
      setTipoContrato('Prestação de Serviços Contínuos');
      setVinculos([]);
      const sup = suppliers[0];
      const group = GROUP_COMPANIES['EBCO'];
      setFornecedorId(sup?.id || '');
      setEmpresaGrupo('EBCO');
      setContratanteNome(group.razaoSocial);
      setContratanteCnpj(group.cnpj);
      setContratadaNome(sup?.razaoSocial || '');
      setContratadaCnpj(sup?.cnpj || '');
      const primary = sup?.contatos.find((c) => c.principal) || sup?.contatos[0];
      setRepContratanteNome('André Almeida');
      setRepContratanteCargo('Diretor Administrativo');
      setRepContratadaNome(primary?.nome || '');
      setRepContratadaCargo(primary?.cargo || 'Representante Legal');
      setTitulo('');
      setDescricaoFormal('');
      setEscopoContratado('');
      setValorTotal(0);
      setTotaisOrigem(undefined);
      setConferencia(undefined);
      setPrincipaisCondicoesPagamento('Faturamento mensal em 30 dias após aprovação técnica');
      setInformacoesComerciaisResumo('');
      setItens([
        {
          id: `ci-${Date.now()}`,
          categoria: 'Serviço',
          descricao: '',
          quantidade: 12,
          unidade: 'MÊS',
          valorUnitario: 0,
          descontoPercentual: 0,
        },
      ]);
    }
  }, [open, editingContract, defaultPartyType, presetProposalId, presetContinuityOriginId]);

  // Permissão: o perfil Comercial não abre o cadastro do contrato, qualquer que seja o caminho
  useEffect(() => {
    if (open && !podeOperarContratos) {
      avisarAcessoRestrito();
      onClose();
    }
  }, [open, podeOperarContratos]);

  const handleSupplierChange = (supId: string) => {
    setFornecedorId(supId);
    const sup = suppliers.find((s) => s.id === supId);
    if (!sup) return;
    setContratadaNome(sup.razaoSocial);
    setContratadaCnpj(sup.cnpj);
    const primary = sup.contatos.find((c) => c.principal) || sup.contatos[0];
    setRepContratadaNome(primary?.nome || '');
    setRepContratadaCargo(primary?.cargo || 'Representante Legal');
  };

  const handleGroupCompanyChangeForSupplier = (comp: GroupCompany) => {
    setEmpresaGrupo(comp);
    if (tipoParte === 'Fornecedor') {
      setContratanteNome(GROUP_COMPANIES[comp].razaoSocial);
      setContratanteCnpj(GROUP_COMPANIES[comp].cnpj);
    }
  };

  const handleSupplierItemUpdate = (idx: number, patch: Partial<CommercialItem>) => {
    setItens((prev) => {
      const next = prev.map((it, i) => (i === idx ? { ...it, ...patch } : it));
      const total = calculateProposalItemsTotal(next, 0);
      // No contrato de cliente, itens sem valor unitário não apagam o valor total negociado
      if (tipoParte === 'Fornecedor' || total > 0) setValorTotal(total);
      return next;
    });
  };

  // D-119: contrato de cliente sem proposta vinculada, o cliente e a empresa contratada são escolhidos aqui
  const escolherCliente = (id: string) => {
    setClienteId(id);
    if (opportunities.find((o) => o.id === oportunidadeOrigemId)?.clienteId !== id) setOportunidadeOrigemId('');
    const cli = clients.find((c) => c.id === id);
    if (!cli) return;
    const contato = cli.contatos.find((c) => c.principal) || cli.contatos[0];
    setContratanteNome(cli.razaoSocial);
    setContratanteCnpj(cli.cnpj);
    setRepContratanteNome(contato?.nome || '');
    setRepContratanteCargo(contato?.cargo || '');
  };

  const escolherEmpresaContratada = (empresa: GroupCompany) => {
    setEmpresaGrupo(empresa);
    setContratadaNome(GROUP_COMPANIES[empresa].razaoSocial);
    setContratadaCnpj(GROUP_COMPANIES[empresa].cnpj);
  };

  // D-91: parcelas por origem — uma tabela por proposta vinculada; sem proposta (ou no contrato de
  // fornecedor), uma do contrato. Parcelas incluídas pelo Jurídico num contrato com propostas ficam à parte.
  const itensValidosDoFormulario = itens.filter((i) => i.descricao.trim() !== '');
  const totaisDoCadastro: TotalPorMoeda[] =
    tipoParte === 'Fornecedor'
      ? [{ moeda: 'BRL', total: calculateProposalItemsTotal(itensValidosDoFormulario, 0) }]
      : totaisDoContrato({ valorTotal, totaisPorMoeda: totaisOrigem });
  const propostasDasParcelas = tipoParte === 'Cliente' ? propostasSelecionadas : [];
  // Com dados definitivos já registrados, as parcelas são conferidas pelo valor definitivo do contrato (D-119)
  const gruposDeParcelas =
    tipoParte === 'Cliente' && editingContract?.referenciaComercial
      ? gruposDoComplementar({ totaisPorMoeda: totaisOrigem }, { valorTotal, parcelasPagamento }, propostasDasParcelas)
      : montarGruposDeParcelas(propostasDasParcelas, parcelasPagamento, totaisDoCadastro);

  // D-119: sem proposta vinculada, os itens do contrato de cliente são informados no pré-cadastro
  const editaItensDoCliente =
    tipoParte === 'Cliente' && vinculos.length === 0 && (!editingContract || estaEmPendentes(editingContract));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // D-88: a vinculação de propostas é opcional no contrato de cliente
    if (tipoParte === 'Fornecedor' && !fornecedorId) {
      setError('Selecione o fornecedor para este contrato.');
      return;
    }
    if (tipoParte === 'Fornecedor' && !departamentoResponsavel) {
      setError('Selecione o departamento responsável pelo contrato.');
      return;
    }
    if (!empresaGrupo) {
      setError('Selecione a empresa contratada.');
      return;
    }
    if (!titulo.trim()) {
      setError('Informe o objeto/título do contrato.');
      return;
    }
    if (editingContract && vigenciaBloqueada(editingContract, situacao)) {
      setError('O contrato só passa a Vigente depois do cadastro complementar concluído.');
      return;
    }

    // Com signatários recebidos do CRM, os representantes do contratante são os confirmados na conferência
    if (
      assinaturaBloqueadaPorSignatarios(
        { situacao: editingContract?.situacao || 'Em elaboração', conferenciaSignatarios: conferencia },
        situacao
      )
    ) {
      setError('Confirme os signatários do contratante (recebidos do CRM) antes da etapa de assinatura.');
      return;
    }
    // O formulário edita o primeiro representante; os demais já registrados são mantidos (D-119)
    const representantes = (atuais: LegalRepresentative[] = [], nome: string, cargo: string): LegalRepresentative[] => {
      const [primeiro, ...demais] = atuais;
      if (!nome.trim()) return demais;
      const mesmo = primeiro && primeiro.nome === nome.trim() && primeiro.cargo === cargo.trim();
      return [
        mesmo ? primeiro : { nome: nome.trim(), cargo: cargo.trim(), cpfMascarado: '***.000.000-**', tipo: 'Signatário' },
        ...demais,
      ];
    };
    const rep1: LegalRepresentative[] = conferencia
      ? conferencia.situacao === 'Confirmado'
        ? representantesDaConferencia(conferencia)
        : []
      : representantes(editingContract?.representantesContratante, repContratanteNome, repContratanteCargo);
    const rep2 = representantes(editingContract?.representantesContratada, repContratadaNome, repContratadaCargo);

    const validItens = itens.filter((i) => i.descricao.trim() !== '');
    if ((tipoParte === 'Fornecedor' || editaItensDoCliente) && validItens.some((i) => !(i.quantidade >= 1))) {
      setError('Informe a quantidade (mínimo 1) de todos os itens do contrato.');
      return;
    }
    // D-91: vigência e parcelas (D-99: o cronograma de execução saiu do formulário e não é mais validado aqui)
    const erros: string[] = [];
    if (dataInicio && dataTermino && dataTermino < dataInicio)
      erros.push('A data de término da vigência não pode ser anterior à data de início.');
    erros.push(...errosDosGrupos(gruposDeParcelas, parcelasPagamento));
    if (erros.length > 0) {
      setError(Array.from(new Set(erros)).join('\n'));
      return;
    }

    const computedValue =
      tipoParte === 'Fornecedor' && validItens.length > 0
        ? calculateProposalItemsTotal(validItens, 0)
        : valorTotal;

    const saved = saveContract({
      id: editingContract?.id,
      numero: editingContract?.numero,
      numeroSolicitacao: editingContract?.numeroSolicitacao,
      tipoParte,
      tipoContrato: tipoContrato.trim(),
      ...(tipoParte === 'Cliente'
        ? camposDeOrigem(vinculos)
        : { propostasVinculadas: undefined, propostaOrigemId: undefined, propostaVersaoAprovada: undefined }),
      oportunidadeOrigemId:
        tipoParte === 'Cliente' ? oportunidadeOrigemId || undefined : undefined,
      responsavelComercialOrigem:
        tipoParte === 'Cliente' ? responsavelComercialOrigem || undefined : undefined,
      ...(tipoParte === 'Cliente'
        ? {
            localExecucao: localExecucao.trim() || undefined,
            prazoEstimadoExecucao: prazoEstimadoExecucao.trim() || undefined,
          }
        : {}),
      prazosEntregaComercial:
        tipoParte === 'Cliente' ? prazosEntregaComercial || undefined : undefined,
      garantiasComercial:
        tipoParte === 'Cliente' ? garantiasComercial || undefined : undefined,
      clienteId: tipoParte === 'Cliente' ? clienteId || undefined : undefined,
      fornecedorId: tipoParte === 'Fornecedor' ? fornecedorId || undefined : undefined,
      empresaGrupo,
      contratoOrigemContinuacaoId:
        editingContract?.contratoOrigemContinuacaoId || presetContinuityOriginId || undefined,
      responsavelJuridico,
      gestorOperacional,
      departamentoResponsavel: departamentoResponsavel || undefined,
      situacao,
      contratanteNome,
      contratanteCnpj,
      contratadaNome,
      contratadaCnpj,
      representantesContratante: rep1,
      representantesContratada: rep2,
      conferenciaSignatarios: conferencia,
      titulo: titulo.trim(),
      descricaoFormal: descricaoFormal.trim() || titulo.trim(),
      escopoContratado: escopoContratado.trim() || titulo.trim(),
      valorTotal: computedValue,
      totaisPorMoeda: totaisOrigem,
      valorMensalEstimado: Number(prazoMeses) > 0 ? computedValue / Number(prazoMeses) : undefined,
      principaisCondicoesPagamento,
      informacoesComerciaisResumo,
      itens: validItens,
      // D-91: só os campos da forma escolhida; parcelas da proposta mantêm a negociada em "original"
      parcelasPagamento: limparParcelasDoContrato(parcelasPagamento, gruposDeParcelas),
      cronograma: cronograma.map((c) => ({ ...c, etapa: c.etapa.trim(), itemDescricao: c.itemDescricao.trim() })),
      dataInicio,
      dataTermino,
      prazoMeses: Number(prazoMeses) || 0,
      dataEficacia,
      renovacaoPermitida,
      modalidadeRenovacao,
      prazoAntecedenciaDias: Number(prazoAntecedenciaDias) || 0,
      decisaoContinuidade: editingContract?.decisaoContinuidade || 'Pendente de análise',
      decisaoContinuidadeNota: editingContract?.decisaoContinuidadeNota,
      dataLimiteManifestacao: editingContract?.dataLimiteManifestacao,
      indiceReajuste,
      periodicidadeReajuste,
      dataBaseReajuste,
      condicoesRescisao,
      motivosRescisao,
      procedimentosRescisao,
      multasPenalidades,
      condicoesAplicacaoPenalidades,
      pendenciasComercial: editingContract?.pendenciasComercial,
      arquivos: [...novosArquivos, ...(editingContract?.arquivos || [])],
      processoEncerramento: editingContract?.processoEncerramento,
      // Não existe cadastro parcial: salvar a janela de um registro existente conclui o cadastro.
      // Registros novos (ex.: novo contrato da continuidade, que nasce em Solicitação pendente) ficam
      // com o cadastro pendente até o Jurídico assumi-los e salvar o cadastro.
      cadastroConcluido: editingContract ? true : undefined,
    });
    onClose();
    if (!editingContract && saved) {
      openContract(saved.id);
    }
  };

  if (!podeOperarContratos) return null;

  // Cadastro de solicitação assumida: a situação fica em "Em análise" (o nº CT só é gerado quando o
  // contrato avança para "Em elaboração", na página do contrato, depois do cadastro).
  const emCadastro = Boolean(editingContract && cadastroPendente(editingContract));
  // D-124: contrato de Suprimentos antes da assinatura
  const situacaoAutomatica = Boolean(editingContract && deSuprimentos && SITUACOES_DA_VALIDACAO.includes(editingContract.situacao));

  const cliente = tipoParte === 'Cliente';
  // D-119: informações preliminares só no pré-cadastro; na Gestão de Contratos valem os dados definitivos
  const emPreCadastro = cliente && (!editingContract || estaEmPendentes(editingContract));
  const preliminares = [
    dataInicio,
    dataTermino,
    dataEficacia,
    dataBaseReajuste,
    indiceReajuste,
    gestorOperacional,
    periodicidadeReajuste !== 'Não definido',
    renovacaoPermitida || modalidadeRenovacao !== 'Não definido',
  ].filter(Boolean).length;
  const oportunidadesDoCliente = opportunities.filter((o) => o.id === oportunidadeOrigemId || o.clienteId === clienteId);
  const nomesDosUsuarios = Array.from(
    new Set([...users.map((u) => u.nome), responsavelComercialOrigem].filter(Boolean))
  );

  const campoValorTotal = (
    <label className="block">
      <span className="text-xs font-medium text-foreground">{cliente ? 'Valor total negociado (R$)' : 'Valor total (R$)'}</span>
      <CampoNumerico
        formato="moeda"
        zeroComoVazio
        placeholder="R$ 0,00"
        value={valorTotal}
        onValueChange={(n) => setValorTotal(n ?? 0)}
        className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
      />
      {temMoedaEstrangeira(totaisOrigem) && (
        <span className="mt-1 block text-xs text-muted-foreground">
          Soma só dos itens em reais. Itens da proposta em outra moeda, sem conversão:{' '}
          <span className="font-mono font-medium text-foreground">
            {formatarTotaisPorMoeda((totaisOrigem || []).filter((t) => t.moeda !== 'BRL'))}
          </span>
        </span>
      )}
    </label>
  );

  const camposComerciais = (
    <>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Principais condições de pagamento</span>
        <input
          type="text"
          value={principaisCondicoesPagamento}
          onChange={(e) => setPrincipaisCondicoesPagamento(e.target.value)}
          className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">{cliente ? 'Resumo comercial e demais condições relevantes' : 'Resumo comercial / garantias'}</span>
        <input
          type="text"
          value={informacoesComerciaisResumo}
          onChange={(e) => setInformacoesComerciaisResumo(e.target.value)}
          className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
        />
      </label>
    </>
  );

  const campoGestor = (
    <label className="block">
      <span className="text-xs font-medium text-foreground">Gestor operacional</span>
      <input
        type="text"
        value={gestorOperacional}
        onChange={(e) => setGestorOperacional(e.target.value)}
        placeholder={deSuprimentos ? 'A definir' : 'A definir pelo Jurídico'}
        className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
      />
    </label>
  );

  const camposDeVigencia = (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <label className="block">
        <span className="text-xs font-medium text-foreground">Data de início</span>
        <input
          type="date"
          value={dataInicio}
          onChange={(e) => alterarVigencia(e.target.value, dataTermino)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Data de término</span>
        <input
          type="date"
          value={dataTermino}
          onChange={(e) => alterarVigencia(dataInicio, e.target.value)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Prazo (meses)</span>
        <CampoNumerico
          min={0}
          value={prazoMeses}
          zeroComoVazio={cliente}
          onValueChange={setPrazoMeses}
          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-input rounded-xl"
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Data máxima de execução</span>
        <input
          type="date"
          value={dataEficacia}
          onChange={(e) => setDataEficacia(e.target.value)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-foreground">Renovação permitida</span>
        <select
          value={renovacaoPermitida ? 'sim' : cliente && modalidadeRenovacao === 'Não definido' ? '' : 'nao'}
          onChange={(e) => alterarRenovacao(e.target.value)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card"
        >
          {cliente && <option value="">A definir</option>}
          <option value="sim">Sim</option>
          <option value="nao">Não</option>
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Modalidade de renovação</span>
        <select
          value={modalidadeRenovacao}
          onChange={(e) =>
            setModalidadeRenovacao(e.target.value as Contract['modalidadeRenovacao'])
          }
          disabled={cliente && !renovacaoPermitida}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card disabled:opacity-60"
        >
          <option value="Não definido">Não definido</option>
          <option value="Mediante aditivo expresso">Mediante aditivo expresso</option>
          <option value="Automática">Automática</option>
          {(!cliente || !renovacaoPermitida) && <option value="Não renovável">Não renovável</option>}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Antecedência (dias)</span>
        <CampoNumerico
          min={0}
          value={prazoAntecedenciaDias}
          zeroComoVazio={cliente}
          disabled={cliente && !renovacaoPermitida}
          onValueChange={setPrazoAntecedenciaDias}
          className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-input rounded-xl"
        />
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Índice de reajuste</span>
        <select
          value={indiceReajuste}
          onChange={(e) => setIndiceReajuste(e.target.value)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card"
        >
          <option value="">Não definido</option>
          <option value="IPCA">IPCA</option>
          <option value="IGP-M">IGP-M</option>
          <option value="INPC">INPC</option>
          <option value="Sem reajuste">Sem reajuste</option>
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Periodicidade reajuste</span>
        <select
          value={periodicidadeReajuste}
          onChange={(e) =>
            setPeriodicidadeReajuste(e.target.value as Contract['periodicidadeReajuste'])
          }
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card"
        >
          <option value="Não definido">Não definido</option>
          <option value="Anual">Anual</option>
          <option value="Semestral">Semestral</option>
          <option value="Sem reajuste">Sem reajuste</option>
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-medium text-foreground">Data-base reajuste</span>
        <input
          type="date"
          value={dataBaseReajuste}
          onChange={(e) => setDataBaseReajuste(e.target.value)}
          className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl"
        />
      </label>
    </div>
  );

  const displayIdentifier = editingContract
    ? getContractDisplayCode(editingContract)
    : `Gerado automaticamente (${deSuprimentos ? 'CF' : 'SOL'}-2026-XXXX)`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        cliente
          ? `Pré-cadastro do contrato de cliente${editingContract ? ` · ${getContractDisplayCode(editingContract)}` : ''}`
          : editingContract
          ? `Complementar / Editar ${getContractDisplayCode(editingContract)}`
          : 'Novo Contrato de Fornecedor (Cadastro Manual)'
      }
      subtitle={
        tipoParte === 'Cliente'
          ? 'Etapa 1 de 2 · Dados iniciais, recuperados da proposta aprovada. Os dados definitivos entram no cadastro complementar, em Pendente de assinatura.'
          : `Cadastro ${deSuprimentos ? 'feito por Suprimentos' : 'manual direto pelo Jurídico'} com associação opcional a equipamentos do EstOS`
      }
      size="2xl"
      footer={
        <>
          <div className="mr-auto text-sm text-muted-foreground">
            Valor contratual:{' '}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {formatarTotaisPorMoeda(totaisDoContrato({ valorTotal, totaisPorMoeda: totaisOrigem }))}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="contract-form"
            className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
          >
            {cliente ? 'Salvar pré-cadastro' : editingContract ? 'Salvar alterações' : 'Formalizar cadastro'}
          </button>
        </>
      }
    >
      <form id="contract-form" onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-3 text-sm text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-lg whitespace-pre-line">
            {error}
          </div>
        )}

        {/* Propostas comerciais vinculadas (D-88): opcional, uma ou várias, sem copiar a proposta */}
        {tipoParte === 'Cliente' && (
          <section className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2.5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                Propostas comerciais vinculadas
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Opcional. Aparecem as propostas aprovadas, ainda sem contrato
                {clienteDaSelecao ? ', do mesmo cliente das já vinculadas' : ''}. Remover tira só o vínculo; a
                proposta continua no CRM.
              </p>
            </div>
            <input
              type="search"
              value={buscaProposta}
              onChange={(e) => setBuscaProposta(e.target.value)}
              placeholder="Pesquisar por número, cliente ou título"
              aria-label="Pesquisar propostas"
              className="w-full px-3 h-10 py-2 text-sm bg-card border border-primary/30 rounded-xl"
            />
            {propostasDisponiveis.length === 0 ? (
              <p className="text-xs text-atencao-forte">
                {termoBusca
                  ? 'Nenhuma proposta disponível encontrada para esta pesquisa.'
                  : 'Não há propostas aprovadas disponíveis para vincular no CRM no momento.'}
              </p>
            ) : (
              <ul className="max-h-44 overflow-y-auto divide-y divide-border bg-card border border-border rounded-xl">
                {propostasDisponiveis.map((p) => {
                  const cli = clients.find((c) => c.id === p.clienteId);
                  return (
                    <li key={p.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-mono font-medium text-foreground">{p.numero}</span>{' '}
                        <span className="text-muted-foreground">({p.versao})</span> — {cli?.nomeFantasia} — {p.titulo}
                      </span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {formatarTotaisPorMoeda(totaisPorMoeda(p.itens, p.descontoGeralPercentual))}
                      </span>
                      <button
                        type="button"
                        onClick={() => vincularProposta(p)}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Vincular</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {propostasSelecionadas.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma proposta vinculada.</p>
            ) : (
              <>
                {!editingContract && propostasSelecionadas.length > 1 && (
                  <p className="text-xs text-muted-foreground">
                    Com mais de uma proposta, título, descrição, escopo, condições de pagamento, entrega, garantias, resumo
                    comercial e signatários ficam para o Jurídico preencher. Os dados de cada proposta estão nos blocos abaixo.
                  </p>
                )}
                <PropostasVinculadas
                  propostas={propostasSelecionadas}
                  onRemover={removerVinculo}
                  remocaoBloqueada={
                    editingContract?.situacao === 'Congelado'
                      ? 'Contrato congelado em renegociação: o vínculo não pode ser removido agora.'
                      : undefined
                  }
                />
              </>
            )}
          </section>
        )}

        {/* Identificação */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            Identificação e Responsáveis
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="block">
              <span className="text-xs font-medium text-foreground">
                {!editingContract?.numero && !deSuprimentos
                  ? 'Identificador da solicitação'
                  : 'Número do contrato (automático)'}
              </span>
              <div className="mt-1 px-3 py-2 text-xs font-mono bg-muted/50 border border-border rounded-lg text-foreground">
                {displayIdentifier}
              </div>
              {!editingContract?.numero && !deSuprimentos && (
                <div className="text-xs text-muted-foreground mt-1">
                  O nº definitivo ({tipoParte === 'Cliente' ? 'CT' : 'CF'}-2026-XXXX) será gerado automaticamente ao avançar para &quot;Em elaboração&quot;.
                </div>
              )}
              {editingContract?.numero && editingContract?.numeroSolicitacao && (
                <div className="text-xs text-muted-foreground mt-1">
                  Solicitação de origem: {editingContract.numeroSolicitacao}
                </div>
              )}
            </div>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Tipo de contrato</span>
              <input
                type="text"
                value={tipoContrato}
                onChange={(e) => setTipoContrato(e.target.value)}
                placeholder="Ex.: Fornecimento de Equipamento e Serviços"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            {!editingContract ? (
              <div className="block">
                <span className="text-xs font-medium text-foreground">Situação formal</span>
                <div className="mt-1 px-3 py-2 text-xs bg-muted/50 border border-border rounded-lg text-foreground">
                  {situacao}
                </div>
              </div>
            ) : (
              <label className="block">
                <span className="text-xs font-medium text-foreground">Situação formal</span>
                <select
                  value={situacao}
                  onChange={(e) => setSituacao(e.target.value as ContractStatus)}
                  disabled={emCadastro || situacaoAutomatica}
                  className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card disabled:opacity-70"
                >
                  {/* Interrupções e status de continuidade mudam por ações próprias; aqui só são mantidos */}
                  {editingContract && !SITUACOES_DO_FORMULARIO.includes(editingContract.situacao) && (
                    <option value={editingContract.situacao}>{editingContract.situacao}</option>
                  )}
                  {editingContract && (editingContract.situacao === 'Solicitação pendente' || editingContract.numeroSolicitacao) && (
                    <option value="Solicitação pendente" disabled={editingContract.situacao !== 'Solicitação pendente'}>
                      Solicitação pendente
                    </option>
                  )}
                  {editingContract && (editingContract.situacao === 'Solicitação pendente' || editingContract.situacao === 'Em análise' || editingContract.numeroSolicitacao) && (
                    <option value="Em análise">Em análise</option>
                  )}
                  {!mudancaManualBloqueada(editingContract, 'Em elaboração') && (
                    <>
                      <option value="Em elaboração">Em elaboração</option>
                      <option value="Em análise do cliente">Em análise do cliente</option>
                    </>
                  )}
                  <option value="Pendente de assinatura">Pendente de assinatura</option>
                  <option value="Vigente" disabled={vigenciaBloqueada(editingContract, 'Vigente')}>
                    {rotuloDeVigente}
                    {vigenciaBloqueada(editingContract, 'Vigente') ? ' (exige o cadastro complementar)' : ''}
                  </option>
                  {(['Em encerramento', 'Encerrado'] as const).map((s) => (
                    <option key={s} value={s} disabled={encerramentoManualBloqueado(editingContract, s)}>
                      {s}
                      {encerramentoManualBloqueado(editingContract, s) ? ' (pela Análise de Continuidade)' : ''}
                    </option>
                  ))}
                </select>
                {situacaoAutomatica && (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Muda pelo encaminhamento ao Jurídico e pela decisão dele.
                  </span>
                )}
              </label>
            )}

            {cliente && (
              <>
                <label className="block md:col-span-2">
                  <span className="text-xs font-medium text-foreground">Cliente / contratante</span>
                  <select
                    value={clienteId}
                    onChange={(e) => escolherCliente(e.target.value)}
                    disabled={vinculos.length > 0}
                    title={vinculos.length > 0 ? 'Definido pela proposta vinculada' : undefined}
                    className={CAMPO}
                  >
                    <option value="">Selecione um cliente do CRM</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.razaoSocial} ({c.cnpj})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Empresa contratada *</span>
                  <select
                    value={empresaGrupo}
                    onChange={(e) => escolherEmpresaContratada(e.target.value as GroupCompany)}
                    className={CAMPO}
                    required
                  >
                    <option value="" disabled>
                      Selecione
                    </option>
                    {opcoesDeEmpresa(empresaGrupo).map((c) => (
                      <option key={c} value={c}>
                        {rotuloDaEmpresa(c)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block md:col-span-2">
                  <span className="text-xs font-medium text-foreground">Oportunidade comercial de origem</span>
                  <select
                    value={oportunidadeOrigemId}
                    onChange={(e) => setOportunidadeOrigemId(e.target.value)}
                    disabled={vinculos.length > 0}
                    title={vinculos.length > 0 ? 'Definida pela proposta vinculada' : undefined}
                    className={CAMPO}
                  >
                    <option value="">{clienteId ? 'Nenhuma' : 'Selecione antes o cliente'}</option>
                    {oportunidadesDoCliente.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.codigo} — {o.titulo}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Responsável comercial</span>
                  <select
                    value={responsavelComercialOrigem}
                    onChange={(e) => setResponsavelComercialOrigem(e.target.value)}
                    className={CAMPO}
                  >
                    <option value="">A definir</option>
                    {nomesDosUsuarios.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            {tipoParte === 'Fornecedor' && (
              <>
                <label className="block md:col-span-2">
                  <span className="text-xs font-medium text-foreground">Fornecedor *</span>
                  <select
                    value={fornecedorId}
                    onChange={(e) => handleSupplierChange(e.target.value)}
                    className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                    required
                  >
                    <option value="">Selecione um fornecedor</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.razaoSocial} ({s.cnpj})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Departamento responsável *</span>
                  <select
                    value={departamentoResponsavel}
                    onChange={(e) => setDepartamentoResponsavel(e.target.value as ObligationDepartment | '')}
                    className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                    required
                  >
                    <option value="">Selecione</option>
                    {DEPARTAMENTOS_DO_ESTOS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Empresa contratante (EstOS)</span>
                  <select
                    value={empresaGrupo}
                    onChange={(e) => handleGroupCompanyChangeForSupplier(e.target.value as GroupCompany)}
                    className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                  >
{opcoesDeEmpresa(empresaGrupo).map((c) => (
                      <option key={c} value={c}>
                        {rotuloDaEmpresa(c)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            {!deSuprimentos && (
              <label className="block">
                <span className="text-xs font-medium text-foreground">Responsável jurídico</span>
                <select
                  value={responsavelJuridico}
                  onChange={(e) => setResponsavelJuridico(e.target.value)}
                  className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                >
                  <option value="">A definir</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.nome}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!cliente && campoGestor}
            {!cliente && campoValorTotal}
          </div>
        </section>

        {/* Partes e Representantes */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            Partes e Representantes Legais / Signatários
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 bg-muted/50 border border-border rounded-lg space-y-2.5">
              <div className="text-xs font-semibold text-foreground">Contratante</div>
              <input
                type="text"
                value={contratanteNome}
                onChange={(e) => setContratanteNome(e.target.value)}
                placeholder="Razão Social Contratante"
                className="w-full px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
              />
              <input
                type="text"
                value={contratanteCnpj}
                onChange={(e) => setContratanteCnpj(e.target.value)}
                placeholder="CNPJ"
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
              />
              {conferencia ? (
                <div className="text-xs text-muted-foreground">
                  Signatários: {conferencia.signatarios.length} indicado(s) pelo Comercial, em conferência abaixo.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={repContratanteNome}
                    onChange={(e) => setRepContratanteNome(e.target.value)}
                    placeholder="Signatário"
                    className="px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                  />
                  <input
                    type="text"
                    value={repContratanteCargo}
                    onChange={(e) => setRepContratanteCargo(e.target.value)}
                    placeholder="Cargo"
                    className="px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                  />
                </div>
              )}
            </div>

            <div className="p-3 bg-muted/50 border border-border rounded-lg space-y-2.5">
              <div className="text-xs font-semibold text-foreground">Contratada</div>
              <input
                type="text"
                value={contratadaNome}
                onChange={(e) => setContratadaNome(e.target.value)}
                placeholder="Razão Social Contratada"
                className="w-full px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
              />
              <input
                type="text"
                value={contratadaCnpj}
                onChange={(e) => setContratadaCnpj(e.target.value)}
                placeholder="CNPJ"
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={repContratadaNome}
                  onChange={(e) => setRepContratadaNome(e.target.value)}
                  placeholder="Signatário"
                  className="px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                />
                <input
                  type="text"
                  value={repContratadaCargo}
                  onChange={(e) => setRepContratadaCargo(e.target.value)}
                  placeholder="Cargo"
                  className="px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                />
              </div>
            </div>
          </div>
          {conferencia && (
            <ConferenciaDeSignatarios
              conferencia={conferencia}
              cliente={clients.find((c) => c.id === clienteId)}
              // Depois da etapa de assinatura a conferência fica só para consulta
              somenteLeitura={Boolean(editingContract) && !ETAPAS_QUE_RECEBEM_ATUALIZACAO.includes(editingContract!.situacao)}
              onChange={setConferencia}
            />
          )}
        </section>

        {/* Objeto & Condições comerciais resumidas */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            {cliente ? 'Objeto e escopo' : 'Objeto Contratual e Condições Principais'}
          </h3>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Título / Objeto resumido *</span>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              required
            />
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <label className="block">
              <span className="text-xs font-medium text-foreground">Descrição formal</span>
              <textarea
                rows={2}
                value={descricaoFormal}
                onChange={(e) => setDescricaoFormal(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Escopo contratado</span>
              <textarea
                rows={2}
                value={escopoContratado}
                onChange={(e) => setEscopoContratado(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            {cliente ? (
              <label className="block md:col-span-2">
                <span className="text-xs font-medium text-foreground">
                  Local de execução ou prestação do serviço (quando conhecido)
                </span>
                <input
                  type="text"
                  value={localExecucao}
                  onChange={(e) => setLocalExecucao(e.target.value)}
                  className={CAMPO}
                />
              </label>
            ) : (
              camposComerciais
            )}
          </div>
        </section>

        {/* Itens para Fornecedor + Associação opcional a Equipamentos EstOS */}
        {(tipoParte === 'Fornecedor' || editaItensDoCliente) && (
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Produtos, Serviços e Equipamentos ({cliente ? 'quando aplicável' : 'Associação opcional ao EstOS'})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setItens((prev) => [
                    ...prev,
                    {
                      id: `ci-${Date.now()}`,
                      categoria: 'Serviço',
                      descricao: '',
                      quantidade: 1,
                      unidade: 'MÊS',
                      valorUnitario: 0,
                      descontoPercentual: 0,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-primary"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar item</span>
              </button>
            </div>
            <div className="space-y-2">
              {itens.map((it, idx) => (
                <div
                  key={it.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end p-2.5 bg-muted/50 border border-border rounded-md"
                >
                  <select
                    value={it.categoria}
                    onChange={(e) =>
                      handleSupplierItemUpdate(idx, { categoria: e.target.value as ItemCategory })
                    }
                    className="md:col-span-2 px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                  >
                    <option value="Serviço">Serviço</option>
                    <option value="Produto">Produto</option>
                    <option value="Equipamento">Equipamento</option>
                  </select>
                  <input
                    type="text"
                    value={it.descricao}
                    onChange={(e) => handleSupplierItemUpdate(idx, { descricao: e.target.value })}
                    placeholder="Descrição do item / serviço"
                    className="md:col-span-4 px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                  />
                  <CampoNumerico
                    min={1}
                    zeroComoVazio
                    aria-label="Quantidade"
                    value={it.quantidade}
                    onValueChange={(n) => handleSupplierItemUpdate(idx, { quantidade: n ?? 0 })}
                    className="md:col-span-1 px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                  />
                  <input
                    type="text"
                    value={it.unidade}
                    onChange={(e) => handleSupplierItemUpdate(idx, { unidade: e.target.value })}
                    className="md:col-span-1 px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                  />
                  <CampoNumerico
                    formato="moeda"
                    min={0}
                    zeroComoVazio
                    placeholder="R$ 0,00"
                    aria-label="Valor unitário"
                    value={it.valorUnitario}
                    onValueChange={(n) => handleSupplierItemUpdate(idx, { valorUnitario: n ?? 0 })}
                    className="md:col-span-2 px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                  />
                  <select
                    value={it.equipamentoEstOSId || ''}
                    onChange={(e) =>
                      handleSupplierItemUpdate(idx, {
                        equipamentoEstOSId: e.target.value || undefined,
                      })
                    }
                    className="md:col-span-2 px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                  >
                    <option value="">Sem equip. EstOS</option>
                    {equipments.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.patrimonio} — {eq.nome}
                      </option>
                    ))}
                  </select>
                  {(cliente || itens.length > 1) && (
                    <button
                      type="button"
                      onClick={() => setItens((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-muted-foreground/70 hover:text-urgente p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* D-91: condições de pagamento formalizadas. Da proposta: a parcela negociada fica registrada e cada
            ajuste guarda autor e data. Contrato de fornecedor ou sem proposta: preenchidas pelo Jurídico. */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            {cliente ? 'Condições comerciais negociadas' : 'Condições de pagamento'}
          </h3>
          {cliente && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {campoValorTotal}
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Prazo estimado de execução ou fornecimento</span>
                  <input
                    type="text"
                    value={prazoEstimadoExecucao}
                    onChange={(e) => setPrazoEstimadoExecucao(e.target.value)}
                    placeholder="Estimativa comercial, ex.: 90 dias"
                    className={CAMPO}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Condições de entrega</span>
                  <textarea
                    rows={2}
                    value={prazosEntregaComercial}
                    onChange={(e) => setPrazosEntregaComercial(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Garantias comerciais negociadas</span>
                  <textarea
                    rows={2}
                    value={garantiasComercial}
                    onChange={(e) => setGarantiasComercial(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
                  />
                </label>
                {camposComerciais}
              </div>
              <div className="text-xs font-medium text-foreground">
                Parcelas ({parcelasPagamento.length === 0 ? 'nenhuma informada' : parcelasPagamento.length})
              </div>
            </>
          )}
          <ParcelasPorOrigem grupos={gruposDeParcelas} parcelas={parcelasPagamento} onChange={setParcelasPagamento} />
        </section>

        {cliente && (
          <DocumentosDoPreCadastro
            vinculados={editingContract?.arquivos || []}
            novos={novosArquivos}
            onChange={setNovosArquivos}
            usuario={currentUser.nome}
          />
        )}
        {/* D-124 e D-141: a minuta recebida do fornecedor e os complementares, já no cadastro, de Suprimentos ou do Jurídico */}
        {!cliente && (
          <DocumentosDoPreCadastro
            vinculados={editingContract?.arquivos || []}
            novos={novosArquivos}
            onChange={setNovosArquivos}
            usuario={currentUser.nome}
            categorias={CATEGORIAS_DO_CADASTRO}
            titulo="Minuta e documentos (opcional)"
            ajuda={
              deSuprimentos
                ? 'A minuta só é exigida ao encaminhar ao Jurídico e também pode ser anexada depois, na aba Arquivos do contrato.'
                : 'A minuta também pode ser anexada depois, na aba Arquivos do contrato.'
            }
            exemplo="Ex.: Minuta_Fornecedor.docx"
            versaoDe={versaoNoCadastro}
          />
        )}

        {/* D-119: preliminares do contrato de cliente; o que for preenchido aparece no cadastro complementar */}
        {emPreCadastro && (
          <details className="group border border-dashed border-border rounded-xl">
            <summary className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3.5 py-3 text-sm cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
              <ChevronDown className="size-4 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0" />
              <span className="font-medium text-foreground">Informações preliminares (opcional)</span>
              <span className="text-xs text-muted-foreground">
                Vigência, renovação, reajuste e gestor ·{' '}
                {preliminares === 0 ? 'nenhuma informada' : `${preliminares} já informada${preliminares === 1 ? '' : 's'}`}
              </span>
            </summary>
            <div className="px-3.5 pb-3.5 space-y-3">
              <p className="text-xs text-muted-foreground">
                Preencha só o que já for conhecido. Nada aqui é exigido agora; os dados definitivos são informados no cadastro
                complementar, onde estes valores já aparecem.
              </p>
              {camposDeVigencia}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{campoGestor}</div>
            </div>
          </details>
        )}
        {cliente && !emPreCadastro && (
          <p className="text-xs text-muted-foreground">
            Vigência, renovação, reajuste e gestão operacional são atualizados no cadastro complementar, no registro do
            contrato.
          </p>
        )}

        {/* D-128: no contrato de Suprimentos, só depois da assinatura e antes de Vigente */}
        {deSuprimentos && (
          <p className="text-xs text-muted-foreground">
            {editingContract && !estaEmPendentes(editingContract)
              ? 'Vigência, renovação e reajuste são atualizados no cadastro complementar, no registro do contrato.'
              : 'Vigência, renovação e reajuste são definidos no cadastro complementar, depois da assinatura e antes de o contrato passar a Vigente.'}
          </p>
        )}

        {/* Vigência, Renovação e Reajuste */}
        {!cliente && !deSuprimentos && (
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
              Vigência, Renovação e Reajuste
            </h3>
            {camposDeVigencia}
          </section>
        )}

        {/* D-99: o bloco "Cronograma de execução" foi retirado do cadastro a pedido; o cronograma vindo das propostas continua salvo */}
      </form>
    </Modal>
  );
};
