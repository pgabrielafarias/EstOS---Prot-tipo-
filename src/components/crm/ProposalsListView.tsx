import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Eye, FileSpreadsheet, Plus, Search } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { GroupCompany, ProposalStatus } from '../../types/estos';
import {
  calculateProposalItemsTotal,
  formatCurrency,
  formatDateBR,
  getContractDisplayCode,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ProposalFormModal } from './ProposalFormModal';

type ProposalFilterType = 'Todas' | 'AprovadaSemContrato' | ProposalStatus;

export const ProposalsListView: React.FC = () => {
  const { proposals, clients, opportunities, contracts, nav, openProposal, openClient, openContract } =
    useEstOS();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProposalFilterType>('Todas');
  const [companyFilter, setCompanyFilter] = useState<'Todas' | GroupCompany>('Todas');
  const [sortBy, setSortBy] = useState<'data' | 'valor'>('data');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setStatusFilter(nav.proposalFilterPreset || 'Todas');
    setCompanyFilter(nav.proposalCompanyFilter || 'Todas');
  }, [nav.proposalFilterPreset, nav.proposalCompanyFilter]);

  const linkedProposalIds = useMemo(
    () => new Set(contracts.map((c) => c.propostaOrigemId).filter(Boolean) as string[]),
    [contracts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proposals
      .filter((p) => {
        const cli = clients.find((c) => c.id === p.clienteId);
        const opp = opportunities.find((o) => o.id === p.oportunidadeId);
        const matchesStatus =
          statusFilter === 'Todas'
            ? true
            : statusFilter === 'AprovadaSemContrato'
            ? p.situacao === 'Aprovada' && !linkedProposalIds.has(p.id)
            : p.situacao === statusFilter;
        const matchesCompany =
          companyFilter === 'Todas' || p.empresaFornecedora === companyFilter;
        const matchesSearch =
          !q ||
          p.numero.toLowerCase().includes(q) ||
          p.titulo.toLowerCase().includes(q) ||
          (cli?.razaoSocial.toLowerCase().includes(q) ?? false) ||
          (opp?.titulo.toLowerCase().includes(q) ?? false) ||
          p.responsavelComercial.toLowerCase().includes(q);
        return matchesStatus && matchesCompany && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'valor') {
          const va = calculateProposalItemsTotal(a.itens, a.descontoGeralPercentual);
          const vb = calculateProposalItemsTotal(b.itens, b.descontoGeralPercentual);
          return sortDir === 'desc' ? vb - va : va - vb;
        }
        return sortDir === 'desc'
          ? b.dataEmissao.localeCompare(a.dataEmissao)
          : a.dataEmissao.localeCompare(b.dataEmissao);
      });
  }, [
    proposals,
    clients,
    opportunities,
    linkedProposalIds,
    search,
    statusFilter,
    companyFilter,
    sortBy,
    sortDir,
  ]);

  const toggleSort = (col: 'data' | 'valor') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>CRM</span>
            <span aria-hidden="true">·</span>
            <span>Propostas Comerciais</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Propostas</h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova proposta</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por número, título, cliente, oportunidade ou responsável..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProposalFilterType)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="Todas">Todas as situações</option>
          <option value="AprovadaSemContrato">Aprovadas ainda não encaminhadas</option>
          <option value="Rascunho">Rascunho</option>
          <option value="Em elaboração">Em elaboração</option>
          <option value="Enviada">Enviada</option>
          <option value="Em negociação">Em negociação</option>
          <option value="Aprovada">Aprovada</option>
          <option value="Recusada">Recusada</option>
        </select>
        {companyFilter !== 'Todas' && (
          <button
            type="button"
            onClick={() => setCompanyFilter('Todas')}
            className="px-2.5 py-1.5 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
          >
            Empresa: {companyFilter} ×
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">Nenhuma proposta encontrada</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Número</th>
                  <th className="py-3 px-4">Título</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Oportunidade</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('data')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Emissão</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Validade</th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('valor')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Valor total</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((prop) => {
                  const cli = clients.find((c) => c.id === prop.clienteId);
                  const opp = opportunities.find((o) => o.id === prop.oportunidadeId);
                  const linkedContract = contracts.find((c) => c.propostaOrigemId === prop.id);
                  const total = calculateProposalItemsTotal(prop.itens, prop.descontoGeralPercentual);
                  return (
                    <tr key={prop.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-[#1B56B5] whitespace-nowrap">
                        <button type="button" onClick={() => openProposal(prop.id)} className="hover:underline">
                          {prop.numero}
                        </button>
                        <div className="text-[11px] text-slate-400">{prop.versao} · {prop.empresaFornecedora}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-[260px]">
                        <button type="button" onClick={() => openProposal(prop.id)} className="text-left hover:text-[#1B56B5]">
                          {prop.titulo}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {cli ? (
                          <button type="button" onClick={() => openClient(cli.id)} className="hover:underline text-left">
                            {cli.nomeFantasia}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[180px] truncate" title={opp?.titulo}>
                        {opp ? opp.codigo : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {prop.responsavelComercial}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateBR(prop.dataEmissao)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateBR(prop.validade)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(total)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={prop.situacao} />
                        {linkedContract && (
                          <div className="mt-1">
                            <button
                              type="button"
                              onClick={() => openContract(linkedContract.id)}
                              className="text-[11px] font-mono text-[#1B56B5] hover:underline"
                            >
                              {getContractDisplayCode(linkedContract)} · {linkedContract.situacao}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openProposal(prop.id)}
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

      <ProposalFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
