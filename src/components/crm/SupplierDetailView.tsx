import React, { useState } from 'react';
import { ArrowLeft, ExternalLink, Pencil, Truck, Users } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { formatCurrency, formatDateBR, formatDateTimeBR } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { SupplierFormModal } from './SupplierFormModal';

export const SupplierDetailView: React.FC<{ supplierId: string }> = ({ supplierId }) => {
  const { suppliers, contracts, navigateTo, openContract, openClient } = useEstOS();
  const supplier = suppliers.find((s) => s.id === supplierId);
  const [editOpen, setEditOpen] = useState(false);

  if (!supplier) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm text-slate-600">Fornecedor não encontrado.</p>
        <button
          type="button"
          onClick={() => navigateTo('crm-fornecedores')}
          className="mt-3 text-sm font-medium text-[#1B56B5] hover:underline"
        >
          Voltar para lista de fornecedores
        </button>
      </div>
    );
  }

  const supplierContracts = contracts.filter((c) => c.fornecedorId === supplier.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigateTo('crm-fornecedores')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Fornecedores</span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              {supplier.razaoSocial}
            </h1>
            <StatusBadge status={supplier.situacao} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span>{supplier.nomeFantasia}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{supplier.cnpj}</span>
            <span aria-hidden="true">·</span>
            <span>{supplier.categoria}</span>
            {supplier.tambemClienteId && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openClient(supplier.tambemClienteId!)}
                  className="inline-flex items-center gap-1 text-[#1B56B5] font-medium hover:underline"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Abrir perfil como Cliente</span>
                </button>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
        >
          <Pencil className="w-4 h-4" />
          <span>Editar cadastro</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Truck className="w-4 h-4 text-slate-500" />
            <h2>Dados cadastrais</h2>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Razão social</dt>
              <dd className="font-medium text-slate-900">{supplier.razaoSocial}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">CNPJ</dt>
              <dd className="font-mono text-xs text-slate-800">{supplier.cnpj}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Categoria</dt>
              <dd className="text-slate-800">{supplier.categoria}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Endereço</dt>
              <dd className="text-slate-800">
                {supplier.endereco || '—'} {supplier.cidadeUf ? `— ${supplier.cidadeUf}` : ''}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Contatos</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="pb-2 pr-3">Nome</th>
                  <th className="pb-2 pr-3">Cargo</th>
                  <th className="pb-2 pr-3">E-mail</th>
                  <th className="pb-2 pr-3">Telefone</th>
                  <th className="pb-2">Tipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {supplier.contatos.map((ct) => (
                  <tr key={ct.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{ct.nome}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{ct.cargo || '—'}</td>
                    <td className="py-2.5 pr-3 text-slate-600 text-xs">{ct.email || '—'}</td>
                    <td className="py-2.5 pr-3 text-slate-600 text-xs tabular-nums whitespace-nowrap">
                      {ct.telefone || '—'}
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {ct.principal ? 'Principal' : 'Secundário'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Contratos do fornecedor */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Contratos vinculados</h2>
            <p className="text-xs text-slate-500">
              Contratos cadastrados pelo Jurídico para este fornecedor
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('juridico-contratos', { contractsTab: 'Fornecedor' })}
            className="text-xs font-medium text-[#1B56B5] hover:underline"
          >
            Ir para Gestão de Contratos (Fornecedores)
          </button>
        </div>
        {supplierContracts.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Nenhum contrato registrado para este fornecedor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Número</th>
                  <th className="py-2.5 px-4">Objeto</th>
                  <th className="py-2.5 px-4 text-right">Valor</th>
                  <th className="py-2.5 px-4">Vigência</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4 text-right">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {supplierContracts.map((ct) => (
                  <tr key={ct.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#1B56B5]">
                      <button type="button" onClick={() => openContract(ct.id)} className="hover:underline">
                        {ct.numero}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{ct.titulo}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {formatCurrency(ct.valorTotal)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateBR(ct.dataInicio)} a {formatDateBR(ct.dataTermino)}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={ct.situacao} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openContract(ct.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
                      >
                        <span>Abrir contrato</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Histórico do fornecedor</h2>
        <div className="divide-y divide-slate-100">
          {supplier.historico.map((h) => (
            <div key={h.id} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <div>
                <span className="font-medium text-slate-900">{h.acao}</span>
                {h.detalhe && <span className="text-slate-600"> — {h.detalhe}</span>}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                {h.usuario} · {formatDateTimeBR(h.data)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <SupplierFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingSupplier={supplier}
      />
    </div>
  );
};
