import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  CommercialItem,
  ConferenciaSignatarios,
  Contract,
  ContractPartyType,
  ContractStatus,
  GroupCompany,
  ItemCategory,
  LegalRepresentative,
  TotalPorMoeda,
} from '../../types/estos';
import {
  calculateProposalItemsTotal,
  formatarTotaisPorMoeda,
  formatCurrency,
  getContractDisplayCode,
  GROUP_COMPANIES,
  mesesDeVigencia,
  nowTimestamp,
  REFERENCE_TODAY,
  temMoedaEstrangeira,
  totaisDoContrato,
  totaisPorMoeda,
  totalEmReais,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';
import { cadastroPendente } from '../../utils/situacoesDoContrato';
import { copiarItens } from '../../utils/custosDaProposta';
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
  'Assinado',
  'Vigente',
  'Em encerramento',
  'Encerrado',
];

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
    equipments,
    users,
    currentUser,
    podeOperarContratos,
    avisarAcessoRestrito,
    saveContract,
    openContract,
  } = useEstOS();

  const linkedProposalIds = new Set(
    contracts.map((c) => c.propostaOrigemId).filter((id): id is string => Boolean(id))
  );
  const approvedProposals = proposals.filter(
    (p) =>
      p.situacao === 'Aprovada' &&
      (!linkedProposalIds.has(p.id) || p.id === editingContract?.propostaOrigemId)
  );

  const [tipoParte, setTipoParte] = useState<ContractPartyType>(defaultPartyType);
  const [tipoContrato, setTipoContrato] = useState('Fornecimento de Equipamento e Serviços');
  const [propostaOrigemId, setPropostaOrigemId] = useState('');
  const [propostaVersaoAprovada, setPropostaVersaoAprovada] = useState('');
  const [oportunidadeOrigemId, setOportunidadeOrigemId] = useState('');
  const [responsavelComercialOrigem, setResponsavelComercialOrigem] = useState('');
  const [prazosEntregaComercial, setPrazosEntregaComercial] = useState('');
  const [garantiasComercial, setGarantiasComercial] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [fornecedorId, setFornecedorId] = useState('');
  const [empresaGrupo, setEmpresaGrupo] = useState<GroupCompany>('Techscan');
  const [responsavelJuridico, setResponsavelJuridico] = useState('Renata Moura');
  const [gestorOperacional, setGestorOperacional] = useState('Eng. Marcos Vieira');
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

  const applyApprovedProposal = (propId: string) => {
    const prop = approvedProposals.find((p) => p.id === propId);
    if (!prop) return;
    const cli = clients.find((c) => c.id === prop.clienteId);
    const opp = opportunities.find((o) => o.id === prop.oportunidadeId);
    const group = GROUP_COMPANIES[prop.empresaFornecedora];
    const total = totalEmReais(prop.itens, prop.descontoGeralPercentual);
    const primaryContact = cli?.contatos.find((c) => c.principal) || cli?.contatos[0];

    setPropostaOrigemId(prop.id);
    setPropostaVersaoAprovada(prop.versao);
    setOportunidadeOrigemId(opp?.id || prop.oportunidadeId);
    setResponsavelComercialOrigem(prop.responsavelComercial);
    setPrazosEntregaComercial(prop.prazosEntrega);
    setGarantiasComercial(prop.garantias);
    setClienteId(prop.clienteId);
    setEmpresaGrupo(prop.empresaFornecedora);
    setContratanteNome(cli?.razaoSocial || '');
    setContratanteCnpj(cli?.cnpj || '');
    setContratadaNome(group.razaoSocial);
    setContratadaCnpj(group.cnpj);
    setRepContratanteNome(primaryContact?.nome || '');
    setRepContratanteCargo(primaryContact?.cargo || 'Representante Legal');
    setTitulo(prop.titulo);
    setDescricaoFormal(prop.descricaoSolucao);
    setEscopoContratado(
      `${prop.itens.length} item(ns) conforme proposta aprovada ${prop.numero} (${prop.versao}).`
    );
    setValorTotal(total);
    setTotaisOrigem(totaisPorMoeda(prop.itens, prop.descontoGeralPercentual));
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
    setPrincipaisCondicoesPagamento(`${prop.condicoesPagamento} (${prop.parcelas})`);
    setInformacoesComerciaisResumo(
      `Entrega: ${prop.prazosEntrega} · Garantias: ${prop.garantias}${
        prop.condicoesEspecificas ? ` · ${prop.condicoesEspecificas}` : ''
      }`
    );
    setItens(copiarItens(prop.itens, prop.empresaFornecedora));
  };

  useEffect(() => {
    if (!open) return;
    setError('');
    setConferencia(undefined);
    if (editingContract) {
      setTipoParte(editingContract.tipoParte);
      setTipoContrato(editingContract.tipoContrato);
      setPropostaOrigemId(editingContract.propostaOrigemId || '');
      setPropostaVersaoAprovada(editingContract.propostaVersaoAprovada || '');
      setOportunidadeOrigemId(editingContract.oportunidadeOrigemId || '');
      setResponsavelComercialOrigem(editingContract.responsavelComercialOrigem || '');
      setPrazosEntregaComercial(editingContract.prazosEntregaComercial || '');
      setGarantiasComercial(editingContract.garantiasComercial || '');
      setClienteId(editingContract.clienteId || '');
      setFornecedorId(editingContract.fornecedorId || '');
      setEmpresaGrupo(editingContract.empresaGrupo);
      setResponsavelJuridico(editingContract.responsavelJuridico);
      setGestorOperacional(editingContract.gestorOperacional);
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
      setPrazoMeses(
        mesesDeVigencia(editingContract.dataInicio, editingContract.dataTermino) ??
          editingContract.prazoMeses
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
    // Novo contrato decorrente de negociação tem tramitação própria a partir de "Solicitação pendente"
    setSituacao(originContract ? 'Solicitação pendente' : 'Em elaboração');
    setResponsavelJuridico('Renata Moura');
    alterarVigencia(REFERENCE_TODAY, '2027-12-08');
    setDataEficacia(REFERENCE_TODAY);
    setDataBaseReajuste('2027-12-09');
    setModalidadeRenovacao('Mediante aditivo expresso');
    setIndiceReajuste('IPCA');
    setPeriodicidadeReajuste('Anual');
    setPrazoAntecedenciaDias(60);

    if (presetProposalId) {
      setTipoParte('Cliente');
      setTipoContrato('Fornecimento de Equipamento e Serviços');
      applyApprovedProposal(presetProposalId);
    } else if (originContract) {
      setTipoContrato(originContract.tipoContrato);
      setPropostaOrigemId(originContract.propostaOrigemId || '');
      setPropostaVersaoAprovada(originContract.propostaVersaoAprovada || '');
      setOportunidadeOrigemId(originContract.oportunidadeOrigemId || '');
      setResponsavelComercialOrigem(originContract.responsavelComercialOrigem || '');
      setPrazosEntregaComercial(originContract.prazosEntregaComercial || '');
      setGarantiasComercial(originContract.garantiasComercial || '');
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
    } else if (pType === 'Cliente') {
      const firstApproved = approvedProposals[0];
      setTipoContrato('Fornecimento de Equipamento e Serviços');
      setPropostaOrigemId('');
      setPropostaVersaoAprovada('');
      setOportunidadeOrigemId('');
      setResponsavelComercialOrigem('');
      setPrazosEntregaComercial('');
      setGarantiasComercial('');
      if (firstApproved) {
        applyApprovedProposal(firstApproved.id);
      } else {
        setClienteId('');
        setContratanteNome('');
        setContratanteCnpj('');
        setTitulo('');
        setDescricaoFormal('');
        setEscopoContratado('');
        setValorTotal(0);
        setTotaisOrigem(undefined);
        setConferencia(undefined);
        setItens([]);
      }
    } else {
      // Manual supplier contract
      setTipoContrato('Prestação de Serviços Contínuos');
      setPropostaOrigemId('');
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
      setValorTotal(calculateProposalItemsTotal(next, 0));
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tipoParte === 'Cliente' && !propostaOrigemId && !editingContract && !presetContinuityOriginId) {
      setError('Contratos de clientes devem ser originados de uma proposta comercial aprovada.');
      return;
    }
    if (tipoParte === 'Fornecedor' && !fornecedorId) {
      setError('Selecione o fornecedor para este contrato.');
      return;
    }
    if (!titulo.trim()) {
      setError('Informe o objeto/título do contrato.');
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
    const rep1: LegalRepresentative[] = conferencia
      ? conferencia.situacao === 'Confirmado'
        ? representantesDaConferencia(conferencia)
        : []
      : repContratanteNome.trim()
      ? [{ nome: repContratanteNome.trim(), cargo: repContratanteCargo.trim(), cpfMascarado: '***.000.000-**', tipo: 'Signatário' }]
      : [];
    const rep2: LegalRepresentative[] = repContratadaNome.trim()
      ? [{ nome: repContratadaNome.trim(), cargo: repContratadaCargo.trim(), cpfMascarado: '***.000.000-**', tipo: 'Signatário' }]
      : [];

    const validItens = itens.filter((i) => i.descricao.trim() !== '');
    if (tipoParte === 'Fornecedor' && validItens.some((i) => !(i.quantidade >= 1))) {
      setError('Informe a quantidade (mínimo 1) de todos os itens do contrato.');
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
      propostaOrigemId: tipoParte === 'Cliente' ? propostaOrigemId || undefined : undefined,
      propostaVersaoAprovada:
        tipoParte === 'Cliente' ? propostaVersaoAprovada || undefined : undefined,
      oportunidadeOrigemId:
        tipoParte === 'Cliente' ? oportunidadeOrigemId || undefined : undefined,
      responsavelComercialOrigem:
        tipoParte === 'Cliente' ? responsavelComercialOrigem || undefined : undefined,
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
      arquivos: editingContract?.arquivos || [],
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

  const displayIdentifier = editingContract
    ? getContractDisplayCode(editingContract)
    : tipoParte === 'Cliente'
    ? 'Gerado automaticamente (CT-2026-XXXX)'
    : 'Gerado automaticamente (CF-2026-XXXX)';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingContract
          ? `Complementar / Editar ${getContractDisplayCode(editingContract)}`
          : tipoParte === 'Cliente'
          ? 'Novo Contrato de Cliente (Origem Comercial)'
          : 'Novo Contrato de Fornecedor (Cadastro Manual)'
      }
      subtitle={
        tipoParte === 'Cliente'
          ? 'Recupera automaticamente dados comerciais relevantes de proposta aprovada sem duplicar a proposta'
          : 'Cadastro manual direto pelo Jurídico com associação opcional a equipamentos do EstOS'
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
            {editingContract ? 'Salvar alterações' : 'Formalizar cadastro'}
          </button>
        </>
      }
    >
      <form id="contract-form" onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-3 text-sm text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-lg">
            {error}
          </div>
        )}

        {/* Proposal selection for Client Contracts */}
        {tipoParte === 'Cliente' && !editingContract && (
          <section className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2.5">
            <div className="text-xs font-semibold text-primary">
              1. Seleção de Proposta Comercial Aprovada (Herdará dados comerciais relevantes)
            </div>
            {approvedProposals.length === 0 ? (
              <p className="text-xs text-atencao-forte">
                Não há propostas aprovadas pendentes de vínculo contratual no CRM no momento.
              </p>
            ) : (
              <select
                value={propostaOrigemId}
                onChange={(e) => applyApprovedProposal(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-card border border-primary/30 rounded-xl"
              >
                <option value="">Selecione uma proposta aprovada...</option>
                {approvedProposals.map((p) => {
                  const cli = clients.find((c) => c.id === p.clienteId);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.numero} ({p.versao}) — {cli?.nomeFantasia} — {p.titulo}
                    </option>
                  );
                })}
              </select>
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
                {editingContract && !editingContract.numero
                  ? 'Identificador da solicitação'
                  : 'Número do contrato (automático)'}
              </span>
              <div className="mt-1 px-3 py-2 text-xs font-mono bg-muted/50 border border-border rounded-lg text-foreground">
                {displayIdentifier}
              </div>
              {editingContract && !editingContract.numero && (
                <div className="text-xs text-muted-foreground mt-1">
                  O nº definitivo (CT-2026-XXXX) será gerado automaticamente ao avançar para &quot;Em elaboração&quot;.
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
            <label className="block">
              <span className="text-xs font-medium text-foreground">Situação formal</span>
              <select
                value={situacao}
                onChange={(e) => setSituacao(e.target.value as ContractStatus)}
                disabled={(Boolean(presetContinuityOriginId) && !editingContract) || emCadastro}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card disabled:opacity-70"
              >
                {presetContinuityOriginId && !editingContract && (
                  <option value="Solicitação pendente">Solicitação pendente</option>
                )}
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
                <option value="Em elaboração">Em elaboração</option>
                <option value="Em análise do cliente">Em análise do cliente</option>
                <option value="Pendente de assinatura">Pendente de assinatura</option>
                <option value="Assinado">Assinado</option>
                <option value="Vigente">Vigente</option>
                <option value="Em encerramento">Em encerramento</option>
                <option value="Encerrado">Encerrado</option>
              </select>
            </label>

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
                  <span className="text-xs font-medium text-foreground">Empresa contratante (EstOS)</span>
                  <select
                    value={empresaGrupo}
                    onChange={(e) => handleGroupCompanyChangeForSupplier(e.target.value as GroupCompany)}
                    className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                  >
                    <option value="EBCO">EBCO</option>
                    <option value="Techscan">Techscan</option>
                    <option value="Seabox">Seabox</option>
                  </select>
                </label>
              </>
            )}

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
            <label className="block">
              <span className="text-xs font-medium text-foreground">Gestor operacional</span>
              <input
                type="text"
                value={gestorOperacional}
                onChange={(e) => setGestorOperacional(e.target.value)}
                placeholder="A definir pelo Jurídico"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Valor total (R$)</span>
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
            Objeto Contratual e Condições Principais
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
              <span className="text-xs font-medium text-foreground">Resumo comercial / garantias</span>
              <input
                type="text"
                value={informacoesComerciaisResumo}
                onChange={(e) => setInformacoesComerciaisResumo(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
          </div>
        </section>

        {/* Itens para Fornecedor + Associação opcional a Equipamentos EstOS */}
        {tipoParte === 'Fornecedor' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Produtos, Serviços e Equipamentos (Associação opcional ao EstOS)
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
                  {itens.length > 1 && (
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

        {/* Vigência, Renovação e Reajuste */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            Vigência, Renovação e Reajuste
          </h3>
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
                onValueChange={setPrazoMeses}
                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Data de eficácia</span>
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
                value={renovacaoPermitida ? 'sim' : 'nao'}
                onChange={(e) => setRenovacaoPermitida(e.target.value === 'sim')}
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card"
              >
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
                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-input rounded-xl bg-card"
              >
                <option value="Não definido">Não definido</option>
                <option value="Mediante aditivo expresso">Mediante aditivo expresso</option>
                <option value="Automática">Automática</option>
                <option value="Não renovável">Não renovável</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Antecedência (dias)</span>
              <CampoNumerico
                min={0}
                value={prazoAntecedenciaDias}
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
        </section>
      </form>
    </Modal>
  );
};
