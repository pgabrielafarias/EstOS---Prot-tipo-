import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FileClock,
  FileSignature,
  Filter,
  Inbox,
  RefreshCw,
  Repeat,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { ContractExpiryFilter, useEstOS } from '../../context/EstOSContext';
import {
  AdjustmentStatus,
  Contract,
  ContractPartyType,
  ContractStatus,
  GroupCompany,
} from '../../types/estos';
import { daysUntil, empresasParaFiltro, formatCurrency, hasValidDate, rotuloDaEmpresa } from '../../utils/formatters';
import { antesDaFormalizacao, contratoFinalizado, emEncerramento, secaoDaSituacao } from '../../utils/situacoesDoContrato';
import { grupoDaObrigacao, situacaoDoDocumento } from '../../utils/prazosDeControle';
import { situacaoDoReajuste } from '../../utils/reajustes';
import { situacoesOperacionais } from '../../utils/situacaoOperacional';
import {
  ChartDatum,
  DonutChart,
  HorizontalBarChart,
  VerticalBarChart,
} from './ExecutiveCharts';
import { Botao } from '../ui/Botao';
import { CartaoDeNumero } from '../ui/CartaoDeNumero';
import { Cabecalho } from '../layout/Cabecalho';

type PeriodFilter = 'todos' | 'vencidos' | 'ate-30' | 'ate-60' | 'ate-90' | 'acima-90';

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  todos: 'Todos os períodos',
  vencidos: 'Vencidos (sem encerramento)',
  'ate-30': 'Vencimento em até 30 dias',
  'ate-60': 'Vencimento em até 60 dias',
  'ate-90': 'Vencimento em até 90 dias',
  'acima-90': 'Acima de 90 dias',
};

const CONTRACT_STATUS_ORDER: ContractStatus[] = [
  'Vigente',
  'Análise de continuidade',
  'Reajuste em negociação',
  'Aditivo em negociação',
  'Ofício em negociação',
  'Solicitar encerramento',
  'Em elaboração',
  'Informações pendentes',
  'Congelado',
  'Em análise do cliente',
  'Pendente de assinatura',
  'Planejamento de encerramento',
  'Em encerramento',
  'Encerrado',
  'Cancelado',
];

// Situações que o gráfico sempre mostrava; as novas só aparecem quando há contratos nelas
const SITUACOES_SEMPRE_NO_GRAFICO: ContractStatus[] = [
  'Vigente',
  'Em elaboração',
  'Pendente de assinatura',
  'Em encerramento',
  'Encerrado',
];

const CONTRACT_STATUS_COLORS: Record<ContractStatus, string> = {
  'Solicitação pendente': 'var(--atencao-vivo)',
  'Em análise': 'var(--chart-3)',
  Vigente: 'var(--bom-vivo)',
  'Em elaboração': 'var(--chart-1)',
  'Pendente de assinatura': 'var(--atencao-vivo)',
  'Planejamento de encerramento': 'var(--chart-4)',
  'Em encerramento': 'var(--serie-c)',
  Encerrado: 'var(--neutro)',
  Cancelado: 'var(--neutro)',
  'Informações pendentes': 'var(--atencao-vivo)',
  Congelado: 'var(--neutro)',
  'Em análise do cliente': 'var(--chart-2)',
  'Pendente de análise': 'var(--atencao-vivo)',
  'Aguardando aprovação': 'var(--chart-3)',
  'Em negociação': 'var(--chart-4)',
  'Análise de continuidade': 'var(--chart-3)',
  'Reajuste em negociação': 'var(--chart-5)',
  'Aditivo em negociação': 'var(--chart-4)',
  'Ofício em negociação': 'var(--chart-4)',
  'Solicitar encerramento': 'var(--serie-c)',
};

const COMPANY_COLORS: Record<GroupCompany, string> = {
  'Techscan Distribuidora': 'var(--chart-1)',
  'Techscan Importadora': 'var(--chart-2)',
  'Techscan Comércio': 'var(--chart-3)',
  Seabox: 'var(--chart-4)',
  EBCO: 'var(--chart-5)',
  LEDI: 'var(--neutro)',
  Techscan: 'var(--neutro)',
};

const TYPE_PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--neutro)'];

function isPreContractIntake(contract: Contract): boolean {
  return antesDaFormalizacao(contract);
}

function matchesPeriodFilter(contract: Contract, period: PeriodFilter): boolean {
  if (period === 'todos') return true;
  if (contract.situacao === 'Encerrado' || isPreContractIntake(contract) || !hasValidDate(contract.dataTermino)) {
    return false;
  }
  const days = daysUntil(contract.dataTermino);
  if (period === 'vencidos') return days < 0;
  if (period === 'ate-30') return days >= 0 && days <= 30;
  if (period === 'ate-60') return days >= 0 && days <= 60;
  if (period === 'ate-90') return days >= 0 && days <= 90;
  if (period === 'acima-90') return days > 90;
  return true;
}

function mapPeriodToExpiryFilter(period: PeriodFilter): ContractExpiryFilter {
  if (period === 'vencidos') return 'vencidos';
  if (period === 'ate-30') return 'ate-30';
  if (period === 'ate-90') return 'ate-90';
  if (period === 'acima-90') return 'acima-90';
  return 'todos';
}

function pickPartyTab(list: Contract[]): ContractPartyType {
  if (list.some((c) => c.tipoParte === 'Cliente')) return 'Cliente';
  if (list.some((c) => c.tipoParte === 'Fornecedor')) return 'Fornecedor';
  return 'Cliente';
}

