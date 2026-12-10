import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileSignature,
  FileText,
  Pencil,
  Plus,
  Target,
  Truck,
  Users,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { GroupCompany, Opportunity } from '../../types/estos';
import {
  calculateProposalItemsTotal,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  REFERENCE_TODAY,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { ClientFormModal } from './ClientFormModal';
import { ProposalFormModal } from './ProposalFormModal';

const CONTACTS_PER_PAGE = 3;
const COLUMN_ITEMS_PER_PAGE = 2;
const HISTORY_PER_PAGE = 3;

const OPPORTUNITY_STAGE_STYLES: Record<Opportunity['estagio'], string> = {
  Qualificação: 'bg-slate-100 text-slate-700 border-slate-200',
  'Levantamento Técnico': 'bg-sky-50 text-sky-800 border-sky-200',
  'Proposta em Elaboração': 'bg-blue-50 text-blue-800 border-blue-200',
  Negociação: 'bg-amber-50 text-amber-800 border-amber-200',
  Ganha: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Perdida: 'bg-red-50 text-red-800 border-red-200',
};

function parseHistoryTimestamp(value: string): number {
  const normalized = value.includes(' ') ? value.replace(' ', 'T') : `${value}T00:00`;
  const ts = Date.parse(normalized);
  return Number.isNaN(ts) ? 0 : ts;
}

interface CompactPagerProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onViewAll?: () => void;
  viewAllLabel?: string;
}

