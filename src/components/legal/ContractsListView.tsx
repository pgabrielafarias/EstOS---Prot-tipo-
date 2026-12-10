import React, { useEffect, useMemo, useState } from 'react';
import { Eye, FileSignature, Plus, Search, Truck, UserCheck, Users, X } from 'lucide-react';
import { ContractExpiryFilter, useEstOS } from '../../context/EstOSContext';
import { ContractPartyType, ContractStatus, GroupCompany } from '../../types/estos';
import {
  daysUntil,
  formatCurrency,
  formatDateBR,
  getContractDisplayCode,
  hasValidDate,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ContractFormModal } from './ContractFormModal';

function matchesExpiryBucket(
  dataTermino: string,
  situacao: ContractStatus,
  bucket: ContractExpiryFilter
): boolean {
  if (bucket === 'todos') return true;
  if (
    situacao === 'Encerrado' ||
    situacao === 'Solicitação pendente' ||
    situacao === 'Em análise' ||
    !hasValidDate(dataTermino)
  ) {
    return false;
  }
  const days = daysUntil(dataTermino);
  if (bucket === 'vencidos') return days < 0;
  if (bucket === 'ate-30') return days >= 0 && days <= 30;
  if (bucket === '31-60') return days > 30 && days <= 60;
  if (bucket === '61-90') return days > 60 && days <= 90;
  if (bucket === 'acima-90') return days > 90;
  if (bucket === 'ate-90') return days >= 0 && days <= 90;
  return true;
}

const EXPIRY_LABELS: Record<ContractExpiryFilter, string> = {
  todos: 'Todos os prazos',
  vencidos: 'Vencidos (sem encerramento)',
  'ate-30': 'Vencimento em até 30 dias',
  '31-60': 'Vencimento de 31 a 60 dias',
  '61-90': 'Vencimento de 61 a 90 dias',
  'acima-90': 'Vencimento acima de 90 dias',
  'ate-90': 'Próximos do vencimento (até 90 dias)',
};

