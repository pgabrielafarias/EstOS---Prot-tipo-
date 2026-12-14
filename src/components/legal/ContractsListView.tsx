import React, { useEffect, useMemo, useState } from 'react';
import { Eye, FileSignature, Plus, Search, Truck, UserCheck, Users, X } from 'lucide-react';
import { ContractExpiryFilter, useEstOS } from '../../context/EstOSContext';
import { ContractPartyType, ContractStatus, GroupCompany } from '../../types/estos';
import {
  daysUntil,
  formatCurrency,
  formatDateBR,
  getContractDisplayCode,
  hasValidDate,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { EstadoVazio } from '../ui/EstadoVazio';
import { ContractFormModal } from './ContractFormModal';
import { Botao } from '../ui/Botao';
import { Aba, Cabecalho } from '../layout/Cabecalho';

function matchesExpiryBucket(
  dataTermino: string,
  situacao: ContractStatus,
  bucket: ContractExpiryFilter
): boolean {
  if (bucket === 'todos') return true;
  if (
    situacao === 'Encerrado' ||
    situacao === 'Solicitação pendente' ||
    situacao === 'Em análise' ||
    !hasValidDate(dataTermino)
  ) {
    return false;
  }
  const days = daysUntil(dataTermino);
  if (bucket === 'vencidos') return days < 0;
  if (bucket === 'ate-30') return days >= 0 && days <= 30;
  if (bucket === '31-60') return days > 30 && days <= 60;
  if (bucket === '61-90') return days > 60 && days <= 90;
  if (bucket === 'acima-90') return days > 90;
  if (bucket === 'ate-90') return days >= 0 && days <= 90;
  return true;
}

const EXPIRY_LABELS: Record<ContractExpiryFilter, string> = {
  todos: 'Todos os prazos',
  vencidos: 'Vencidos (sem encerramento)',
  'ate-30': 'Vencimento em até 30 dias',
  '31-60': 'Vencimento de 31 a 60 dias',
  '61-90': 'Vencimento de 61 a 90 dias',
  'acima-90': 'Vencimento acima de 90 dias',
  'ate-90': 'Próximos do vencimento (até 90 dias)',
};

// Jurídico › Contratos usa esta lista em duas telas:
// - Pendentes: as solicitações recebidas do Comercial, ainda não incorporadas como contrato
//   ("Solicitação pendente" e "Em análise"), sem abas de parte e sem "Novo contrato";
// - Gestão de Contratos: os contratos de clientes e fornecedores, sem essas solicitações.
const SITUACOES_DE_SOLICITACAO: ContractStatus[] = ['Solicitação pendente', 'Em análise'];
const SITUACOES_DE_CONTRATO: ContractStatus[] = [
  'Em elaboração',
  'Pendente de assinatura',
  'Vigente',
  'Em encerramento',
  'Encerrado',
];

export const ContractsListView: React.FC<{ modo: 'pendentes' | 'gestao' }> = ({ modo }) => {
  const {
    contracts,
    proposals,
    opportunities,
    nav,
    navigateTo,
    openContract,
    openProposal,
    openClient,
    openSupplier,
    assumeContractRequest,
    clearPendingProposalForContract,
  } = useEstOS();

  const pendentes = modo === 'pendentes';
  const situacoesDaTela = pendentes ? SITUACOES_DE_SOLICITACAO : SITUACOES_DE_CONTRATO;
  const doRecorte = (c: (typeof contracts)[number]) => situacoesDaTela.includes(c.situacao);
  // As solicitações vêm das propostas do Comercial, por isso Pendentes usa as colunas de cliente.
  const activeTab: ContractPartyType = pendentes ? 'Cliente' : nav.contractsTab;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ContractStatus>('Todos');
  const [companyFilter, setCompanyFilter] = useState<'Todas' | GroupCompany>('Todas');
  const [typeFilter, setTypeFilter] = useState<string>('Todos');
  const [expiryFilter, setExpiryFilter] = useState<ContractExpiryFilter>('todos');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const pedido = nav.contractsStatusFilter;
    setStatusFilter(pedido && pedido !== 'Todos' && situacoesDaTela.includes(pedido) ? pedido : 'Todos');
    setCompanyFilter(nav.contractsCompanyFilter || 'Todas');
    setTypeFilter(nav.contractsTypeFilter || 'Todos');
    setExpiryFilter(nav.contractsExpiryFilter || 'todos');
  }, [
    modo,
    nav.contractsStatusFilter,
    nav.contractsCompanyFilter,
    nav.contractsTypeFilter,
    nav.contractsExpiryFilter,
  ]);

  // Open modal automatically if pendingProposalIdForContract is set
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

  const baseMatches = (c: (typeof contracts)[number]) => {
    const q = search.trim().toLowerCase();
    const matchesStatus = statusFilter === 'Todos' || c.situacao === statusFilter;
    const matchesCompany = companyFilter === 'Todas' || c.empresaGrupo === companyFilter;
    const matchesType = typeFilter === 'Todos' || c.tipoContrato === typeFilter;
    const matchesExpiry = matchesExpiryBucket(c.dataTermino, c.situacao, expiryFilter);
    const originProp = c.propostaOrigemId
      ? proposals.find((p) => p.id === c.propostaOrigemId)
      : null;
    const originOpp = c.oportunidadeOrigemId
      ? opportunities.find((o) => o.id === c.oportunidadeOrigemId)
      : null;
    const matchesSearch =
      !q ||
      c.numero.toLowerCase().includes(q) ||
      (c.numeroSolicitacao || '').toLowerCase().includes(q) ||
      (originProp?.numero || '').toLowerCase().includes(q) ||
      (originOpp?.codigo || '').toLowerCase().includes(q) ||
      c.titulo.toLowerCase().includes(q) ||
      c.contratanteNome.toLowerCase().includes(q) ||
      c.contratadaNome.toLowerCase().includes(q) ||
      c.responsavelJuridico.toLowerCase().includes(q);
    return doRecorte(c) && matchesStatus && matchesCompany && matchesType && matchesExpiry && matchesSearch;
  };

  const hasExtraFilters =
    statusFilter !== 'Todos' ||
    companyFilter !== 'Todas' ||
    typeFilter !== 'Todos' ||
    expiryFilter !== 'todos';

  const clientCount = contracts.filter((c) => c.tipoParte === 'Cliente' && baseMatches(c)).length;
  const supplierCount = contracts.filter(
    (c) => c.tipoParte === 'Fornecedor' && baseMatches(c)
  ).length;

  const filtered = useMemo(
    () => contracts.filter((c) => (pendentes || c.tipoParte === activeTab) && baseMatches(c)),
    [contracts, modo, activeTab, search, statusFilter, companyFilter, typeFilter, expiryFilter]
  );

  const switchPartyTab = (tab: ContractPartyType) => {
    navigateTo('juridico-contratos', {
      contractsTab: tab,
      contractsStatusFilter: statusFilter,
      contractsCompanyFilter: companyFilter,
      contractsTypeFilter: typeFilter,
      contractsExpiryFilter: expiryFilter,
    });
  };

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo={pendentes ? 'Pendentes' : 'Gestão de Contratos'}
        descricao={pendentes ? 'Solicitações de contrato encaminhadas pelo Comercial' : 'Formalização e Acervo Contratual'}
        acoes={
          pendentes ? undefined : (
          <Botao variante="laranja" tamanho="grande" onClick={() => setModalOpen(true)}>
            <Plus />
            <span>
              {activeTab === 'Cliente' ? 'Novo contrato de cliente' : 'Novo contrato de fornecedor'}
            </span>
          </Botao>
          )
        }
        abas={
          pendentes ? undefined : (
          <>
            <Aba
              ativa={activeTab === 'Cliente'}
              onClick={() => switchPartyTab('Cliente')}
              icone={Users}
              contador={clientCount}
            >
              Clientes
            </Aba>
            <Aba
              ativa={activeTab === 'Fornecedor'}
              onClick={() => switchPartyTab('Fornecedor')}
              icone={Truck}
              contador={supplierCount}
            >
              Fornecedores
            </Aba>
          </>
          )
        }
      />

      {/* Search & Filters */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pendentes ? 'Buscar solicitações por nº, proposta, objeto ou parte...' : `Buscar ${activeTab === 'Cliente' ? 'contratos de clientes' : 'contratos de fornecedores'} por nº, solicitação, proposta, objeto ou parte...`}
              className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Todos' | ContractStatus)}
            className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
          >
            <option value="Todos">Todas as situações</option>
            {situacoesDaTela.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value as 'Todas' | GroupCompany)}
            className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
          >
            <option value="Todas">Todas as empresas</option>
            <option value="EBCO">EBCO</option>
            <option value="Techscan">Techscan</option>
            <option value="Seabox">Seabox</option>
          </select>
        </div>

        {/* Status quick-filter pills with clear differentiation of Solicitação pendente / Em análise */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/60">
          {(['Todos', ...situacoesDaTela] as const).map((st) => {
            const daTela = contracts.filter((c) => (pendentes || c.tipoParte === activeTab) && doRecorte(c));
            const count = st === 'Todos' ? daTela.length : daTela.filter((c) => c.situacao === st).length;
            const active = statusFilter === st;
            const isPendingAlert = st === 'Solicitação pendente' && count > 0;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary'
                    : isPendingAlert
                    ? 'bg-atencao-suave text-atencao-forte border-atencao/45 hover:bg-atencao/15'
                    : 'bg-muted/50 text-muted-foreground border-border hover:bg-muted'
                }`}
              >
                <span>{st === 'Todos' ? 'Todos' : st}</span>
                <span
                  className={`text-xs tabular-nums px-1 rounded-md ${
                    active ? 'bg-card/20 text-primary-foreground' : 'bg-card/80 text-foreground'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {hasExtraFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-muted-foreground">Filtros aplicados:</span>
            {typeFilter !== 'Todos' && (
              <button
                type="button"
                onClick={() => setTypeFilter('Todos')}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/8 text-primary border border-primary/20 rounded-lg hover:bg-primary/12"
              >
                <span>Tipo: {typeFilter}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {expiryFilter !== 'todos' && (
              <button
                type="button"
                onClick={() => setExpiryFilter('todos')}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/8 text-primary border border-primary/20 rounded-lg hover:bg-primary/12"
              >
                <span>{EXPIRY_LABELS[expiryFilter]}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStatusFilter('Todos');
                setCompanyFilter('Todas');
                setTypeFilter('Todos');
                setExpiryFilter('todos');
              }}
              className="text-muted-foreground hover:text-foreground underline ml-1"
            >
              Limpar todos
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        {filtered.length === 0 ? (
          <EstadoVazio
            semMoldura
            icone={FileSignature}
            titulo={pendentes ? 'Nenhuma solicitação pendente encontrada' : 'Nenhum contrato encontrado'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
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
              <tbody className="divide-y divide-border text-sm">
                {filtered.map((ct) => {
                  const originProp = ct.propostaOrigemId
                    ? proposals.find((p) => p.id === ct.propostaOrigemId)
                    : null;
                  const originOpp = ct.oportunidadeOrigemId
                    ? opportunities.find((o) => o.id === ct.oportunidadeOrigemId)
                    : null;
                  const displayCode = getContractDisplayCode(ct);
                  const isRequestOnly = !ct.numero && Boolean(ct.numeroSolicitacao);
                  const hasValidityDates =
                    hasValidDate(ct.dataInicio) && hasValidDate(ct.dataTermino);

                  return (
                    <tr
                      key={ct.id}
                      className={`hover:bg-muted/40 transition-colors ${
                        ct.situacao === 'Solicitação pendente' ? 'bg-atencao-suave/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openContract(ct.id)}
                          className={`font-semibold hover:underline ${
                            isRequestOnly ? 'text-atencao-forte' : 'text-primary'
                          }`}
                        >
                          {displayCode}
                        </button>
                        {isRequestOnly ? (
                          <div className="font-sans text-xs text-atencao-forte mt-0.5">
                            Solicitação CRM · Aguardando nº
                          </div>
                        ) : ct.numeroSolicitacao ? (
                          <div className="font-sans text-xs text-muted-foreground/70 mt-0.5">
                            Solic.: {ct.numeroSolicitacao}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 font-medium text-foreground max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => openContract(ct.id)}
                          className="text-left hover:text-primary"
                        >
                          {ct.titulo}
                        </button>
                        <div className="text-xs text-muted-foreground">
                          {ct.tipoContrato || 'Tipo contratual a definir pelo Jurídico'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-foreground">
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
                          <span>
                            {ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {activeTab === 'Cliente' ? (
                          originProp ? (
                            <div>
                              <button
                                type="button"
                                onClick={() => openProposal(originProp.id)}
                                className="font-mono text-primary hover:underline"
                              >
                                {originProp.numero} ({ct.propostaVersaoAprovada || originProp.versao})
                              </button>
                              {originOpp && (
                                <div className="text-xs text-muted-foreground font-mono">
                                  {originOpp.codigo}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground/70">Legado / Direto</span>
                          )
                        ) : (
                          <span className="text-foreground">{ct.empresaGrupo}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-foreground tabular-nums whitespace-nowrap">
                        {formatCurrency(ct.valorTotal)}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {hasValidityDates ? (
                          `${formatDateBR(ct.dataInicio)} a ${formatDateBR(ct.dataTermino)}`
                        ) : (
                          <span className="text-muted-foreground/70 italic">Vigência a definir</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-foreground whitespace-nowrap">
                        {ct.responsavelJuridico || (
                          <span className="text-muted-foreground/70 italic">Aguardando assunção</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={ct.situacao} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {ct.situacao === 'Solicitação pendente' && (
                            <button
                              type="button"
                              onClick={() => assumeContractRequest(ct.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Assumir</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openContract(ct.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Abrir</span>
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

      <ContractFormModal
        open={modalOpen}
        onClose={handleCloseModal}
        defaultPartyType={activeTab}
        presetProposalId={nav.pendingProposalIdForContract}
      />
    </div>
  );
};
