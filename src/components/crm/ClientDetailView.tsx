import React, { useEffect, useMemo, useState } from 'react';
import {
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
  EMPRESAS_DO_GRUPO,
  formatarTotaisPorMoeda,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  opcoesDeEmpresa,
  REFERENCE_TODAY,
  rotuloDaEmpresa,
  totaisPorMoeda,
} from '../../utils/formatters';
import { naturezaDoCliente, situacaoExibidaDaProposta } from '../../utils/situacoesDoContrato';
import { Modal } from '../ui/Modal';
import { SituacaoDoContrato } from '../legal/SituacaoDoContrato';
import { StatusBadge } from '../ui/StatusBadge';
import { Botao } from '../ui/Botao';
import { ValoresPorMoeda } from '../ui/ValoresPorMoeda';
import { CampoNumerico } from '../ui/CampoNumerico';
import { Cabecalho } from '../layout/Cabecalho';
import { useRegistroEmFoco } from '../layout/useRegistroEmFoco';
import { ClientFormModal } from './ClientFormModal';
import { ProposalFormModal } from './ProposalFormModal';
import { LinkDoContrato } from '../legal/LinkDoContrato';

const CONTACTS_PER_PAGE = 3;
const COLUMN_ITEMS_PER_PAGE = 2;
const HISTORY_PER_PAGE = 3;

