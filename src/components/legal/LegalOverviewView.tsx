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
  Contract,
  ContractPartyType,
  ContractStatus,
  GroupCompany,
} from '../../types/estos';
import { daysUntil, formatCurrency, hasValidDate } from '../../utils/formatters';
import {
  ChartDatum,
  DonutChart,
  HorizontalBarChart,
  VerticalBarChart,
} from './ExecutiveCharts';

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
  'Em elaboração',
  'Pendente de assinatura',
  'Em encerramento',
  'Encerrado',
];

const CONTRACT_STATUS_COLORS: Record<ContractStatus, string> = {
  'Solicitação pendente': '#D97706',
  'Em análise': '#0284C7',
  Vigente: '#059669',
  'Em elaboração': '#1B56B5',
  'Pendente de assinatura': '#D97706',
  'Em encerramento': '#EA580C',
  Encerrado: '#64748B',
};

const COMPANY_COLORS: Record<GroupCompany, string> = {
  EBCO: '#14366B',
  Techscan: '#1B56B5',
  Seabox: '#0EA5E9',
};

const TYPE_PALETTE = ['#14366B', '#1B56B5', '#0284C7', '#0D9488', '#4F46E5', '#64748B'];

function isPreContractIntake(contract: Contract): boolean {
  return contract.situacao === 'Solicitação pendente' || contract.situacao === 'Em análise';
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
      if (statusFilter !== 'Todos' && c.situacao !== statusFilter) return false;
      if (!matchesPeriodFilter(c, periodFilter)) return false;
      return true;
    });
  }, [contracts, companyFilter, typeFilter, statusFilter, periodFilter]);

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
  const activeContractsList = filteredContracts.filter((c) => c.situacao === 'Vigente');
  const draftingContractsList = filteredContracts.filter((c) => c.situacao === 'Em elaboração');
  const pendingSignContractsCount = filteredContracts.filter(
    (c) => c.situacao === 'Pendente de assinatura'
  ).length;

  const expiredNotClosedList = filteredContracts.filter(
    (c) => c.situacao !== 'Encerrado' && hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) < 0
  );
  const expiring90List = filteredContracts.filter((c) => {
    if (c.situacao === 'Encerrado' || !hasValidDate(c.dataTermino)) return false;
    const d = daysUntil(c.dataTermino);
    return d >= 0 && d <= 90;
  });

  const openJuridicoObligations = juridicoObligations.filter((o) => o.situacao !== 'Concluída');
  const overdueJuridicoObligations = juridicoObligations.filter((o) => o.situacao === 'Atrasada');

  const pendingAdjustmentsList = filteredAdjustments.filter(
    (a) => a.situacao === 'Pendente de análise'
  );

  // Continuity pending decisions in active window (<= 90d or expired or Em análise, excluding Encerrado/Em encerramento)
  const pendingContinuityWindowList = filteredContracts.filter((c) => {
    if (c.situacao === 'Encerrado' || c.situacao === 'Em encerramento') return false;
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
    navigateTo('juridico-contratos', {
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
      adjStatus?: 'Todas' | 'EmAndamento' | 'Programado' | 'Pendente de análise' | 'Em formalização' | 'Concluído';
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
    const matching = filteredContracts.filter((c) => c.situacao === st);
    return {
      key: st,
      label: st,
      value: matching.length,
      color: CONTRACT_STATUS_COLORS[st],
      onClick: () => goToContracts(matching, { status: st }),
    };
  });

  // Chart 2: Contratos por empresa (Vertical Bar)
  const companiesOrder: GroupCompany[] = ['EBCO', 'Techscan', 'Seabox'];
  const companyChartData: ChartDatum[] = companiesOrder.map((comp) => {
    const matching = filteredContracts.filter((c) => c.empresaGrupo === comp);
    const totalVal = matching.reduce((acc, c) => acc + c.valorTotal, 0);
    return {
      key: comp,
      label: comp,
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
    (c) => c.situacao !== 'Encerrado' && hasValidDate(c.dataTermino)
  );
  const expiryBucketsData: ChartDatum[] = [
    {
      key: 'vencidos',
      label: 'Vencidos',
      value: expiredNotClosedList.length,
      color: '#DC2626',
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
      color: '#EA580C',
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
      color: '#D97706',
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
      color: '#1B56B5',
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
      color: '#059669',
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
      value: juridicoObligations.filter((o) => o.situacao === 'Atrasada').length,
      color: '#DC2626',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => o.situacao === 'Atrasada').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Atrasada' }
        ),
    },
    {
      key: 'Pendente',
      label: 'Pendentes',
      value: juridicoObligations.filter((o) => o.situacao === 'Pendente').length,
      color: '#D97706',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => o.situacao === 'Pendente').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Pendente' }
        ),
    },
    {
      key: 'Em andamento',
      label: 'Em andamento',
      value: juridicoObligations.filter((o) => o.situacao === 'Em andamento').length,
      color: '#1B56B5',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => o.situacao === 'Em andamento').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Em andamento' }
        ),
    },
    {
      key: 'Concluída',
      label: 'Concluídas',
      value: juridicoObligations.filter((o) => o.situacao === 'Concluída').length,
      color: '#059669',
      onClick: () =>
        goToControlSub(
          juridicoObligations.filter((o) => o.situacao === 'Concluída').map((o) => o.contratoId),
          'obrigacoes',
          { obrStatus: 'Concluída' }
        ),
    },
  ];

  // Chart 6: Reajustes contratuais
  const adjPending = filteredAdjustments.filter((a) => a.situacao === 'Pendente de análise');
  const adjInProgress = filteredAdjustments.filter(
    (a) => a.situacao === 'Programado' || a.situacao === 'Em formalização'
  );
  const adjDone = filteredAdjustments.filter((a) => a.situacao === 'Concluído');

  const adjustmentsChartData: ChartDatum[] = [
    {
      key: 'Pendente de análise',
      label: 'Pendentes de análise',
      value: adjPending.length,
      color: '#D97706',
      onClick: () =>
        goToControlSub(
          adjPending.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'Pendente de análise' }
        ),
    },
    {
      key: 'EmAndamento',
      label: 'Em andamento (Programado / Formalização)',
      value: adjInProgress.length,
      color: '#1B56B5',
      onClick: () =>
        goToControlSub(
          adjInProgress.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'EmAndamento' }
        ),
    },
    {
      key: 'Concluído',
      label: 'Concluídos',
      value: adjDone.length,
      color: '#059669',
      onClick: () =>
        goToControlSub(
          adjDone.map((a) => a.contratoId),
          'reajustes',
          { adjStatus: 'Concluído' }
        ),
    },
  ];

  // Chart 7: Continuidade contratual (never presume decision before registration)
  const contPendingUrgent = filteredContracts.filter(
    (c) =>
      c.situacao !== 'Encerrado' &&
      c.situacao !== 'Em encerramento' &&
      (c.decisaoContinuidade === 'Pendente de análise' || c.decisaoContinuidade === 'Em análise') &&
      daysUntil(c.dataTermino) <= 90
  );
  const contPendingLongTerm = filteredContracts.filter(
    (c) =>
      c.situacao !== 'Encerrado' &&
      c.situacao !== 'Em encerramento' &&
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
      color: '#EA580C',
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
      color: '#94A3B8',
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
      color: '#1B56B5',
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
      color: '#0D9488',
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
      color: '#475569',
      onClick: () =>
        goToControlSub(
          contClosure.map((c) => c.id),
          'continuidade'
        ),
    },
  ];

  // Chart 8: Documentos controlados
  const docsAtivos = filteredDocs.filter((d) => d.situacao === 'Ativo');
  const docsProx = filteredDocs.filter((d) => d.situacao === 'Próximo do vencimento');
  const docsVencidos = filteredDocs.filter((d) => d.situacao === 'Vencido');
  const docsPendente = filteredDocs.filter((d) => d.situacao === 'Pendente de atualização');
  const docsBaixados = filteredDocs.filter(
    (d) => d.situacao === 'Baixado' || d.situacao === 'Cancelado'
  );

  const docsChartData: ChartDatum[] = [
    {
      key: 'Ativo',
      label: 'Vigentes (Ativos)',
      value: docsAtivos.length,
      color: '#059669',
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
      color: '#D97706',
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
      color: '#DC2626',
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
      color: '#EA580C',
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
            color: '#64748B',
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
            title: 'Reajustes contratuais pendentes de análise',
            description:
              'Eventos de reajuste em janela de data-base aguardando cálculo de índice ou formalização.',
            count: pendingAdjustmentsList.length,
            targetLabel: 'Abrir Reajustes',
            onClick: () =>
              goToControlSub(
                pendingAdjustmentsList.map((a) => a.contratoId),
                'reajustes',
                { adjStatus: 'Pendente de análise' }
              ),
          },
        ]
      : []),
    ...(pendingIntakeContracts.length > 0
      ? [
          {
            id: 'al-pending-intake',
            severity: 'Atenção' as const,
            title: 'Solicitações encaminhadas pelo CRM aguardando recebimento do Jurídico',
            description:
              'Solicitações com status "Solicitação pendente" prontas para assunção, análise jurídica e complementação.',
            count: pendingIntakeContracts.length,
            targetLabel: 'Abrir Solicitações',
            onClick: () =>
              navigateTo('juridico-contratos', {
                contractsTab: 'Cliente',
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
              navigateTo('juridico-contratos', {
                contractsTab: 'Cliente',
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
    <div className="space-y-6">
      {/* Header + Quick Module Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>Contratos — Jurídico</span>
            <span aria-hidden="true">·</span>
            <span>Painel Executivo da Carteira Contratual</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Visão Geral</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Consolidado gerencial de contratos formalizados, demandas pendentes do CRM e controles jurídicos.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('juridico-contratos')}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            Gestão de Contratos
          </button>
          <button
            type="button"
            onClick={() => navigateTo('juridico-controle')}
            className="px-3.5 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md hover:bg-[#164796] transition-colors"
          >
            Ir para Controle
          </button>
        </div>
      </div>

      {/* Global Executive Filter Bar */}
      <section
        aria-label="Filtros globais do painel"
        className="bg-white border border-slate-200 rounded-lg px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mr-1">
            <Filter className="w-3.5 h-3.5 text-[#1B56B5]" />
            <span>Filtros</span>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <select
              aria-label="Filtrar por período de vencimento"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1B56B5]"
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
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1B56B5]"
            >
              <option value="Todas">Empresa: Todas (EBCO, Techscan, Seabox)</option>
              <option value="EBCO">Empresa: EBCO</option>
              <option value="Techscan">Empresa: Techscan</option>
              <option value="Seabox">Empresa: Seabox</option>
            </select>

            <select
              aria-label="Filtrar por tipo de contrato"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1B56B5]"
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
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1B56B5]"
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors shrink-0"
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Indicadores Executivos
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Carteira exibida:{' '}
            <strong className="font-mono text-slate-800">
              {formatCurrency(totalFilteredPortfolioValue)}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* KPI 1: Total de contratos */}
          <button
            type="button"
            onClick={() => goToContracts(filteredContracts)}
            className="text-left bg-white border border-slate-200 border-t-2 border-t-[#14366B] rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Total de contratos</span>
              <FileSignature className="w-4 h-4 text-[#14366B] shrink-0" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
              {totalContractsCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>Contratos formalizados (sem solicitações)</span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 2: Contratos vigentes */}
          <button
            type="button"
            onClick={() => goToContracts(activeContractsList, { status: 'Vigente' })}
            className="text-left bg-white border border-slate-200 border-t-2 border-t-emerald-600 rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Contratos vigentes</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <div className="text-2xl font-bold text-emerald-700 mt-1.5 tabular-nums">
              {activeContractsList.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>
                {totalContractsCount > 0
                  ? `${Math.round((activeContractsList.length / totalContractsCount) * 100)}% da carteira filtrada`
                  : 'Em execução regular'}
              </span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 3: Contratos em elaboração */}
          <button
            type="button"
            onClick={() => goToContracts(draftingContractsList, { status: 'Em elaboração' })}
            className="text-left bg-white border border-slate-200 border-t-2 border-t-[#1B56B5] rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Contratos em elaboração</span>
              <FileClock className="w-4 h-4 text-[#1B56B5] shrink-0" />
            </div>
            <div className="text-2xl font-bold text-[#1B56B5] mt-1.5 tabular-nums">
              {draftingContractsList.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>
                {pendingSignContractsCount > 0
                  ? `+ ${pendingSignContractsCount} pendente(s) de assinatura`
                  : 'Minutas em redação jurídica'}
              </span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 4: Solicitações pendentes (Encaminhadas pelo CRM ao Jurídico) */}
          <button
            type="button"
            onClick={() =>
              navigateTo('juridico-contratos', {
                contractsTab: 'Cliente',
                contractsStatusFilter:
                  pendingIntakeContracts.length > 0
                    ? 'Solicitação pendente'
                    : inAnalysisIntakeContracts.length > 0
                    ? 'Em análise'
                    : 'Solicitação pendente',
                contractsCompanyFilter: companyFilter,
              })
            }
            className="text-left bg-white border border-slate-200 border-t-2 border-t-sky-600 rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Solicitações pendentes</span>
              <Inbox className="w-4 h-4 text-sky-600 shrink-0" />
            </div>
            <div className="text-2xl font-bold text-sky-700 mt-1.5 tabular-nums">
              {pendingIntakeContracts.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span className="truncate">
                {inAnalysisIntakeContracts.length > 0
                  ? `+ ${inAnalysisIntakeContracts.length} em análise jurídica`
                  : unforwardedApprovedProposals.length > 0
                  ? `+ ${unforwardedApprovedProposals.length} aprovada(s) no CRM`
                  : 'Recebidas do CRM aguardando triagem'}
              </span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 5: Contratos próximos do vencimento */}
          <button
            type="button"
            onClick={() =>
              goToContracts(
                expiring90List.length > 0 ? expiring90List : expiredNotClosedList,
                {
                  expiry: expiring90List.length > 0 ? 'ate-90' : 'vencidos',
                }
              )
            }
            className="text-left bg-white border border-slate-200 border-t-2 border-t-amber-600 rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">
                Próximos do vencimento
              </span>
              <CalendarClock className="w-4 h-4 text-amber-600 shrink-0" />
            </div>
            <div
              className={`text-2xl font-bold mt-1.5 tabular-nums ${
                expiring90List.length > 0 || expiredNotClosedList.length > 0
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {expiring90List.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>
                Vencimento até 90d
                {expiredNotClosedList.length > 0
                  ? ` · +${expiredNotClosedList.length} vencido(s)`
                  : ''}
              </span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 6: Obrigações pendentes do Jurídico */}
          <button
            type="button"
            onClick={() =>
              goToControlSub(
                openJuridicoObligations.map((o) => o.contratoId),
                'obrigacoes',
                { obrStatus: 'PendentesTodas' }
              )
            }
            className="text-left bg-white border border-slate-200 border-t-2 border-t-red-600 rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">
                Obrigações pendentes (Jurídico)
              </span>
              <ClipboardList className="w-4 h-4 text-red-600 shrink-0" />
            </div>
            <div
              className={`text-2xl font-bold mt-1.5 tabular-nums ${
                overdueJuridicoObligations.length > 0
                  ? 'text-red-700'
                  : openJuridicoObligations.length > 0
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {openJuridicoObligations.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>
                {overdueJuridicoObligations.length > 0
                  ? `${overdueJuridicoObligations.length} atrasada(s) · Exclusivo Jurídico`
                  : 'Exclusivo departamento Jurídico'}
              </span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 7: Reajustes pendentes */}
          <button
            type="button"
            onClick={() =>
              goToControlSub(
                pendingAdjustmentsList.map((a) => a.contratoId),
                'reajustes',
                { adjStatus: 'Pendente de análise' }
              )
            }
            className="text-left bg-white border border-slate-200 border-t-2 border-t-amber-600 rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Reajustes pendentes</span>
              <RefreshCw className="w-4 h-4 text-amber-600 shrink-0" />
            </div>
            <div
              className={`text-2xl font-bold mt-1.5 tabular-nums ${
                pendingAdjustmentsList.length > 0 ? 'text-amber-700' : 'text-slate-900'
              }`}
            >
              {pendingAdjustmentsList.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>Aguardando análise de índice</span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>

          {/* KPI 8: Decisões de continuidade pendentes */}
          <button
            type="button"
            onClick={() =>
              goToControlSub(
                pendingContinuityWindowList.map((c) => c.id),
                'continuidade'
              )
            }
            className="text-left bg-white border border-slate-200 border-t-2 border-t-orange-600 rounded-lg p-4 hover:border-slate-300 hover:bg-slate-50/60 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">
                Continuidade pendente
              </span>
              <Repeat className="w-4 h-4 text-orange-600 shrink-0" />
            </div>
            <div
              className={`text-2xl font-bold mt-1.5 tabular-nums ${
                pendingContinuityWindowList.length > 0 ? 'text-orange-700' : 'text-slate-900'
              }`}
            >
              {pendingContinuityWindowList.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
              <span>Sem decisão formal (≤ 90d / análise)</span>
              <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-[#1B56B5] shrink-0" />
            </div>
          </button>
        </div>
      </section>

      {/* ÁREA 2 — GRÁFICOS DE DISTRIBUIÇÃO DA CARTEIRA */}
      <section aria-label="Distribuição da carteira contratual" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Distribuição da Carteira
          </h2>
          <span className="text-[11px] text-slate-500">
            Clique em qualquer segmento ou barra para abrir os registros filtrados
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Gráfico 1 — Contratos por situação (Rosca + solicitações pendentes separadas) */}
          <article className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Contratos por situação</h3>
                  <p className="text-xs text-slate-500">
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
                navigateTo('juridico-contratos', {
                  contractsTab: 'Cliente',
                  contractsStatusFilter: 'Solicitação pendente',
                  contractsCompanyFilter: companyFilter,
                })
              }
              className="mt-4 pt-3 border-t border-slate-200 w-full flex items-center justify-between gap-2 text-left text-xs hover:text-[#1B56B5] group"
            >
              <span className="flex items-center gap-2 text-slate-600 group-hover:text-[#1B56B5]">
                <Inbox className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Solicitações pendentes / em análise (fora da carteira formal):</span>
              </span>
              <span className="font-mono font-semibold text-sky-700 tabular-nums shrink-0">
                {pendingIntakeContracts.length + inAnalysisIntakeContracts.length}
              </span>
            </button>
          </article>

          {/* Gráfico 2 — Contratos por empresa (Barras verticais) */}
          <article className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Contratos por empresa</h3>
                <p className="text-xs text-slate-500">
                  Concentração entre EBCO, Techscan e Seabox
                </p>
              </div>
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <VerticalBarChart data={companyChartData} />
          </article>

          {/* Gráfico 3 — Contratos por tipo (Barras horizontais dinâmicas) */}
          <article className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Contratos por tipo</h3>
                <p className="text-xs text-slate-500">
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Acompanhamento e Controle
          </h2>
          <span className="text-[11px] text-slate-500">
            Indicadores operacionais alinhados às regras de vigência, Jurídico e continuidade
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Gráfico 4 — Vencimentos contratuais */}
          <article className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Vencimentos contratuais</h3>
                <p className="text-xs text-slate-500">
                  Distribuição por faixa de vencimento (exclui contratos encerrados)
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                {nonClosedContracts.length} ativo(s)
              </span>
            </div>
            <VerticalBarChart data={expiryBucketsData} />
          </article>

          {/* Gráfico 5 — Obrigações contratuais (Exclusivo Jurídico) */}
          <article className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Obrigações contratuais — Jurídico
                  </h3>
                  <p className="text-xs text-slate-500">
                    Exclusivamente obrigações sob responsabilidade do departamento Jurídico
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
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
          <article className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Reajustes contratuais</h3>
                <p className="text-xs text-slate-500">
                  Eventos de reajuste cadastrados nos contratos filtrados
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                {filteredAdjustments.length} registro(s)
              </span>
            </div>
            <HorizontalBarChart
              data={adjustmentsChartData}
              emptyText="Nenhum evento de reajuste vinculado aos contratos filtrados."
            />
          </article>

          {/* Gráfico 7 — Continuidade contratual */}
          <article className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Continuidade contratual</h3>
                <p className="text-xs text-slate-500">
                  Separa contratos sem decisão registrada daqueles com definição formalizada
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                {filteredContracts.length} contrato(s)
              </span>
            </div>
            <HorizontalBarChart data={continuityChartData} />
          </article>

          {/* Gráfico 8 — Documentos controlados (largura total em 2 colunas ou card dedicado) */}
          <article className="bg-white border border-slate-200 rounded-lg p-5 lg:col-span-2">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#1B56B5]" />
                  <h3 className="text-sm font-semibold text-slate-900">Documentos controlados</h3>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Situação das apólices, certidões, garantias, ARTs e licenças vinculadas aos contratos filtrados. Documentos vencidos ou pendentes de atualização bloqueiam a regularidade no encerramento.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
                  <span>
                    Total monitorado:{' '}
                    <strong className="text-slate-900">{filteredDocs.length}</strong>
                  </span>
                  <span>
                    Exigem atenção:{' '}
                    <strong className="text-red-700">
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
        className="bg-white border border-slate-200 rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Alertas e Informações que Exigem Atenção
            </h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {priorityAlerts.length} frente(s) ativa(s) de atenção
          </span>
        </div>

        {priorityAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <span>
              Nenhuma pendência crítica ou alerta operacional para os filtros selecionados.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {priorityAlerts.map((alert) => {
              const isCritical = alert.severity === 'Crítico';
              return (
                <div
                  key={alert.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 p-1.5 rounded-md shrink-0 ${
                        isCritical
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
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
                          className={`text-[11px] font-semibold uppercase tracking-wide ${
                            isCritical ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {alert.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{alert.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-9 sm:pl-0">
                    <div className="text-right">
                      <span
                        className={`text-lg font-bold tabular-nums ${
                          isCritical ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        {alert.count}
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        {alert.count === 1 ? 'ocorrência' : 'ocorrências'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={alert.onClick}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap"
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
