import React, { useState } from 'react';
import { ArrowLeft, Building2, ExternalLink, Pencil, Plus, Truck } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { GroupCompany, Opportunity } from '../../types/estos';
import { formatCurrency, formatDateBR, formatDateTimeBR, REFERENCE_TODAY } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { ClientFormModal } from './ClientFormModal';
import { ProposalFormModal } from './ProposalFormModal';

export const ClientDetailView: React.FC<{ clientId: string }> = ({ clientId }) => {
  const {
    clients,
    opportunities,
    proposals,
    contracts,
    navigateTo,
    openProposal,
    openContract,
    openSupplier,
    addOpportunity,
    users,
  } = useEstOS();

  const client = clients.find((c) => c.id === clientId);
  const [editOpen, setEditOpen] = useState(false);
  const [oppModalOpen, setOppModalOpen] = useState(false);
  const [propModalOpen, setPropModalOpen] = useState(false);
  const [selectedOppIdForProp, setSelectedOppIdForProp] = useState<string | undefined>(undefined);

  // Opportunity form state
  const [oppTitle, setOppTitle] = useState('');
  const [oppCompany, setOppCompany] = useState<GroupCompany>('Techscan');
  const [oppOwner, setOppOwner] = useState('Carlos Eduardo');
  const [oppValue, setOppValue] = useState('250000');
  const [oppStage, setOppStage] = useState<Opportunity['estagio']>('Qualificação');

  if (!client) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm text-slate-600">Cliente não encontrado.</p>
        <button
          type="button"
          onClick={() => navigateTo('crm-clientes')}
          className="mt-3 text-sm font-medium text-[#1B56B5] hover:underline"
        >
          Voltar para lista de clientes
        </button>
      </div>
    );
  }

  const clientOpps = opportunities.filter((o) => o.clienteId === client.id);
  const clientProposals = proposals.filter((p) => p.clienteId === client.id);
  const clientContracts = contracts.filter((c) => c.clienteId === client.id);

  const getProposalTotal = (p: (typeof clientProposals)[number]) => {
    const sub = p.itens.reduce(
      (acc, i) => acc + i.quantidade * i.valorUnitario * (1 - (i.descontoPercentual || 0) / 100),
      0
    );
    return sub * (1 - (p.descontoGeralPercentual || 0) / 100);
  };

  const handleCreateOpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim()) return;
    addOpportunity({
      titulo: oppTitle.trim(),
      clienteId: client.id,
      empresaGrupo: oppCompany,
      responsavel: oppOwner,
      valorEstimado: Number(oppValue) || 0,
      estagio: oppStage,
      dataAbertura: REFERENCE_TODAY,
      previsaoFechamento: '2027-02-28',
    });
    setOppTitle('');
    setOppModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigateTo('crm-clientes')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Clientes</span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              {client.razaoSocial}
            </h1>
            <StatusBadge status={client.situacao} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span>{client.nomeFantasia}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{client.cnpj}</span>
            <span aria-hidden="true">·</span>
            <span>{client.segmento}</span>
            {client.tambemFornecedorId && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openSupplier(client.tambemFornecedorId!)}
                  className="inline-flex items-center gap-1 text-[#1B56B5] font-medium hover:underline"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Abrir perfil como Fornecedor</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Pencil className="w-4 h-4" />
            <span>Editar cadastro</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedOppIdForProp(clientOpps[0]?.id);
              setPropModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
          >
            <Plus className="w-4 h-4" />
            <span>Nova proposta</span>
          </button>
        </div>
      </div>

      {/* Consolidated Grid: Dados cadastrais & Contatos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Building2 className="w-4 h-4 text-slate-500" />
            <h2>Dados cadastrais</h2>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Razão social</dt>
              <dd className="font-medium text-slate-900">{client.razaoSocial}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">CNPJ</dt>
              <dd className="font-mono text-xs text-slate-800">{client.cnpj}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Segmento</dt>
              <dd className="text-slate-800">{client.segmento}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Endereço</dt>
              <dd className="text-slate-800">
                {client.endereco || '—'} {client.cidadeUf ? `— ${client.cidadeUf}` : ''}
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
                {client.contatos.map((ct) => (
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

      {/* Oportunidades */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Oportunidades comerciais</h2>
            <p className="text-xs text-slate-500">
              Visão consolidada do pipeline vinculado a este cliente
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOppModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova oportunidade</span>
          </button>
        </div>

        {clientOpps.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Nenhuma oportunidade registrada para este cliente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Código</th>
                  <th className="py-2.5 px-4">Título</th>
                  <th className="py-2.5 px-4">Empresa</th>
                  <th className="py-2.5 px-4">Responsável</th>
                  <th className="py-2.5 px-4 text-right">Valor estimado</th>
                  <th className="py-2.5 px-4">Estágio</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {clientOpps.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700">{opp.codigo}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{opp.titulo}</td>
                    <td className="py-2.5 px-4 text-slate-700">{opp.empresaGrupo}</td>
                    <td className="py-2.5 px-4 text-slate-600">{opp.responsavel}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {formatCurrency(opp.valorEstimado)}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-700">{opp.estagio}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOppIdForProp(opp.id);
                          setPropModalOpen(true);
                        }}
                        className="text-xs font-medium text-[#1B56B5] hover:underline whitespace-nowrap"
                      >
                        + Gerar proposta
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Propostas */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Propostas comerciais</h2>
            <p className="text-xs text-slate-500">
              Clique no registro para abrir a página individual da proposta
            </p>
          </div>
        </div>
        {clientProposals.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Nenhuma proposta vinculada a este cliente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Número</th>
                  <th className="py-2.5 px-4">Título</th>
                  <th className="py-2.5 px-4 text-right">Valor</th>
                  <th className="py-2.5 px-4">Data</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4 text-right">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {clientProposals.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#1B56B5]">
                      <button type="button" onClick={() => openProposal(p.id)} className="hover:underline">
                        {p.numero} ({p.versao})
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{p.titulo}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {formatCurrency(getProposalTotal(p))}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 tabular-nums">
                      {formatDateBR(p.dataEmissao)}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={p.situacao} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openProposal(p.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1B56B5] hover:underline"
                      >
                        <span>Abrir proposta</span>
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

      {/* Contratos */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Contratos vinculados</h2>
          <p className="text-xs text-slate-500">
            Contratos do Jurídico relacionados a este cliente sem duplicação cadastral
          </p>
        </div>
        {clientContracts.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Nenhum contrato formalizado para este cliente até o momento.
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
                {clientContracts.map((ct) => (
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

      {/* Histórico */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Histórico do cliente</h2>
        <div className="divide-y divide-slate-100">
          {client.historico.map((h) => (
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

      <ClientFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingClient={client}
      />

      <Modal
        open={oppModalOpen}
        onClose={() => setOppModalOpen(false)}
        title="Nova Oportunidade Comercial"
        subtitle={client.razaoSocial}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOppModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="opp-form"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796]"
            >
              Registrar oportunidade
            </button>
          </>
        }
      >
        <form id="opp-form" onSubmit={handleCreateOpp} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Título da oportunidade *</span>
            <input
              type="text"
              value={oppTitle}
              onChange={(e) => setOppTitle(e.target.value)}
              placeholder="Ex.: Fornecimento de scanner de bagagens Gate 4"
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Empresa fornecedora</span>
              <select
                value={oppCompany}
                onChange={(e) => setOppCompany(e.target.value as GroupCompany)}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="EBCO">EBCO</option>
                <option value="Techscan">Techscan</option>
                <option value="Seabox">Seabox</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Responsável comercial</span>
              <select
                value={oppOwner}
                onChange={(e) => setOppOwner(e.target.value)}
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
              <span className="text-xs font-medium text-slate-700">Valor estimado (R$)</span>
              <input
                type="number"
                value={oppValue}
                onChange={(e) => setOppValue(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Estágio</span>
              <select
                value={oppStage}
                onChange={(e) => setOppStage(e.target.value as Opportunity['estagio'])}
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="Qualificação">Qualificação</option>
                <option value="Levantamento Técnico">Levantamento Técnico</option>
                <option value="Proposta em Elaboração">Proposta em Elaboração</option>
                <option value="Negociação">Negociação</option>
              </select>
            </label>
          </div>
        </form>
      </Modal>

      <ProposalFormModal
        open={propModalOpen}
        onClose={() => setPropModalOpen(false)}
        presetClientId={client.id}
        presetOpportunityId={selectedOppIdForProp}
      />
    </div>
  );
};
