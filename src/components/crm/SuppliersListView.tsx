import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Truck } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { EntityStatus, Supplier } from '../../types/estos';
import { StatusBadge } from '../ui/StatusBadge';
import { SupplierFormModal } from './SupplierFormModal';

export const SuppliersListView: React.FC = () => {
  const { suppliers, openSupplier, openClient } = useEstOS();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | EntityStatus>('Todos');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(suppliers.map((s) => s.categoria))).sort(),
    [suppliers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchesStatus = statusFilter === 'Todos' || s.situacao === statusFilter;
      const matchesCat = categoryFilter === 'Todas' || s.categoria === categoryFilter;
      const primary = s.contatos.find((ct) => ct.principal) || s.contatos[0];
      const matchesSearch =
        !q ||
        s.razaoSocial.toLowerCase().includes(q) ||
        s.nomeFantasia.toLowerCase().includes(q) ||
        s.cnpj.toLowerCase().includes(q) ||
        s.categoria.toLowerCase().includes(q) ||
        (primary?.nome.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesCat && matchesSearch;
    });
  }, [suppliers, search, statusFilter, categoryFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>CRM</span>
            <span aria-hidden="true">·</span>
            <span>Cadastro Central Compartilhado</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Fornecedores</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingSupplier(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo fornecedor</span>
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
            placeholder="Buscar por razão social, nome fantasia, CNPJ ou categoria..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="Todas">Todas as categorias</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'Todos' | EntityStatus)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="Todos">Todas as situações</option>
          <option value="Ativo">Ativo</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Truck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">Nenhum fornecedor encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Razão social / Nome fantasia</th>
                  <th className="py-3 px-4">CNPJ</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Contato principal</th>
                  <th className="py-3 px-4">E-mail</th>
                  <th className="py-3 px-4">Telefone</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((sup) => {
                  const primary = sup.contatos.find((c) => c.principal) || sup.contatos[0];
                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => openSupplier(sup.id)}
                          className="text-left font-medium text-[#1B56B5] hover:underline"
                        >
                          {sup.razaoSocial}
                        </button>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{sup.nomeFantasia}</span>
                          {sup.tambemClienteId && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => openClient(sup.tambemClienteId!)}
                                className="text-slate-600 hover:text-[#1B56B5] underline decoration-dotted"
                              >
                                Também cliente
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {sup.cnpj}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{sup.categoria}</td>
                      <td className="py-3 px-4 text-slate-800">{primary?.nome || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 text-xs">{primary?.email || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 text-xs tabular-nums whitespace-nowrap">
                        {primary?.telefone || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={sup.situacao} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openSupplier(sup.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Abrir</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSupplier(sup);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Editar</span>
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

      <SupplierFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSupplier={editingSupplier}
      />
    </div>
  );
};
