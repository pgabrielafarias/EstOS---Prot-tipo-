import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Users } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Client, EntityStatus } from '../../types/estos';
import { StatusBadge } from '../ui/StatusBadge';
import { ClientFormModal } from './ClientFormModal';

export const ClientsListView: React.FC = () => {
  const { clients, openClient, openSupplier } = useEstOS();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | EntityStatus>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      const matchesStatus = statusFilter === 'Todos' || c.situacao === statusFilter;
      const primary = c.contatos.find((ct) => ct.principal) || c.contatos[0];
      const matchesSearch =
        !q ||
        c.razaoSocial.toLowerCase().includes(q) ||
        c.nomeFantasia.toLowerCase().includes(q) ||
        c.cnpj.toLowerCase().includes(q) ||
        (primary?.nome.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesSearch;
    });
  }, [clients, search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>CRM</span>
            <span aria-hidden="true">·</span>
            <span>Cadastro Central Compartilhado</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Clientes</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingClient(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo cliente</span>
        </button>
      </div>

      {/* Filters bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por razão social, nome fantasia, CNPJ ou contato..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'Todos' | EntityStatus)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
        >
          <option value="Todos">Todas as situações</option>
          <option value="Ativo">Ativo</option>
          <option value="Em prospecção">Em prospecção</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">Nenhum cliente encontrado</p>
            <p className="text-xs text-slate-500 mt-1">Ajuste os filtros ou cadastre um novo cliente.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Razão social / Nome fantasia</th>
                  <th className="py-3 px-4">CNPJ</th>
                  <th className="py-3 px-4">Contato principal</th>
                  <th className="py-3 px-4">E-mail</th>
                  <th className="py-3 px-4">Telefone</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((client) => {
                  const primary = client.contatos.find((c) => c.principal) || client.contatos[0];
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => openClient(client.id)}
                          className="text-left font-medium text-[#1B56B5] hover:underline"
                        >
                          {client.razaoSocial}
                        </button>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{client.nomeFantasia}</span>
                          {client.tambemFornecedorId && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => openSupplier(client.tambemFornecedorId!)}
                                className="text-slate-600 hover:text-[#1B56B5] underline decoration-dotted"
                              >
                                Também fornecedor
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {client.cnpj}
                      </td>
                      <td className="py-3 px-4 text-slate-800">{primary?.nome || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 text-xs">{primary?.email || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 text-xs tabular-nums whitespace-nowrap">
                        {primary?.telefone || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={client.situacao} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openClient(client.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Abrir</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClient(client);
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

      <ClientFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingClient={editingClient}
      />
    </div>
  );
};