export const ContractsListView: React.FC = () => {
  const {
    contracts,
    proposals,
    opportunities,
    nav,
    navigateTo,
    openContract,
    openProposal,
    openClient,
    openSupplier,
    assumeContractRequest,
    clearPendingProposalForContract,
  } = useEstOS();

  const activeTab: ContractPartyType = nav.contractsTab;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ContractStatus>('Todos');
  const [companyFilter, setCompanyFilter] = useState<'Todas' | GroupCompany>('Todas');
  const [typeFilter, setTypeFilter] = useState<string>('Todos');
  const [expiryFilter, setExpiryFilter] = useState<ContractExpiryFilter>('todos');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setStatusFilter(nav.contractsStatusFilter || 'Todos');
    setCompanyFilter(nav.contractsCompanyFilter || 'Todas');
    setTypeFilter(nav.contractsTypeFilter || 'Todos');
    setExpiryFilter(nav.contractsExpiryFilter || 'todos');
  }, [
    nav.contractsStatusFilter,
    nav.contractsCompanyFilter,
    nav.contractsTypeFilter,
    nav.contractsExpiryFilter,
  ]);

  // Open modal automatically if pendingProposalIdForContract is set
  useEffect(() => {
    if (nav.pendingProposalIdForContract) {
      setModalOpen(true);
    }
  }, [nav.pendingProposalIdForContract]);

  const handleCloseModal = () => {
    setModalOpen(false);
    if (nav.pendingProposalIdForContract) {
      clearPendingProposalForContract();
    }
  };

  const baseMatches = (c: (typeof contracts)[number]) => {
    const q = search.trim().toLowerCase();
    const matchesStatus = statusFilter === 'Todos' || c.situacao === statusFilter;
    const matchesCompany = companyFilter === 'Todas' || c.empresaGrupo === companyFilter;
    const matchesType = typeFilter === 'Todos' || c.tipoContrato === typeFilter;
    const matchesExpiry = matchesExpiryBucket(c.dataTermino, c.situacao, expiryFilter);
    const originProp = c.propostaOrigemId
      ? proposals.find((p) => p.id === c.propostaOrigemId)
      : null;
    const originOpp = c.oportunidadeOrigemId
      ? opportunities.find((o) => o.id === c.oportunidadeOrigemId)
      : null;
    const matchesSearch =
      !q ||
      c.numero.toLowerCase().includes(q) ||
      (c.numeroSolicitacao || '').toLowerCase().includes(q) ||
      (originProp?.numero || '').toLowerCase().includes(q) ||
      (originOpp?.codigo || '').toLowerCase().includes(q) ||
      c.titulo.toLowerCase().includes(q) ||
      c.contratanteNome.toLowerCase().includes(q) ||
      c.contratadaNome.toLowerCase().includes(q) ||
      c.responsavelJuridico.toLowerCase().includes(q);
    return matchesStatus && matchesCompany && matchesType && matchesExpiry && matchesSearch;
  };

  const hasExtraFilters =
    statusFilter !== 'Todos' ||
    companyFilter !== 'Todas' ||
    typeFilter !== 'Todos' ||
    expiryFilter !== 'todos';

  const clientCount = contracts.filter((c) => c.tipoParte === 'Cliente' && baseMatches(c)).length;
  const supplierCount = contracts.filter(
    (c) => c.tipoParte === 'Fornecedor' && baseMatches(c)
  ).length;

  const filtered = useMemo(
    () => contracts.filter((c) => c.tipoParte === activeTab && baseMatches(c)),
    [contracts, activeTab, search, statusFilter, companyFilter, typeFilter, expiryFilter]
  );

  const switchPartyTab = (tab: ContractPartyType) => {
    navigateTo('juridico-contratos', {
      contractsTab: tab,
      contractsStatusFilter: statusFilter,
      contractsCompanyFilter: companyFilter,
      contractsTypeFilter: typeFilter,
      contractsExpiryFilter: expiryFilter,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>Contratos — Jurídico</span>
            <span aria-hidden="true">·</span>
            <span>Formalização e Acervo Contratual</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Gestão de Contratos
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>
            {activeTab === 'Cliente'
              ? 'Novo contrato de cliente'
              : 'Novo contrato de fornecedor'}
          </span>
        </button>
      </div>

      {/* Tabs Clientes / Fornecedores */}
      <div className="border-b border-slate-200 flex items-center gap-6">
        <button
          type="button"
          onClick={() => switchPartyTab('Cliente')}
          className={`py-2.5 text-sm font-medium border-b-2 inline-flex items-center gap-2 transition-colors ${
            activeTab === 'Cliente'
              ? 'border-[#1B56B5] text-[#1B56B5]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Clientes</span>
          <span className="text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded tabular-nums">
            {clientCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => switchPartyTab('Fornecedor')}
          className={`py-2.5 text-sm font-medium border-b-2 inline-flex items-center gap-2 transition-colors ${
            activeTab === 'Fornecedor'
              ? 'border-[#1B56B5] text-[#1B56B5]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Fornecedores</span>
          <span className="text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded tabular-nums">
            {supplierCount}
          </span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar ${activeTab === 'Cliente' ? 'contratos e solicitações de clientes' : 'contratos de fornecedores'} por nº, solicitação, proposta, objeto ou parte...`}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Todos' | ContractStatus)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
          >
            <option value="Todos">Todas as situações</option>
            <option value="Solicitação pendente">Solicitação pendente</option>
            <option value="Em análise">Em análise</option>
            <option value="Em elaboração">Em elaboração</option>
            <option value="Pendente de assinatura">Pendente de assinatura</option>
            <option value="Vigente">Vigente</option>
            <option value="Em encerramento">Em encerramento</option>
            <option value="Encerrado">Encerrado</option>
          </select>
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value as 'Todas' | GroupCompany)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
          >
            <option value="Todas">Todas as empresas</option>
            <option value="EBCO">EBCO</option>
            <option value="Techscan">Techscan</option>
            <option value="Seabox">Seabox</option>
          </select>
        </div>

        {/* Status quick-filter pills with clear differentiation of Solicitação pendente / Em análise */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          {(
            [
              'Todos',
              'Solicitação pendente',
              'Em análise',
              'Em elaboração',
              'Pendente de assinatura',
              'Vigente',
              'Em encerramento',
              'Encerrado',
            ] as const
          ).map((st) => {
            const count =
              st === 'Todos'
                ? contracts.filter((c) => c.tipoParte === activeTab).length
                : contracts.filter((c) => c.tipoParte === activeTab && c.situacao === st).length;
            if (activeTab === 'Fornecedor' && (st === 'Solicitação pendente' || st === 'Em análise') && count === 0) {
              return null;
            }
            const active = statusFilter === st;
            const isPendingAlert = st === 'Solicitação pendente' && count > 0;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                  active
                    ? 'bg-[#14366B] text-white border-[#14366B]'
                    : isPendingAlert
                    ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{st === 'Todos' ? 'Todos' : st}</span>
                <span
                  className={`text-[11px] tabular-nums px-1 rounded ${
                    active ? 'bg-white/20 text-white' : 'bg-white/80 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {hasExtraFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500">Filtros aplicados:</span>
            {typeFilter !== 'Todos' && (
              <button
                type="button"
                onClick={() => setTypeFilter('Todos')}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-[#1B56B5] border border-blue-200 rounded hover:bg-blue-100"
              >
                <span>Tipo: {typeFilter}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {expiryFilter !== 'todos' && (
              <button
                type="button"
                onClick={() => setExpiryFilter('todos')}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-[#1B56B5] border border-blue-200 rounded hover:bg-blue-100"
              >
                <span>{EXPIRY_LABELS[expiryFilter]}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStatusFilter('Todos');
                setCompanyFilter('Todas');
                setTypeFilter('Todos');
                setExpiryFilter('todos');
              }}
              className="text-slate-600 hover:text-slate-900 underline ml-1"
            >
              Limpar todos
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <FileSignature className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">Nenhum contrato encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Número</th>
                  <th className="py-3 px-4">Objeto</th>
                  <th className="py-3 px-4">
                    {activeTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}
                  </th>
                  <th className="py-3 px-4">
                    {activeTab === 'Cliente' ? 'Proposta de origem' : 'Contratante (EstOS)'}
                  </th>
                  <th className="py-3 px-4 text-right">Valor</th>
                  <th className="py-3 px-4">Vigência</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((ct) => {
                  const originProp = ct.propostaOrigemId
                    ? proposals.find((p) => p.id === ct.propostaOrigemId)
                    : null;
                  const originOpp = ct.oportunidadeOrigemId
                    ? opportunities.find((o) => o.id === ct.oportunidadeOrigemId)
                    : null;
                  const displayCode = getContractDisplayCode(ct);
                  const isRequestOnly = !ct.numero && Boolean(ct.numeroSolicitacao);
                  const hasValidityDates =
                    hasValidDate(ct.dataInicio) && hasValidDate(ct.dataTermino);

                  return (
                    <tr
                      key={ct.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        ct.situacao === 'Solicitação pendente' ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openContract(ct.id)}
                          className={`font-semibold hover:underline ${
                            isRequestOnly ? 'text-amber-800' : 'text-[#1B56B5]'
                          }`}
                        >
                          {displayCode}
                        </button>
                        {isRequestOnly ? (
                          <div className="font-sans text-[10px] text-amber-700 mt-0.5">
                            Solicitação CRM · Aguardando nº
                          </div>
                        ) : ct.numeroSolicitacao ? (
                          <div className="font-sans text-[10px] text-slate-400 mt-0.5">
                            Solic.: {ct.numeroSolicitacao}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => openContract(ct.id)}
                          className="text-left hover:text-[#1B56B5]"
                        >
                          {ct.titulo}
                        </button>
                        <div className="text-[11px] text-slate-500">
                          {ct.tipoContrato || 'Tipo contratual a definir pelo Jurídico'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {ct.tipoParte === 'Cliente' && ct.clienteId ? (
                          <button
                            type="button"
                            onClick={() => openClient(ct.clienteId!)}
                            className="hover:underline text-left font-medium"
                          >
                            {ct.contratanteNome}
                          </button>
                        ) : ct.tipoParte === 'Fornecedor' && ct.fornecedorId ? (
                          <button
                            type="button"
                            onClick={() => openSupplier(ct.fornecedorId!)}
                            className="hover:underline text-left font-medium"
                          >
                            {ct.contratadaNome}
                          </button>
                        ) : (
                          <span>
                            {ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {activeTab === 'Cliente' ? (
                          originProp ? (
                            <div>
                              <button
                                type="button"
                                onClick={() => openProposal(originProp.id)}
                                className="font-mono text-[#1B56B5] hover:underline"
                              >
                                {originProp.numero} ({ct.propostaVersaoAprovada || originProp.versao})
                              </button>
                              {originOpp && (
                                <div className="text-[11px] text-slate-500 font-mono">
                                  {originOpp.codigo}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">Legado / Direto</span>
                          )
                        ) : (
                          <span className="text-slate-700">{ct.empresaGrupo}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(ct.valorTotal)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {hasValidityDates ? (
                          `${formatDateBR(ct.dataInicio)} a ${formatDateBR(ct.dataTermino)}`
                        ) : (
                          <span className="text-slate-400 italic">Vigência a definir</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {ct.responsavelJuridico || (
                          <span className="text-slate-400 italic">Aguardando assunção</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={ct.situacao} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {ct.situacao === 'Solicitação pendente' && (
                            <button
                              type="button"
                              onClick={() => assumeContractRequest(ct.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Assumir</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openContract(ct.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Abrir</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ContractFormModal
        open={modalOpen}
        onClose={handleCloseModal}
        defaultPartyType={activeTab}
        presetProposalId={nav.pendingProposalIdForContract}
      />
    </div>
  );
};
