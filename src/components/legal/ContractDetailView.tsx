import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FilePlus2,
  FileText,
  Inbox,
  Info,
  MessageSquarePlus,
  Pencil,
  Plus,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  ContractAdjustment,
  ContractObligation,
  ContractStatus,
  ControlledDocument,
  ObligationDepartment,
} from '../../types/estos';
import {
  daysUntil,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  hasValidDate,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { ClosureChecklistModal } from './ClosureChecklistModal';
import { ContinuityAnalysisModal } from './ContinuityAnalysisModal';
import { ContractFormModal } from './ContractFormModal';
import { ControlledDocModal } from './ControlledDocModal';
import { ObligationCompleteModal } from './ObligationCompleteModal';

type ContractTab =
  | 'resumo'
  | 'dados'
  | 'itens'
  | 'arquivos'
  | 'documentos'
  | 'obrigacoes'
  | 'reajustes'
  | 'continuidade';

const CONTRACT_STEPS: ContractStatus[] = [
  'Em elaboração',
  'Pendente de assinatura',
  'Vigente',
  'Em encerramento',
  'Encerrado',
];

const CONTRACT_FULL_STEPS: ContractStatus[] = [
  'Solicitação pendente',
  'Em análise',
  'Em elaboração',
  'Pendente de assinatura',
  'Vigente',
  'Em encerramento',
  'Encerrado',
];

export const ContractDetailView: React.FC<{ contractId: string }> = ({ contractId }) => {
  const {
    contracts,
    proposals,
    opportunities,
    controlledDocs,
    obligations,
    adjustments,
    equipments,
    users,
    navigateTo,
    openProposal,
    openClient,
    openSupplier,
    openContract,
    assumeContractRequest,
    addContractComplementaryPending,
    toggleContractComplementaryPending,
    updateContractStatus,
    addContractAttachment,
    addObligation,
    updateAdjustment,
    notify,
  } = useEstOS();

  const contract = contracts.find((c) => c.id === contractId);

  const [activeTab, setActiveTab] = useState<ContractTab>('resumo');
  const [newPendingDesc, setNewPendingDesc] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [continuityOpen, setContinuityOpen] = useState(false);
  const [closureOpen, setClosureOpen] = useState(false);
  const [newContractOriginId, setNewContractOriginId] = useState<string | null>(null);
  const [selectedObligation, setSelectedObligation] = useState<ContractObligation | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<ControlledDocument | null>(null);

  // Attachment form
  const [attachName, setAttachName] = useState('');
  const [attachCat, setAttachCat] = useState('Minutas revisadas');
  const [attachVer, setAttachVer] = useState('v2.0');

  // New obligation modal
  const [newObrModal, setNewObrModal] = useState(false);
  const [obrDesc, setObrDesc] = useState('');
  const [obrDept, setObrDept] = useState<ObligationDepartment>('Jurídico');
  const [obrResp, setObrResp] = useState('Renata Moura');
  const [obrPrazo, setObrPrazo] = useState('2026-12-30');
  const [obrPer, setObrPer] = useState<ContractObligation['periodicidade']>('Única');
  const [obrExigeDoc, setObrExigeDoc] = useState(false);
  const [obrTipoDoc, setObrTipoDoc] = useState('Apólice de Seguro');

  // Adjustment modal
  const [editingAdj, setEditingAdj] = useState<ContractAdjustment | null>(null);
  const [adjPerc, setAdjPerc] = useState('4.85');
  const [adjStatus, setAdjStatus] = useState<ContractAdjustment['situacao']>('Concluído');
  const [adjObs, setAdjObs] = useState('');

  if (!contract) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm text-slate-600">Contrato não encontrado.</p>
        <button
          type="button"
          onClick={() => navigateTo('juridico-contratos')}
          className="mt-3 text-sm font-medium text-[#1B56B5] hover:underline"
        >
          Voltar para Gestão de Contratos
        </button>
      </div>
    );
  }

  const originProposal = contract.propostaOrigemId
    ? proposals.find((p) => p.id === contract.propostaOrigemId)
    : null;
  const originOpportunity = contract.oportunidadeOrigemId
    ? opportunities.find((o) => o.id === contract.oportunidadeOrigemId)
    : null;
  const originContinuityContract = contract.contratoOrigemContinuacaoId
    ? contracts.find((c) => c.id === contract.contratoOrigemContinuacaoId)
    : null;
  const successorContracts = contracts.filter(
    (c) => c.contratoOrigemContinuacaoId === contract.id
  );

  const contractDocs = controlledDocs.filter((d) => d.contratoId === contract.id);
  const contractObligations = obligations.filter((o) => o.contratoId === contract.id);
  const juridicoObligations = contractObligations.filter((o) => o.departamento === 'Jurídico');
  const otherDeptObligations = contractObligations.filter((o) => o.departamento !== 'Jurídico');
  const contractAdjustments = adjustments.filter((a) => a.contratoId === contract.id);

  const openCommercialPendings = (contract.pendenciasComercial || []).filter((p) => !p.resolvida);

  // Pendências calculation
  const pendingObls = contractObligations.filter((o) => o.situacao !== 'Concluída');
  const alertDocs = contractDocs.filter(
    (d) =>
      d.situacao === 'Vencido' ||
      d.situacao === 'Próximo do vencimento' ||
      d.situacao === 'Pendente de atualização'
  );
  const pendingAdjs = contractAdjustments.filter((a) => a.situacao === 'Pendente de análise');
  const pendenciasCount =
    pendingObls.length + alertDocs.length + pendingAdjs.length + openCommercialPendings.length;

  const isFromCrmIntake =
    Boolean(contract.numeroSolicitacao) ||
    contract.situacao === 'Solicitação pendente' ||
    contract.situacao === 'Em análise';
  const activeSteps = isFromCrmIntake ? CONTRACT_FULL_STEPS : CONTRACT_STEPS;
  const currentStepIdx = Math.max(0, activeSteps.indexOf(contract.situacao));
  const hasValidityDates =
    hasValidDate(contract.dataInicio) && hasValidDate(contract.dataTermino);
  const daysToEnd = hasValidityDates
    ? daysUntil(contract.dataTermino)
    : Number.POSITIVE_INFINITY;
  const displayCode = getContractDisplayCode(contract);
  const isPreContractStage =
    contract.situacao === 'Solicitação pendente' || contract.situacao === 'Em análise';

  const tabs: Array<{ id: ContractTab; label: string; count?: number }> = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'dados', label: 'Dados contratuais' },
    { id: 'itens', label: 'Produtos, serviços e equipamentos', count: contract.itens.length },
    { id: 'arquivos', label: 'Arquivos do contrato', count: contract.arquivos.length },
    { id: 'documentos', label: 'Documentos Controlados', count: contractDocs.length },
    { id: 'obrigacoes', label: 'Obrigações', count: contractObligations.length },
    { id: 'reajustes', label: 'Reajustes', count: contractAdjustments.length },
    { id: 'continuidade', label: 'Continuidade e aditivos', count: contract.aditivos.length },
  ];

  const handleStatusChange = (nextStatus: ContractStatus) => {
    if (nextStatus === 'Encerrado' && contract.situacao !== 'Encerrado') {
      notify({
        type: 'warning',
        title: 'Encerramento exige processo formal',
        description:
          'Um contrato não pode ser encerrado diretamente. Utilize a opção Encerramento na análise de Continuidade e conclua o checklist obrigatório.',
      });
      setContinuityOpen(true);
      return;
    }
    if (nextStatus === 'Em encerramento') {
      setContinuityOpen(true);
      return;
    }
    updateContractStatus(contract.id, nextStatus, 'Alteração manual da situação de formalização.');
  };

  const handleAddObligationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!obrDesc.trim()) return;
    addObligation({
      contratoId: contract.id,
      descricao: obrDesc.trim(),
      departamento: obrDept,
      responsavel: obrResp,
      prazo: obrPrazo,
      periodicidade: obrPer,
      situacao: 'Pendente',
      exigeDocumento: obrExigeDoc,
      tipoDocumentoExigido: obrExigeDoc ? obrTipoDoc : undefined,
    });
    setObrDesc('');
    setNewObrModal(false);
  };

  const handleSaveAdj = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdj) return;
    const perc = parseFloat(adjPerc) || 0;
    const novoValor =
      adjStatus === 'Concluído'
        ? editingAdj.valorAnterior * (1 + perc / 100)
        : undefined;
    updateAdjustment(editingAdj.id, {
      situacao: adjStatus,
      percentualAplicado: perc,
      valorNovo: novoValor,
      observacao: adjObs.trim() || undefined,
    });
    setEditingAdj(null);
  };

  return (
    <div className="space-y-5">
      {/* Header matching Reference 1 */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() =>
              navigateTo('juridico-contratos', { contractsTab: contract.tipoParte })
            }
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Gestão de Contratos · {contract.tipoParte === 'Cliente' ? 'Clientes' : 'Fornecedores'}
            </span>
          </button>

          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-100 border border-slate-200 rounded-md text-slate-600 shrink-0 mt-0.5">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-slate-900 tracking-tight">
                {contract.titulo}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="font-mono font-semibold text-slate-700">{displayCode}</span>
                {contract.numero && contract.numeroSolicitacao && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500">
                      Solicitação {contract.numeroSolicitacao}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{contract.tipoParte}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {contract.tipoParte === 'Cliente'
                    ? contract.contratanteNome
                    : contract.contratadaNome}
                </span>
                {originProposal && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => openProposal(originProposal.id)}
                      className="inline-flex items-center gap-1 text-[#1B56B5] font-medium hover:underline"
                    >
                      <span>
                        Proposta {originProposal.numero} (
                        {contract.propostaVersaoAprovada || originProposal.versao})
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </>
                )}
                {originOpportunity && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-600">
                      Oportunidade {originOpportunity.codigo}
                    </span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <StatusBadge status={contract.situacao} />
                <span className="text-xs text-slate-500">
                  Responsável jurídico:{' '}
                  <strong className="text-slate-700">
                    {contract.responsavelJuridico || 'A definir pelo Jurídico'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {contract.situacao === 'Solicitação pendente' && (
            <button
              type="button"
              onClick={() => assumeContractRequest(contract.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Assumir solicitação</span>
            </button>
          )}
          {contract.situacao !== 'Encerrado' && (
            <select
              aria-label="Alterar situação de formalização"
              value={contract.situacao}
              onChange={(e) => handleStatusChange(e.target.value as ContractStatus)}
              className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-md bg-white text-slate-700"
            >
              {isFromCrmIntake && (
                <>
                  <option
                    value="Solicitação pendente"
                    disabled={contract.situacao !== 'Solicitação pendente'}
                  >
                    Solicitação pendente
                  </option>
                  <option value="Em análise">Em análise</option>
                </>
              )}
              <option value="Em elaboração">Em elaboração</option>
              <option value="Pendente de assinatura">Pendente de assinatura</option>
              <option value="Vigente">Vigente</option>
              <option value="Em encerramento">Iniciar encerramento...</option>
              <option value="Encerrado">Encerrar (via checklist)</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{isPreContractStage ? 'Complementar dados' : 'Editar'}</span>
          </button>
          {contract.situacao !== 'Encerrado' && !isPreContractStage && (
            <button
              type="button"
              onClick={() =>
                contract.processoEncerramento ? setClosureOpen(true) : setContinuityOpen(true)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>
                {contract.processoEncerramento ? 'Checklist de encerramento' : 'Continuidade'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Top horizontal summary bar (Reference 1 style, single clean box) */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-2 md:grid-cols-5 gap-4">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {contract.tipoParte === 'Cliente' ? 'Cliente (Contratante)' : 'Fornecedor (Contratada)'}
          </div>
          {contract.tipoParte === 'Cliente' && contract.clienteId ? (
            <button
              type="button"
              onClick={() => openClient(contract.clienteId!)}
              className="text-sm font-medium text-[#1B56B5] hover:underline mt-0.5 text-left block truncate"
            >
              {contract.contratanteNome}
            </button>
          ) : contract.tipoParte === 'Fornecedor' && contract.fornecedorId ? (
            <button
              type="button"
              onClick={() => openSupplier(contract.fornecedorId!)}
              className="text-sm font-medium text-[#1B56B5] hover:underline mt-0.5 text-left block truncate"
            >
              {contract.contratadaNome}
            </button>
          ) : (
            <div className="text-sm font-medium text-slate-900 mt-0.5 truncate">
              {contract.tipoParte === 'Cliente' ? contract.contratanteNome : contract.contratadaNome}
            </div>
          )}
          <div className="text-xs text-slate-500 font-mono">
            {contract.tipoParte === 'Cliente' ? contract.contratanteCnpj : contract.contratadaCnpj}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Valor</div>
          <div className="text-sm font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
            {formatCurrency(contract.valorTotal)}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
            {contract.valorMensalEstimado
              ? `${formatCurrency(contract.valorMensalEstimado)} / mês`
              : contract.principaisCondicoesPagamento
              ? contract.principaisCondicoesPagamento.slice(0, 32)
              : 'Condição comercial na proposta'}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Vigência</div>
          <div className="text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
            {hasValidityDates
              ? `${formatDateBR(contract.dataInicio)} a ${formatDateBR(contract.dataTermino)}`
              : 'A definir pelo Jurídico'}
          </div>
          <div className="text-xs text-slate-500">
            {hasValidityDates ? (
              <>
                {contract.prazoMeses > 0 ? `${contract.prazoMeses} meses · ` : ''}
                {contract.situacao === 'Encerrado'
                  ? 'Encerrado'
                  : daysToEnd < 0
                  ? `${Math.abs(daysToEnd)}d após término`
                  : `${daysToEnd}d restantes`}
              </>
            ) : (
              'Pendente de definição jurídica'
            )}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Responsáveis
          </div>
          <div className="text-sm font-medium text-slate-900 mt-0.5">
            {contract.responsavelJuridico || 'A definir'}
          </div>
          <div className="text-xs text-slate-500">
            {contract.gestorOperacional
              ? `Gestor: ${contract.gestorOperacional}`
              : contract.responsavelComercialOrigem
              ? `Comercial: ${contract.responsavelComercialOrigem}`
              : 'Gestor a definir'}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Empresa / Origem
          </div>
          <div className="text-sm font-medium text-slate-900 mt-0.5">{contract.empresaGrupo}</div>
          <div className="text-xs text-slate-500 truncate">
            {originProposal
              ? `Proposta ${originProposal.numero}`
              : contract.tipoParte === 'Fornecedor'
              ? 'Cadastro direto Jurídico'
              : 'Contrato direto'}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                active
                  ? 'border-[#1B56B5] text-[#1B56B5]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="text-[11px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded tabular-nums">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: RESUMO (Reference 1 layout) */}
      {activeTab === 'resumo' && (
        <div className="space-y-5">
          {/* CRM Intake & Legal Analysis Workspace for Solicitação pendente / Em análise */}
          {isPreContractStage && (
            <div
              className={`rounded-lg border p-5 space-y-4 ${
                contract.situacao === 'Solicitação pendente'
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-blue-50/60 border-blue-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-md shrink-0 ${
                      contract.situacao === 'Solicitação pendente'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-[#1B56B5]'
                    }`}
                  >
                    <Inbox className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {contract.situacao === 'Solicitação pendente'
                        ? 'Solicitação recebida do CRM aguardando triagem jurídica'
                        : 'Solicitação em análise e complementação jurídica'}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {contract.dataEncaminhamento
                        ? `Encaminhada em ${formatDateTimeBR(contract.dataEncaminhamento)} por ${
                            contract.responsavelEncaminhamento || 'Comercial'
                          }. `
                        : ''}
                      {contract.dataAprovacaoProposta
                        ? `Proposta aprovada em ${formatDateBR(contract.dataAprovacaoProposta)}.`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {contract.situacao === 'Solicitação pendente' ? (
                    <button
                      type="button"
                      onClick={() => assumeContractRequest(contract.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Assumir solicitação e iniciar análise</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Complementar dados contratuais</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateContractStatus(
                            contract.id,
                            'Em elaboração',
                            'Solicitação analisada pelo Jurídico e avançada para elaboração contratual.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
                      >
                        <span>Avançar para Em elaboração (gerar nº)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Commercial data received vs Legal complementation checklist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-1.5">
                  <div className="font-semibold text-slate-800">
                    Informações comerciais recebidas do CRM
                  </div>
                  <div className="text-slate-600">
                    <strong>Proposta / Versão:</strong>{' '}
                    {originProposal
                      ? `${originProposal.numero} (${contract.propostaVersaoAprovada || originProposal.versao})`
                      : '—'}
                    {originOpportunity ? ` · Opp. ${originOpportunity.codigo}` : ''}
                  </div>
                  <div className="text-slate-600">
                    <strong>Condições de pagamento:</strong>{' '}
                    {contract.principaisCondicoesPagamento || 'Não informado na proposta'}
                  </div>
                  {contract.prazosEntregaComercial && (
                    <div className="text-slate-600">
                      <strong>Prazos de entrega:</strong> {contract.prazosEntregaComercial}
                    </div>
                  )}
                  {contract.garantiasComercial && (
                    <div className="text-slate-600">
                      <strong>Garantias comerciais:</strong> {contract.garantiasComercial}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-2">
                  <div className="font-semibold text-slate-800">
                    Complementações jurídicas pendentes (sem presunção automática)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Tipo contratual', ok: Boolean(contract.tipoContrato) },
                      {
                        label: 'Vigência (início/término)',
                        ok: hasValidDate(contract.dataInicio) && hasValidDate(contract.dataTermino),
                      },
                      {
                        label: 'Signatários',
                        ok: contract.representantesContratante.length > 0,
                      },
                      { label: 'Gestor operacional', ok: Boolean(contract.gestorOperacional) },
                      {
                        label: 'Renovação / Reajuste',
                        ok:
                          contract.modalidadeRenovacao !== 'Não definido' ||
                          contract.periodicidadeReajuste !== 'Não definido',
                      },
                    ].map((chk) => (
                      <span
                        key={chk.label}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] ${
                          chk.ok
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        <span>{chk.ok ? '✓' : '○'}</span>
                        <span>{chk.label}</span>
                      </span>
                    ))}
                  </div>

                  {/* Request complementation from Commercial */}
                  <div className="pt-1 border-t border-slate-100 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newPendingDesc}
                        onChange={(e) => setNewPendingDesc(e.target.value)}
                        placeholder="Solicitar informação complementar ao Comercial..."
                        className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newPendingDesc.trim()) return;
                          addContractComplementaryPending(contract.id, newPendingDesc);
                          setNewPendingDesc('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 shrink-0"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>Registrar pendência</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left column (Status do contrato + Objeto) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Status stepper */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Status do contrato</h2>
                <StatusBadge status={contract.situacao} />
              </div>

              <div className="pt-2 pb-1">
                <div className="flex items-center justify-between relative">
                  <div className="absolute left-4 right-4 top-2.5 h-0.5 bg-slate-200 -z-0" />
                  <div
                    className="absolute left-4 top-2.5 h-0.5 bg-emerald-600 -z-0 transition-all"
                    style={{
                      width: `${(currentStepIdx / Math.max(1, activeSteps.length - 1)) * 92}%`,
                    }}
                  />
                  {activeSteps.map((step, idx) => {
                    const reached = idx <= currentStepIdx;
                    return (
                      <div key={step} className="flex flex-col items-center z-10 max-w-[105px] text-center">
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            reached
                              ? 'bg-emerald-600 border-emerald-600'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {reached && <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <span
                          className={`text-[11px] mt-1.5 leading-tight ${
                            idx === currentStepIdx
                              ? 'font-semibold text-slate-900'
                              : 'text-slate-500'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-start gap-2.5 text-xs text-slate-600">
                <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">
                    {contract.situacao === 'Solicitação pendente'
                      ? 'Solicitação encaminhada pelo Comercial aguardando assunção.'
                      : contract.situacao === 'Em análise'
                      ? 'Em análise jurídica antes da geração do número definitivo.'
                      : contract.situacao === 'Encerrado'
                      ? 'Contrato arquivado.'
                      : contract.situacao === 'Em encerramento'
                      ? 'Encerramento em andamento.'
                      : contract.situacao === 'Vigente'
                      ? 'Contrato em execução regular.'
                      : 'Contrato em fase de formalização.'}
                  </strong>{' '}
                  {isPreContractStage
                    ? 'A numeração definitiva do contrato (CT-2026-XXXX) é gerada automaticamente ao avançar para Em elaboração.'
                    : 'O vencimento da data não encerra o contrato automaticamente; o encerramento exige fluxo formal com checklist.'}
                </div>
              </div>
            </div>

            {/* Objeto */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Objeto e Referência Comercial</h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {contract.descricaoFormal || contract.titulo}
              </p>
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-slate-500">Tipo contratual</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {contract.tipoContrato || 'A definir pelo Jurídico'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Origem</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {originProposal ? (
                      <button
                        type="button"
                        onClick={() => openProposal(originProposal.id)}
                        className="text-[#1B56B5] hover:underline inline-flex items-center gap-1"
                      >
                        <span>
                          Proposta {originProposal.numero} (
                          {contract.propostaVersaoAprovada || originProposal.versao})
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    ) : (
                      'Cadastro manual Jurídico'
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Condição comercial principal</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {contract.principaisCondicoesPagamento || 'A definir'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column (Pendências + Próximos vencimentos) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">Pendências</h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 tabular-nums">
                  {pendenciasCount}
                </span>
              </div>

              {(contract.pendenciasComercial || []).length > 0 && (
                <div className="space-y-2 mb-2.5 text-xs">
                  {(contract.pendenciasComercial || []).map((pend) => (
                    <div
                      key={pend.id}
                      className={`p-2.5 border rounded flex items-start justify-between gap-2 ${
                        pend.resolvida
                          ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div>
                        <div className={`font-medium ${pend.resolvida ? 'line-through' : ''}`}>
                          {pend.descricao}
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          Comercial · {pend.usuario} · {formatDateTimeBR(pend.data)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleContractComplementaryPending(contract.id, pend.id)}
                        className="text-[11px] font-medium underline shrink-0"
                      >
                        {pend.resolvida ? 'Reabrir' : 'Atendida'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {pendenciasCount === 0 && (contract.pendenciasComercial || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 space-y-1.5">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                  <p>Nenhuma pendência identificada</p>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {pendingObls.map((o) => (
                    <div
                      key={o.id}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{o.descricao}</div>
                        <div className="text-slate-500 mt-0.5">
                          [{o.departamento}] · Prazo {formatDateBR(o.prazo)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('obrigacoes')}
                        className="text-[#1B56B5] font-medium hover:underline shrink-0"
                      >
                        Ver
                      </button>
                    </div>
                  ))}
                  {alertDocs.map((d) => (
                    <div
                      key={d.id}
                      className="p-2.5 bg-amber-50 border border-amber-200 rounded flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-amber-900">{d.documento}</div>
                        <div className="text-amber-700 mt-0.5">
                          {d.situacao} · Venc. {formatDateBR(d.vencimento)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(d)}
                        className="text-amber-900 font-medium underline shrink-0"
                      >
                        Tratar
                      </button>
                    </div>
                  ))}
                  {pendingAdjs.map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 bg-blue-50 border border-blue-200 rounded flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-blue-900">
                          Reajuste {a.indice} pendente
                        </div>
                        <div className="text-blue-700 mt-0.5">
                          Data-base {formatDateBR(a.dataBase)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('reajustes')}
                        className="text-[#1B56B5] font-medium underline shrink-0"
                      >
                        Analisar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Próximos vencimentos</h2>
              {contract.situacao === 'Encerrado' ||
              (!hasValidDate(contract.dataTermino) &&
                contractAdjustments.length === 0 &&
                contractDocs.length === 0) ? (
                <div className="py-6 text-center text-xs text-slate-500 space-y-1.5">
                  <CalendarClock className="w-6 h-6 text-slate-400 mx-auto" />
                  <p>
                    {contract.situacao === 'Encerrado'
                      ? 'Sem vencimentos futuros'
                      : 'Vigência e vencimentos ainda não definidos'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {hasValidDate(contract.dataTermino) && (
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600">Término da vigência</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {formatDateBR(contract.dataTermino)}
                      </span>
                    </div>
                  )}
                  {contractAdjustments
                    .filter((a) => a.situacao !== 'Concluído')
                    .map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between py-1.5 border-b border-slate-100"
                      >
                        <span className="text-slate-600">Reajuste ({a.indice})</span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {formatDateBR(a.proximoReajuste)}
                        </span>
                      </div>
                    ))}
                  {contractDocs
                    .filter((d) => d.situacao !== 'Baixado' && d.situacao !== 'Cancelado')
                    .map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0"
                      >
                        <span className="text-slate-600 truncate pr-2">{d.tipo}</span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                          {formatDateBR(d.vencimento)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: DADOS CONTRATUAIS */}
      {activeTab === 'dados' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Partes e Representantes Legais</h2>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
              <div className="font-semibold text-slate-700">Contratante</div>
              <div className="text-slate-900 font-medium">{contract.contratanteNome}</div>
              <div className="font-mono text-slate-500">CNPJ: {contract.contratanteCnpj}</div>
              {contract.representantesContratante.map((r, i) => (
                <div key={i} className="text-slate-600 pt-1">
                  {r.tipo}: <strong>{r.nome}</strong> ({r.cargo})
                </div>
              ))}
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
              <div className="font-semibold text-slate-700">Contratada</div>
              <div className="text-slate-900 font-medium">{contract.contratadaNome}</div>
              <div className="font-mono text-slate-500">CNPJ: {contract.contratadaCnpj}</div>
              {contract.representantesContratada.map((r, i) => (
                <div key={i} className="text-slate-600 pt-1">
                  {r.tipo}: <strong>{r.nome}</strong> ({r.cargo})
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Vigência, Renovação e Reajuste
            </h2>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-slate-500">Início / Término</dt>
                <dd className="font-medium text-slate-900 tabular-nums mt-0.5">
                  {hasValidityDates
                    ? `${formatDateBR(contract.dataInicio)} a ${formatDateBR(contract.dataTermino)}`
                    : 'A definir pelo Jurídico'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Prazo / Data de eficácia</dt>
                <dd className="font-medium text-slate-900 tabular-nums mt-0.5">
                  {contract.prazoMeses > 0 ? `${contract.prazoMeses} meses` : 'Prazo a definir'} · Eficácia{' '}
                  {hasValidDate(contract.dataEficacia) ? formatDateBR(contract.dataEficacia) : 'A definir'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Renovação</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {contract.modalidadeRenovacao === 'Não definido'
                    ? 'Não definido'
                    : `${contract.renovacaoPermitida ? 'Permitida' : 'Não permitida'} (${contract.modalidadeRenovacao})`}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Antecedência de aviso</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {contract.prazoAntecedenciaDias > 0
                    ? `${contract.prazoAntecedenciaDias} dias`
                    : 'A definir'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Índice e periodicidade</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {contract.indiceReajuste || 'Não definido'} · {contract.periodicidadeReajuste}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Data-base de reajuste</dt>
                <dd className="font-medium text-slate-900 tabular-nums mt-0.5">
                  {hasValidDate(contract.dataBaseReajuste)
                    ? formatDateBR(contract.dataBaseReajuste)
                    : 'Não definida'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900">Rescisão</h3>
              <p>
                <strong className="text-slate-700">Condições:</strong>{' '}
                {contract.condicoesRescisao || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-slate-700">Motivos:</strong>{' '}
                {contract.motivosRescisao || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-slate-700">Procedimentos:</strong>{' '}
                {contract.procedimentosRescisao || 'A definir pelo Jurídico'}
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900">Penalidades e Condições Comerciais</h3>
              <p>
                <strong className="text-slate-700">Multas:</strong>{' '}
                {contract.multasPenalidades || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-slate-700">Aplicação:</strong>{' '}
                {contract.condicoesAplicacaoPenalidades || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-slate-700">Resumo comercial:</strong>{' '}
                {contract.informacoesComerciaisResumo || 'Conforme proposta comercial'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRODUTOS, SERVIÇOS E EQUIPAMENTOS */}
      {activeTab === 'itens' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Escopo Contratado — Produtos, Serviços e Equipamentos
              </h2>
              <p className="text-xs text-slate-500">
                {originProposal
                  ? `Escopo resumido herdado da proposta ${originProposal.numero} (sem duplicação integral da proposta).`
                  : 'Itens contratados diretamente pelo Jurídico com associação opcional a equipamentos do EstOS.'}
              </p>
            </div>
            {originProposal && (
              <button
                type="button"
                onClick={() => openProposal(originProposal.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
              >
                <span>Abrir proposta comercial {originProposal.numero}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {contract.itens.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhum item detalhado cadastrado neste contrato.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Categoria</th>
                  <th className="py-2.5 px-4">Descrição / Equipamento EstOS</th>
                  <th className="py-2.5 px-4 text-right">Qtd</th>
                  <th className="py-2.5 px-4">UN</th>
                  <th className="py-2.5 px-4 text-right">Valor unitário</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {contract.itens.map((it) => {
                  const eq = equipments.find((e) => e.id === it.equipamentoEstOSId);
                  const total =
                    it.quantidade * it.valorUnitario * (1 - (it.descontoPercentual || 0) / 100);
                  return (
                    <tr key={it.id}>
                      <td className="py-2.5 px-4 text-xs font-medium text-slate-700">{it.categoria}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{it.descricao}</div>
                        {eq && (
                          <div className="text-xs text-[#1B56B5] mt-0.5">
                            Equipamento EstOS vinculado: {eq.patrimonio} · {eq.nome} ({eq.unidade})
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{it.quantidade}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{it.unidade}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(it.valorUnitario)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatCurrency(total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 4: ARQUIVOS DO CONTRATO */}
      {activeTab === 'arquivos' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Documentos Vinculados ao Contrato (Versionamento Preservado)
            </h2>
            <p className="text-xs text-slate-500">
              Minutas iniciais, revisadas, contrato assinado e aditivos. Anexos são simulados localmente sem sobrescrever versões anteriores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end p-3 bg-slate-50 border border-slate-200 rounded-md">
            <label className="md:col-span-5 block">
              <span className="text-xs font-medium text-slate-700">Nome do arquivo (simulado)</span>
              <input
                type="text"
                value={attachName}
                onChange={(e) => setAttachName(e.target.value)}
                placeholder="Ex.: CT-2026-0032_Minuta_Final.docx"
                className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="md:col-span-3 block">
              <span className="text-xs font-medium text-slate-700">Categoria</span>
              <select
                value={attachCat}
                onChange={(e) => setAttachCat(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded"
              >
                <option value="Minuta inicial">Minuta inicial</option>
                <option value="Minutas revisadas">Minutas revisadas</option>
                <option value="Contrato final">Contrato final</option>
                <option value="Contrato assinado">Contrato assinado</option>
                <option value="Aditivos">Aditivos</option>
                <option value="Documentos complementares">Documentos complementares</option>
              </select>
            </label>
            <label className="md:col-span-2 block">
              <span className="text-xs font-medium text-slate-700">Versão</span>
              <input
                type="text"
                value={attachVer}
                onChange={(e) => setAttachVer(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (!attachName.trim()) return;
                addContractAttachment(contract.id, {
                  nome: attachName.trim(),
                  categoria: attachCat,
                  versao: attachVer.trim() || 'v1.0',
                  tamanho: '950 KB',
                });
                setAttachName('');
              }}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Anexar</span>
            </button>
          </div>

          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2 px-3">Arquivo</th>
                <th className="py-2 px-3">Categoria</th>
                <th className="py-2 px-3">Versão</th>
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3">Usuário</th>
                <th className="py-2 px-3 text-right">Tamanho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contract.arquivos.map((arq) => (
                <tr key={arq.id}>
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    {arq.nome}
                    <span className="ml-2 text-[11px] font-normal text-slate-400">
                      (simulado local)
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">{arq.categoria}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-700">{arq.versao}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 tabular-nums">
                    {formatDateBR(arq.dataUpload)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">{arq.usuario}</td>
                  <td className="py-2.5 px-3 text-right text-xs text-slate-500 tabular-nums">
                    {arq.tamanho}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: DOCUMENTOS CONTROLADOS */}
      {activeTab === 'documentos' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Documentos Controlados Vinculados
              </h2>
              <p className="text-xs text-slate-500">
                Apólices, ARTs, licenças e garantias com ciclo de vida próprio (renovação, substituição e baixa)
              </p>
            </div>
          </div>
          {contractDocs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhum documento controlado vinculado. Conclua uma obrigação documental na aba Obrigações para demonstrar a geração automática.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Documento</th>
                  <th className="py-2.5 px-4">Tipo</th>
                  <th className="py-2.5 px-4">Número</th>
                  <th className="py-2.5 px-4">Emissão</th>
                  <th className="py-2.5 px-4">Vencimento</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {contractDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {doc.documento}
                      {doc.obrigacaoOrigemId && (
                        <div className="text-[11px] text-blue-700">
                          Gerado automaticamente a partir de obrigação
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{doc.tipo}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700">{doc.numero}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 tabular-nums">
                      {formatDateBR(doc.emissao)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 tabular-nums">
                      {formatDateBR(doc.vencimento)}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={doc.situacao} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(doc)}
                        className="px-2.5 py-1 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                      >
                        Gerenciar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 6: OBRIGAÇÕES */}
      {activeTab === 'obrigacoes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Obrigações Contratuais</h2>
              <p className="text-xs text-slate-500">
                Obrigações do Jurídico aparecem também em Controle &gt; Obrigações; tarefas operacionais de outros departamentos ficam apenas neste contrato.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewObrModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova obrigação</span>
            </button>
          </div>

          {/* Jurídico Obligations */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              Obrigações de responsabilidade do Jurídico ({juridicoObligations.length})
            </div>
            {juridicoObligations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Nenhuma obrigação jurídica registrada.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Obrigação</th>
                    <th className="py-2.5 px-4">Responsável</th>
                    <th className="py-2.5 px-4">Prazo</th>
                    <th className="py-2.5 px-4">Periodicidade</th>
                    <th className="py-2.5 px-4">Situação</th>
                    <th className="py-2.5 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {juridicoObligations.map((obr) => {
                    const genDoc = obr.documentoGeradoId
                      ? controlledDocs.find((d) => d.id === obr.documentoGeradoId)
                      : null;
                    return (
                      <tr key={obr.id}>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{obr.descricao}</div>
                          {obr.exigeDocumento && (
                            <div className="text-[11px] text-[#1B56B5] mt-0.5">
                              Exige documento: {obr.tipoDocumentoExigido}
                              {genDoc && ` → Gerado: ${genDoc.numero}`}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{obr.responsavel}</td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                          {formatDateBR(obr.prazo)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{obr.periodicidade}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={obr.situacao} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          {obr.situacao !== 'Concluída' ? (
                            <button
                              type="button"
                              onClick={() => setSelectedObligation(obr)}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
                            >
                              Executar / Concluir
                            </button>
                          ) : genDoc ? (
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(genDoc)}
                              className="text-xs font-medium text-[#1B56B5] hover:underline"
                            >
                              Abrir doc. gerado
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Concluída em {formatDateBR(obr.dataConclusao)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Other Departments Obligations */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              Obrigações operacionais de outros departamentos ({otherDeptObligations.length}) — Não exibidas na fila operacional do Jurídico
            </div>
            {otherDeptObligations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Nenhuma obrigação de outro departamento registrada neste contrato.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Obrigação</th>
                    <th className="py-2.5 px-4">Departamento</th>
                    <th className="py-2.5 px-4">Responsável</th>
                    <th className="py-2.5 px-4">Prazo</th>
                    <th className="py-2.5 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {otherDeptObligations.map((obr) => (
                    <tr key={obr.id}>
                      <td className="py-2.5 px-4 font-medium text-slate-800">{obr.descricao}</td>
                      <td className="py-2.5 px-4 text-xs font-medium text-slate-700">
                        {obr.departamento}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{obr.responsavel}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 tabular-nums">
                        {formatDateBR(obr.prazo)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={obr.situacao} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: REAJUSTES */}
      {activeTab === 'reajustes' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Histórico e Programação de Reajustes</h2>
          </div>
          {contractAdjustments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Contrato sem programação de reajuste.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Índice</th>
                  <th className="py-2.5 px-4">Data-base</th>
                  <th className="py-2.5 px-4 text-right">Valor base</th>
                  <th className="py-2.5 px-4 text-right">Novo valor</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4">Responsável</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {contractAdjustments.map((adj) => (
                  <tr key={adj.id}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {adj.indice}
                      {adj.percentualAplicado ? ` (${adj.percentualAplicado}%)` : ''}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 tabular-nums">
                      {formatDateBR(adj.dataBase)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {formatCurrency(adj.valorAnterior)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                      {adj.valorNovo ? formatCurrency(adj.valorNovo) : '—'}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={adj.situacao} />
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{adj.responsavel}</td>
                    <td className="py-2.5 px-4 text-right">
                      {adj.situacao !== 'Concluído' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAdj(adj);
                            setAdjPerc('4.85');
                            setAdjStatus('Concluído');
                            setAdjObs('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Formalizar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 8: CONTINUIDADE E ADITIVOS */}
      {activeTab === 'continuidade' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Decisão de continuidade atual</div>
              <div className="flex items-center gap-2.5 mt-1">
                <StatusBadge status={contract.decisaoContinuidade} />
                {contract.decisaoContinuidadeNota && (
                  <span className="text-sm text-slate-700">{contract.decisaoContinuidadeNota}</span>
                )}
              </div>
              {originContinuityContract && (
                <div className="text-xs text-slate-500 mt-2">
                  Originado da continuidade do contrato:{' '}
                  <button
                    type="button"
                    onClick={() => openContract(originContinuityContract.id)}
                    className="font-mono text-[#1B56B5] hover:underline"
                  >
                    {originContinuityContract.numero}
                  </button>
                </div>
              )}
              {successorContracts.length > 0 && (
                <div className="text-xs text-slate-500 mt-1">
                  Substituído pelo novo contrato:{' '}
                  {successorContracts.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => openContract(sc.id)}
                      className="font-mono text-[#1B56B5] hover:underline mr-2"
                    >
                      {sc.numero}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {contract.processoEncerramento && (
                <button
                  type="button"
                  onClick={() => setClosureOpen(true)}
                  className="px-3.5 py-2 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100"
                >
                  Abrir Checklist de Encerramento
                </button>
              )}
              {contract.situacao !== 'Encerrado' && (
                <button
                  type="button"
                  onClick={() => setContinuityOpen(true)}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
                >
                  Iniciar Análise de Continuidade
                </button>
              )}
            </div>
          </div>

          {/* Aditivos */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">Termos Aditivos Registrados</h2>
            </div>
            {contract.aditivos.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Nenhum termo aditivo vinculado a este contrato.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Identificação</th>
                    <th className="py-2.5 px-4">Finalidade</th>
                    <th className="py-2.5 px-4">Objeto</th>
                    <th className="py-2.5 px-4">Documento</th>
                    <th className="py-2.5 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {contract.aditivos.map((ad) => (
                    <tr key={ad.id}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{ad.identificacao}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-700">{ad.finalidade}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{ad.objeto}</td>
                      <td className="py-2.5 px-4 text-xs font-mono text-slate-600">
                        {ad.documentoVinculado}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={ad.situacaoFormalizacao} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Histórico completo do contrato */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Histórico do Contrato</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {contract.historico.map((h) => (
                <div key={h.id} className="py-2 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-medium text-slate-900">{h.acao}</span>
                    {h.detalhe && <span className="text-slate-600"> — {h.detalhe}</span>}
                  </div>
                  <span className="text-slate-400 tabular-nums">
                    {h.usuario} · {formatDateTimeBR(h.data)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ContractFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        defaultPartyType={contract.tipoParte}
        editingContract={contract}
      />

      <ContractFormModal
        open={Boolean(newContractOriginId)}
        onClose={() => setNewContractOriginId(null)}
        defaultPartyType={contract.tipoParte}
        presetContinuityOriginId={newContractOriginId}
      />

      <ContinuityAnalysisModal
        open={continuityOpen}
        onClose={() => setContinuityOpen(false)}
        contractId={contract.id}
        onChooseNewContract={(originId) => setNewContractOriginId(originId)}
        onChooseOpenClosure={() => setClosureOpen(true)}
      />

      <ClosureChecklistModal
        open={closureOpen}
        onClose={() => setClosureOpen(false)}
        contractId={contract.id}
      />

      <ObligationCompleteModal
        open={Boolean(selectedObligation)}
        onClose={() => setSelectedObligation(null)}
        obligation={selectedObligation}
      />

      <ControlledDocModal
        open={Boolean(selectedDoc)}
        onClose={() => setSelectedDoc(null)}
        doc={selectedDoc}
      />

      {/* New Obligation Modal */}
      <Modal
        open={newObrModal}
        onClose={() => setNewObrModal(false)}
        title="Cadastrar Obrigação Contratual"
        subtitle={displayCode}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setNewObrModal(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="new-obr-form"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md"
            >
              Salvar obrigação
            </button>
          </>
        }
      >
        <form id="new-obr-form" onSubmit={handleAddObligationSubmit} className="space-y-3.5">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Descrição da obrigação *</span>
            <input
              type="text"
              value={obrDesc}
              onChange={(e) => setObrDesc(e.target.value)}
              placeholder="Ex.: Providenciar renovação de seguro garantia"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Departamento responsável</span>
              <select
                value={obrDept}
                onChange={(e) => setObrDept(e.target.value as ObligationDepartment)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="Jurídico">Jurídico</option>
                <option value="Engenharia">Engenharia</option>
                <option value="Operações">Operações</option>
                <option value="Financeiro">Financeiro</option>
                <option value="Comercial">Comercial</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Responsável</span>
              <select
                value={obrResp}
                onChange={(e) => setObrResp(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.nome}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Prazo</span>
              <input
                type="date"
                value={obrPrazo}
                onChange={(e) => setObrPrazo(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Periodicidade</span>
              <select
                value={obrPer}
                onChange={(e) =>
                  setObrPer(e.target.value as ContractObligation['periodicidade'])
                }
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="Única">Única</option>
                <option value="Mensal">Mensal</option>
                <option value="Trimestral">Trimestral</option>
                <option value="Anual">Anual</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={obrExigeDoc}
              onChange={(e) => setObrExigeDoc(e.target.checked)}
            />
            <span>Exige emissão/anexo de Documento Controlado ao concluir</span>
          </label>
          {obrExigeDoc && (
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Tipo de documento exigido</span>
              <select
                value={obrTipoDoc}
                onChange={(e) => setObrTipoDoc(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="Apólice de Seguro">Apólice de Seguro</option>
                <option value="ART">ART</option>
                <option value="Licença Técnica">Licença Técnica</option>
                <option value="Garantia Contratual">Garantia Contratual</option>
                <option value="Certidão / Alvará">Certidão / Alvará</option>
              </select>
            </label>
          )}
        </form>
      </Modal>

      {/* Formalize adjustment modal */}
      <Modal
        open={Boolean(editingAdj)}
        onClose={() => setEditingAdj(null)}
        title="Analisar e Formalizar Reajuste"
        subtitle={editingAdj ? `${displayCode} · Índice ${editingAdj.indice}` : ''}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingAdj(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="adj-form"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md"
            >
              Salvar reajuste
            </button>
          </>
        }
      >
        {editingAdj && (
          <form id="adj-form" onSubmit={handleSaveAdj} className="space-y-3.5">
            <div className="text-xs text-slate-600 p-3 bg-slate-50 border border-slate-200 rounded">
              Valor atual: <strong className="font-mono">{formatCurrency(editingAdj.valorAnterior)}</strong> ·
              Data-base: <strong>{formatDateBR(editingAdj.dataBase)}</strong>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Percentual (%)</span>
                <input
                  type="number"
                  step="0.01"
                  value={adjPerc}
                  onChange={(e) => setAdjPerc(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Situação</span>
                <select
                  value={adjStatus}
                  onChange={(e) =>
                    setAdjStatus(e.target.value as ContractAdjustment['situacao'])
                  }
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="Pendente de análise">Pendente de análise</option>
                  <option value="Em formalização">Em formalização</option>
                  <option value="Concluído">Concluído (aplicar ao contrato)</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Observação / Instrumento</span>
              <input
                type="text"
                value={adjObs}
                onChange={(e) => setAdjObs(e.target.value)}
                placeholder="Ex.: Apostilamento nº 01/2026"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </label>
          </form>
        )}
      </Modal>
    </div>
  );
};
