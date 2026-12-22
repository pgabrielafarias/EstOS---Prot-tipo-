import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpDown, Eye, FileSpreadsheet, Plus, Search } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { GroupCompany } from '../../types/estos';
import {
  formatDateBR,
  getContractDisplayCode,
  totaisPorMoeda,
  totalEmReais,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { EstadoVazio } from '../ui/EstadoVazio';
import { ValoresPorMoeda } from '../ui/ValoresPorMoeda';
import { Botao } from '../ui/Botao';
import { Cabecalho } from '../layout/Cabecalho';
import { ProposalFormModal } from './ProposalFormModal';
import { LinkDoContrato } from '../legal/LinkDoContrato';
import {
  contratoDaProposta,
  SITUACOES_DO_CONTRATO_NA_PROPOSTA,
  SituacaoExibidaDaProposta,
  situacaoExibidaDaProposta,
} from '../../utils/situacoesDoContrato';
import { propostasDoContrato } from '../../utils/propostasVinculadas';

type ProposalFilterType = 'Todas' | 'AprovadaSemContrato' | SituacaoExibidaDaProposta;

export const ProposalsListView: React.FC = () => {
  const { proposals, clients, opportunities, contracts, nav, openProposal, openClient } =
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
    () => new Set(contracts.flatMap((c) => propostasDoContrato(c).map((v) => v.propostaId))),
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
            : situacaoExibidaDaProposta(p, contracts) === statusFilter; // D-96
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
          // Ordena pelo valor em reais: moedas diferentes não são convertidas nem somadas
          const va = totalEmReais(a.itens, a.descontoGeralPercentual);
          const vb = totalEmReais(b.itens, b.descontoGeralPercentual);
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
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Propostas"
        descricao="Propostas Comerciais"
        acoes={
          <Botao
            variante="laranja" tamanho="grande"
            onClick={() => setModalOpen(true)}
          >
            <Plus />
            <span>Nova proposta</span>
          </Botao>
        }
      />

      {/* Filters */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por número, título, cliente, oportunidade ou responsável..."
            className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProposalFilterType)}
          className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
        >
          <option value="Todas">Todas as situações</option>
          <option value="AprovadaSemContrato">Aprovadas ainda não encaminhadas</option>
          <option value="Rascunho">Rascunho</option>
          <option value="Em elaboração">Em elaboração</option>
          <option value="Enviada">Enviada</option>
          <option value="Em negociação">Em negociação</option>
          <option value="Necessário reavaliação">Necessário reavaliação</option>
          <option value="Aprovada">Aprovada</option>
          {SITUACOES_DO_CONTRATO_NA_PROPOSTA.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          <option value="Recusada">Recusada</option>
          <option value="Cancelada">Cancelada</option>
          <option value="Expirada">Expirada</option>
        </select>
        {companyFilter !== 'Todas' && (
          <button
            type="button"
            onClick={() => setCompanyFilter('Todas')}
            className="px-2.5 py-1.5 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-xl hover:bg-primary/12"
          >
            Empresa: {companyFilter} ×
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
        {filtered.length === 0 ? (
          <EstadoVazio semMoldura icone={FileSpreadsheet} titulo="Nenhuma proposta encontrada" />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-3 px-4">Número</th>
                  <th className="py-3 px-4">Título</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Oportunidade</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('data')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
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
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      <span>Valor total</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filtered.map((prop) => {
                  const cli = clients.find((c) => c.id === prop.clienteId);
                  const opp = opportunities.find((o) => o.id === prop.oportunidadeId);
                  const linkedContract = contratoDaProposta(contracts, prop.id);
                  const totais = totaisPorMoeda(prop.itens, prop.descontoGeralPercentual);
                  return (
                    <tr key={prop.id} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-primary whitespace-nowrap">
                        <button type="button" onClick={() => openProposal(prop.id)} className="hover:underline">
                          {prop.numero}
                        </button>
                        <div className="text-xs text-muted-foreground/70">{prop.versao} · {prop.empresaFornecedora}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-foreground max-w-[260px]">
                        <button type="button" onClick={() => openProposal(prop.id)} className="text-left hover:text-primary">
                          {prop.titulo}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-foreground">
                        {cli ? (
                          <button type="button" onClick={() => openClient(cli.id)} className="hover:underline text-left">
                            {cli.nomeFantasia}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground max-w-[180px] truncate" title={opp?.titulo}>
                        {opp ? opp.codigo : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-foreground whitespace-nowrap">
                        {prop.responsavelComercial}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDateBR(prop.dataEmissao)}
                      </td>
                      <td
                        className={`py-3 px-4 text-xs tabular-nums whitespace-nowrap ${prop.situacao === 'Expirada' ? 'text-urgente-forte font-medium' : 'text-muted-foreground'}`}
                        title={prop.situacao === 'Expirada' ? 'Prazo de validade encerrado sem aprovação do cliente' : undefined}
                      >
                        {formatDateBR(prop.validade)}
                        {/* D-90: alerta da proposta expirada na listagem */}
                        {prop.situacao === 'Expirada' && (
                          <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            Validade encerrada
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-foreground tabular-nums whitespace-nowrap">
                        <ValoresPorMoeda totais={totais} className="items-end" />
                      </td>
                      <td className="py-3 px-4">
                        {/* D-96: uma situação só. Depois do encaminhamento, a situação vem do contrato
                            ("Pendente de contrato", "Contrato Vigente" ou "Contrato Encerrado"); abaixo, o contrato */}
                        <StatusBadge status={situacaoExibidaDaProposta(prop, contracts)} />
                        {linkedContract && (
                          <div className="mt-1.5 flex flex-col items-start gap-1">
                            <LinkDoContrato
                              contratoId={linkedContract.id}
                              className="text-xs font-mono text-primary hover:underline"
                            >
                              {getContractDisplayCode(linkedContract)}
                            </LinkDoContrato>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openProposal(prop.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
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
