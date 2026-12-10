import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Eye,
  FileCheck2,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  Settings2,
  Truck,
  Users,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AdjustmentStatus,
  Contract,
  ContractAdjustment,
  ContractObligation,
  ControlledDocument,
  ControlledDocStatus,
  ObligationStatus,
} from '../../types/estos';
import {
  daysUntil,
  formatCurrency,
  formatDateBR,
  getContractDisplayCode,
  hasValidDate,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { ChecklistConfigModal } from './ChecklistConfigModal';
import { ClosureChecklistModal } from './ClosureChecklistModal';
import { ContinuityAnalysisModal } from './ContinuityAnalysisModal';
import { ContractFormModal } from './ContractFormModal';
import { ControlledDocModal } from './ControlledDocModal';
import { ObligationCompleteModal } from './ObligationCompleteModal';

type AdjFilterType = 'Todas' | 'EmAndamento' | AdjustmentStatus;
type DocFilterType =
  | 'Todas'
  | 'CardVigentes'
  | 'CardProximos'
  | 'CardVencidos'
  | ControlledDocStatus;
type ObrFilterType = 'Todas' | 'PendentesTodas' | ObligationStatus;
type ContinuityStageFilter = 'Todos' | 'pendente' | 'andamento' | 'concluido';
type ContinuityStage = 'pendente' | 'andamento' | 'concluido';
type DocIndicatorCategory = 'vigente' | 'proximo' | 'vencido' | 'pendente_no_prazo' | 'baixado_cancelado';

type CardTone = 'neutral' | 'amber' | 'blue' | 'green' | 'red';

const DOC_ALERT_WINDOW_DAYS = 30;

function getContinuityProcessStage(c: Contract, allContracts: Contract[]): ContinuityStage {
  if (c.situacao === 'Encerrado' || Boolean(c.processoEncerramento?.concluidoEm)) {
    return 'concluido';
  }
  if (c.situacao === 'Em encerramento' || Boolean(c.processoEncerramento)) {
    return 'andamento';
  }
  if (c.decisaoContinuidade === 'Termo aditivo') {
    const latestAddendum = c.aditivos[0];
    return latestAddendum?.situacaoFormalizacao === 'Formalizado' ? 'concluido' : 'andamento';
  }
  if (c.decisaoContinuidade === 'Novo contrato') {
    const successor = allContracts.find((x) => x.contratoOrigemContinuacaoId === c.id);
    if (
      successor &&
      (successor.situacao === 'Solicitação pendente' ||
        successor.situacao === 'Em análise' ||
        successor.situacao === 'Em elaboração' ||
        successor.situacao === 'Pendente de assinatura')
    ) {
      return 'andamento';
    }
    return 'concluido';
  }
  if (c.decisaoContinuidade === 'Em análise') {
    return 'andamento';
  }
  return 'pendente';
}

function getDocIndicatorCategory(doc: ControlledDocument): DocIndicatorCategory {
  if (doc.situacao === 'Baixado' || doc.situacao === 'Cancelado') {
    return 'baixado_cancelado';
  }
  const hasExpiry = hasValidDate(doc.vencimento);
  const days = hasExpiry ? daysUntil(doc.vencimento) : Number.POSITIVE_INFINITY;

  // Regra: documentos cuja validade terminou e ainda não foram regularizados (inclui Pendente de atualização vencido)
  if (doc.situacao === 'Vencido' || (hasExpiry && days < 0)) {
    return 'vencido';
  }
  // Dentro da janela de alerta configurada (30 dias) ou explicitamente sinalizados como Próximo do vencimento
  if (doc.situacao === 'Próximo do vencimento' || (hasExpiry && days >= 0 && days <= DOC_ALERT_WINDOW_DAYS)) {
    return 'proximo';
  }
  if (doc.situacao === 'Ativo') {
    return 'vigente';
  }
  // Pendente de atualização ainda dentro do prazo (não vencido e não regularizado como Ativo)
  return 'pendente_no_prazo';
}

function getEffectiveObligationStatus(obr: ContractObligation): ObligationStatus {
  if (obr.situacao === 'Concluída') return 'Concluída';
  if (obr.situacao === 'Atrasada' || (hasValidDate(obr.prazo) && daysUntil(obr.prazo) < 0)) {
    return 'Atrasada';
  }
  return obr.situacao;
}

const CARD_TONE_CLASSES: Record<
  CardTone,
  { value: string; active: string; inactive: string; tag: string }
> = {
  neutral: {
    value: 'text-slate-900',
    active: 'border-[#14366B] bg-slate-50 ring-2 ring-[#14366B]/15',
    inactive: 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60',
    tag: 'text-[#14366B]',
  },
  amber: {
    value: 'text-amber-700',
    active: 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20',
    inactive: 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30',
    tag: 'text-amber-800',
  },
  blue: {
    value: 'text-[#1B56B5]',
    active: 'border-[#1B56B5] bg-blue-50/70 ring-2 ring-[#1B56B5]/20',
    inactive: 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/30',
    tag: 'text-[#1B56B5]',
  },
  green: {
    value: 'text-emerald-700',
    active: 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20',
    inactive: 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30',
    tag: 'text-emerald-800',
  },
  red: {
    value: 'text-red-700',
    active: 'border-red-500 bg-red-50/70 ring-2 ring-red-500/20',
    inactive: 'border-slate-200 bg-white hover:border-red-300 hover:bg-red-50/30',
    tag: 'text-red-800',
  },
};

interface ControlKpiCardProps {
  title: string;
  count: number;
  subtitle: string;
  tone: CardTone;
  active: boolean;
  onClick: () => void;
}

const ControlKpiCard: React.FC<ControlKpiCardProps> = ({
  title,
  count,
  subtitle,
  tone,
  active,
  onClick,
}) => {
  const styles = CARD_TONE_CLASSES[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-lg border px-4 py-3 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B56B5] ${
        active ? styles.active : styles.inactive
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 truncate">
          {title}
        </span>
        {active && (
          <span className={`text-[10px] font-semibold uppercase tracking-wide shrink-0 ${styles.tag}`}>
            Ativo
          </span>
        )}
      </div>
      <div className={`text-2xl font-semibold tabular-nums mt-1 leading-none ${styles.value}`}>
        {count}
      </div>
      <div className="text-[11px] text-slate-500 mt-1.5 truncate">{subtitle}</div>
    </button>
  );
};

export const ControlView: React.FC = () => {
  const {
    contracts,
    adjustments,
    controlledDocs,
    obligations,
    nav,
    navigateTo,
    openContract,
    updateAdjustment,
  } = useEstOS();

  const partyTab = nav.controlPartyTab;
  const subTab = nav.controlSubTab;

  // Shared search & filters
  const [search, setSearch] = useState('');
  const [adjStatusFilter, setAdjStatusFilter] = useState<AdjFilterType>('Todas');
  const [adjIndexFilter, setAdjIndexFilter] = useState('Todos');
  const [docStatusFilter, setDocStatusFilter] = useState<DocFilterType>('Todas');
  const [docTypeFilter, setDocTypeFilter] = useState('Todos');
  const [obrStatusFilter, setObrStatusFilter] = useState<ObrFilterType>('Todas');
  const [obrRespFilter, setObrRespFilter] = useState('Todos');
  const [contViewMode, setContViewMode] = useState<'vencimento' | 'encerramentos'>('vencimento');
  const [contOnlyDelayed, setContOnlyDelayed] = useState(false);
  const [contStageFilter, setContStageFilter] = useState<ContinuityStageFilter>('Todos');

  useEffect(() => {
    setAdjStatusFilter(nav.controlAdjStatusFilter || 'Todas');
    setDocStatusFilter(nav.controlDocStatusFilter || 'Todas');
    setObrStatusFilter(nav.controlObrStatusFilter || 'Todas');
    setContOnlyDelayed(Boolean(nav.controlContOnlyDelayed));
    setContStageFilter('Todos');
  }, [
    nav.controlAdjStatusFilter,
    nav.controlDocStatusFilter,
    nav.controlObrStatusFilter,
    nav.controlContOnlyDelayed,
  ]);

  // Modals
  const [continuityContractId, setContinuityContractId] = useState<string | null>(null);
  const [closureContractId, setClosureContractId] = useState<string | null>(null);
  const [newContractOriginId, setNewContractOriginId] = useState<string | null>(null);
  const [checklistConfigOpen, setChecklistConfigOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<ControlledDocument | null>(null);
  const [selectedObligation, setSelectedObligation] = useState<ContractObligation | null>(null);
  const [editingAdj, setEditingAdj] = useState<ContractAdjustment | null>(null);
  const [adjPerc, setAdjPerc] = useState('4.85');
  const [adjStatus, setAdjStatus] = useState<AdjustmentStatus>('Concluído');

  const partyContracts = useMemo(
    () => contracts.filter((c) => c.tipoParte === partyTab),
    [contracts, partyTab]
  );
  const partyContractIds = useMemo(
    () => new Set(partyContracts.map((c) => c.id)),
    [partyContracts]
  );

  // Base collections per area for current party (Clientes | Fornecedores)
  const partyAdjustments = useMemo(
    () => adjustments.filter((a) => partyContractIds.has(a.contratoId)),
    [adjustments, partyContractIds]
  );

  const partyContinuityRecords = useMemo(
    () =>
      partyContracts.filter(
        (c) =>
          c.situacao !== 'Solicitação pendente' &&
          c.situacao !== 'Em análise' &&
          (c.situacao === 'Em encerramento' ||
            c.situacao === 'Encerrado' ||
            hasValidDate(c.dataTermino))
      ),
    [partyContracts]
  );

  const partyDocs = useMemo(
    () => controlledDocs.filter((d) => partyContractIds.has(d.contratoId)),
    [controlledDocs, partyContractIds]
  );

  // STRICT RULE: ONLY Jurídico obligations in Controle > Obrigações
  const partyJuridicoObligations = useMemo(
    () =>
      obligations.filter(
        (o) => partyContractIds.has(o.contratoId) && o.departamento === 'Jurídico'
      ),
    [obligations, partyContractIds]
  );

  // Dynamic KPI metrics per area
  const adjMetrics = useMemo(() => {
    const total = partyAdjustments.length;
    const pendentes = partyAdjustments.filter((a) => a.situacao === 'Pendente de análise').length;
    const programados = partyAdjustments.filter((a) => a.situacao === 'Programado').length;
    const concluidos = partyAdjustments.filter((a) => a.situacao === 'Concluído').length;
    const emFormalizacao = partyAdjustments.filter((a) => a.situacao === 'Em formalização').length;
    return { total, pendentes, programados, concluidos, emFormalizacao };
  }, [partyAdjustments]);

  const contMetrics = useMemo(() => {
    let pendentes = 0;
    let andamento = 0;
    let concluidos = 0;
    partyContinuityRecords.forEach((c) => {
      const stage = getContinuityProcessStage(c, contracts);
      if (stage === 'pendente') pendentes += 1;
      else if (stage === 'andamento') andamento += 1;
      else concluidos += 1;
    });
    return {
      total: partyContinuityRecords.length,
      pendentes,
      andamento,
      concluidos,
    };
  }, [partyContinuityRecords, contracts]);

  const docMetrics = useMemo(() => {
    let vigentes = 0;
    let proximos = 0;
    let vencidos = 0;
    let outrosNaoReg = 0;
    partyDocs.forEach((d) => {
      const cat = getDocIndicatorCategory(d);
      if (cat === 'vigente') vigentes += 1;
      else if (cat === 'proximo') proximos += 1;
      else if (cat === 'vencido') vencidos += 1;
      else outrosNaoReg += 1;
    });
    return {
      total: partyDocs.length,
      vigentes,
      proximos,
      vencidos,
      outrosNaoReg,
    };
  }, [partyDocs]);

  const obrMetrics = useMemo(() => {
    let pendentes = 0;
    let andamento = 0;
    let atrasadas = 0;
    let concluidas = 0;
    partyJuridicoObligations.forEach((o) => {
      const st = getEffectiveObligationStatus(o);
      if (st === 'Pendente') pendentes += 1;
      else if (st === 'Em andamento') andamento += 1;
      else if (st === 'Atrasada') atrasadas += 1;
      else concluidas += 1;
    });
    return {
      total: partyJuridicoObligations.length,
      pendentes,
      andamento,
      atrasadas,
      concluidas,
    };
  }, [partyJuridicoObligations]);

  // Counters for sub-tabs
  const adjCount = partyAdjustments.filter((a) => a.situacao !== 'Concluído').length;
  const contCount = partyContracts.filter(
    (c) =>
      c.situacao !== 'Encerrado' &&
      c.situacao !== 'Solicitação pendente' &&
      c.situacao !== 'Em análise' &&
      (c.situacao === 'Em encerramento' ||
        (hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) <= 90) ||
        c.decisaoContinuidade === 'Em análise')
  ).length;
  const docsCount = partyDocs.length;
  const obrJuridicoCount = partyJuridicoObligations.length;

  const clientControlCount = contracts.filter(
    (c) =>
      c.tipoParte === 'Cliente' &&
      c.situacao !== 'Encerrado' &&
      c.situacao !== 'Solicitação pendente' &&
      c.situacao !== 'Em análise'
  ).length;
  const supplierControlCount = contracts.filter(
    (c) =>
      c.tipoParte === 'Fornecedor' &&
      c.situacao !== 'Encerrado' &&
      c.situacao !== 'Solicitação pendente' &&
      c.situacao !== 'Em análise'
  ).length;

  // Filtered lists
  const filteredAdjustments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partyAdjustments.filter((a) => {
      const ct = contracts.find((c) => c.id === a.contratoId);
      const partyName = ct
        ? ct.tipoParte === 'Cliente'
          ? ct.contratanteNome
          : ct.contratadaNome
        : '';
      const matchesStatus =
        adjStatusFilter === 'Todas'
          ? true
          : adjStatusFilter === 'EmAndamento'
          ? a.situacao === 'Programado' || a.situacao === 'Em formalização'
          : a.situacao === adjStatusFilter;
      const matchesIndex = adjIndexFilter === 'Todos' || a.indice === adjIndexFilter;
      const matchesSearch =
        !q ||
        (ct?.numero.toLowerCase().includes(q) ?? false) ||
        (ct?.titulo.toLowerCase().includes(q) ?? false) ||
        partyName.toLowerCase().includes(q);
      return matchesStatus && matchesIndex && matchesSearch;
    });
  }, [partyAdjustments, contracts, search, adjStatusFilter, adjIndexFilter]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partyDocs.filter((d) => {
      const ct = contracts.find((c) => c.id === d.contratoId);
      const partyName = ct
        ? ct.tipoParte === 'Cliente'
          ? ct.contratanteNome
          : ct.contratadaNome
        : '';
      const docCategory = getDocIndicatorCategory(d);
      const matchesStatus =
        docStatusFilter === 'Todas'
          ? true
          : docStatusFilter === 'CardVigentes'
          ? docCategory === 'vigente'
          : docStatusFilter === 'CardProximos'
          ? docCategory === 'proximo'
          : docStatusFilter === 'CardVencidos'
          ? docCategory === 'vencido'
          : d.situacao === docStatusFilter;
      const matchesType = docTypeFilter === 'Todos' || d.tipo === docTypeFilter;
      const matchesSearch =
        !q ||
        d.documento.toLowerCase().includes(q) ||
        d.numero.toLowerCase().includes(q) ||
        (ct?.numero.toLowerCase().includes(q) ?? false) ||
        (ct?.titulo.toLowerCase().includes(q) ?? false) ||
        partyName.toLowerCase().includes(q);
      return matchesStatus && matchesType && matchesSearch;
    });
  }, [partyDocs, contracts, search, docStatusFilter, docTypeFilter]);

  // STRICT RULE: Only Jurídico obligations
  const filteredObligations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partyJuridicoObligations.filter((o) => {
      const ct = contracts.find((c) => c.id === o.contratoId);
      const partyName = ct
        ? ct.tipoParte === 'Cliente'
          ? ct.contratanteNome
          : ct.contratadaNome
        : '';
      const effectiveStatus = getEffectiveObligationStatus(o);
      const matchesStatus =
        obrStatusFilter === 'Todas'
          ? true
          : obrStatusFilter === 'PendentesTodas'
          ? effectiveStatus !== 'Concluída'
          : effectiveStatus === obrStatusFilter;
      const matchesResp = obrRespFilter === 'Todos' || o.responsavel === obrRespFilter;
      const matchesSearch =
        !q ||
        o.descricao.toLowerCase().includes(q) ||
        (ct?.numero.toLowerCase().includes(q) ?? false) ||
        (ct?.titulo.toLowerCase().includes(q) ?? false) ||
        partyName.toLowerCase().includes(q);
      return matchesStatus && matchesResp && matchesSearch;
    });
  }, [partyJuridicoObligations, contracts, search, obrStatusFilter, obrRespFilter]);

  // Continuity filtered contracts
  const continuityActiveBucketsList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partyContinuityRecords.filter((c) => {
      if (contViewMode === 'encerramentos') {
        if (c.situacao !== 'Em encerramento' && c.situacao !== 'Encerrado') return false;
      } else {
        if (c.situacao === 'Encerrado' || c.situacao === 'Em encerramento') return false;
        if (!hasValidDate(c.dataTermino)) return false;
      }
      if (contStageFilter !== 'Todos' && getContinuityProcessStage(c, contracts) !== contStageFilter) {
        return false;
      }
      const days = hasValidDate(c.dataTermino) ? daysUntil(c.dataTermino) : 0;
      const isDelayed =
        days < 0 || Boolean(c.dataLimiteManifestacao && daysUntil(c.dataLimiteManifestacao) < 0);
      if (contViewMode === 'vencimento' && contOnlyDelayed && !isDelayed) return false;
      const partyName = c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome;
      return (
        !q ||
        c.numero.toLowerCase().includes(q) ||
        (c.numeroSolicitacao || '').toLowerCase().includes(q) ||
        c.titulo.toLowerCase().includes(q) ||
        partyName.toLowerCase().includes(q)
      );
    });
  }, [partyContinuityRecords, contracts, contViewMode, contStageFilter, contOnlyDelayed, search]);

  // Closure / closed contracts matching when a stage card filter is active in 'vencimento' mode
  // (so clicking Em andamento or Concluídos guarantees 1:1 parity with card numbers)
  const continuityFilteredClosureMatches = useMemo(() => {
    if (contViewMode !== 'vencimento' || contStageFilter === 'Todos') return [];
    const q = search.trim().toLowerCase();
    return partyContinuityRecords.filter((c) => {
      if (c.situacao !== 'Em encerramento' && c.situacao !== 'Encerrado') return false;
      if (getContinuityProcessStage(c, contracts) !== contStageFilter) return false;
      const days = hasValidDate(c.dataTermino) ? daysUntil(c.dataTermino) : 0;
      const isDelayed =
        days < 0 || Boolean(c.dataLimiteManifestacao && daysUntil(c.dataLimiteManifestacao) < 0);
      if (contOnlyDelayed && !isDelayed) return false;
      const partyName = c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome;
      return (
        !q ||
        c.numero.toLowerCase().includes(q) ||
        (c.numeroSolicitacao || '').toLowerCase().includes(q) ||
        c.titulo.toLowerCase().includes(q) ||
        partyName.toLowerCase().includes(q)
      );
    });
  }, [partyContinuityRecords, contracts, contViewMode, contStageFilter, contOnlyDelayed, search]);

  const bucketVencidos = continuityActiveBucketsList.filter((c) => daysUntil(c.dataTermino) < 0);
  const bucketAte30 = continuityActiveBucketsList.filter((c) => {
    const d = daysUntil(c.dataTermino);
    return d >= 0 && d <= 30;
  });
  const bucket31a90 = continuityActiveBucketsList.filter((c) => {
    const d = daysUntil(c.dataTermino);
    return d > 30 && d <= 90;
  });
  const bucketAcima90 = continuityActiveBucketsList.filter((c) => daysUntil(c.dataTermino) > 90);

  const docTypes = Array.from(new Set(controlledDocs.map((d) => d.tipo)));
  const jurResps = Array.from(
    new Set(obligations.filter((o) => o.departamento === 'Jurídico').map((o) => o.responsavel))
  );

  const toggleAdjCard = (target: AdjFilterType) => {
    setAdjStatusFilter((prev) => (prev === target ? 'Todas' : target));
  };

  const toggleContCard = (target: ContinuityStageFilter) => {
    setContStageFilter((prev) => (prev === target ? 'Todos' : target));
  };

  const toggleDocCard = (target: DocFilterType) => {
    setDocStatusFilter((prev) => (prev === target ? 'Todas' : target));
  };

  const toggleObrCard = (target: ObrFilterType) => {
    setObrStatusFilter((prev) => (prev === target ? 'Todas' : target));
  };

  const hasAdjFilters =
    search.trim() !== '' || adjStatusFilter !== 'Todas' || adjIndexFilter !== 'Todos';
  const hasContFilters =
    search.trim() !== '' || contStageFilter !== 'Todos' || contOnlyDelayed;
  const hasDocFilters =
    search.trim() !== '' || docStatusFilter !== 'Todas' || docTypeFilter !== 'Todos';
  const hasObrFilters =
    search.trim() !== '' || obrStatusFilter !== 'Todas' || obrRespFilter !== 'Todos';

  const clearAdjFilters = () => {
    setSearch('');
    setAdjStatusFilter('Todas');
    setAdjIndexFilter('Todos');
  };

  const clearContFilters = () => {
    setSearch('');
    setContStageFilter('Todos');
    setContOnlyDelayed(false);
  };

  const clearDocFilters = () => {
    setSearch('');
    setDocStatusFilter('Todas');
    setDocTypeFilter('Todos');
  };

  const clearObrFilters = () => {
    setSearch('');
    setObrStatusFilter('Todas');
    setObrRespFilter('Todos');
  };

  const renderContinuityCard = (c: (typeof partyContracts)[number]) => {
    const days = daysUntil(c.dataTermino);
    const partyName = c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome;
    const isDelayed = days < 0;

    return (
      <div
        key={c.id}
        className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 hover:border-slate-300 transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => openContract(c.id)}
            className="font-mono text-xs font-semibold text-[#1B56B5] hover:underline"
          >
            {getContractDisplayCode(c)}
          </button>
          <span
            className={`text-xs font-semibold tabular-nums ${
              c.situacao === 'Encerrado'
                ? 'text-slate-500'
                : isDelayed
                ? 'text-red-700'
                : days <= 30
                ? 'text-amber-700'
                : 'text-slate-600'
            }`}
          >
            {c.situacao === 'Encerrado'
              ? 'Encerrado'
              : isDelayed
              ? `${Math.abs(days)} dias em atraso`
              : `${days} dias p/ vencer`}
          </span>
        </div>

        <div>
          <button
            type="button"
            onClick={() => openContract(c.id)}
            className="text-sm font-semibold text-slate-900 hover:text-[#1B56B5] text-left leading-snug"
          >
            {c.titulo}
          </button>
          <div className="text-xs text-slate-500 mt-1">{partyName}</div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">Vencimento</div>
            <div className="font-medium text-slate-800 tabular-nums">
              {formatDateBR(c.dataTermino)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">Valor</div>
            <div className="font-mono font-medium text-slate-800 tabular-nums">
              {formatCurrency(c.valorTotal)}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-[10px] uppercase tracking-wide text-slate-400">Responsável</div>
            <div className="text-slate-700">{c.responsavelJuridico}</div>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={c.decisaoContinuidade} />
            {c.modalidadeRenovacao === 'Automática' && (
              <span className="text-[11px] text-slate-600">· Renovação automática</span>
            )}
          </div>
          {c.decisaoContinuidadeNota && (
            <p className="text-[11px] text-slate-500 leading-snug">{c.decisaoContinuidadeNota}</p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {c.processoEncerramento ? (
            <button
              type="button"
              onClick={() => setClosureContractId(c.id)}
              className="flex-1 px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-300 rounded hover:bg-amber-100"
            >
              {c.situacao === 'Encerrado' ? 'Ver checklist concluído' : 'Abrir checklist'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setContinuityContractId(c.id)}
              className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
            >
              Iniciar análise
            </button>
          )}
          <button
            type="button"
            onClick={() => openContract(c.id)}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
          >
            Contrato
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>Contratos — Jurídico</span>
            <span aria-hidden="true">·</span>
            <span>Acompanhamento de Controles Contratuais</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Controle</h1>
        </div>

        {subTab === 'continuidade' && (
          <button
            type="button"
            onClick={() => setChecklistConfigOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Settings2 className="w-4 h-4" />
            <span>Configurar Checklist de Encerramento</span>
          </button>
        )}
      </div>

      {/* Context Tabs: Clientes | Fornecedores */}
      <div className="border-b border-slate-200 flex items-center gap-6">
        <button
          type="button"
          onClick={() =>
            navigateTo('juridico-controle', { controlPartyTab: 'Cliente', controlSubTab: subTab })
          }
          className={`py-2.5 text-sm font-medium border-b-2 inline-flex items-center gap-2 ${
            partyTab === 'Cliente'
              ? 'border-[#1B56B5] text-[#1B56B5]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Clientes</span>
          <span className="text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded tabular-nums">
            {clientControlCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() =>
            navigateTo('juridico-controle', { controlPartyTab: 'Fornecedor', controlSubTab: subTab })
          }
          className={`py-2.5 text-sm font-medium border-b-2 inline-flex items-center gap-2 ${
            partyTab === 'Fornecedor'
              ? 'border-[#1B56B5] text-[#1B56B5]'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Fornecedores</span>
          <span className="text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded tabular-nums">
            {supplierControlCount}
          </span>
        </button>
      </div>

      {/* Sub-tabs: Reajustes | Continuidade | Documentos Controlados | Obrigações */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() =>
            navigateTo('juridico-controle', { controlPartyTab: partyTab, controlSubTab: 'reajustes' })
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
            subTab === 'reajustes'
              ? 'bg-[#14366B] text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reajustes</span>
          <span className="text-xs opacity-80 tabular-nums">({adjCount})</span>
        </button>
        <button
          type="button"
          onClick={() =>
            navigateTo('juridico-controle', {
              controlPartyTab: partyTab,
              controlSubTab: 'continuidade',
            })
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
            subTab === 'continuidade'
              ? 'bg-[#14366B] text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
          <span>Continuidade</span>
          <span className="text-xs opacity-80 tabular-nums">({contCount})</span>
        </button>
        <button
          type="button"
          onClick={() =>
            navigateTo('juridico-controle', {
              controlPartyTab: partyTab,
              controlSubTab: 'documentos',
            })
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
            subTab === 'documentos'
              ? 'bg-[#14366B] text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>Documentos Controlados</span>
          <span className="text-xs opacity-80 tabular-nums">({docsCount})</span>
        </button>
        <button
          type="button"
          onClick={() =>
            navigateTo('juridico-controle', {
              controlPartyTab: partyTab,
              controlSubTab: 'obrigacoes',
            })
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
            subTab === 'obrigacoes'
              ? 'bg-[#14366B] text-white'
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Obrigações</span>
          <span className="text-xs opacity-80 tabular-nums">({obrJuridicoCount})</span>
        </button>
      </div>

      {/* SUB-TAB 1: REAJUSTES */}
      {subTab === 'reajustes' && (
        <div className="space-y-4">
          {/* 1. Cabeçalho da área */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Controle de Reajustes — {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-slate-500">
                Clique em um indicador abaixo para filtrar a listagem; clique novamente para remover o filtro.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Exibindo <strong className="text-slate-800">{filteredAdjustments.length}</strong> de{' '}
                {adjMetrics.total}
              </span>
              {hasAdjFilters && (
                <button
                  type="button"
                  onClick={clearAdjFilters}
                  className="inline-flex items-center gap-1 font-medium text-[#1B56B5] hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Cards de indicadores quantitativos */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <ControlKpiCard
              title="Total de reajustes"
              count={adjMetrics.total}
              subtitle={
                adjMetrics.emFormalizacao > 0
                  ? `Inclui ${adjMetrics.emFormalizacao} em formalização`
                  : 'Visualização geral da carteira'
              }
              tone="neutral"
              active={adjStatusFilter === 'Todas'}
              onClick={() => setAdjStatusFilter('Todas')}
            />
            <ControlKpiCard
              title="Pendentes de análise"
              count={adjMetrics.pendentes}
              subtitle="Aguardam apuração do Jurídico"
              tone="amber"
              active={adjStatusFilter === 'Pendente de análise'}
              onClick={() => toggleAdjCard('Pendente de análise')}
            />
            <ControlKpiCard
              title="Programados"
              count={adjMetrics.programados}
              subtitle="Aplicação futura programada"
              tone="blue"
              active={adjStatusFilter === 'Programado'}
              onClick={() => toggleAdjCard('Programado')}
            />
            <ControlKpiCard
              title="Concluídos"
              count={adjMetrics.concluidos}
              subtitle="Reajustes efetivamente formalizados"
              tone="green"
              active={adjStatusFilter === 'Concluído'}
              onClick={() => toggleAdjCard('Concluído')}
            />
          </div>

          {/* 3. Barra de pesquisa e filtros existentes */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por contrato, cliente/fornecedor ou objeto..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <select
              value={adjStatusFilter}
              onChange={(e) => setAdjStatusFilter(e.target.value as AdjFilterType)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Todas">Todas as situações</option>
              <option value="Pendente de análise">Pendente de análise</option>
              <option value="EmAndamento">Em andamento (Programado / Em formalização)</option>
              <option value="Programado">Programado</option>
              <option value="Em formalização">Em formalização</option>
              <option value="Concluído">Concluído</option>
            </select>
            <select
              value={adjIndexFilter}
              onChange={(e) => setAdjIndexFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Todos">Todos os índices</option>
              <option value="IPCA">IPCA</option>
              <option value="IGP-M">IGP-M</option>
              <option value="INPC">INPC</option>
            </select>
          </div>

          {/* 4. Tabela com os registros correspondentes */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Contrato</th>
                    <th className="py-3 px-4">
                      {partyTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}
                    </th>
                    <th className="py-3 px-4 text-right">Valor atual</th>
                    <th className="py-3 px-4">Índice</th>
                    <th className="py-3 px-4">Data-base</th>
                    <th className="py-3 px-4">Próximo reajuste</th>
                    <th className="py-3 px-4">Situação</th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredAdjustments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 px-4 text-center text-sm text-slate-500">
                        Nenhum reajuste encontrado para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredAdjustments.map((adj) => {
                      const ct = contracts.find((c) => c.id === adj.contratoId);
                      if (!ct) return null;
                      const partyName =
                        ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome;
                      return (
                        <tr key={adj.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1B56B5] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openContract(ct.id)}
                              className="hover:underline"
                            >
                              {getContractDisplayCode(ct)}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{partyName}</div>
                            <div className="text-xs text-slate-500 truncate max-w-[240px]">
                              {ct.titulo}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                            {formatCurrency(adj.valorNovo || adj.valorAnterior)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            {adj.indice}
                            {adj.percentualAplicado ? ` (+${adj.percentualAplicado}%)` : ''}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                            {formatDateBR(adj.dataBase)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                            {formatDateBR(adj.proximoReajuste)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={adj.situacao} />
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{adj.responsavel}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {adj.situacao !== 'Concluído' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAdj(adj);
                                    setAdjPerc('4.85');
                                    setAdjStatus('Concluído');
                                  }}
                                  className="px-2.5 py-1 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                                >
                                  Analisar
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openContract(ct.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Abrir</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CONTINUIDADE */}
      {subTab === 'continuidade' && (
        <div className="space-y-4">
          {/* 1. Cabeçalho da área */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Controle de Continuidade — {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-slate-500">
                Acompanhe contratos em janela de decisão e processos formais de Novo contrato, Termo aditivo ou Encerramento.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Exibindo{' '}
                <strong className="text-slate-800">
                  {continuityActiveBucketsList.length + continuityFilteredClosureMatches.length}
                </strong>{' '}
                de {contMetrics.total}
              </span>
              {hasContFilters && (
                <button
                  type="button"
                  onClick={clearContFilters}
                  className="inline-flex items-center gap-1 font-medium text-[#1B56B5] hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Cards de indicadores quantitativos */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <ControlKpiCard
              title="Total de decisões"
              count={contMetrics.total}
              subtitle="Contratos acompanhados em continuidade"
              tone="neutral"
              active={contStageFilter === 'Todos'}
              onClick={() => setContStageFilter('Todos')}
            />
            <ControlKpiCard
              title="Pendentes de decisão"
              count={contMetrics.pendentes}
              subtitle="Aguardam definição de continuidade"
              tone="amber"
              active={contStageFilter === 'pendente'}
              onClick={() => toggleContCard('pendente')}
            />
            <ControlKpiCard
              title="Em andamento"
              count={contMetrics.andamento}
              subtitle="Análise, aditivo ou encerramento aberto"
              tone="blue"
              active={contStageFilter === 'andamento'}
              onClick={() => toggleContCard('andamento')}
            />
            <ControlKpiCard
              title="Concluídos"
              count={contMetrics.concluidos}
              subtitle="Decisões já formalizadas"
              tone="green"
              active={contStageFilter === 'concluido'}
              onClick={() => toggleContCard('concluido')}
            />
          </div>

          {/* 3. Barra de pesquisa e filtros existentes */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-1 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setContViewMode('vencimento')}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                    contViewMode === 'vencimento'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Por vencimento
                </button>
                <button
                  type="button"
                  onClick={() => setContViewMode('encerramentos')}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                    contViewMode === 'encerramentos'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Encerramentos (
                  {
                    partyContracts.filter(
                      (c) => c.situacao === 'Em encerramento' || c.situacao === 'Encerrado'
                    ).length
                  }
                  )
                </button>
              </div>
              {contViewMode === 'vencimento' && (
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 ml-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={contOnlyDelayed}
                    onChange={(e) => setContOnlyDelayed(e.target.checked)}
                  />
                  <span>Somente decisões atrasadas</span>
                </label>
              )}
            </div>

            <div className="relative min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar contrato ou parte..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* 4. Listagem / faixas de vencimento existentes */}
          {contViewMode === 'vencimento' ? (
            <div className="space-y-4">
              {(contStageFilter === 'Todos' ||
                continuityActiveBucketsList.length > 0 ||
                continuityFilteredClosureMatches.length === 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                  {/* Column 1: Vencidos */}
                  <div className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-red-800">Vencidos</span>
                      <span className="text-xs font-semibold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700 tabular-nums">
                        {bucketVencidos.length}
                      </span>
                    </div>
                    {bucketVencidos.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded bg-white/60">
                        Nenhum contrato vencido
                      </div>
                    ) : (
                      <div className="space-y-3">{bucketVencidos.map(renderContinuityCard)}</div>
                    )}
                  </div>

                  {/* Column 2: Até 30 dias */}
                  <div className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-amber-800">Até 30 dias</span>
                      <span className="text-xs font-semibold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700 tabular-nums">
                        {bucketAte30.length}
                      </span>
                    </div>
                    {bucketAte30.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded bg-white/60">
                        Nenhum contrato nesta faixa
                      </div>
                    ) : (
                      <div className="space-y-3">{bucketAte30.map(renderContinuityCard)}</div>
                    )}
                  </div>

                  {/* Column 3: 31 a 90 dias */}
                  <div className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-slate-800">31 a 90 dias</span>
                      <span className="text-xs font-semibold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700 tabular-nums">
                        {bucket31a90.length}
                      </span>
                    </div>
                    {bucket31a90.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded bg-white/60">
                        Nenhum contrato nesta faixa
                      </div>
                    ) : (
                      <div className="space-y-3">{bucket31a90.map(renderContinuityCard)}</div>
                    )}
                  </div>

                  {/* Column 4: Acima de 90 dias */}
                  <div className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-emerald-800">Acima de 90 dias</span>
                      <span className="text-xs font-semibold bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700 tabular-nums">
                        {bucketAcima90.length}
                      </span>
                    </div>
                    {bucketAcima90.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded bg-white/60">
                        Nenhum contrato nesta faixa
                      </div>
                    ) : (
                      <div className="space-y-3">{bucketAcima90.map(renderContinuityCard)}</div>
                    )}
                  </div>
                </div>
              )}

              {continuityFilteredClosureMatches.length > 0 && (
                <div className="bg-slate-100/70 border border-slate-200 rounded-lg p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Processos de encerramento / contratos encerrados correspondentes (
                      {continuityFilteredClosureMatches.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {continuityFilteredClosureMatches.map(renderContinuityCard)}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {continuityActiveBucketsList.length === 0 ? (
                <div className="col-span-full bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
                  Nenhum contrato em processo de encerramento ou encerrado para os filtros aplicados.
                </div>
              ) : (
                continuityActiveBucketsList.map(renderContinuityCard)
              )}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: DOCUMENTOS CONTROLADOS */}
      {subTab === 'documentos' && (
        <div className="space-y-4">
          {/* 1. Cabeçalho da área */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Controle de Documentos Controlados —{' '}
                {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-slate-500">
                Documentos com validade expirada permanecem classificados como vencidos até a regularização efetiva.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Exibindo <strong className="text-slate-800">{filteredDocs.length}</strong> de{' '}
                {docMetrics.total}
              </span>
              {hasDocFilters && (
                <button
                  type="button"
                  onClick={clearDocFilters}
                  className="inline-flex items-center gap-1 font-medium text-[#1B56B5] hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Cards de indicadores quantitativos */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <ControlKpiCard
              title="Total de documentos"
              count={docMetrics.total}
              subtitle={
                docMetrics.outrosNaoReg > 0
                  ? `Inclui ${docMetrics.outrosNaoReg} baixado(s)/em atualização`
                  : 'Total cadastrado no controle'
              }
              tone="neutral"
              active={docStatusFilter === 'Todas'}
              onClick={() => setDocStatusFilter('Todas')}
            />
            <ControlKpiCard
              title="Vigentes"
              count={docMetrics.vigentes}
              subtitle="Dentro do período de validade"
              tone="green"
              active={docStatusFilter === 'CardVigentes' || docStatusFilter === 'Ativo'}
              onClick={() => toggleDocCard('CardVigentes')}
            />
            <ControlKpiCard
              title="Próximos do vencimento"
              count={docMetrics.proximos}
              subtitle={`Alerta até ${DOC_ALERT_WINDOW_DAYS} dias do vencimento`}
              tone="amber"
              active={
                docStatusFilter === 'CardProximos' || docStatusFilter === 'Próximo do vencimento'
              }
              onClick={() => toggleDocCard('CardProximos')}
            />
            <ControlKpiCard
              title="Vencidos"
              count={docMetrics.vencidos}
              subtitle="Expirados sem regularização vigente"
              tone="red"
              active={docStatusFilter === 'CardVencidos' || docStatusFilter === 'Vencido'}
              onClick={() => toggleDocCard('CardVencidos')}
            />
          </div>

          {/* 3. Barra de pesquisa e filtros existentes */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por documento, número, contrato ou parte..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Todos">Todos os tipos</option>
              {docTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={docStatusFilter}
              onChange={(e) => setDocStatusFilter(e.target.value as DocFilterType)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Todas">Todas as situações</option>
              <option value="CardVigentes">Vigentes (no prazo)</option>
              <option value="CardProximos">Próximos do vencimento (alerta)</option>
              <option value="CardVencidos">Vencidos (expirados sem regularização)</option>
              <option value="Ativo">Ativo (status)</option>
              <option value="Próximo do vencimento">Próximo do vencimento (status)</option>
              <option value="Vencido">Vencido (status)</option>
              <option value="Pendente de atualização">Pendente de atualização</option>
              <option value="Baixado">Baixado</option>
              <option value="Cancelado">Cancelado</option>
            </select>
          </div>

          {/* 4. Tabela com os registros correspondentes */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Documento</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Contrato</th>
                    <th className="py-3 px-4">
                      {partyTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}
                    </th>
                    <th className="py-3 px-4">Número</th>
                    <th className="py-3 px-4">Emissão</th>
                    <th className="py-3 px-4">Validade</th>
                    <th className="py-3 px-4">Vencimento</th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4">Situação</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredDocs.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 px-4 text-center text-sm text-slate-500">
                        Nenhum documento encontrado para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredDocs.map((doc) => {
                      const ct = contracts.find((c) => c.id === doc.contratoId);
                      if (!ct) return null;
                      const partyName =
                        ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome;
                      return (
                        <tr key={doc.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-medium text-slate-900">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="text-left hover:text-[#1B56B5]"
                            >
                              {doc.documento}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">{doc.tipo}</td>
                          <td className="py-3 px-4 font-mono text-xs text-[#1B56B5] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openContract(ct.id)}
                              className="hover:underline"
                            >
                              {getContractDisplayCode(ct)}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{partyName}</td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700">{doc.numero}</td>
                          <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {formatDateBR(doc.emissao)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {doc.validadeMeses} meses
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {formatDateBR(doc.vencimento)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{doc.responsavel}</td>
                          <td className="py-3 px-4">
                            <StatusBadge status={doc.situacao} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="px-2.5 py-1 text-xs font-medium text-[#1B56B5] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                            >
                              Abrir
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: OBRIGAÇÕES (STRICTLY JURÍDICO ONLY) */}
      {subTab === 'obrigacoes' && (
        <div className="space-y-4">
          {/* 1. Cabeçalho da área */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Controle de Obrigações do Jurídico —{' '}
                {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-slate-500">
                Indicadores e listagem consideram exclusivamente obrigações atribuídas ao departamento Jurídico.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Exibindo <strong className="text-slate-800">{filteredObligations.length}</strong> de{' '}
                {obrMetrics.total}
              </span>
              {hasObrFilters && (
                <button
                  type="button"
                  onClick={clearObrFilters}
                  className="inline-flex items-center gap-1 font-medium text-[#1B56B5] hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Cards de indicadores quantitativos (5 cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <ControlKpiCard
              title="Total de obrigações"
              count={obrMetrics.total}
              subtitle="Exclusivo do Jurídico"
              tone="neutral"
              active={obrStatusFilter === 'Todas'}
              onClick={() => setObrStatusFilter('Todas')}
            />
            <ControlKpiCard
              title="Pendentes"
              count={obrMetrics.pendentes}
              subtitle="Não iniciadas e no prazo"
              tone="amber"
              active={obrStatusFilter === 'Pendente'}
              onClick={() => toggleObrCard('Pendente')}
            />
            <ControlKpiCard
              title="Em andamento"
              count={obrMetrics.andamento}
              subtitle="Tratamento já iniciado"
              tone="blue"
              active={obrStatusFilter === 'Em andamento'}
              onClick={() => toggleObrCard('Em andamento')}
            />
            <ControlKpiCard
              title="Atrasadas"
              count={obrMetrics.atrasadas}
              subtitle="Prazo vencido sem conclusão"
              tone="red"
              active={obrStatusFilter === 'Atrasada'}
              onClick={() => toggleObrCard('Atrasada')}
            />
            <ControlKpiCard
              title="Concluídas"
              count={obrMetrics.concluidas}
              subtitle="Obrigações finalizadas"
              tone="green"
              active={obrStatusFilter === 'Concluída'}
              onClick={() => toggleObrCard('Concluída')}
            />
          </div>

          {/* 3. Barra de pesquisa e filtros existentes */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar obrigação do Jurídico, contrato ou parte..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <select
              value={obrRespFilter}
              onChange={(e) => setObrRespFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Todos">Todos os responsáveis</option>
              {jurResps.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={obrStatusFilter}
              onChange={(e) => setObrStatusFilter(e.target.value as ObrFilterType)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="Todas">Todas as situações</option>
              <option value="PendentesTodas">Todas em aberto (Pendente / Em andamento / Atrasada)</option>
              <option value="Pendente">Pendente</option>
              <option value="Em andamento">Em andamento</option>
              <option value="Atrasada">Atrasada</option>
              <option value="Concluída">Concluída</option>
            </select>
          </div>

          {/* 4. Tabela com os registros correspondentes */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              Exibindo exclusivamente obrigações de responsabilidade do departamento{' '}
              <strong className="text-slate-900">Jurídico</strong>. Atividades operacionais de outros departamentos são mantidas separadamente dentro de cada contrato.
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Obrigação</th>
                    <th className="py-3 px-4">Contrato</th>
                    <th className="py-3 px-4">
                      {partyTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}
                    </th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4">Prazo</th>
                    <th className="py-3 px-4">Situação</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredObligations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 px-4 text-center text-sm text-slate-500">
                        Nenhuma obrigação do Jurídico encontrada para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredObligations.map((obr) => {
                      const ct = contracts.find((c) => c.id === obr.contratoId);
                      if (!ct) return null;
                      const partyName =
                        ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome;
                      const effectiveStatus = getEffectiveObligationStatus(obr);
                      return (
                        <tr key={obr.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{obr.descricao}</div>
                            {obr.exigeDocumento && (
                              <div className="text-[11px] text-[#1B56B5] mt-0.5">
                                Gera Documento Controlado ({obr.tipoDocumentoExigido})
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#1B56B5] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openContract(ct.id)}
                              className="hover:underline"
                            >
                              {getContractDisplayCode(ct)}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{partyName}</td>
                          <td className="py-3 px-4 text-xs text-slate-700">{obr.responsavel}</td>
                          <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {formatDateBR(obr.prazo)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={effectiveStatus} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {effectiveStatus !== 'Concluída' ? (
                              <button
                                type="button"
                                onClick={() => setSelectedObligation(obr)}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-[#1B56B5] rounded hover:bg-[#164796]"
                              >
                                Concluir
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openContract(ct.id)}
                                className="text-xs font-medium text-slate-600 hover:underline"
                              >
                                Ver contrato
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ContinuityAnalysisModal
        open={Boolean(continuityContractId)}
        onClose={() => setContinuityContractId(null)}
        contractId={continuityContractId}
        onChooseNewContract={(originId) => setNewContractOriginId(originId)}
        onChooseOpenClosure={(cid) => setClosureContractId(cid)}
      />

      <ClosureChecklistModal
        open={Boolean(closureContractId)}
        onClose={() => setClosureContractId(null)}
        contractId={closureContractId}
      />

      <ContractFormModal
        open={Boolean(newContractOriginId)}
        onClose={() => setNewContractOriginId(null)}
        defaultPartyType={partyTab}
        presetContinuityOriginId={newContractOriginId}
      />

      <ChecklistConfigModal
        open={checklistConfigOpen}
        onClose={() => setChecklistConfigOpen(false)}
      />

      <ControlledDocModal
        open={Boolean(selectedDoc)}
        onClose={() => setSelectedDoc(null)}
        doc={selectedDoc}
      />

      <ObligationCompleteModal
        open={Boolean(selectedObligation)}
        onClose={() => setSelectedObligation(null)}
        obligation={selectedObligation}
      />

      {/* Adjustment Modal */}
      <Modal
        open={Boolean(editingAdj)}
        onClose={() => setEditingAdj(null)}
        title="Analisar Reajuste Contratual"
        subtitle={
          editingAdj
            ? `Índice ${editingAdj.indice} · Data-base ${formatDateBR(editingAdj.dataBase)}`
            : ''
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingAdj(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (!editingAdj) return;
                const perc = parseFloat(adjPerc) || 0;
                updateAdjustment(editingAdj.id, {
                  situacao: adjStatus,
                  percentualAplicado: perc,
                  valorNovo:
                    adjStatus === 'Concluído'
                      ? editingAdj.valorAnterior * (1 + perc / 100)
                      : undefined,
                });
                setEditingAdj(null);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B56B5] rounded-md"
            >
              Salvar situação
            </button>
          </>
        }
      >
        {editingAdj && (
          <div className="space-y-3.5">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
              Valor base:{' '}
              <strong className="font-mono">{formatCurrency(editingAdj.valorAnterior)}</strong>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Percentual (%)</span>
                <input
                  type="number"
                  step="0.01"
                  value={adjPerc}
                  onChange={(e) => setAdjPerc(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Situação</span>
                <select
                  value={adjStatus}
                  onChange={(e) => setAdjStatus(e.target.value as AdjustmentStatus)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="Pendente de análise">Pendente de análise</option>
                  <option value="Em formalização">Em formalização</option>
                  <option value="Concluído">Concluído (atualizar valor)</option>
                </select>
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