const OPPORTUNITY_STAGE_STYLES: Record<Opportunity['estagio'], string> = {
  Qualificação: 'bg-muted text-foreground border-border',
  'Levantamento Técnico': 'bg-serie-b/10 text-serie-b-texto border-serie-b/30',
  'Proposta em Elaboração': 'bg-primary/8 text-primary border-primary/20',
  Negociação: 'bg-atencao-suave text-atencao-forte border-atencao/30',
  Ganha: 'bg-bom-suave text-bom-forte border-bom/25',
  Perdida: 'bg-urgente-suave text-urgente-forte border-urgente/25',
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
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      {totalPages > 1 ? (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            aria-label="Página anterior"
            className="p-0.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-1 font-mono tabular-nums text-muted-foreground">
            {page}/{totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            aria-label="Próxima página"
            className="p-0.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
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
          className="font-medium text-primary hover:underline whitespace-nowrap"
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
    nav,
    navigateTo,
    openProposal,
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
  useRegistroEmFoco(oppsPage);
  const [propsPage, setPropsPage] = useState(1);
  const [contractsPage, setContractsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  // Opportunity form state
  const [oppTitle, setOppTitle] = useState('');
  const [oppCompany, setOppCompany] = useState<GroupCompany>(EMPRESAS_DO_GRUPO[0]);
  const [oppOwner, setOppOwner] = useState('Carlos Eduardo');
  const [oppValue, setOppValue] = useState<number | null>(250000);
  const [oppStage, setOppStage] = useState<Opportunity['estagio']>('Qualificação');

  useEffect(() => {
    setContactsPage(1);
    // D-137: a oportunidade aberta por uma atividade pode estar em outra página da lista
    const emFoco = clientOpps.findIndex((o) => o.id === nav.registroEmFoco);
    setOppsPage(emFoco < 0 ? 1 : Math.floor(emFoco / COLUMN_ITEMS_PER_PAGE) + 1);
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
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-8 text-center">
        <p className="text-sm text-muted-foreground">Cliente não encontrado.</p>
        <button
          type="button"
          onClick={() => navigateTo('crm-clientes')}
          className="mt-3 text-sm font-medium text-primary hover:underline"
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
    totaisPorMoeda(p.itens, p.descontoGeralPercentual); // um total por moeda, sem conversão

  const handleCreateOpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim()) return;
    addOpportunity({
      titulo: oppTitle.trim(),
      clienteId: client.id,
      empresaGrupo: oppCompany,
      responsavel: oppOwner,
      valorEstimado: oppValue ?? 0,
      estagio: oppStage,
      dataAbertura: REFERENCE_TODAY,
      previsaoFechamento: '2027-02-28',
    });
    setOppTitle('');
    setOppModalOpen(false);
    setOppsPage(1);
  };

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={{
          rotulo: 'Clientes',
          aoVoltar: () => navigateTo('crm-clientes'),
        }}
        titulo={client.razaoSocial}
        aoLadoDoTitulo={<StatusBadge status={client.situacao} />}
        descricao={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-medium text-foreground">{client.nomeFantasia}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-foreground">{client.cnpj}</span>
            <span aria-hidden="true">·</span>
            <span>{client.segmento}</span>
            {client.tambemFornecedorId && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openSupplier(client.tambemFornecedorId!)}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <Truck className="size-3.5" />
                  <span>Abrir perfil como Fornecedor</span>
                </button>
              </>
            )}
          </div>
        }
        acoes={
          <>
            <Botao variante="contorno" onClick={() => setEditOpen(true)}>
              <Pencil />
              <span>Editar cadastro</span>
            </Botao>
            <Botao
              variante="laranja" tamanho="grande"
              onClick={() => {
                setSelectedOppIdForProp(clientOpps[0]?.id);
                setPropModalOpen(true);
              }}
            >
              <Plus />
              <span>Nova proposta</span>
            </Botao>
          </>
        }
      />

      {/* BLOCO 2 — Dados cadastrais e Contatos lado a lado */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Coluna esquerda — Dados cadastrais */}
        <div className="lg:col-span-5 bg-card border border-border rounded-3xl shadow-cartao overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/30">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Building2 className="w-4 h-4 text-primary" />
              <h2>Dados cadastrais</h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {client.cidadeUf || 'Cadastro CRM'}
            </span>
          </div>
          <dl className="px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs flex-1 content-start">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Razão social</dt>
              <dd className="font-medium text-foreground truncate" title={client.razaoSocial}>
                {client.razaoSocial}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Nome fantasia</dt>
              <dd className="font-medium text-foreground truncate" title={client.nomeFantasia}>
                {client.nomeFantasia}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">CNPJ</dt>
              <dd className="font-mono text-foreground">{client.cnpj}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Segmento</dt>
              <dd className="text-foreground truncate" title={client.segmento}>
                {client.segmento}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Natureza</dt>
              <dd className="text-foreground">{naturezaDoCliente(client)}</dd>
            </div>
            <div className="sm:col-span-2 min-w-0">
              <dt className="text-xs text-muted-foreground">Endereço</dt>
              <dd
                className="text-foreground truncate"
                title={`${client.endereco || '—'}${client.cidadeUf ? ` — ${client.cidadeUf}` : ''}`}
              >
                {client.endereco || '—'}
                {client.cidadeUf ? ` — ${client.cidadeUf}` : ''}
              </dd>
            </div>
          </dl>
        </div>

        {/* Coluna direita — Contatos */}
        <div className="lg:col-span-7 bg-card border border-border rounded-3xl shadow-cartao overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/30">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Contatos</h2>
              <span className="text-xs font-mono text-muted-foreground">({client.contatos.length})</span>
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
                className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
              >
                Gerenciar contatos
              </button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-1.5 px-3.5">Nome</th>
                  <th className="py-1.5 px-2.5">CPF</th>
                  <th className="py-1.5 px-2.5">Cargo</th>
                  <th className="py-1.5 px-2.5">E-mail</th>
                  <th className="py-1.5 px-2.5">Telefone</th>
                  <th className="py-1.5 px-3.5 text-right">Tipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {visibleContacts.map((ct) => (
                  <tr key={ct.id} className="hover:bg-muted/30">
                    <td className="py-2 px-3.5 font-medium text-foreground whitespace-nowrap">
                      {ct.nome}
                    </td>
                    <td className="py-2 px-2.5 text-muted-foreground font-mono whitespace-nowrap">
                      {ct.cpf || '—'}
                    </td>
                    <td className="py-2 px-2.5 text-muted-foreground max-w-[160px] truncate" title={ct.cargo}>
                      {ct.cargo || '—'}
                    </td>
                    <td className="py-2 px-2.5 text-muted-foreground max-w-[210px] truncate" title={ct.email}>
                      {ct.email || '—'}
                    </td>
                    <td className="py-2 px-2.5 text-muted-foreground tabular-nums whitespace-nowrap">
                      {ct.telefone || '—'}
                    </td>
                    <td className="py-2 px-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-block text-xs font-medium px-1.5 py-0.5 rounded-md ${
                          ct.principal
                            ? 'bg-primary/8 text-primary border border-primary/20'
                            : 'text-muted-foreground bg-muted'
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
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden flex flex-col min-w-0">
          <div className="px-3.5 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/30">
            <div className="flex items-center gap-1.5 min-w-0">
              <Target className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-semibold text-foreground truncate">
                Oportunidades comerciais
              </h2>
              <span className="text-xs font-mono text-muted-foreground shrink-0">
                ({clientOpps.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOppModalOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12 shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Nova oportunidade</span>
            </button>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {clientOpps.length === 0 ? (
              <div className="p-5 text-center text-xs text-muted-foreground">
                Nenhuma oportunidade registrada para este cliente.
              </div>
            ) : (
              visibleOpps.map((opp) => (
                <div
                  key={opp.id}
                  data-registro={opp.id}
                  className="px-3.5 py-2.5 hover:bg-muted/40 transition-colors min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {opp.codigo}
                      </span>
                      <span className="text-xs font-medium px-1.5 py-0.5 rounded-md bg-muted text-foreground">
                        {opp.empresaGrupo}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-md border whitespace-nowrap ${
                        OPPORTUNITY_STAGE_STYLES[opp.estagio]
                      }`}
                    >
                      {opp.estagio}
                    </span>
                  </div>

                  <p
                    className="mt-1 text-xs font-medium text-foreground truncate"
                    title={opp.titulo}
                  >
                    {opp.titulo}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="text-muted-foreground truncate min-w-0">
                      <span>{opp.responsavel}</span>
                      <span className="mx-1" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-semibold text-foreground tabular-nums">
                        {formatCurrency(opp.valorEstimado)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOppIdForProp(opp.id);
                        setPropModalOpen(true);
                      }}
                      className="font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      + Gerar proposta
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3.5 py-1.5 border-t border-border/60 bg-muted/20 min-h-[30px] flex items-center justify-between">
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
              <span className="text-xs text-muted-foreground/70">
                Pipeline vinculado no CRM
              </span>
            )}
          </div>
        </div>

        {/* Coluna 2 — Propostas comerciais */}
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden flex flex-col min-w-0">
          <div className="px-3.5 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/30">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileText className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-semibold text-foreground truncate">
                Propostas comerciais
              </h2>
              <span className="text-xs font-mono text-muted-foreground shrink-0">
                ({clientProposals.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedOppIdForProp(clientOpps[0]?.id);
                setPropModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12 shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Nova proposta</span>
            </button>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {clientProposals.length === 0 ? (
              <div className="p-5 text-center text-xs text-muted-foreground">
                Nenhuma proposta vinculada a este cliente.
              </div>
            ) : (
              visibleProps.map((p) => (
                <div
                  key={p.id}
                  className="px-3.5 py-2.5 hover:bg-muted/40 transition-colors min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openProposal(p.id)}
                      className="font-mono text-xs font-semibold text-primary hover:underline truncate"
                    >
                      {p.numero} ({p.versao})
                    </button>
                    <StatusBadge status={situacaoExibidaDaProposta(p, contracts)} />
                  </div>

                  <button
                    type="button"
                    onClick={() => openProposal(p.id)}
                    className="mt-1 text-left text-xs font-medium text-foreground hover:text-primary truncate block w-full"
                    title={p.titulo}
                  >
                    {p.titulo}
                  </button>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="text-muted-foreground tabular-nums truncate min-w-0">
                      <span className="font-mono font-semibold text-foreground">
                        {formatarTotaisPorMoeda(getProposalTotal(p))}
                      </span>
                      <span className="mx-1" aria-hidden="true">
                        ·
                      </span>
                      <span>{formatDateBR(p.dataEmissao)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openProposal(p.id)}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Abrir proposta</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3.5 py-1.5 border-t border-border/60 bg-muted/20 min-h-[30px] flex items-center justify-between">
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
              <span className="text-xs text-muted-foreground/70">
                Clique na proposta para abrir detalhes
              </span>
            )}
          </div>
        </div>

        {/* Coluna 3 — Contratos vinculados */}
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden flex flex-col min-w-0">
          <div className="px-3.5 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/30">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileSignature className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-semibold text-foreground truncate">
                Contratos vinculados
              </h2>
              <span className="text-xs font-mono text-muted-foreground shrink-0">
                ({clientContracts.length})
              </span>
            </div>
            <span className="text-xs font-medium text-muted-foreground shrink-0">Jurídico</span>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {clientContracts.length === 0 ? (
              <div className="p-5 text-center text-xs text-muted-foreground">
                Nenhum contrato formalizado para este cliente até o momento.
              </div>
            ) : (
              visibleContracts.map((ct) => (
                <div
                  key={ct.id}
                  className="px-3.5 py-2.5 hover:bg-muted/40 transition-colors min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <LinkDoContrato
                      contratoId={ct.id}
                      className="font-mono text-xs font-semibold text-primary hover:underline truncate"
                    >
                      {getContractDisplayCode(ct)}
                    </LinkDoContrato>
                    <SituacaoDoContrato contrato={ct} />
                  </div>

                  <LinkDoContrato
                    contratoId={ct.id}
                    className="mt-1 text-left text-xs font-medium text-foreground hover:text-primary truncate block w-full"
                    title={ct.titulo}
                  >
                    {ct.titulo}
                  </LinkDoContrato>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="text-muted-foreground tabular-nums truncate min-w-0">
                      <span className="font-mono font-semibold text-foreground">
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
                    <LinkDoContrato
                      contratoId={ct.id}
                      comIcone
                      ocultarSemAcesso
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Abrir contrato</span>
                    </LinkDoContrato>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3.5 py-1.5 border-t border-border/60 bg-muted/20 min-h-[30px] flex items-center justify-between">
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
              <span className="text-xs text-muted-foreground/70">
                Sincronizado com o módulo Jurídico
              </span>
            )}
          </div>
        </div>
      </section>

      {/* BLOCO 4 — Histórico do cliente (largura total na parte inferior) */}
      <section className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        <div className="px-4 py-2 border-b border-border flex items-center justify-between gap-2 bg-muted/30">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Histórico do cliente</h2>
            <span className="text-xs font-mono text-muted-foreground">({sortedHistory.length})</span>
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
          <div className="p-4 text-center text-xs text-muted-foreground">
            Nenhum evento registrado no histórico deste cliente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-1.5 px-4 w-36 whitespace-nowrap">Data / Hora</th>
                  <th className="py-1.5 px-3 w-72">Evento</th>
                  <th className="py-1.5 px-3">Descrição</th>
                  <th className="py-1.5 px-4 text-right w-44 whitespace-nowrap">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {visibleHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-muted/30">
                    <td className="py-1.5 px-4 font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDateTimeBR(h.data)}
                    </td>
                    <td className="py-1.5 px-3 font-medium text-foreground whitespace-nowrap">
                      {h.acao}
                    </td>
                    <td
                      className="py-1.5 px-3 text-muted-foreground max-w-[460px] truncate"
                      title={h.detalhe || '—'}
                    >
                      {h.detalhe || '—'}
                    </td>
                    <td className="py-1.5 px-4 text-right text-muted-foreground whitespace-nowrap">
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
          <table className="tabela w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="pb-2 pr-3">Nome</th>
                <th className="pb-2 pr-3">CPF</th>
                <th className="pb-2 pr-3">Cargo</th>
                <th className="pb-2 pr-3">E-mail</th>
                <th className="pb-2 pr-3">Telefone</th>
                <th className="pb-2 text-right">Tipo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {client.contatos.map((ct) => (
                <tr key={ct.id}>
                  <td className="py-2.5 pr-3 font-medium text-foreground">{ct.nome}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground text-xs font-mono whitespace-nowrap">{ct.cpf || '—'}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{ct.cargo || '—'}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground text-xs">{ct.email || '—'}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground text-xs tabular-nums whitespace-nowrap">
                    {ct.telefone || '—'}
                  </td>
                  <td className="py-2.5 text-right text-xs text-muted-foreground">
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
          <table className="tabela w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="py-2 px-3">Código</th>
                <th className="py-2 px-3">Título</th>
                <th className="py-2 px-3">Empresa</th>
                <th className="py-2 px-3">Responsável</th>
                <th className="py-2 px-3 text-right">Valor estimado</th>
                <th className="py-2 px-3">Estágio</th>
                <th className="py-2 px-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clientOpps.map((opp) => (
                <tr key={opp.id} className="hover:bg-muted/30">
                  <td className="py-2.5 px-3 font-mono text-xs text-foreground">{opp.codigo}</td>
                  <td className="py-2.5 px-3 font-medium text-foreground">{opp.titulo}</td>
                  <td className="py-2.5 px-3 text-foreground">{opp.empresaGrupo}</td>
                  <td className="py-2.5 px-3 text-muted-foreground">{opp.responsavel}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(opp.valorEstimado)}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium text-foreground">{opp.estagio}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
                        setSelectedOppIdForProp(opp.id);
                        setPropModalOpen(true);
                      }}
                      className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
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
          <table className="tabela w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="py-2 px-3">Número</th>
                <th className="py-2 px-3">Título</th>
                <th className="py-2 px-3 text-right">Valor</th>
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3">Situação</th>
                <th className="py-2 px-3 text-right">Registro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clientProposals.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="py-2.5 px-3 font-mono text-xs font-medium text-primary">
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
                  <td className="py-2.5 px-3 font-medium text-foreground">{p.titulo}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    <ValoresPorMoeda totais={getProposalTotal(p)} className="items-end" />
                  </td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground tabular-nums">
                    {formatDateBR(p.dataEmissao)}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge status={situacaoExibidaDaProposta(p, contracts)} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAllListModal(null);
                        openProposal(p.id);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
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
          <table className="tabela w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="py-2 px-3">Número</th>
                <th className="py-2 px-3">Objeto</th>
                <th className="py-2 px-3 text-right">Valor</th>
                <th className="py-2 px-3">Vigência</th>
                <th className="py-2 px-3">Situação</th>
                <th className="py-2 px-3 text-right">Registro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clientContracts.map((ct) => (
                <tr key={ct.id} className="hover:bg-muted/30">
                  <td className="py-2.5 px-3 font-mono text-xs font-medium text-primary">
                    <LinkDoContrato
                      contratoId={ct.id}
                      antesDeAbrir={() => setAllListModal(null)}
                      className="hover:underline"
                    >
                      {getContractDisplayCode(ct)}
                    </LinkDoContrato>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-foreground">{ct.titulo}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(ct.valorTotal)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {ct.dataInicio && ct.dataTermino
                      ? `${formatDateBR(ct.dataInicio)} a ${formatDateBR(ct.dataTermino)}`
                      : 'Vigência a definir'}
                  </td>
                  <td className="py-2.5 px-3">
                    <SituacaoDoContrato contrato={ct} />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <LinkDoContrato
                      contratoId={ct.id}
                      antesDeAbrir={() => setAllListModal(null)}
                      comIcone
                      ocultarSemAcesso
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      <span>Abrir contrato</span>
                    </LinkDoContrato>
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
        <div className="divide-y divide-border/60">
          {sortedHistory.map((h) => (
            <div
              key={h.id}
              className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-sm"
            >
              <div>
                <span className="font-medium text-foreground">{h.acao}</span>
                {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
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
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="opp-form"
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              Registrar oportunidade
            </button>
          </>
        }
      >
        <form id="opp-form" onSubmit={handleCreateOpp} className="space-y-4">
          <div className="px-3 py-2 bg-muted/50 border border-border rounded-lg text-xs text-muted-foreground flex items-center justify-between">
            <span>Código da oportunidade</span>
            <span className="font-mono font-medium text-foreground">
              Gerado automaticamente (OPP-2026-XXX)
            </span>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Título da oportunidade *</span>
            <input
              type="text"
              value={oppTitle}
              onChange={(e) => setOppTitle(e.target.value)}
              placeholder="Ex.: Fornecimento de scanner de bagagens Gate 4"
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-foreground">Empresa fornecedora</span>
              <select
                value={oppCompany}
                onChange={(e) => setOppCompany(e.target.value as GroupCompany)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                {opcoesDeEmpresa(oppCompany).map((c) => (
                  <option key={c} value={c}>
                    {rotuloDaEmpresa(c)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Responsável comercial</span>
              <select
                value={oppOwner}
                onChange={(e) => setOppOwner(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.nome}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Valor estimado (R$)</span>
              <CampoNumerico
                formato="moeda"
                placeholder="R$ 0,00"
                value={oppValue}
                onValueChange={setOppValue}
                className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Estágio</span>
              <select
                value={oppStage}
                onChange={(e) => setOppStage(e.target.value as Opportunity['estagio'])}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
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
