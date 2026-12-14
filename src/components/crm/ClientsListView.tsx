import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Users } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { Client, EntityStatus } from '../../types/estos';
import { StatusBadge } from '../ui/StatusBadge';
import { EstadoVazio } from '../ui/EstadoVazio';
import { Botao } from '../ui/Botao';
import { Cabecalho } from '../layout/Cabecalho';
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
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Clientes"
        descricao="Cadastro Central Compartilhado"
        acoes={
          <Botao
            variante="laranja" tamanho="grande"
            onClick={() => {
              setEditingClient(null);
              setModalOpen(true);
            }}
          >
            <Plus />
            <span>Novo cliente</span>
          </Botao>
        }
      />

      {/* Filters bar */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por razão social, nome fantasia, CNPJ ou contato..."
            className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'Todos' | EntityStatus)}
          className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
        >
          <option value="Todos">Todas as situações</option>
          <option value="Ativo">Ativo</option>
          <option value="Em prospecção">Em prospecção</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        {filtered.length === 0 ? (
          <EstadoVazio semMoldura icone={Users} titulo="Nenhum cliente encontrado" descricao="Ajuste os filtros ou cadastre um novo cliente." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-3 px-4">Razão social / Nome fantasia</th>
                  <th className="py-3 px-4">CNPJ</th>
                  <th className="py-3 px-4">Contato principal</th>
                  <th className="py-3 px-4">E-mail</th>
                  <th className="py-3 px-4">Telefone</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filtered.map((client) => {
                  const primary = client.contatos.find((c) => c.principal) || client.contatos[0];
                  return (
                    <tr key={client.id} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => openClient(client.id)}
                          className="text-left font-medium text-primary hover:underline"
                        >
                          {client.razaoSocial}
                        </button>
                        <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                          <span>{client.nomeFantasia}</span>
                          {client.tambemFornecedorId && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => openSupplier(client.tambemFornecedorId!)}
                                className="text-muted-foreground hover:text-primary underline decoration-dotted"
                              >
                                Também fornecedor
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-foreground tabular-nums whitespace-nowrap">
                        {client.cnpj}
                      </td>
                      <td className="py-3 px-4 text-foreground">{primary?.nome || '—'}</td>
                      <td className="py-3 px-4 text-muted-foreground text-xs">{primary?.email || '—'}</td>
                      <td className="py-3 px-4 text-muted-foreground text-xs tabular-nums whitespace-nowrap">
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
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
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
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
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