function formatCompactBRL(value: number): string {
  if (value >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} mi`;
  }
  if (value >= 1_000) {
    return `R$ ${Math.round(value / 1_000).toLocaleString('pt-BR')} mil`;
  }
  return formatCurrency(value);
}

export const LegalOverviewView: React.FC = () => {
  const {
    contracts,
    proposals,
    adjustments,
    controlledDocs,
    obligations,
    navigateTo,
  } = useEstOS();

  // Global Dashboard Filters
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('todos');
  const [companyFilter, setCompanyFilter] = useState<'Todas' | GroupCompany>('Todas');
  const [typeFilter, setTypeFilter] = useState<string>('Todos');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ContractStatus>('Todos');

  const availableContractTypes = useMemo(() => {
    const set = new Set<string>();
    contracts.forEach((c) => {
      if (c.tipoContrato) set.add(c.tipoContrato);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [contracts]);

  const hasActiveFilters =
    periodFilter !== 'todos' ||
    companyFilter !== 'Todas' ||
    typeFilter !== 'Todos' ||
    statusFilter !== 'Todos';

  const clearAllFilters = () => {
    setPeriodFilter('todos');
    setCompanyFilter('Todas');
    setTypeFilter('Todos');
    setStatusFilter('Todos');
  };

  // Filtered formalized contracts (excludes Solicitação pendente and Em análise before numbering)
  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      if (isPreContractIntake(c)) return false;
      if (companyFilter !== 'Todas' && c.empresaGrupo !== companyFilter) return false;
      if (typeFilter !== 'Todos' && c.tipoContrato !== typeFilter) return false;
      if (statusFilter !== 'Todos' && !situacoesOperacionais(c, adjustments).includes(statusFilter)) return false;
      if (!matchesPeriodFilter(c, periodFilter)) return false;
      return true;
    });
  }, [contracts, adjustments, companyFilter, typeFilter, statusFilter, periodFilter]);

  const filteredContractIds = useMemo(
    () => new Set(filteredContracts.map((c) => c.id)),
    [filteredContracts]
  );

  // Solicitações encaminhadas ao Jurídico aguardando triagem ou análise pré-contratual
  const pendingIntakeContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          c.situacao === 'Solicitação pendente' &&
          (companyFilter === 'Todas' || c.empresaGrupo === companyFilter)
      ),
    [contracts, companyFilter]
  );

  const inAnalysisIntakeContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          c.situacao === 'Em análise' &&
          (companyFilter === 'Todas' || c.empresaGrupo === companyFilter)
      ),
    [contracts, companyFilter]
  );

  // D-118: o cadastro manual de fornecedor também entra nas solicitações; sem nenhuma de cliente, abre a aba dele
  const abaDasSolicitacoes = (lista: Contract[]): ContractPartyType =>
    lista.length > 0 && lista.every((c) => c.tipoParte === 'Fornecedor') ? 'Fornecedor' : 'Cliente';

  // Propostas aprovadas no CRM ainda não encaminhadas ao módulo de Contratos
  const unforwardedApprovedProposals = useMemo(() => {
    const linkedProposalIds = new Set(
      contracts.map((c) => c.propostaOrigemId).filter((id): id is string => Boolean(id))
    );
    return proposals.filter((p) => {
      if (p.situacao !== 'Aprovada') return false;
      if (linkedProposalIds.has(p.id)) return false;
      if (companyFilter !== 'Todas' && p.empresaFornecedora !== companyFilter) return false;
      return true;
    });
  }, [proposals, contracts, companyFilter]);

  // Operational slices linked to filtered contracts
  // STRICT RULE: Obligations ALWAYS filter departamento === 'Jurídico'
  const juridicoObligations = useMemo(
    () =>
      obligations.filter(
        (o) => o.departamento === 'Jurídico' && filteredContractIds.has(o.contratoId)
      ),
    [obligations, filteredContractIds]
  );

  const filteredAdjustments = useMemo(
    () => adjustments.filter((a) => filteredContractIds.has(a.contratoId)),
    [adjustments, filteredContractIds]
  );

  const filteredDocs = useMemo(
    () => controlledDocs.filter((d) => filteredContractIds.has(d.contratoId)),
    [controlledDocs, filteredContractIds]
  );

  // --- AREA 1: KPI METRICS ---
  const totalContractsCount = filteredContracts.length;
  const activeContractsList = filteredContracts.filter((c) => situacoesOperacionais(c, adjustments).includes('Vigente'));
  const draftingContractsList = filteredContracts.filter((c) => c.situacao === 'Em elaboração');
  const pendingSignContractsCount = filteredContracts.filter(
    (c) => c.situacao === 'Pendente de assinatura'
  ).length;

  const expiredNotClosedList = filteredContracts.filter(
    (c) => !contratoFinalizado(c) && hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) < 0
  );
  const expiring90List = filteredContracts.filter((c) => {
    if (contratoFinalizado(c) || !hasValidDate(c.dataTermino)) return false;
    const d = daysUntil(c.dataTermino);
    return d >= 0 && d <= 90;
  });

  const openJuridicoObligations = juridicoObligations.filter((o) => o.situacao !== 'Concluída');
  // Mesma regra de Controle › Obrigações: não concluída com o prazo vencido
  const overdueJuridicoObligations = juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Atrasada');

  // D-102: reajustes a iniciar (próximos do vencimento e vencidos), pela situação real de cada registro
  const pendingAdjustmentsList = filteredAdjustments.filter((a) =>
    ['Próximo do vencimento', 'Vencido'].includes(situacaoDoReajuste(a))
  );

  // Continuity pending decisions in active window (<= 90d or expired or Em análise, excluding Encerrado/Em encerramento)
  const pendingContinuityWindowList = filteredContracts.filter((c) => {
    if (contratoFinalizado(c) || emEncerramento(c)) return false;
    const isUnresolved =
      c.decisaoContinuidade === 'Pendente de análise' || c.decisaoContinuidade === 'Em análise';
    if (!isUnresolved) return false;
    return (
      (hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) <= 90) ||
      c.decisaoContinuidade === 'Em análise'
    );
  });

  // Helper to jump to Gestão de Contratos with smart tab + filters
  const goToContracts = (
    subset: Contract[],
    extra?: {
      status?: 'Todos' | ContractStatus;
      company?: 'Todas' | GroupCompany;
      type?: string;
      expiry?: ContractExpiryFilter;
    }
  ) => {
    // A tela de destino segue a regra de status: até "Em análise do cliente" é Pendentes
    const situacaoPedida = extra?.status ?? statusFilter;
    navigateTo(situacaoPedida === 'Todos' ? 'juridico-contratos' : secaoDaSituacao(situacaoPedida), {
      contractsTab: pickPartyTab(subset.length > 0 ? subset : filteredContracts),
      contractsStatusFilter: extra?.status ?? statusFilter,
      contractsCompanyFilter: extra?.company ?? companyFilter,
      contractsTypeFilter: extra?.type ?? typeFilter,
      contractsExpiryFilter: extra?.expiry ?? mapPeriodToExpiryFilter(periodFilter),
    });
  };

  const goToControlSub = (
    contractIds: string[],
    subTab: 'reajustes' | 'continuidade' | 'documentos' | 'obrigacoes',
    extra?: {
      adjStatus?: 'Todas' | 'AIniciar' | AdjustmentStatus;
      docStatus?: 'Todas' | 'Ativo' | 'Próximo do vencimento' | 'Vencido' | 'Pendente de atualização' | 'Baixado' | 'Cancelado';
      obrStatus?: 'Todas' | 'PendentesTodas' | 'Pendente' | 'Em andamento' | 'Atrasada' | 'Concluída';
      contOnlyDelayed?: boolean;
    }
  ) => {
    const matchedContracts = contracts.filter((c) => contractIds.includes(c.id));
    navigateTo('juridico-controle', {
      controlPartyTab: pickPartyTab(matchedContracts),
      controlSubTab: subTab,
      controlAdjStatusFilter: extra?.adjStatus,
      controlDocStatusFilter: extra?.docStatus,
      controlObrStatusFilter: extra?.obrStatus,
      controlContOnlyDelayed: extra?.contOnlyDelayed,
    });
  };

  // --- AREA 2: PORTFOLIO DISTRIBUTION CHARTS ---
  // Chart 1: Contratos por situação (Donut)
  const statusChartData: ChartDatum[] = CONTRACT_STATUS_ORDER.map((st) => {
    const matching = filteredContracts.filter((c) => situacoesOperacionais(c, adjustments).includes(st));
    return {
      key: st,
      label: st,
      value: matching.length,
      color: CONTRACT_STATUS_COLORS[st],
      onClick: () => goToContracts(matching, { status: st }),
    };
  }).filter((d) => d.value > 0 || SITUACOES_SEMPRE_NO_GRAFICO.includes(d.key as ContractStatus));

  // Chart 2: Contratos por empresa (Vertical Bar)
  // D-92: empresas do grupo e as antigas ainda presentes nos contratos
  const companiesOrder: GroupCompany[] = empresasParaFiltro(contracts.map((c) => c.empresaGrupo));
  const companyChartData: ChartDatum[] = companiesOrder.map((comp) => {
    const matching = filteredContracts.filter((c) => c.empresaGrupo === comp);
    const totalVal = matching.reduce((acc, c) => acc + c.valorTotal, 0);
    return {
      key: comp,
      label: rotuloDaEmpresa(comp),
      value: matching.length,
      color: COMPANY_COLORS[comp],
      secondaryText: matching.length > 0 ? formatCompactBRL(totalVal) : 'R$ 0',
      onClick: () => goToContracts(matching, { company: comp }),
    };
  });

  // Chart 3: Contratos por tipo (Horizontal Bar — dynamic only from real contract types)
  const typeChartData: ChartDatum[] = useMemo(() => {
    const map = new Map<string, Contract[]>();
    filteredContracts.forEach((c) => {
      const list = map.get(c.tipoContrato) || [];
      list.push(c);
      map.set(c.tipoContrato, list);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .map(([tipo, list], idx) => {
        const val = list.reduce((acc, c) => acc + c.valorTotal, 0);
        return {
          key: tipo,
          label: tipo,
          value: list.length,
          color: TYPE_PALETTE[idx % TYPE_PALETTE.length],
          secondaryText: formatCompactBRL(val),
          onClick: () => goToContracts(list, { type: tipo }),
        };
      });
  }, [filteredContracts]);

  // --- AREA 3: TRACKING & CONTROL CHARTS ---
  // Chart 4: Vencimentos contratuais (excludes Encerrado and un-dated drafts)
  const nonClosedContracts = filteredContracts.filter(
    (c) => !contratoFinalizado(c) && hasValidDate(c.dataTermino)
  );
  const expiryBucketsData: ChartDatum[] = [
    {
      key: 'vencidos',
      label: 'Vencidos',
      value: expiredNotClosedList.length,
      color: 'var(--urgente-vivo)',
      secondaryText: 'Sem encerram.',
      onClick: () => goToContracts(expiredNotClosedList, { expiry: 'vencidos' }),
    },
    {
      key: 'ate-30',
      label: 'Até 30 dias',
      value: nonClosedContracts.filter((c) => {
        const d = daysUntil(c.dataTermino);
        return d >= 0 && d <= 30;
      }).length,
      color: 'var(--serie-c)',
      onClick: () =>
        goToContracts(
          nonClosedContracts.filter((c) => {
            const d = daysUntil(c.dataTermino);
            return d >= 0 && d <= 30;
          }),
          { expiry: 'ate-30' }
        ),
    },
    {
      key: '31-60',
      label: '31 a 60 dias',
      value: nonClosedContracts.filter((c) => {
        const d = daysUntil(c.dataTermino);
        return d > 30 && d <= 60;
      }).length,
      color: 'var(--atencao-vivo)',
      onClick: () =>
        goToContracts(
          nonClosedContracts.filter((c) => {
            const d = daysUntil(c.dataTermino);
            return d > 30 && d <= 60;
          }),
          { expiry: '31-60' }
        ),
    },
    {
      key: '61-90',
      label: '61 a 90 dias',
      value: nonClosedContracts.filter((c) => {
        const d = daysUntil(c.dataTermino);
        return d > 60 && d <= 90;
      }).length,
      color: 'var(--chart-1)',
      onClick: () =>
        goToContracts(
          nonClosedContracts.filter((c) => {
            const d = daysUntil(c.dataTermino);
            return d > 60 && d <= 90;
          }),
          { expiry: '61-90' }
        ),
    },
    {
      key: 'acima-90',
      label: '> 90 dias',
      value: nonClosedContracts.filter((c) => daysUntil(c.dataTermino) > 90).length,
      color: 'var(--bom-vivo)',
      onClick: () =>
        goToContracts(
          nonClosedContracts.filter((c) => daysUntil(c.dataTermino) > 90),
          { expiry: 'acima-90' }
        ),
    },
  ];

  // Chart 5: Obrigações contratuais (STRICTLY Jurídico)
  const obligationsChartData: ChartDatum[] = [
    {
      key: 'Atrasada',
      label: 'Atrasadas',
      value: juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Atrasada').length,
      color: 'var(--urgente-vivo)',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Atrasada').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Atrasada' }
        ),
    },
    {
      key: 'Pendente',
      label: 'Pendentes',
      value: juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Pendente').length,
      color: 'var(--atencao-vivo)',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Pendente').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Pendente' }
        ),
    },
    {
      key: 'Em andamento',
      label: 'Em andamento',
      value: juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Em andamento').length,
      color: 'var(--chart-1)',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Em andamento').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Em andamento' }
        ),
    },
    {
      key: 'Concluída',
      label: 'Concluídas',
      value: juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Concluída').length,
      color: 'var(--bom-vivo)',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => grupoDaObrigacao(o) === 'Concluída').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Concluída' }
        ),
    },
  ];

  // Chart 6: Reajustes contratuais
  // D-102: situações reais dos registros de reajuste (mesma regra do Controle)
  const adjPorSituacao = (s: AdjustmentStatus) => filteredAdjustments.filter((a) => situacaoDoReajuste(a) === s);
  const adjProgrammed = adjPorSituacao('Programado');
  const adjInProgress = adjPorSituacao('Reajuste em negociação');
  const adjDone = adjPorSituacao('Aprovado');
  const adjRefused = adjPorSituacao('Recusado');

  const adjustmentsChartData: ChartDatum[] = [
    {
      key: 'AIniciar',
      label: 'A iniciar (próximos e vencidos)',
      value: pendingAdjustmentsList.length,
      color: 'var(--atencao-vivo)',
      onClick: () =>
        goToControlSub(
          pendingAdjustmentsList.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'AIniciar' }
        ),
    },
    {
      key: 'Programado',
      label: 'Programados',
      value: adjProgrammed.length,
      color: 'var(--chart-2)',
      onClick: () =>
        goToControlSub(
          adjProgrammed.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'Programado' }
        ),
    },
    {
      key: 'Reajuste em negociação',
      label: 'Em negociação',
      value: adjInProgress.length,
      color: 'var(--chart-1)',
      onClick: () =>
        goToControlSub(
          adjInProgress.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'Reajuste em negociação' }
        ),
    },
    {
      key: 'Aprovado',
      label: 'Aprovados',
      value: adjDone.length,
      color: 'var(--bom-vivo)',
      onClick: () =>
        goToControlSub(
          adjDone.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'Aprovado' }
        ),
    },
    {
      key: 'Recusado',
      label: 'Recusados',
      value: adjRefused.length,
      color: 'var(--urgente-vivo)',
      onClick: () =>
        goToControlSub(
          adjRefused.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'Recusado' }
        ),
    },
  ];

  // Chart 7: Continuidade contratual (never presume decision before registration)
  const contPendingUrgent = filteredContracts.filter(
    (c) =>
      !contratoFinalizado(c) &&
      !emEncerramento(c) &&
      (c.decisaoContinuidade === 'Pendente de análise' || c.decisaoContinuidade === 'Em análise') &&
      daysUntil(c.dataTermino) <= 90
  );
  const contPendingLongTerm = filteredContracts.filter(
    (c) =>
      !contratoFinalizado(c) &&
      !emEncerramento(c) &&
      (c.decisaoContinuidade === 'Pendente de análise' || c.decisaoContinuidade === 'Em análise') &&
      daysUntil(c.dataTermino) > 90
  );
  const contAddendum = filteredContracts.filter((c) => c.decisaoContinuidade === 'Termo aditivo');
  const contNewContract = filteredContracts.filter((c) => c.decisaoContinuidade === 'Novo contrato');
  const contClosure = filteredContracts.filter((c) => c.decisaoContinuidade === 'Encerramento');

  const continuityChartData: ChartDatum[] = [
    {
      key: 'sem-decisao-janela',
      label: 'Sem decisão (janela ≤ 90d ou vencido)',
      value: contPendingUrgent.length,
      color: 'var(--serie-c)',
      onClick: () =>
        goToControlSub(
          contPendingUrgent.map((c) => c.id),
          'continuidade'
        ),
    },
    {
      key: 'sem-decisao-prazo-longo',
      label: 'Sem decisão (vigência > 90d / minuta)',
      value: contPendingLongTerm.length,
      color: 'var(--neutro)',
      onClick: () =>
        goToControlSub(
          contPendingLongTerm.map((c) => c.id),
          'continuidade'
        ),
    },
    {
      key: 'termo-aditivo',
      label: 'Termo aditivo definido',
      value: contAddendum.length,
      color: 'var(--chart-1)',
      onClick: () =>
        goToControlSub(
          contAddendum.map((c) => c.id),
          'continuidade'
        ),
    },
    {
      key: 'novo-contrato',
      label: 'Novo contrato definido',
      value: contNewContract.length,
      color: 'var(--serie-b)',
      onClick: () =>
        goToControlSub(
          contNewContract.map((c) => c.id),
          'continuidade'
        ),
    },
    {
      key: 'encerramento',
      label: 'Encerramento formal definido',
      value: contClosure.length,
      color: 'var(--neutro-forte)',
      onClick: () =>
        goToControlSub(
          contClosure.map((c) => c.id),
          'continuidade'
        ),
    },
  ];

  // Chart 8: Documentos controlados (situação real, mesma regra do Controle)
  const docsAtivos = filteredDocs.filter((d) => situacaoDoDocumento(d) === 'Ativo');
  const docsProx = filteredDocs.filter((d) => situacaoDoDocumento(d) === 'Próximo do vencimento');
  const docsVencidos = filteredDocs.filter((d) => situacaoDoDocumento(d) === 'Vencido');
  const docsPendente = filteredDocs.filter((d) => situacaoDoDocumento(d) === 'Pendente de atualização');
  const docsBaixados = filteredDocs.filter(
    (d) => d.situacao === 'Baixado' || d.situacao === 'Cancelado'
  );

  const docsChartData: ChartDatum[] = [
    {
      key: 'Ativo',
      label: 'Vigentes (Ativos)',
      value: docsAtivos.length,
      color: 'var(--bom-vivo)',
      onClick: () =>
        goToControlSub(
          docsAtivos.map((d) => d.contratoId),
          'documentos',
          { docStatus: 'Ativo' }
        ),
    },
    {
      key: 'Próximo do vencimento',
      label: 'Próximos do vencimento',
      value: docsProx.length,
      color: 'var(--atencao-vivo)',
      onClick: () =>
        goToControlSub(
          docsProx.map((d) => d.contratoId),
          'documentos',
          { docStatus: 'Próximo do vencimento' }
        ),
    },
    {
      key: 'Vencido',
      label: 'Vencidos',
      value: docsVencidos.length,
      color: 'var(--urgente-vivo)',
      onClick: () =>
        goToControlSub(
          docsVencidos.map((d) => d.contratoId),
          'documentos',
          { docStatus: 'Vencido' }
        ),
    },
    {
      key: 'Pendente de atualização',
      label: 'Pendentes de atualização',
      value: docsPendente.length,
      color: 'var(--serie-c)',
      onClick: () =>
        goToControlSub(
          docsPendente.map((d) => d.contratoId),
          'documentos',
          { docStatus: 'Pendente de atualização' }
        ),
    },
    ...(docsBaixados.length > 0
      ? [
          {
            key: 'Baixado',
            label: 'Baixados / Cancelados',
            value: docsBaixados.length,
            color: 'var(--neutro)',
            onClick: () =>
              goToControlSub(
                docsBaixados.map((d) => d.contratoId),
                'documentos',
                { docStatus: 'Baixado' }
              ),
          },
        ]
      : []),
  ];

  // --- AREA 4: PRIORITY AGGREGATED ALERTS ---
  interface PriorityAlert {
    id: string;
    severity: 'Crítico' | 'Atenção';
    title: string;
    description: string;
    count: number;
    targetLabel: string;
    onClick: () => void;
  }

  const expiringWithoutDecision = expiring90List.filter(
    (c) =>
      c.decisaoContinuidade === 'Pendente de análise' || c.decisaoContinuidade === 'Em análise'
  );
  const docsWarningOrUpdate = [...docsProx, ...docsPendente];

  const priorityAlerts: PriorityAlert[] = [
    ...(expiredNotClosedList.length > 0
      ? [
          {
            id: 'al-expired-contracts',
            severity: 'Crítico' as const,
            title: 'Contratos com vigência expirada sem encerramento formal',
            description:
              'Contratos que ultrapassaram a data de término sem formalização de aditivo ou checklist de encerramento.',
            count: expiredNotClosedList.length,
            targetLabel: 'Ver em Gestão de Contratos',
            onClick: () => goToContracts(expiredNotClosedList, { expiry: 'vencidos' }),
          },
        ]
      : []),
    ...(overdueJuridicoObligations.length > 0
      ? [
          {
            id: 'al-overdue-obligations',
            severity: 'Crítico' as const,
            title: 'Obrigações do Jurídico com prazo vencido',
            description:
              'Atividades exclusivas do departamento Jurídico em atraso que demandam regularização imediata.',
            count: overdueJuridicoObligations.length,
            targetLabel: 'Abrir Obrigações',
            onClick: () =>
              goToControlSub(
                overdueJuridicoObligations.map((o) => o.contratoId),
                'obrigacoes',
                { obrStatus: 'Atrasada' }
              ),
          },
        ]
      : []),
    ...(docsVencidos.length > 0
      ? [
          {
            id: 'al-expired-docs',
            severity: 'Crítico' as const,
            title: 'Documentos controlados vencidos',
            description:
              'Garantias, certidões, licenças ou apólices com validade expirada vinculadas a contratos ativos.',
            count: docsVencidos.length,
            targetLabel: 'Abrir Documentos',
            onClick: () =>
              goToControlSub(
                docsVencidos.map((d) => d.contratoId),
                'documentos',
                { docStatus: 'Vencido' }
              ),
          },
        ]
      : []),
    ...(expiringWithoutDecision.length > 0
      ? [
          {
            id: 'al-continuity-window',
            severity: 'Atenção' as const,
            title: 'Contratos próximos do vencimento sem decisão de continuidade',
            description:
              'Contratos com vencimento em até 90 dias ainda sem definição formal de aditivo, novo contrato ou encerramento.',
            count: expiringWithoutDecision.length,
            targetLabel: 'Abrir Continuidade',
            onClick: () =>
              goToControlSub(
                expiringWithoutDecision.map((c) => c.id),
                'continuidade'
              ),
          },
        ]
      : []),
    ...(docsWarningOrUpdate.length > 0
      ? [
          {
            id: 'al-docs-attention',
            severity: 'Atenção' as const,
            title: 'Documentos próximos do vencimento ou pendentes de atualização',
            description:
              'Documentos em janela de renovação ou aguardando baixa/atualização documental.',
            count: docsWarningOrUpdate.length,
            targetLabel: 'Abrir Documentos',
            onClick: () =>
              goToControlSub(
                docsWarningOrUpdate.map((d) => d.contratoId),
                'documentos',
                {
                  docStatus:
                    docsProx.length > 0 ? 'Próximo do vencimento' : 'Pendente de atualização',
                }
              ),
          },
        ]
      : []),
    ...(pendingAdjustmentsList.length > 0
      ? [
          {
            id: 'al-adjustments',
            severity: 'Atenção' as const,
            title: 'Reajustes contratuais a iniciar',
            description:
              'Reajustes próximos do vencimento (até 30 dias) ou vencidos, ainda sem negociação iniciada.',
            count: pendingAdjustmentsList.length,
            targetLabel: 'Abrir Reajustes',
            onClick: () =>
              goToControlSub(
                pendingAdjustmentsList.map((a) => a.contratoId),
                'reajustes',
                { adjStatus: 'AIniciar' }
              ),
          },
        ]
      : []),
    ...(pendingIntakeContracts.length > 0
      ? [
          {
            id: 'al-pending-intake',
            severity: 'Atenção' as const,
            title: 'Solicitações aguardando recebimento do Jurídico',
            description:
              'Solicitações com status "Solicitação pendente" prontas para assunção, análise jurídica e complementação.',
            count: pendingIntakeContracts.length,
            targetLabel: 'Abrir Solicitações',
            onClick: () =>
              navigateTo('juridico-pendentes', {
                contractsTab: abaDasSolicitacoes(pendingIntakeContracts),
                contractsStatusFilter: 'Solicitação pendente',
                contractsCompanyFilter: companyFilter,
              }),
          },
        ]
      : []),
    ...(inAnalysisIntakeContracts.length > 0
      ? [
          {
            id: 'al-analysis-intake',
            severity: 'Atenção' as const,
            title: 'Solicitações em análise aguardando complementação jurídica',
            description:
              'Solicitações assumidas em análise jurídica aguardando definição de dados contratuais ou avanço para Em elaboração.',
            count: inAnalysisIntakeContracts.length,
            targetLabel: 'Ver Em análise',
            onClick: () =>
              navigateTo('juridico-pendentes', {
                contractsTab: abaDasSolicitacoes(inAnalysisIntakeContracts),
                contractsStatusFilter: 'Em análise',
                contractsCompanyFilter: companyFilter,
              }),
          },
        ]
      : []),
    ...(unforwardedApprovedProposals.length > 0
      ? [
          {
            id: 'al-unforwarded-proposals',
            severity: 'Atenção' as const,
            title: 'Propostas aprovadas no CRM ainda não encaminhadas para Contratos',
            description:
              'Propostas comerciais aprovadas no CRM cujo encaminhamento direto para Gestão de Contratos ainda não foi acionado.',
            count: unforwardedApprovedProposals.length,
            targetLabel: 'Ver Propostas Aprovadas',
            onClick: () =>
              navigateTo('crm-propostas', {
                proposalFilterPreset: 'AprovadaSemContrato',
                proposalCompanyFilter: companyFilter,
              }),
          },
        ]
      : []),
  ];

  const totalFilteredPortfolioValue = filteredContracts.reduce((acc, c) => acc + c.valorTotal, 0);

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Visão Geral"
        descricao="Consolidado gerencial de contratos formalizados, demandas pendentes do CRM e controles jurídicos."
        acoes={
          <>
            <Botao variante="contorno" onClick={() => navigateTo('juridico-contratos')}>
              Gestão de Contratos
            </Botao>
            <Botao variante="laranja" tamanho="grande" onClick={() => navigateTo('juridico-controle')}>
              <span>Ir para Controle</span>
              <ArrowRight />
            </Botao>
          </>
        }
      />

      {/* Global Executive Filter Bar */}
      <section
        aria-label="Filtros globais do painel"
        className="bg-card border border-border rounded-3xl shadow-cartao px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground mr-1">
            <Filter className="w-3.5 h-3.5 text-primary" />
            <span>Filtros</span>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <select
              aria-label="Filtrar por período de vencimento"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
              className="px-3 py-1.5 text-xs font-medium text-foreground border border-input rounded-xl bg-card focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
            >
              {(Object.keys(PERIOD_LABELS) as PeriodFilter[]).map((key) => (
                <option key={key} value={key}>
                  Período: {PERIOD_LABELS[key]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por empresa do grupo"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value as 'Todas' | GroupCompany)}
              className="px-3 py-1.5 text-xs font-medium text-foreground border border-input rounded-xl bg-card focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
            >
              <option value="Todas">Empresa: Todas</option>
              {companiesOrder.map((c) => (
                <option key={c} value={c}>
                  Empresa: {rotuloDaEmpresa(c)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tipo de contrato"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-foreground border border-input rounded-xl bg-card focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
            >
              <option value="Todos">Tipo de contrato: Todos</option>
              {availableContractTypes.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por situação contratual"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | ContractStatus)}
              className="px-3 py-1.5 text-xs font-medium text-foreground border border-input rounded-xl bg-card focus:outline-none focus:ring-4 focus:ring-ring/15 focus:border-ring"
            >
              <option value="Todos">Situação contratual: Todas</option>
              {CONTRACT_STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  Situação: {st}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-foreground bg-muted hover:bg-muted rounded-xl transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      </section>

      {/* ÁREA 1 — INDICADORES EXECUTIVOS (2 linhas de 4 cards clicáveis) */}
      <section aria-label="Indicadores executivos" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Indicadores Executivos
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            Carteira exibida:{' '}
            <strong className="font-mono text-foreground">
              {formatCurrency(totalFilteredPortfolioValue)}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <CartaoDeNumero
            rotulo="Total de contratos"
            valor={totalContractsCount}
            detalhe="Contratos formalizados (sem solicitações)"
            icone={FileSignature}
            tom="marca"
            seta
            onClick={() => goToContracts(filteredContracts)}
          />
          <CartaoDeNumero
            rotulo="Contratos vigentes"
            valor={activeContractsList.length}
            detalhe={
              totalContractsCount > 0
                ? `${Math.round((activeContractsList.length / totalContractsCount) * 100)}% da carteira filtrada`
                : 'Em execução regular'
            }
            icone={CheckCircle2}
            tom="bom"
            corDoValor="bom"
            seta
            onClick={() => goToContracts(activeContractsList, { status: 'Vigente' })}
          />
          <CartaoDeNumero
            rotulo="Contratos em elaboração"
            valor={draftingContractsList.length}
            detalhe={
              pendingSignContractsCount > 0
                ? `+ ${pendingSignContractsCount} pendente(s) de assinatura`
                : 'Minutas em redação jurídica'
            }
            icone={FileClock}
            tom="marca"
            corDoValor="marca"
            seta
            onClick={() => goToContracts(draftingContractsList, { status: 'Em elaboração' })}
          />
          {/* Solicitações encaminhadas pelo CRM ao Jurídico */}
          <CartaoDeNumero
            rotulo="Solicitações pendentes"
            valor={pendingIntakeContracts.length}
            detalhe={
              inAnalysisIntakeContracts.length > 0
                ? `+ ${inAnalysisIntakeContracts.length} em análise jurídica`
                : unforwardedApprovedProposals.length > 0
                ? `+ ${unforwardedApprovedProposals.length} aprovada(s) no CRM`
                : 'Recebidas do CRM aguardando triagem'
            }
            icone={Inbox}
            tom="marca"
            corDoValor="marca"
            seta
            onClick={() =>
              navigateTo('juridico-pendentes', {
                contractsTab: abaDasSolicitacoes(
                  pendingIntakeContracts.length > 0 ? pendingIntakeContracts : inAnalysisIntakeContracts
                ),
                contractsStatusFilter:
                  pendingIntakeContracts.length > 0
                    ? 'Solicitação pendente'
                    : inAnalysisIntakeContracts.length > 0
                    ? 'Em análise'
                    : 'Solicitação pendente',
                contractsCompanyFilter: companyFilter,
              })
            }
          />
          <CartaoDeNumero
            rotulo="Próximos do vencimento"
            valor={expiring90List.length}
            detalhe={`Vencimento até 90d${
              expiredNotClosedList.length > 0 ? ` · +${expiredNotClosedList.length} vencido(s)` : ''
            }`}
            icone={CalendarClock}
            tom="atencao"
            corDoValor={
              expiring90List.length > 0 || expiredNotClosedList.length > 0 ? 'atencao' : 'padrao'
            }
            seta
            onClick={() =>
              goToContracts(expiring90List.length > 0 ? expiring90List : expiredNotClosedList, {
                expiry: expiring90List.length > 0 ? 'ate-90' : 'vencidos',
              })
            }
          />
          <CartaoDeNumero
            rotulo="Obrigações pendentes (Jurídico)"
            valor={openJuridicoObligations.length}
            detalhe={
              overdueJuridicoObligations.length > 0
                ? `${overdueJuridicoObligations.length} atrasada(s) · Exclusivo Jurídico`
                : 'Exclusivo departamento Jurídico'
            }
            icone={ClipboardList}
            tom="urgente"
            corDoValor={
              overdueJuridicoObligations.length > 0
                ? 'urgente'
                : openJuridicoObligations.length > 0
                ? 'atencao'
                : 'padrao'
            }
            seta
            onClick={() =>
              goToControlSub(
                openJuridicoObligations.map((o) => o.contratoId),
                'obrigacoes',
                { obrStatus: 'PendentesTodas' }
              )
            }
          />
          <CartaoDeNumero
            rotulo="Reajustes pendentes"
            valor={pendingAdjustmentsList.length}
            detalhe="Próximos e vencidos, sem início"
            icone={RefreshCw}
            tom="atencao"
            corDoValor={pendingAdjustmentsList.length > 0 ? 'atencao' : 'padrao'}
            seta
            onClick={() =>
              goToControlSub(
                pendingAdjustmentsList.map((a) => a.contratoId),
                'reajustes',
                { adjStatus: 'AIniciar' }
              )
            }
          />
          <CartaoDeNumero
            rotulo="Continuidade pendente"
            valor={pendingContinuityWindowList.length}
            detalhe="Sem decisão formal (≤ 90d / análise)"
            icone={Repeat}
            tom="atencao"
            corDoValor={pendingContinuityWindowList.length > 0 ? 'atencao' : 'padrao'}
            seta
            onClick={() =>
              goToControlSub(
                pendingContinuityWindowList.map((c) => c.id),
                'continuidade'
              )
            }
          />
        </div>
      </section>

      {/* ÁREA 2 — GRÁFICOS DE DISTRIBUIÇÃO DA CARTEIRA */}
      <section aria-label="Distribuição da carteira contratual" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Distribuição da Carteira
          </h2>
          <span className="text-xs text-muted-foreground">
            Clique em qualquer segmento ou barra para abrir os registros filtrados
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Gráfico 1 — Contratos por situação (Rosca + solicitações pendentes separadas) */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Contratos por situação</h3>
                  <p className="text-xs text-muted-foreground">
                    Ciclo formal dos contratos cadastrados
                  </p>
                </div>
              </div>
              <DonutChart
                data={statusChartData}
                centerLabel="Contratos"
                centerValue={totalContractsCount}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                navigateTo('juridico-pendentes', {
                  contractsTab: 'Cliente',
                  contractsStatusFilter: 'Solicitação pendente',
                  contractsCompanyFilter: companyFilter,
                })
              }
              className="mt-4 pt-3 border-t border-border w-full flex items-center justify-between gap-2 text-left text-xs hover:text-primary group"
            >
              <span className="flex items-center gap-2 text-muted-foreground group-hover:text-primary">
                <Inbox className="w-3.5 h-3.5 text-serie-b-texto shrink-0" />
                <span>Solicitações pendentes / em análise (fora da carteira formal):</span>
              </span>
              <span className="font-mono font-semibold text-serie-b-texto tabular-nums shrink-0">
                {pendingIntakeContracts.length + inAnalysisIntakeContracts.length}
              </span>
            </button>
          </article>

          {/* Gráfico 2 — Contratos por empresa (Barras verticais) */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Contratos por empresa</h3>
                <p className="text-xs text-muted-foreground">
                  Concentração entre EBCO, Techscan e Seabox
                </p>
              </div>
              <Building2 className="w-4 h-4 text-muted-foreground/70 shrink-0" />
            </div>
            <VerticalBarChart data={companyChartData} />
          </article>

          {/* Gráfico 3 — Contratos por tipo (Barras horizontais dinâmicas) */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Contratos por tipo</h3>
                <p className="text-xs text-muted-foreground">
                  Tipos contratuais efetivamente cadastrados
                </p>
              </div>
            </div>
            <HorizontalBarChart data={typeChartData} />
          </article>
        </div>
      </section>

      {/* ÁREA 3 — GRÁFICOS DE ACOMPANHAMENTO E CONTROLE */}
      <section aria-label="Acompanhamento e controle" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Acompanhamento e Controle
          </h2>
          <span className="text-xs text-muted-foreground">
            Indicadores operacionais alinhados às regras de vigência, Jurídico e continuidade
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Gráfico 4 — Vencimentos contratuais */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Vencimentos contratuais</h3>
                <p className="text-xs text-muted-foreground">
                  Distribuição por faixa de vencimento (exclui contratos encerrados)
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-foreground tabular-nums">
                {nonClosedContracts.length} ativo(s)
              </span>
            </div>
            <VerticalBarChart data={expiryBucketsData} />
          </article>

          {/* Gráfico 5 — Obrigações contratuais (Exclusivo Jurídico) */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Obrigações contratuais — Jurídico
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Exclusivamente obrigações sob responsabilidade do departamento Jurídico
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-foreground tabular-nums">
                  {juridicoObligations.length} total
                </span>
              </div>
              <DonutChart
                data={obligationsChartData}
                centerLabel="Jurídico"
                centerValue={juridicoObligations.length}
                emptyText="Nenhuma obrigação do Jurídico para os contratos filtrados."
              />
            </div>
          </article>

          {/* Gráfico 6 — Reajustes contratuais */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Reajustes contratuais</h3>
                <p className="text-xs text-muted-foreground">
                  Eventos de reajuste cadastrados nos contratos filtrados
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-foreground tabular-nums">
                {filteredAdjustments.length} registro(s)
              </span>
            </div>
            <HorizontalBarChart
              data={adjustmentsChartData}
              emptyText="Nenhum evento de reajuste vinculado aos contratos filtrados."
            />
          </article>

          {/* Gráfico 7 — Continuidade contratual */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Continuidade contratual</h3>
                <p className="text-xs text-muted-foreground">
                  Separa contratos sem decisão registrada daqueles com definição formalizada
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-foreground tabular-nums">
                {filteredContracts.length} contrato(s)
              </span>
            </div>
            <HorizontalBarChart data={continuityChartData} />
          </article>

          {/* Gráfico 8 — Documentos controlados (largura total em 2 colunas ou card dedicado) */}
          <article className="bg-card border border-border rounded-3xl shadow-cartao p-5 lg:col-span-2">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Documentos controlados</h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Situação das apólices, certidões, garantias, ARTs e licenças vinculadas aos contratos filtrados. Documentos vencidos ou pendentes de atualização bloqueiam a regularidade no encerramento.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground tabular-nums">
                  <span>
                    Total monitorado:{' '}
                    <strong className="text-foreground">{filteredDocs.length}</strong>
                  </span>
                  <span>
                    Exigem atenção:{' '}
                    <strong className="text-urgente-forte">
                      {docsVencidos.length + docsProx.length + docsPendente.length}
                    </strong>
                  </span>
                </div>
              </div>
              <div className="lg:col-span-7">
                <DonutChart
                  data={docsChartData}
                  centerLabel="Documentos"
                  centerValue={filteredDocs.length}
                  emptyText="Nenhum documento controlado vinculado aos contratos filtrados."
                />
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ÁREA 4 — ALERTAS E INFORMAÇÕES QUE EXIGEM ATENÇÃO */}
      <section
        aria-label="Alertas prioritários do Jurídico"
        className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-urgente" />
            <h2 className="text-sm font-semibold text-foreground">
              Alertas e Informações que Exigem Atenção
            </h2>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {priorityAlerts.length} frente(s) ativa(s) de atenção
          </span>
        </div>

        {priorityAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-bom" />
            <span>
              Nenhuma pendência crítica ou alerta operacional para os filtros selecionados.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {priorityAlerts.map((alert) => {
              const isCritical = alert.severity === 'Crítico';
              return (
                <div
                  key={alert.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                        isCritical
                          ? 'bg-urgente-suave text-urgente-forte'
                          : 'bg-atencao-suave text-atencao-forte'
                      }`}
                    >
                      {isCritical ? (
                        <AlertOctagon className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-semibold uppercase tracking-wide ${
                            isCritical ? 'text-urgente-forte' : 'text-atencao-forte'
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <span className="text-muted-foreground/50" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-sm font-semibold text-foreground">
                          {alert.title}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{alert.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-9 sm:pl-0">
                    <div className="text-right">
                      <span
                        className={`text-lg font-bold tabular-nums ${
                          isCritical ? 'text-urgente-forte' : 'text-atencao-forte'
                        }`}
                      >
                        {alert.count}
                      </span>
                      <span className="text-xs text-muted-foreground block">
                        {alert.count === 1 ? 'ocorrência' : 'ocorrências'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={alert.onClick}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-xl hover:bg-primary/12 transition-colors whitespace-nowrap"
                    >
                      <span>{alert.targetLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