const CompactPager: React.FC<CompactPagerProps> = ({
  page,
  totalPages,
  totalItems,
  onPageChange,
  onViewAll,
  viewAllLabel = 'Ver todos',
}) => {
  if (totalPages <= 1 && !onViewAll) return null;

  return (
    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
      {totalPages > 1 ? (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            aria-label="Página anterior"
            className="p-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-1 font-mono tabular-nums text-slate-600">
            {page}/{totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            aria-label="Próxima página"
            className="p-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <span className="tabular-nums">
          {totalItems} {totalItems === 1 ? 'registro' : 'registros'}
        </span>
      )}

      {onViewAll && totalItems > 0 && (
        <button
          type="button"
          onClick={onViewAll}
          className="font-medium text-[#1B56B5] hover:underline whitespace-nowrap"
        >
          {viewAllLabel} ({totalItems})
        </button>
      )}
    </div>
  );
};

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

  // Full-list drawers/modals when records exceed compact viewport limits
  const [allListModal, setAllListModal] = useState<
    null | 'contatos' | 'oportunidades' | 'propostas' | 'contratos' | 'historico'
  >(null);

  // Compact pagination states
  const [contactsPage, setContactsPage] = useState(1);
  const [oppsPage, setOppsPage] = useState(1);
  const [propsPage, setPropsPage] = useState(1);
  const [contractsPage, setContractsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  // Opportunity form state
  const [oppTitle, setOppTitle] = useState('');
  const [oppCompany, setOppCompany] = useState<GroupCompany>('Techscan');
  const [oppOwner, setOppOwner] = useState('Carlos Eduardo');
  const [oppValue, setOppValue] = useState('250000');
  const [oppStage, setOppStage] = useState<Opportunity['estagio']>('Qualificação');

  useEffect(() => {
    setContactsPage(1);
    setOppsPage(1);
    setPropsPage(1);
    setContractsPage(1);
    setHistoryPage(1);
    setAllListModal(null);
  }, [clientId]);

  const clientOpps = useMemo(
    () => (client ? opportunities.filter((o) => o.clienteId === client.id) : []),
    [opportunities, client]
  );
  const clientProposals = useMemo(
    () => (client ? proposals.filter((p) => p.clienteId === client.id) : []),
    [proposals, client]
  );
  const clientContracts = useMemo(
    () => (client ? contracts.filter((c) => c.clienteId === client.id) : []),
    [contracts, client]
  );
  const sortedHistory = useMemo(() => {
    if (!client) return [];
    return [...client.historico].sort(
      (a, b) => parseHistoryTimestamp(b.data) - parseHistoryTimestamp(a.data)
    );
  }, [client]);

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

  const contactsTotalPages = Math.max(1, Math.ceil(client.contatos.length / CONTACTS_PER_PAGE));
  const safeContactsPage = Math.min(contactsPage, contactsTotalPages);
  const visibleContacts = client.contatos.slice(
    (safeContactsPage - 1) * CONTACTS_PER_PAGE,
    safeContactsPage * CONTACTS_PER_PAGE
  );

  const oppsTotalPages = Math.max(1, Math.ceil(clientOpps.length / COLUMN_ITEMS_PER_PAGE));
  const safeOppsPage = Math.min(oppsPage, oppsTotalPages);
  const visibleOpps = clientOpps.slice(
    (safeOppsPage - 1) * COLUMN_ITEMS_PER_PAGE,
    safeOppsPage * COLUMN_ITEMS_PER_PAGE
  );

  const propsTotalPages = Math.max(1, Math.ceil(clientProposals.length / COLUMN_ITEMS_PER_PAGE));
  const safePropsPage = Math.min(propsPage, propsTotalPages);
  const visibleProps = clientProposals.slice(
    (safePropsPage - 1) * COLUMN_ITEMS_PER_PAGE,
    safePropsPage * COLUMN_ITEMS_PER_PAGE
  );

  const contractsTotalPages = Math.max(
    1,
    Math.ceil(clientContracts.length / COLUMN_ITEMS_PER_PAGE)
  );
  const safeContractsPage = Math.min(contractsPage, contractsTotalPages);
  const visibleContracts = clientContracts.slice(
    (safeContractsPage - 1) * COLUMN_ITEMS_PER_PAGE,
    safeContractsPage * COLUMN_ITEMS_PER_PAGE
  );

  const historyTotalPages = Math.max(1, Math.ceil(sortedHistory.length / HISTORY_PER_PAGE));
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);
  const visibleHistory = sortedHistory.slice(
    (safeHistoryPage - 1) * HISTORY_PER_PAGE,
    safeHistoryPage * HISTORY_PER_PAGE
  );

  const getProposalTotal = (p: (typeof clientProposals)[number]) =>
    calculateProposalItemsTotal(p.itens, p.descontoGeralPercentual);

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
    setOppsPage(1);
  };

  return (
    <div className="space-y-3">
      {/* BLOCO 1 — Cabeçalho compacto do cliente */}
      <header className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('crm-clientes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#1B56B5] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Clientes</span>
            </button>
            <span className="text-slate-300 text-xs" aria-hidden="true">
              /
            </span>
            <h1 className="text-lg lg:text-xl font-semibold text-slate-900 tracking-tight leading-tight truncate">
              {client.razaoSocial}
            </h1>
            <StatusBadge status={client.situacao} />
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
            <span className="font-medium text-slate-700">{client.nomeFantasia}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-700">{client.cnpj}</span>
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Editar cadastro</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedOppIdForProp(clientOpps[0]?.id);
              setPropModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova proposta</span>
          </button>
        </div>
      </header>

      {/* BLOCO 2 — Dados cadastrais e Contatos lado a lado */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Coluna esquerda — Dados cadastrais */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Building2 className="w-4 h-4 text-[#14366B]" />
              <h2>Dados cadastrais</h2>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              {client.cidadeUf || 'Cadastro CRM'}
            </span>
          </div>
          <dl className="px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs flex-1 content-start">
            <div className="min-w-0">
              <dt className="text-[11px] text-slate-500">Razão social</dt>
              <dd className="font-medium text-slate-900 truncate" title={client.razaoSocial}>
                {client.razaoSocial}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] text-slate-500">Nome fantasia</dt>
              <dd className="font-medium text-slate-800 truncate" title={client.nomeFantasia}>
                {client.nomeFantasia}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] text-slate-500">CNPJ</dt>
              <dd className="font-mono text-slate-800">{client.cnpj}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] text-slate-500">Segmento</dt>
              <dd className="text-slate-800 truncate" title={client.segmento}>
                {client.segmento}
              </dd>
            </div>
            <div className="sm:col-span-2 min-w-0">
              <dt className="text-[11px] text-slate-500">Endereço</dt>
              <dd
                className="text-slate-800 truncate"
                title={`${client.endereco || '—'}${client.cidadeUf ? ` — ${client.cidadeUf}` : ''}`}
              >
                {client.endereco || '—'}
                {client.cidadeUf ? ` — ${client.cidadeUf}` : ''}
              </dd>
            </div>
          </dl>
        </div>

        {/* Coluna direita — Contatos */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#14366B]" />
              <h2 className="text-sm font-semibold text-slate-900">Contatos</h2>
              <span className="text-xs font-mono text-slate-500">({client.contatos.length})</span>
            </div>
            <div className="flex items-center gap-3">
              <CompactPager
                page={safeContactsPage}
                totalPages={contactsTotalPages}
                totalItems={client.contatos.length}
                onPageChange={setContactsPage}
                onViewAll={
                  client.contatos.length > CONTACTS_PER_PAGE
                    ? () => setAllListModal('contatos')
                    : undefined
                }
              />
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="text-[11px] font-medium text-[#1B56B5] hover:underline whitespace-nowrap"
              >
                Gerenciar contatos
              </button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 bg-slate-50/40">
                  <th className="py-1.5 px-3.5">Nome</th>
                  <th className="py-1.5 px-2.5">Cargo</th>
                  <th className="py-1.5 px-2.5">E-mail</th>
                  <th className="py-1.5 px-2.5">Telefone</th>
                  <th className="py-1.5 px-3.5 text-right">Tipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleContacts.map((ct) => (
                  <tr key={ct.id} className="hover:bg-slate-50/60">
                    <td className="py-2 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {ct.nome}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600 max-w-[160px] truncate" title={ct.cargo}>
                      {ct.cargo || '—'}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600 max-w-[210px] truncate" title={ct.email}>
                      {ct.email || '—'}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600 tabular-nums whitespace-nowrap">
                      {ct.telefone || '—'}
                    </td>
                    <td className="py-2 px-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-block text-[11px] font-medium px-1.5 py-0.5 rounded ${
                          ct.principal
                            ? 'bg-blue-50 text-[#1B56B5] border border-blue-200'
                            : 'text-slate-500 bg-slate-100'
                        }`}
                      >
                        {ct.principal ? 'Principal' : 'Secundário'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* BLOCO 3 — Oportunidades, Propostas e Contratos em 3 colunas lado a lado */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        {/* Coluna 1 — Oportunidades comerciais */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-w-0">
          <div className="px-3.5 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-1.5 min-w-0">
              <Target className="w-4 h-4 text-[#14366B] shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Oportunidades comerciais
              </h2>
              <span className="text-xs font-mono text-slate-500 shrink-0">
                ({clientOpps.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOppModalOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Nova oportunidade</span>
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100">
            {clientOpps.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                Nenhuma oportunidade registrada para este cliente.
              </div>
            ) : (
              visibleOpps.map((opp) => (
                <div
                  key={opp.id}
                  className="px-3.5 py-2.5 hover:bg-slate-50/70 transition-colors min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-semibold text-slate-700">
                        {opp.codigo}
                      </span>
                      <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {opp.empresaGrupo}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border whitespace-nowrap ${
                        OPPORTUNITY_STAGE_STYLES[opp.estagio]
                      }`}
                    >
                      {opp.estagio}
                    </span>
                  </div>

                  <p
                    className="mt-1 text-xs font-medium text-slate-900 truncate"
                    title={opp.titulo}
                  >
                    {opp.titulo}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <div className="text-slate-500 truncate min-w-0">
                      <span>{opp.responsavel}</span>
                      <span className="mx-1" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {formatCurrency(opp.valorEstimado)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOppIdForProp(opp.id);
                        setPropModalOpen(true);
                      }}
                      className="font-medium text-[#1B56B5] hover:underline whitespace-nowrap shrink-0"
                    >
                      + Gerar proposta
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3.5 py-1.5 border-t border-slate-100 bg-slate-50/40 min-h-[30px] flex items-center justify-between">
            {clientOpps.length > COLUMN_ITEMS_PER_PAGE ? (
              <div className="w-full">
                <CompactPager
                  page={safeOppsPage}
                  totalPages={oppsTotalPages}
                  totalItems={clientOpps.length}
                  onPageChange={setOppsPage}
                  onViewAll={() => setAllListModal('oportunidades')}
                />
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">
                Pipeline vinculado no CRM
              </span>
            )}
          </div>
        </div>

        {/* Coluna 2 — Propostas comerciais */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-w-0">
          <div className="px-3.5 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileText className="w-4 h-4 text-[#14366B] shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Propostas comerciais
              </h2>
              <span className="text-xs font-mono text-slate-500 shrink-0">
                ({clientProposals.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedOppIdForProp(clientOpps[0]?.id);
                setPropModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Nova proposta</span>
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100">
            {clientProposals.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                Nenhuma proposta vinculada a este cliente.
              </div>
            ) : (
              visibleProps.map((p) => (
                <div
                  key={p.id}
                  className="px-3.5 py-2.5 hover:bg-slate-50/70 transition-colors min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openProposal(p.id)}
                      className="font-mono text-[11px] font-semibold text-[#1B56B5] hover:underline truncate"
                    >
                      {p.numero} ({p.versao})
                    </button>
                    <StatusBadge status={p.situacao} />
                  </div>

                  <button
                    type="button"
                    onClick={() => openProposal(p.id)}
                    className="mt-1 text-left text-xs font-medium text-slate-900 hover:text-[#1B56B5] truncate block w-full"
                    title={p.titulo}
                  >
                    {p.titulo}
                  </button>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <div className="text-slate-500 tabular-nums truncate min-w-0">
                      <span className="font-mono font-semibold text-slate-800">
                        {formatCurrency(getProposalTotal(p))}
                      </span>
                      <span className="mx-1" aria-hidden="true">
                        ·
                      </span>
                      <span>{formatDateBR(p.dataEmissao)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openProposal(p.id)}
                      className="inline-flex items-center gap-1 font-medium text-[#1B56B5] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Abrir proposta</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3.5 py-1.5 border-t border-slate-100 bg-slate-50/40 min-h-[30px] flex items-center justify-between">
            {clientProposals.length > COLUMN_ITEMS_PER_PAGE ? (
              <div className="w-full">
                <CompactPager
                  page={safePropsPage}
                  totalPages={propsTotalPages}
                  totalItems={clientProposals.length}
                  onPageChange={setPropsPage}
                  onViewAll={() => setAllListModal('propostas')}
                />
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">
                Clique na proposta para abrir detalhes
              </span>
            )}
          </div>
        </div>

        {/* Coluna 3 — Contratos vinculados */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-w-0">
          <div className="px-3.5 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileSignature className="w-4 h-4 text-[#14366B] shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                Contratos vinculados
              </h2>
              <span className="text-xs font-mono text-slate-500 shrink-0">
                ({clientContracts.length})
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 shrink-0">Jurídico</span>
          </div>

          <div className="flex-1 divide-y divide-slate-100">
            {clientContracts.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                Nenhum contrato formalizado para este cliente até o momento.
              </div>
            ) : (
              visibleContracts.map((ct) => (
                <div
                  key={ct.id}
                  className="px-3.5 py-2.5 hover:bg-slate-50/70 transition-colors min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openContract(ct.id)}
                      className="font-mono text-[11px] font-semibold text-[#1B56B5] hover:underline truncate"
                    >
                      {getContractDisplayCode(ct)}
                    </button>
                    <StatusBadge status={ct.situacao} />
                  </div>

                  <button
                    type="button"
                    onClick={() => openContract(ct.id)}
                    className="mt-1 text-left text-xs font-medium text-slate-900 hover:text-[#1B56B5] truncate block w-full"
                    title={ct.titulo}
                  >
                    {ct.titulo}
                  </button>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <div className="text-slate-500 tabular-nums truncate min-w-0">
                      <span className="font-mono font-semibold text-slate-800">
                        {formatCurrency(ct.valorTotal)}
                      </span>
                      <span className="mx-1" aria-hidden="true">
                        ·
                      </span>
                      <span>
                        {ct.dataInicio && ct.dataTermino
                          ? `${formatDateBR(ct.dataInicio)} a ${formatDateBR(ct.dataTermino)}`
                          : 'Vigência a definir'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openContract(ct.id)}
                      className="inline-flex items-center gap-1 font-medium text-[#1B56B5] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Abrir contrato</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3.5 py-1.5 border-t border-slate-100 bg-slate-50/40 min-h-[30px] flex items-center justify-between">
            {clientContracts.length > COLUMN_ITEMS_PER_PAGE ? (
              <div className="w-full">
                <CompactPager
                  page={safeContractsPage}
                  totalPages={contractsTotalPages}
                  totalItems={clientContracts.length}
                  onPageChange={setContractsPage}
                  onViewAll={() => setAllListModal('contratos')}
                />
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">
                Sincronizado com o módulo Jurídico
              </span>
            )}
          </div>
        </div>
      </section>

      {/* BLOCO 4 — Histórico do cliente (largura total na parte inferior) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#14366B]" />
            <h2 className="text-sm font-semibold text-slate-900">Histórico do cliente</h2>
            <span className="text-xs font-mono text-slate-500">({sortedHistory.length})</span>
          </div>
          <CompactPager
            page={safeHistoryPage}
            totalPages={historyTotalPages}
            totalItems={sortedHistory.length}
            onPageChange={setHistoryPage}
            onViewAll={
              sortedHistory.length > HISTORY_PER_PAGE
                ? () => setAllListModal('historico')
                : undefined
            }
            viewAllLabel="Ver histórico completo"
          />
        </div>

        {sortedHistory.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Nenhum evento registrado no histórico deste cliente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 bg-slate-50/40">
                  <th className="py-1.5 px-4 w-36 whitespace-nowrap">Data / Hora</th>
                  <th className="py-1.5 px-3 w-72">Evento</th>
                  <th className="py-1.5 px-3">Descrição</th>
                  <th className="py-1.5 px-4 text-right w-44 whitespace-nowrap">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50/60">
                    <td className="py-1.5 px-4 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateTimeBR(h.data)}
                    </td>
                    <td className="py-1.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {h.acao}
                    </td>
                    <td
                      className="py-1.5 px-3 text-slate-600 max-w-[460px] truncate"
                      title={h.detalhe || '—'}
                    >
                      {h.detalhe || '—'}
                    </td>
                    <td className="py-1.5 px-4 text-right text-slate-600 whitespace-nowrap">
                      {h.usuario}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modais auxiliares de visualização completa quando há múltiplos registros */}
      <Modal
        open={allListModal === 'contatos'}
        onClose={() => setAllListModal(null)}
        title="Todos os contatos do cliente"
        subtitle={client.razaoSocial}
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="pb-2 pr-3">Nome</th>
                <th className="pb-2 pr-3">Cargo</th>
                <th className="pb-2 pr-3">E-mail</th>
                <th className="pb-2 pr-3">Telefone</th>
                <th className="pb-2 text-right">Tipo</th>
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
                  <td className="py-2.5 text-right text-xs text-slate-600">
                    {ct.principal ? 'Principal' : 'Secundário'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      <Modal
        open={allListModal === 'oportunidades'}
        onClose={() => setAllListModal(null)}
        title="Todas as oportunidades comerciais"
        subtitle={client.razaoSocial}
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2 px-3">Código</th>
                <th className="py-2 px-3">Título</th>
                <th className="py-2 px-3">Empresa</th>
                <th className="py-2 px-3">Responsável</th>
                <th className="py-2 px-3 text-right">Valor estimado</th>
                <th className="py-2 px-3">Estágio</th>
                <th className="py-2 px-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {clientOpps.map((opp) => (
                <tr key={opp.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-700">{opp.codigo}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{opp.titulo}</td>
                  <td className="py-2.5 px-3 text-slate-700">{opp.empresaGrupo}</td>
                  <td className="py-2.5 px-3 text-slate-600">{opp.responsavel}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(opp.valorEstimado)}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium text-slate-700">{opp.estagio}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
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
      </Modal>

      <Modal
        open={allListModal === 'propostas'}
        onClose={() => setAllListModal(null)}
        title="Todas as propostas comerciais"
        subtitle={client.razaoSocial}
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2 px-3">Número</th>
                <th className="py-2 px-3">Título</th>
                <th className="py-2 px-3 text-right">Valor</th>
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3">Situação</th>
                <th className="py-2 px-3 text-right">Registro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {clientProposals.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3 font-mono text-xs font-medium text-[#1B56B5]">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
                        openProposal(p.id);
                      }}
                      className="hover:underline"
                    >
                      {p.numero} ({p.versao})
                    </button>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{p.titulo}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(getProposalTotal(p))}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 tabular-nums">
                    {formatDateBR(p.dataEmissao)}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge status={p.situacao} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
                        openProposal(p.id);
                      }}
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
      </Modal>

      <Modal
        open={allListModal === 'contratos'}
        onClose={() => setAllListModal(null)}
        title="Todos os contratos vinculados"
        subtitle={client.razaoSocial}
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2 px-3">Número</th>
                <th className="py-2 px-3">Objeto</th>
                <th className="py-2 px-3 text-right">Valor</th>
                <th className="py-2 px-3">Vigência</th>
                <th className="py-2 px-3">Situação</th>
                <th className="py-2 px-3 text-right">Registro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {clientContracts.map((ct) => (
                <tr key={ct.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3 font-mono text-xs font-medium text-[#1B56B5]">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
                        openContract(ct.id);
                      }}
                      className="hover:underline"
                    >
                      {getContractDisplayCode(ct)}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{ct.titulo}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(ct.valorTotal)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {ct.dataInicio && ct.dataTermino
                      ? `${formatDateBR(ct.dataInicio)} a ${formatDateBR(ct.dataTermino)}`
                      : 'Vigência a definir'}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge status={ct.situacao} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
                        openContract(ct.id);
                      }}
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
      </Modal>

      <Modal
        open={allListModal === 'historico'}
        onClose={() => setAllListModal(null)}
        title="Histórico completo do cliente"
        subtitle={client.razaoSocial}
        size="xl"
      >
        <div className="divide-y divide-slate-100">
          {sortedHistory.map((h) => (
            <div
              key={h.id}
              className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-sm"
            >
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
      </Modal>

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
          <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 flex items-center justify-between">
            <span>Código da oportunidade</span>
            <span className="font-mono font-medium text-slate-800">
              Gerado automaticamente (OPP-2026-XXX)
            </span>
          </div>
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
