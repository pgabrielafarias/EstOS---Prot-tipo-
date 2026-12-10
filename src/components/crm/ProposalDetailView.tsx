import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CopyPlus,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  FileText,
  Pencil,
  Send,
  XCircle,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  calculateProposalItemsTotal,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { ProposalDocPreviewModal } from './ProposalDocPreviewModal';
import { ProposalFormModal } from './ProposalFormModal';

type ProposalTab =
  | 'resumo'
  | 'dados'
  | 'itens'
  | 'condicoes'
  | 'arquivos'
  | 'historico';

export const ProposalDetailView: React.FC<{ proposalId: string }> = ({ proposalId }) => {
  const {
    proposals,
    clients,
    opportunities,
    contracts,
    equipments,
    navigateTo,
    openClient,
    openContract,
    changeProposalStatus,
    createProposalNewVersion,
    addProposalAttachment,
    forwardProposalToContracts,
  } = useEstOS();

  const proposal = proposals.find((p) => p.id === proposalId);
  const [activeTab, setActiveTab] = useState<ProposalTab>('resumo');
  const [editOpen, setEditOpen] = useState(false);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [versionNote, setVersionNote] = useState('');
  const [refuseModalOpen, setRefuseModalOpen] = useState(false);
  const [refuseNote, setRefuseNote] = useState('');
  const [newAttachName, setNewAttachName] = useState('');
  const [newAttachCat, setNewAttachCat] = useState('Proposta Word');

  if (!proposal) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm text-slate-600">Proposta não encontrada.</p>
        <button
          type="button"
          onClick={() => navigateTo('crm-propostas')}
          className="mt-3 text-sm font-medium text-[#1B56B5] hover:underline"
        >
          Voltar para propostas
        </button>
      </div>
    );
  }

  const client = clients.find((c) => c.id === proposal.clienteId);
  const opportunity = opportunities.find((o) => o.id === proposal.oportunidadeId);
  const linkedContracts = contracts.filter((c) => c.propostaOrigemId === proposal.id);
  const total = calculateProposalItemsTotal(proposal.itens, proposal.descontoGeralPercentual);
  const isApproved = proposal.situacao === 'Aprovada';
  const hasLinkedContractOrRequest = linkedContracts.length > 0;
  const primaryLinked = linkedContracts[0];

  const tabs: Array<{ id: ProposalTab; label: string; count?: number }> = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'dados', label: 'Dados da proposta' },
    { id: 'itens', label: 'Produtos, serviços e equipamentos', count: proposal.itens.length },
    { id: 'condicoes', label: 'Condições comerciais' },
    { id: 'arquivos', label: 'Arquivos da proposta', count: proposal.arquivos.length },
    { id: 'historico', label: 'Histórico e versões', count: proposal.versoes.length },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigateTo('crm-propostas')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Propostas</span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              {proposal.titulo}
            </h1>
            <StatusBadge status={proposal.situacao} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span className="font-mono font-medium text-slate-700">
              {proposal.numero} · {proposal.versao}
            </span>
            <span aria-hidden="true">·</span>
            <span>Fornecedora: {proposal.empresaFornecedora}</span>
            <span aria-hidden="true">·</span>
            {client && (
              <button
                type="button"
                onClick={() => openClient(client.id)}
                className="text-[#1B56B5] hover:underline font-medium"
              >
                {client.razaoSocial}
              </button>
            )}
            <span aria-hidden="true">·</span>
            <span>Responsável: {proposal.responsavelComercial}</span>
          </div>
        </div>

        {/* Demonstrative actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            onClick={() => setDocPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Gerar documento</span>
          </button>
          {proposal.situacao !== 'Aprovada' && proposal.situacao !== 'Recusada' && (
            <button
              type="button"
              onClick={() =>
                changeProposalStatus(
                  proposal.id,
                  'Enviada',
                  'Envio comercial registrado no protótipo (sem disparo real de e-mail).'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Registrar envio</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setVersionNote('');
              setVersionModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            <span>Criar nova versão</span>
          </button>
          {proposal.situacao !== 'Aprovada' && (
            <button
              type="button"
              onClick={() =>
                changeProposalStatus(proposal.id, 'Aprovada', 'Aprovação comercial simulada pelo usuário.')
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-md hover:bg-emerald-100 whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Aprovar</span>
            </button>
          )}
          {proposal.situacao !== 'Recusada' && proposal.situacao !== 'Aprovada' && (
            <button
              type="button"
              onClick={() => {
                setRefuseNote('');
                setRefuseModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 whitespace-nowrap"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Recusar</span>
            </button>
          )}
          <button
            type="button"
            disabled={!isApproved || hasLinkedContractOrRequest}
            onClick={() => forwardProposalToContracts(proposal.id)}
            title={
              hasLinkedContractOrRequest
                ? 'Esta proposta já foi encaminhada e possui solicitação ou contrato vinculado'
                : isApproved
                ? 'Encaminhar proposta aprovada diretamente para Gestão de Contratos'
                : 'Somente propostas aprovadas podem ser encaminhadas para Contratos'
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              isApproved && !hasLinkedContractOrRequest
                ? 'bg-[#1B56B5] text-white hover:bg-[#164796]'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>
              {hasLinkedContractOrRequest ? 'Encaminhada para Contratos' : 'Encaminhar para Contratos'}
            </span>
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-2 md:grid-cols-5 gap-4">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Cliente</div>
          <div className="text-sm font-medium text-slate-900 mt-0.5 truncate">
            {client?.nomeFantasia || '—'}
          </div>
          <div className="text-xs text-slate-500 truncate">{opportunity?.codigo || 'Sem oportunidade'}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Valor Total</div>
          <div className="text-sm font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
            {formatCurrency(total)}
          </div>
          <div className="text-xs text-slate-500">{proposal.itens.length} item(ns) no escopo</div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Emissão / Validade</div>
          <div className="text-sm font-medium text-slate-900 mt-0.5 tabular-nums">
            {formatDateBR(proposal.dataEmissao)} · {formatDateBR(proposal.validade)}
          </div>
          <div className="text-xs text-slate-500">Versão {proposal.versao}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Fornecedora</div>
          <div className="text-sm font-medium text-slate-900 mt-0.5">{proposal.empresaFornecedora}</div>
          <div className="text-xs text-slate-500">{proposal.responsavelComercial}</div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Solicitação / Contrato
          </div>
          {linkedContracts.length > 0 ? (
            <div className="mt-0.5 space-y-1">
              {linkedContracts.map((ct) => (
                <div key={ct.id} className="flex flex-col items-start gap-0.5">
                  <button
                    type="button"
                    onClick={() => openContract(ct.id)}
                    className="inline-flex items-center gap-1 text-sm font-mono font-medium text-[#1B56B5] hover:underline"
                  >
                    <span>{getContractDisplayCode(ct)}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                  <span className="text-[11px] text-slate-500">{ct.situacao}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 mt-1">
              {isApproved
                ? 'Pronta para encaminhar para Contratos'
                : 'Aguardando aprovação comercial'}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation banner when already forwarded */}
      {primaryLinked && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
          <div className="flex items-start sm:items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold">
                Solicitação vinculada em Gestão de Contratos ({getContractDisplayCode(primaryLinked)})
              </span>
              <span className="text-emerald-800 ml-1.5">
                · Situação atual: <strong>{primaryLinked.situacao}</strong>
                {primaryLinked.dataEncaminhamento
                  ? ` · Encaminhada em ${formatDateTimeBR(primaryLinked.dataEncaminhamento)} por ${primaryLinked.responsavelEncaminhamento}`
                  : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openContract(primaryLinked.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-900 bg-white border border-emerald-300 rounded hover:bg-emerald-100 shrink-0"
          >
            <span>Abrir em Gestão de Contratos</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Guardrail notice if not approved */}
      {!isApproved && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Regra comercial: o encaminhamento para Gestão de Contratos só é habilitado após a proposta atingir a situação{' '}
            <strong>Aprovada</strong>.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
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

      {/* Tab Content */}
      {activeTab === 'resumo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Objeto e Solução Ofertada</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{proposal.descricaoSolucao}</p>
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Condições de pagamento</div>
                <div className="font-medium text-slate-800 mt-0.5">{proposal.condicoesPagamento}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Prazo de entrega e garantia</div>
                <div className="font-medium text-slate-800 mt-0.5">
                  {proposal.prazosEntrega} · {proposal.garantias}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Vínculos e Origem</h2>
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Cliente</dt>
                <dd>
                  {client ? (
                    <button
                      type="button"
                      onClick={() => openClient(client.id)}
                      className="font-medium text-[#1B56B5] hover:underline text-left"
                    >
                      {client.razaoSocial}
                    </button>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Oportunidade</dt>
                <dd className="text-slate-800">
                  {opportunity ? `${opportunity.codigo} — ${opportunity.titulo}` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Solicitação / Contrato vinculado</dt>
                <dd className="mt-1">
                  {linkedContracts.length === 0 ? (
                    <span className="text-xs text-slate-500">Ainda não encaminhada para Contratos</span>
                  ) : (
                    <div className="space-y-1">
                      {linkedContracts.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => openContract(c.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#1B56B5] hover:underline"
                        >
                          <span>{getContractDisplayCode(c)} — {c.situacao}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'dados' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Identificação e Objeto da Proposta</h2>
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Número</dt>
              <dd className="font-mono font-medium text-slate-900">{proposal.numero}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Versão ativa</dt>
              <dd className="font-mono text-slate-900">{proposal.versao}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Empresa fornecedora</dt>
              <dd className="text-slate-900">{proposal.empresaFornecedora}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Responsável comercial</dt>
              <dd className="text-slate-900">{proposal.responsavelComercial}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Data de emissão</dt>
              <dd className="tabular-nums text-slate-900">{formatDateBR(proposal.dataEmissao)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Validade</dt>
              <dd className="tabular-nums text-slate-900">{formatDateBR(proposal.validade)}</dd>
            </div>
            <div className="md:col-span-3">
              <dt className="text-xs text-slate-500">Título</dt>
              <dd className="font-medium text-slate-900">{proposal.titulo}</dd>
            </div>
            <div className="md:col-span-3">
              <dt className="text-xs text-slate-500">Descrição da solução ofertada</dt>
              <dd className="text-slate-700 mt-1 leading-relaxed">{proposal.descricaoSolucao}</dd>
            </div>
          </dl>
        </div>
      )}

      {activeTab === 'itens' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Produtos, Serviços e Equipamentos</h2>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="text-xs font-medium text-[#1B56B5] hover:underline"
            >
              Alterar itens
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Categoria</th>
                  <th className="py-2.5 px-4">Descrição / Equipamento EstOS</th>
                  <th className="py-2.5 px-4 text-right">Qtd</th>
                  <th className="py-2.5 px-4">UN</th>
                  <th className="py-2.5 px-4 text-right">Valor Unitário</th>
                  <th className="py-2.5 px-4 text-right">Desc.</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {proposal.itens.map((it) => {
                  const eq = equipments.find((e) => e.id === it.equipamentoEstOSId);
                  const lineTotal =
                    it.quantidade * it.valorUnitario * (1 - (it.descontoPercentual || 0) / 100);
                  return (
                    <tr key={it.id}>
                      <td className="py-2.5 px-4 text-xs font-medium text-slate-700">{it.categoria}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{it.descricao}</div>
                        {eq && (
                          <div className="text-xs text-slate-500">
                            Patrimônio EstOS: {eq.patrimonio} · {eq.modelo}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{it.quantidade}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{it.unidade}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(it.valorUnitario)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {it.descontoPercentual}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
                  <td colSpan={6} className="py-3 px-4 text-right text-xs text-slate-600">
                    Total geral ({proposal.descontoGeralPercentual > 0 ? `desconto global ${proposal.descontoGeralPercentual}%` : 'sem desconto global'}):
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm text-[#14366B] tabular-nums">
                    {formatCurrency(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'condicoes' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Condições Comerciais</h2>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Modelo de precificação</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{proposal.modeloPrecificacao}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Desconto geral aplicado</dt>
              <dd className="font-mono text-slate-900 mt-0.5">{proposal.descontoGeralPercentual}%</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Condições de pagamento</dt>
              <dd className="text-slate-900 mt-0.5">{proposal.condicoesPagamento}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Parcelas</dt>
              <dd className="text-slate-900 mt-0.5">{proposal.parcelas}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Prazos de entrega</dt>
              <dd className="text-slate-900 mt-0.5">{proposal.prazosEntrega}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Garantias</dt>
              <dd className="text-slate-900 mt-0.5">{proposal.garantias}</dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-xs text-slate-500">Condições específicas</dt>
              <dd className="text-slate-800 mt-0.5">{proposal.condicoesEspecificas || 'Nenhuma condição específica registrada.'}</dd>
            </div>
          </dl>
        </div>
      )}

      {activeTab === 'arquivos' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Arquivos da Proposta</h2>
              <p className="text-xs text-slate-500">
                Proposta Word, fichas técnicas e documentos complementares (armazenamento simulado localmente — versões anteriores preservadas)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-md">
            <label className="flex-1 min-w-[220px] block">
              <span className="text-xs font-medium text-slate-700">Simular novo anexo</span>
              <input
                type="text"
                value={newAttachName}
                onChange={(e) => setNewAttachName(e.target.value)}
                placeholder="Ex.: Ficha_Tecnica_Atualizada.pdf"
                className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="w-52 block">
              <span className="text-xs font-medium text-slate-700">Categoria</span>
              <select
                value={newAttachCat}
                onChange={(e) => setNewAttachCat(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded"
              >
                <option value="Proposta Word">Proposta Word</option>
                <option value="Fichas técnicas">Fichas técnicas</option>
                <option value="Documentos complementares">Documentos complementares</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                if (!newAttachName.trim()) return;
                addProposalAttachment(proposal.id, {
                  nome: newAttachName.trim(),
                  categoria: newAttachCat,
                  versao: proposal.versao,
                  tamanho: '1,3 MB',
                });
                setNewAttachName('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Anexar (simulado)</span>
            </button>
          </div>

          {proposal.arquivos.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Nenhum arquivo anexado.</p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2 px-3">Arquivo</th>
                  <th className="py-2 px-3">Categoria</th>
                  <th className="py-2 px-3">Versão</th>
                  <th className="py-2 px-3">Data</th>
                  <th className="py-2 px-3">Responsável</th>
                  <th className="py-2 px-3 text-right">Tamanho</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proposal.arquivos.map((arq) => (
                  <tr key={arq.id}>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {arq.nome}
                      <span className="ml-2 text-[11px] font-normal text-slate-400">
                        (simulado)
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{arq.categoria}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-700">{arq.versao}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 tabular-nums">{formatDateBR(arq.dataUpload)}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{arq.usuario}</td>
                    <td className="py-2.5 px-3 text-right text-xs text-slate-500 tabular-nums">{arq.tamanho}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'historico' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Versionamento da proposta</h2>
            <div className="divide-y divide-slate-100">
              {proposal.versoes.map((v, idx) => (
                <div key={idx} className="py-3 space-y-1 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-slate-900">{v.versao}</span>
                    <StatusBadge status={v.situacao} />
                  </div>
                  <p className="text-xs text-slate-700">{v.resumoAlteracao}</p>
                  <div className="text-xs text-slate-500 flex items-center justify-between tabular-nums">
                    <span>{v.usuario} · {formatDateBR(v.data)}</span>
                    <span className="font-mono font-medium text-slate-800">{formatCurrency(v.valorTotal)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Histórico de eventos</h2>
            <div className="divide-y divide-slate-100">
              {proposal.historico.map((h) => (
                <div key={h.id} className="py-2.5 text-sm">
                  <div className="font-medium text-slate-900">{h.acao}</div>
                  {h.detalhe && <div className="text-xs text-slate-600 mt-0.5">{h.detalhe}</div>}
                  <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    {h.usuario} · {formatDateTimeBR(h.data)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ProposalFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingProposal={proposal}
      />

      <ProposalDocPreviewModal
        open={docPreviewOpen}
        onClose={() => setDocPreviewOpen(false)}
        proposal={proposal}
        client={client}
        opportunity={opportunity}
      />

      {/* New version modal */}
      <Modal
        open={versionModalOpen}
        onClose={() => setVersionModalOpen(false)}
        title="Criar Nova Versão da Proposta"
        subtitle={`${proposal.numero} (atual ${proposal.versao}) — A versão anterior permanecerá preservada no histórico`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setVersionModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                createProposalNewVersion(
                  proposal.id,
                  versionNote.trim() || 'Revisão comercial de escopo e condições.'
                );
                setVersionModalOpen(false);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md"
            >
              Gerar nova versão
            </button>
          </>
        }
      >
        <label className="block">
          <span className="text-xs font-medium text-slate-700">Resumo da alteração nesta versão</span>
          <textarea
            rows={3}
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
            placeholder="Ex.: Ajuste de desconto comercial e prazo de instalação conforme negociação."
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
      </Modal>

      {/* Refuse modal */}
      <Modal
        open={refuseModalOpen}
        onClose={() => setRefuseModalOpen(false)}
        title="Registrar Recusa da Proposta"
        subtitle={proposal.numero}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRefuseModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                changeProposalStatus(
                  proposal.id,
                  'Recusada',
                  refuseNote.trim() || 'Recusa registrada pelo comercial.'
                );
                setRefuseModalOpen(false);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
            >
              Confirmar recusa
            </button>
          </>
        }
      >
        <label className="block">
          <span className="text-xs font-medium text-slate-700">Motivo da recusa</span>
          <textarea
            rows={3}
            value={refuseNote}
            onChange={(e) => setRefuseNote(e.target.value)}
            placeholder="Ex.: Restrição orçamentária ou escolha de concorrente."
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </label>
      </Modal>
    </div>
  );
};
