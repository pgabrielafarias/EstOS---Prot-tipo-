import React, { useEffect, useMemo, useState } from 'react';
import { Eye, FileSignature, Plus, Search, Truck, Users } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { ContractPartyType, ContractStatus } from '../../types/estos';
import { formatCurrency, formatDateBR } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ContractFormModal } from './ContractFormModal';

export const ContractsListView: React.FC = () => {
  const {
    contracts,
    proposals,
    nav,
    navigateTo,
    openContract,
    openProposal,
    openClient,
    openSupplier,
    clearPendingProposalForContract,
  } = useEstOS();

  const activeTab: ContractPartyType = nav.contractsTab;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ContractStatus>('Todos');
  const [modalOpen, setModalOpen] = useState(false);

  // If user clicked "Criar contrato" from an approved proposal, open modal automatically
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

  const clientCount = contracts.filter((c) => c.tipoParte === 'Cliente').length;
  const supplierCount = contracts.filter((c) => c.tipoParte === 'Fornecedor').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((c) => {
      if (c.tipoParte !== activeTab) return false;
      const matchesStatus = statusFilter === 'Todos' || c.situacao === statusFilter;
      const matchesSearch =
        !q ||
        c.numero.toLowerCase().includes(q) ||
        c.titulo.toLowerCase().includes(q) ||
        c.contratanteNome.toLowerCase().includes(q) ||
        c.contratadaNome.toLowerCase().includes(q) ||
        c.responsavelJuridico.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [contracts, activeTab, search, statusFilter]);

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
          onClick={() => navigateTo('juridico-contratos', { contractsTab: 'Cliente' })}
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
          onClick={() => navigateTo('juridico-contratos', { contractsTab: 'Fornecedor' })}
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

      {/* Search & Filters (NO KPI cards per spec!) */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Buscar contratos de ${activeTab === 'Cliente' ? 'clientes' : 'fornecedores'} por número, objeto, parte ou responsável...`}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'Todos' | ContractStatus)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="Todos">Todas as situações</option>
          <option value="Em elaboração">Em elaboração</option>
          <option value="Pendente de assinatura">Pendente de assinatura</option>
          <option value="Vigente">Vigente</option>
          <option value="Em encerramento">Em encerramento</option>
          <option value="Encerrado">Encerrado</option>
        </select>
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
                  return (
                    <tr key={ct.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1B56B5] whitespace-nowrap">
                        <button type="button" onClick={() => openContract(ct.id)} className="hover:underline">
                          {ct.numero}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => openContract(ct.id)}
                          className="text-left hover:text-[#1B56B5]"
                        >
                          {ct.titulo}
                        </button>
                        <div className="text-[11px] text-slate-500">{ct.tipoContrato}</div>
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
                          <span>{ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {activeTab === 'Cliente' ? (
                          originProp ? (
                            <button
                              type="button"
                              onClick={() => openProposal(originProp.id)}
                              className="font-mono text-[#1B56B5] hover:underline"
                            >
                              {originProp.numero}
                            </button>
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
                        {formatDateBR(ct.dataInicio)} a {formatDateBR(ct.dataTermino)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {ct.responsavelJuridico}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={ct.situacao} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openContract(ct.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Abrir</span>
                        </button>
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
