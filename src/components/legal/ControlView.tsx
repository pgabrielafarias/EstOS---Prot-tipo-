import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  FileCheck2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Truck,
  Users,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AddendumStatus,
  AdjustmentStatus,
  Contract,
  ContractAddendum,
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
import { Botao } from '../ui/Botao';
import { CampoNumerico } from '../ui/CampoNumerico';
import { CartaoDeNumero } from '../ui/CartaoDeNumero';
import { Selo, TomDoSelo } from '../ui/Selo';
import { Aba, Cabecalho, SubAba } from '../layout/Cabecalho';
import { ChecklistConfigModal } from './ChecklistConfigModal';
import { ClosureChecklistModal } from './ClosureChecklistModal';
import { ContinuityAnalysisModal } from './ContinuityAnalysisModal';
import {
  aditivoDaContinuidadeEmAndamento,
  aditivoFinalizado,
  aditivoSemResponsavel,
  antesDaFormalizacao,
  emEncerramento,
  estaEmPendentes,
  encaminhamentoDoAditivo,
  ETAPAS_DO_ADITIVO,
  FilaDaContinuidade,
  filaDaContinuidade,
  planejamentoAtivo,
} from '../../utils/situacoesDoContrato';
import { obrigacoesQueImpedem, situacaoDoPlanejamento } from '../../utils/planejamentoDeEncerramento';
import { AditivosPorContrato, PrazoDoContrato } from './AditivosPorContrato';
import { SituacaoDoAditivo } from './SituacaoDoAditivo';
import {
  getDocIndicatorCategory,
  grupoDaObrigacao,
  JANELA_DE_ALERTA_DIAS,
  manifestacaoEmAberto,
  obrigacaoVencida,
  situacaoDoDocumento,
} from '../../utils/prazosDeControle';
import { ReajusteModal } from './ReajusteModal';
import { FormalizacaoDoReajusteModal } from './FormalizacaoDoReajusteModal';
import { valoresDoReajuste } from '../../utils/apostilamento';
import { aditivoSemEncaminhamento } from '../../utils/encaminhamentoAosDepartamentos';
import {
  aguardaFormalizacao,
  apostilamentoDoReajuste,
  formalizacaoPendente,
  motivoParaNaoIniciar,
  nomeDaVersao,
  podeGerarNovaVersao,
  reajusteEncerrado,
  reajusteNaoIniciado,
  SITUACOES_DO_REAJUSTE,
  situacaoDoReajuste,
} from '../../utils/reajustes';
import { ControlledDocModal } from './ControlledDocModal';
import { ObligationCompleteModal } from './ObligationCompleteModal';
import { ExecucaoDaAtividade, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { chave } from '../../utils/minhasAtividades';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { SituacaoDaObrigacao } from './SituacaoDaObrigacao';
import { SituacaoDoDocumento } from './SituacaoDoDocumento';

// D-102: AIniciar = próximos do vencimento e vencidos (alertas de início de negociação)
type AdjFilterType = 'Todas' | 'AIniciar' | AdjustmentStatus;
type DocFilterType =
  | 'Todas'
  | 'CardVigentes'
  | 'CardProximos'
  | 'CardVencidos'
  | ControlledDocStatus;
type ObrFilterType = 'Todas' | 'PendentesTodas' | ObligationStatus;
type ContinuityStageFilter = 'Todos' | 'pendente' | 'andamento' | 'concluido';
// D-112: indicadores da aba Aditivos; contam termos aditivos, não contratos. D-114: encaminhamento e responsabilidade
// são lidos separadamente em cada termo; o não encaminhado que já foi assumido entra em "Não encaminhados" e em
// "Com responsável".
type GrupoDoAditivo = 'encaminhar' | 'assumir' | 'responsavel' | 'finalizado';
const NO_INDICADOR: Record<GrupoDoAditivo, (a: ContractAddendum) => boolean> = {
  encaminhar: (a) => !aditivoFinalizado(a) && encaminhamentoDoAditivo(a) !== 'Encaminhado',
  assumir: (a) => aditivoSemResponsavel(a) && encaminhamentoDoAditivo(a) === 'Encaminhado',
  responsavel: (a) => !aditivoFinalizado(a) && Boolean(a.assumidoPor),
  finalizado: aditivoFinalizado,
};
const SITUACOES_DO_ADITIVO: AddendumStatus[] = [
  ...ETAPAS_DO_ADITIVO.slice(0, 2),
  'Informações pendentes',
  'Congelado',
  ...ETAPAS_DO_ADITIVO.slice(2),
  'Cancelado',
];
type ContinuityStage = 'pendente' | 'andamento' | 'concluido';
type CardTone = 'neutral' | 'amber' | 'blue' | 'green' | 'red';

// Janela e classificação dos documentos ficam em utils/prazosDeControle, compartilhadas com a
// Gestão de Contratos e o detalhe do contrato.
const DOC_ALERT_WINDOW_DAYS = JANELA_DE_ALERTA_DIAS;

function getContinuityProcessStage(c: Contract, allContracts: Contract[]): ContinuityStage {
  if (c.situacao === 'Encerrado' || Boolean(c.processoEncerramento?.concluidoEm)) {
    return 'concluido';
  }
  if (emEncerramento(c) || Boolean(c.processoEncerramento)) {
    return 'andamento';
  }
  if (c.decisaoContinuidade === 'Termo aditivo') {
    return aditivoDaContinuidadeEmAndamento(c.aditivos) ? 'andamento' : 'concluido';
  }
  if (c.decisaoContinuidade === 'Novo contrato') {
    const successor = allContracts.find((x) => x.contratoOrigemContinuacaoId === c.id);
    if (
      successor &&
      (estaEmPendentes(successor) || successor.situacao === 'Pendente de assinatura')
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

const TOM_DO_CARTAO: Record<CardTone, TomDoSelo> = {
  neutral: 'neutro',
  amber: 'atencao',
  blue: 'marca',
  green: 'bom',
  red: 'urgente',
};

interface ControlKpiCardProps {
  title: string;
  count: number;
  subtitle: string;
  tone: CardTone;
  active: boolean;
  onClick: () => void;
}

// Indicador-filtro do Controle: o Cartão de número do Design estOS, ligado e desligado ao clicar.
const ControlKpiCard: React.FC<ControlKpiCardProps> = ({ title, count, subtitle, tone, active, onClick }) => (
  <CartaoDeNumero
    rotulo={title}
    valor={count}
    detalhe={<span className="block truncate">{subtitle}</span>}
    tom={TOM_DO_CARTAO[tone]}
    corDoValor={tone === 'neutral' ? 'padrao' : TOM_DO_CARTAO[tone]}
    ativo={active}
    marcaDeAtivo="Ativo"
    onClick={onClick}
  />
);

export const ControlView: React.FC = () => {
  const {
    contracts,
    adjustments,
    controlledDocs,
    obligations,
    nav,
    navigateTo,
    openContract,
    abrirPlanejamento,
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
  const [aditivoGrupo, setAditivoGrupo] = useState<GrupoDoAditivo | null>(null);
  const [aditivoSituacao, setAditivoSituacao] = useState<'Todas' | AddendumStatus>('Todas');
  const [registrandoAditivoEm, setRegistrandoAditivoEm] = useState<string | null>(null);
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
  // D-102: "Iniciar reajuste" direto na listagem do Controle (mesmo registro, mesma regra da aba Reajustes)
  // D-104: o mesmo modal inicia o reajuste ou gera a nova versão da proposta recusada
  const [reajusteAIniciar, setReajusteAIniciar] = useState<{
    reajuste: ContractAdjustment;
    contrato: Contract;
    modo?: 'iniciar' | 'nova-versao';
  } | null>(null);
  // D-130: reajuste aprovado com a escolha da formalização aberta
  const [reajusteAFormalizar, setReajusteAFormalizar] = useState<{ reajuste: ContractAdjustment; contrato: Contract } | null>(null);
  const [closureContractId, setClosureContractId] = useState<string | null>(null);
  const [checklistConfigOpen, setChecklistConfigOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<ControlledDocument | null>(null);
  const [selectedObligation, setSelectedObligation] = useState<ContractObligation | null>(null);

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
          !antesDaFormalizacao(c) &&
          (emEncerramento(c) ||
            c.situacao === 'Encerrado' ||
            c.decisaoContinuidade === 'Termo aditivo' ||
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
  // D-102: indicadores pelos registros individuais de reajuste, pela situação real de cada um
  const adjMetrics = useMemo(() => {
    const contar = (s: AdjustmentStatus) => partyAdjustments.filter((a) => situacaoDoReajuste(a) === s).length;
    return {
      total: partyAdjustments.length,
      programados: contar('Programado'),
      proximos: contar('Próximo do vencimento'),
      vencidos: contar('Vencido'),
      emNegociacao: contar('Reajuste em negociação'),
      aprovados: contar('Aprovado'),
      recusados: contar('Recusado'),
    };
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
      // Mesma regra das linhas da tabela: `grupoDaObrigacao`
      const st = grupoDaObrigacao(o);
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
  // D-130: conta também o aprovado que aguarda a escolha da formalização ou a conclusão do apostilamento
  const adjCount = partyAdjustments.filter((a) => {
    const contrato = contracts.find((c) => c.id === a.contratoId);
    return !reajusteEncerrado(a) || Boolean(contrato && formalizacaoPendente(a, contrato));
  }).length;
  const contCount = partyContracts.filter(
    (c) =>
      c.situacao !== 'Encerrado' &&
      !antesDaFormalizacao(c) &&
      (emEncerramento(c) ||
        (hasValidDate(c.dataTermino) && daysUntil(c.dataTermino) <= 90) ||
        c.decisaoContinuidade === 'Em análise')
  ).length;
  const docsCount = partyDocs.length;
  const obrJuridicoCount = partyJuridicoObligations.length;

  const clientControlCount = contracts.filter(
    (c) =>
      c.tipoParte === 'Cliente' &&
      c.situacao !== 'Encerrado' &&
      !antesDaFormalizacao(c)
  ).length;
  const supplierControlCount = contracts.filter(
    (c) =>
      c.tipoParte === 'Fornecedor' &&
      c.situacao !== 'Encerrado' &&
      !antesDaFormalizacao(c)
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
      const situacao = situacaoDoReajuste(a);
      const matchesStatus =
        adjStatusFilter === 'Todas'
          ? true
          : adjStatusFilter === 'AIniciar'
          ? situacao === 'Próximo do vencimento' || situacao === 'Vencido'
          : situacao === adjStatusFilter;
      const matchesIndex = adjIndexFilter === 'Todos' || a.indice === adjIndexFilter;
      const matchesSearch =
        !q ||
        (ct?.numero.toLowerCase().includes(q) ?? false) ||
        (ct?.titulo.toLowerCase().includes(q) ?? false) ||
        partyName.toLowerCase().includes(q);
      return matchesStatus && matchesIndex && matchesSearch;
    }).sort((a, b) => (a.proximoReajuste || '9999').localeCompare(b.proximoReajuste || '9999'));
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
          : situacaoDoDocumento(d) === docStatusFilter;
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
      const effectiveStatus = grupoDaObrigacao(o);
      const matchesStatus =
        obrStatusFilter === 'Todas'
          ? true
          : obrStatusFilter === 'PendentesTodas'
          ? effectiveStatus !== 'Concluída'
          : effectiveStatus === obrStatusFilter;
      const matchesResp = obrRespFilter === 'Todos' || rotuloDoResponsavel(o.responsavel) === obrRespFilter;
      const matchesSearch =
        !q ||
        o.descricao.toLowerCase().includes(q) ||
        (ct?.numero.toLowerCase().includes(q) ?? false) ||
        (ct?.titulo.toLowerCase().includes(q) ?? false) ||
        partyName.toLowerCase().includes(q);
      return matchesStatus && matchesResp && matchesSearch;
    });
  }, [partyJuridicoObligations, contracts, search, obrStatusFilter, obrRespFilter]);

  // D-111: contratos de cada fila da Continuidade, com os filtros aplicados. "Por vencimento": sem decisão de aditivo
  // nem de encerramento. D-112: os com decisão por termo aditivo são acompanhados na aba Aditivos do Controle.
  const contratosDaAba = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtrar = (aba: FilaDaContinuidade) =>
      partyContinuityRecords.filter((c) => {
        if (filaDaContinuidade(c) !== aba || (aba === 'vencimento' && !hasValidDate(c.dataTermino))) return false;
        if (contStageFilter !== 'Todos' && getContinuityProcessStage(c, contracts) !== contStageFilter) return false;
        const days = hasValidDate(c.dataTermino) ? daysUntil(c.dataTermino) : 0;
        const manifestacao = manifestacaoEmAberto(c);
        const isDelayed = days < 0 || Boolean(manifestacao && daysUntil(manifestacao) < 0);
        if (aba === 'vencimento' && contOnlyDelayed && !isDelayed) return false;
        const partyName = c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome;
        return (
          !q ||
          c.numero.toLowerCase().includes(q) ||
          (c.numeroSolicitacao || '').toLowerCase().includes(q) ||
          c.titulo.toLowerCase().includes(q) ||
          partyName.toLowerCase().includes(q)
        );
      });
    return {
      vencimento: filtrar('vencimento'),
      aditivos: filtrar('aditivos'),
      encerramentos: filtrar('encerramentos'),
    };
  }, [partyContinuityRecords, contracts, contStageFilter, contOnlyDelayed, search]);
  const continuityActiveBucketsList = contratosDaAba[contViewMode];
  const abasDaContinuidade: Array<{ id: 'vencimento' | 'encerramentos'; rotulo: string }> = [
    { id: 'vencimento', rotulo: 'Por vencimento' },
    {
      id: 'encerramentos',
      rotulo: `Encerramentos (${partyContracts.filter((c) => filaDaContinuidade(c) === 'encerramentos').length})`,
    },
  ];
  // Com um indicador ativo, aponta os contratos correspondentes que estão nas outras abas (sem repeti-los aqui)
  const irParaAditivos = () => navigateTo('juridico-controle', { controlPartyTab: partyTab, controlSubTab: 'aditivos' });
  const outrasAbasComResultado = [
    ...abasDaContinuidade.map((a) => ({
      id: a.id as FilaDaContinuidade,
      rotulo: a.rotulo.replace(/ \(.*/, ''),
      abrir: () => setContViewMode(a.id),
    })),
    { id: 'aditivos' as FilaDaContinuidade, rotulo: 'Aditivos', abrir: irParaAditivos },
  ].filter((a) => contStageFilter !== 'Todos' && a.id !== contViewMode && contratosDaAba[a.id].length > 0);

  // D-112: aba Aditivos. Todos os termos aditivos da parte, em qualquer situação, agrupados pelo contrato original
  const partyAddenda = useMemo(() => partyContracts.flatMap((c) => c.aditivos), [partyContracts]);
  const contarAditivos = (g: GrupoDoAditivo) => partyAddenda.filter(NO_INDICADOR[g]).length;
  const gruposDeAditivos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partyContracts
      .filter((c) => c.aditivos.length > 0)
      .map((c) => {
        const partyName = c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome;
        const doContrato = `${c.numero} ${c.numeroSolicitacao || ''} ${c.titulo} ${partyName}`.toLowerCase().includes(q);
        // Gravados do mais recente ao mais antigo; aqui em ordem de criação (1º, 2º, 3º)
        const aditivos = [...c.aditivos].reverse().filter((a) => {
          if (aditivoGrupo && !NO_INDICADOR[aditivoGrupo](a)) return false;
          // Sem responsável, "Termo aditivo pendente" ainda não é exibido como situação (só o selo de responsabilidade)
          if (
            aditivoSituacao !== 'Todas' &&
            (a.situacaoFormalizacao !== aditivoSituacao ||
              (aditivoSituacao === 'Termo aditivo pendente' && aditivoSemResponsavel(a)))
          )
            return false;
          return (
            !q ||
            doContrato ||
            `${a.identificacao} ${a.finalidade} ${a.objeto} ${a.assumidoPor || ''}`.toLowerCase().includes(q)
          );
        });
        return { contrato: c, aditivos };
      })
      .filter((g) => g.aditivos.length > 0);
  }, [partyContracts, search, aditivoGrupo, aditivoSituacao]);
  const aditivosExibidos = gruposDeAditivos.reduce((soma, g) => soma + g.aditivos.length, 0);
  const hasAditivoFilters = search.trim() !== '' || aditivoGrupo !== null || aditivoSituacao !== 'Todas';
  const clearAditivoFilters = () => {
    setSearch('');
    setAditivoGrupo(null);
    setAditivoSituacao('Todas');
  };
  const toggleAditivoCard = (g: GrupoDoAditivo) => setAditivoGrupo((prev) => (prev === g ? null : g));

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
    new Set(obligations.filter((o) => o.departamento === 'Jurídico').map((o) => rotuloDoResponsavel(o.responsavel)))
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
    const partyName = c.tipoParte === 'Cliente' ? c.contratanteNome : c.contratadaNome;
    // D-132: planejamento e checklist são etapas separadas do encerramento, cada uma com o próprio botão
    const planejamento = planejamentoAtivo(c);
    const situacaoDoEncerramento = planejamento && situacaoDoPlanejamento(c);
    const impedem = planejamento && !planejamento.checklistIniciadoEm ? obrigacoesQueImpedem(planejamento).length : 0;

    return (
      <div
        key={c.id}
        className="bg-card border border-border rounded-3xl shadow-cartao p-4 space-y-3 hover:border-input transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => openContract(c.id)}
            className="font-mono text-xs font-semibold text-primary hover:underline"
          >
            {getContractDisplayCode(c)}
          </button>
          <PrazoDoContrato contrato={c} />
        </div>

        <div>
          <button
            type="button"
            onClick={() => openContract(c.id)}
            className="text-sm font-semibold text-foreground hover:text-primary text-left leading-snug"
          >
            {c.titulo}
          </button>
          <div className="text-xs text-muted-foreground mt-1">{partyName}</div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground/70">Vencimento</div>
            <div className="font-medium text-foreground tabular-nums">
              {formatDateBR(c.dataTermino)}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground/70">Valor</div>
            <div className="font-mono font-medium text-foreground tabular-nums">
              {formatCurrency(c.valorTotal)}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground/70">Responsável</div>
            <div className="text-foreground">{c.responsavelJuridico}</div>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={c.decisaoContinuidade} />
            {situacaoDoEncerramento && <Selo tom={situacaoDoEncerramento.tom}>{situacaoDoEncerramento.rotulo}</Selo>}
            {c.modalidadeRenovacao === 'Automática' && (
              <span className="text-xs text-muted-foreground">· Renovação automática</span>
            )}
          </div>
          {c.decisaoContinuidadeNota && (
            <p className="text-xs text-muted-foreground leading-snug">{c.decisaoContinuidadeNota}</p>
          )}
          {impedem > 0 && (
            <p className="text-xs font-medium text-atencao-forte">
              {impedem} {impedem === 1 ? 'obrigação obrigatória impede' : 'obrigações obrigatórias impedem'} o checklist
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-border/60">
          {c.processoEncerramento ? (
            <button
              type="button"
              onClick={() => setClosureContractId(c.id)}
              className="flex-1 px-3 py-1.5 text-xs font-medium text-atencao-forte bg-atencao-suave border border-atencao/45 rounded-lg hover:bg-atencao/15"
            >
              {c.situacao === 'Encerrado' ? 'Ver checklist concluído' : 'Abrir checklist'}
            </button>
          ) : planejamento ? (
            <button
              type="button"
              onClick={() => abrirPlanejamento(c.id)}
              className="flex-1 px-3 py-1.5 text-xs font-medium text-atencao-forte bg-atencao-suave border border-atencao/45 rounded-lg hover:bg-atencao/15"
            >
              Abrir planejamento
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setContinuityContractId(c.id)}
              className="flex-1 px-3 py-1.5 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
            >
              Iniciar análise
            </button>
          )}
          {c.processoEncerramento && planejamento && (
            <button
              type="button"
              onClick={() => abrirPlanejamento(c.id)}
              className="px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
            >
              Planejamento
            </button>
          )}
          <button
            type="button"
            onClick={() => openContract(c.id)}
            className="px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
          >
            Contrato
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        titulo="Controle"
        descricao="Acompanhamento de Controles Contratuais"
        acoes={
          subTab === 'continuidade' && (
            <Botao variante="contorno" onClick={() => setChecklistConfigOpen(true)}>
              <Settings2 />
              <span>Configurar Checklist de Encerramento</span>
            </Botao>
          )
        }
        abas={
          <>
            <Aba
              ativa={partyTab === 'Cliente'}
              onClick={() =>
                navigateTo('juridico-controle', { controlPartyTab: 'Cliente', controlSubTab: subTab })
              }
              icone={Users}
              contador={clientControlCount}
            >
              Clientes
            </Aba>
            <Aba
              ativa={partyTab === 'Fornecedor'}
              onClick={() =>
                navigateTo('juridico-controle', { controlPartyTab: 'Fornecedor', controlSubTab: subTab })
              }
              icone={Truck}
              contador={supplierControlCount}
            >
              Fornecedores
            </Aba>
          </>
        }
        subAbas={
          <>
            {(
              [
                ['reajustes', 'Reajustes', adjCount],
                ['continuidade', 'Continuidade', contCount],
                ['aditivos', 'Aditivos', partyAddenda.filter((a) => !aditivoFinalizado(a)).length],
                ['documentos', 'Documentos Controlados', docsCount],
                ['obrigacoes', 'Obrigações', obrJuridicoCount],
              ] as const
            ).map(([id, label, contador]) => (
              <SubAba
                key={id}
                ativa={subTab === id}
                onClick={() =>
                  navigateTo('juridico-controle', { controlPartyTab: partyTab, controlSubTab: id })
                }
                contador={contador}
              >
                {label}
              </SubAba>
            ))}
          </>
        }
      />

      {/* SUB-TAB 1: REAJUSTES */}
      {subTab === 'reajustes' && (
        <div className="space-y-4">
          {/* 1. Cabeçalho da área */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Controle de Reajustes — {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Clique em um indicador abaixo para filtrar a listagem; clique novamente para remover o filtro.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Exibindo <strong className="text-foreground">{filteredAdjustments.length}</strong> de{' '}
                {adjMetrics.total}
              </span>
              {hasAdjFilters && (
                <button
                  type="button"
                  onClick={clearAdjFilters}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Cards de indicadores quantitativos */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <ControlKpiCard
              title="Total de reajustes previstos"
              count={adjMetrics.total}
              subtitle="Registros individuais de reajuste"
              tone="neutral"
              active={adjStatusFilter === 'Todas'}
              onClick={() => setAdjStatusFilter('Todas')}
            />
            <ControlKpiCard
              title="Programados"
              count={adjMetrics.programados}
              subtitle="Fora da janela de 30 dias"
              tone="blue"
              active={adjStatusFilter === 'Programado'}
              onClick={() => toggleAdjCard('Programado')}
            />
            <ControlKpiCard
              title="Próximos do vencimento"
              count={adjMetrics.proximos}
              subtitle="Em até 30 dias, sem início"
              tone="amber"
              active={adjStatusFilter === 'Próximo do vencimento'}
              onClick={() => toggleAdjCard('Próximo do vencimento')}
            />
            <ControlKpiCard
              title="Vencidos"
              count={adjMetrics.vencidos}
              subtitle="Data ultrapassada, sem início"
              tone="red"
              active={adjStatusFilter === 'Vencido'}
              onClick={() => toggleAdjCard('Vencido')}
            />
            <ControlKpiCard
              title="Em negociação"
              count={adjMetrics.emNegociacao}
              subtitle="Reajuste iniciado, sem decisão"
              tone="blue"
              active={adjStatusFilter === 'Reajuste em negociação'}
              onClick={() => toggleAdjCard('Reajuste em negociação')}
            />
            <ControlKpiCard
              title="Aprovados"
              count={adjMetrics.aprovados}
              subtitle="Aceite formal do cliente"
              tone="green"
              active={adjStatusFilter === 'Aprovado'}
              onClick={() => toggleAdjCard('Aprovado')}
            />
            <ControlKpiCard
              title="Recusados"
              count={adjMetrics.recusados}
              subtitle="Recusa formal do cliente"
              tone="red"
              active={adjStatusFilter === 'Recusado'}
              onClick={() => toggleAdjCard('Recusado')}
            />
          </div>

          {/* 3. Barra de pesquisa e filtros existentes */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por contrato, cliente/fornecedor ou objeto..."
                className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </div>
            <select
              value={adjStatusFilter}
              onChange={(e) => setAdjStatusFilter(e.target.value as AdjFilterType)}
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
            >
              <option value="Todas">Todas as situações</option>
              <option value="AIniciar">A iniciar (próximos e vencidos)</option>
              {SITUACOES_DO_REAJUSTE.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={adjIndexFilter}
              onChange={(e) => setAdjIndexFilter(e.target.value)}
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
            >
              <option value="Todos">Todos os índices</option>
              <option value="IPCA">IPCA</option>
              <option value="IGP-M">IGP-M</option>
              <option value="INPC">INPC</option>
            </select>
          </div>

          {/* 4. Tabela com os registros correspondentes */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="overflow-x-auto">
              <table className="tabela w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                    <th className="py-3 px-4">Contrato</th>
                    <th className="py-3 px-4">
                      {partyTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}
                    </th>
                    <th className="py-3 px-4 text-right">Valor atual</th>
                    <th className="py-3 px-4">Índice</th>
                    <th className="py-3 px-4">Data-base</th>
                    <th className="py-3 px-4">Data prevista</th>
                    <th className="py-3 px-4">Situação</th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {filteredAdjustments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 px-4 text-center text-sm text-muted-foreground">
                        Nenhum reajuste encontrado para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredAdjustments.map((adj) => {
                      const ct = contracts.find((c) => c.id === adj.contratoId);
                      if (!ct) return null;
                      const partyName =
                        ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome;
                      // D-101: etapa e encaminhamento do termo aditivo do reajuste (o avanço é no registro ou em Pendentes)
                      const aditivo = adj.aditivoId ? ct.aditivos.find((a) => a.id === adj.aditivoId) : undefined;
                      const situacao = situacaoDoReajuste(adj);
                      const motivo = motivoParaNaoIniciar(ct, adjustments);
                      // D-130: formalização do reajuste aprovado, com os valores do apostilamento quando já cadastrados
                      const apostilamento = apostilamentoDoReajuste(adj, ct);
                      const { valor, indice, percentual } = valoresDoReajuste(adj, ct);
                      return (
                        <tr key={adj.id} className="hover:bg-muted/40">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-primary whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openContract(ct.id)}
                              className="hover:underline"
                            >
                              {getContractDisplayCode(ct)}
                            </button>
                            {adj.identificacao && (
                              <div className="font-sans font-normal text-[11px] text-muted-foreground">{nomeDaVersao(adj)}</div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{partyName}</div>
                            {/* Objeto contratual, abaixo da parte (como antes) */}
                            <div className="text-xs text-muted-foreground truncate max-w-[190px]" title={ct.titulo}>
                              {ct.titulo}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                            {formatCurrency(valor)}
                          </td>
                          <td className="py-3 px-4 text-xs text-foreground">
                            {indice}
                            {percentual ? ` (+${percentual}%)` : ''}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums">
                            {formatDateBR(adj.dataBase)}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums">
                            {formatDateBR(adj.proximoReajuste)}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={situacao} />
                            {situacao === 'Reajuste em negociação' && adj.etapa && (
                              <div className="mt-1 text-[11px] text-muted-foreground">Etapa: {adj.etapa}</div>
                            )}
                            {aguardaFormalizacao(adj) && (
                              <div className="mt-1">
                                <StatusBadge status="Aguardando formalização" />
                              </div>
                            )}
                            {apostilamento && (
                              <div className="mt-1 space-y-1 text-[11px] text-muted-foreground">
                                <div>{apostilamento.identificacao}:</div>
                                <StatusBadge status={apostilamento.situacao} />
                              </div>
                            )}
                            {aditivo && (aditivo.situacaoFormalizacao !== 'Assinado' || aditivoSemEncaminhamento(aditivo)) && (
                              <div className="mt-1 space-y-1 text-[11px] text-muted-foreground">
                                <div>{aditivo.identificacao}:</div>
                                <SituacaoDoAditivo aditivo={aditivo} />
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-foreground">{adj.responsavel}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-1.5">
                              {/* D-102: o reajuste começa aqui ou na aba Reajustes; o processo segue na aba Reajustes */}
                              {reajusteNaoIniciado(adj) ? (
                                <button
                                  type="button"
                                  disabled={Boolean(motivo)}
                                  title={motivo || undefined}
                                  onClick={() => setReajusteAIniciar({ reajuste: adj, contrato: ct })}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                  <span>Iniciar reajuste</span>
                                </button>
                              ) : (
                                <>
                                {/* D-104: versão recusada → nova versão da proposta no mesmo reajuste (aqui ou na aba Reajustes) */}
                                {podeGerarNovaVersao(adj) && (
                                  <button
                                    type="button"
                                    disabled={Boolean(motivo)}
                                    title={motivo || undefined}
                                    onClick={() => setReajusteAIniciar({ reajuste: adj, contrato: ct, modo: 'nova-versao' })}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12 disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Gerar nova versão</span>
                                  </button>
                                )}
                                {aguardaFormalizacao(adj) && (
                                  <button
                                    type="button"
                                    onClick={() => setReajusteAFormalizar({ reajuste: adj, contrato: ct })}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12"
                                  >
                                    <FileCheck2 className="w-3.5 h-3.5" />
                                    <span>Escolher formalização</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openContract(ct.id, 'reajustes')}
                                  className="px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12"
                                >
                                  Abrir processo
                                </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => openContract(ct.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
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
              <h2 className="text-base font-semibold text-foreground">
                Controle de Continuidade — {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Acompanhe contratos em janela de decisão e processos formais de Termo aditivo ou Encerramento.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Exibindo{' '}
                <strong className="text-foreground">
                  {continuityActiveBucketsList.length}
                </strong>{' '}
                de {contMetrics.total}
              </span>
              {hasContFilters && (
                <button
                  type="button"
                  onClick={clearContFilters}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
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
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-1 bg-muted rounded-lg">
                {abasDaContinuidade.map(({ id, rotulo }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={contViewMode === id}
                    onClick={() => setContViewMode(id)}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                      contViewMode === id ? 'bg-card text-foreground shadow-cartao' : 'text-muted-foreground'
                    }`}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
              {contViewMode === 'vencimento' && (
                <label className="inline-flex items-center gap-1.5 text-xs text-foreground ml-2 cursor-pointer">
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
              <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar contrato ou parte..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-input rounded-xl"
              />
            </div>
          </div>

          {outrasAbasComResultado.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Com este indicador, também há contratos em{' '}
              {outrasAbasComResultado.map((a, i) => (
                <React.Fragment key={a.id}>
                  {i > 0 && ' e em '}
                  <button
                    type="button"
                    onClick={a.abrir}
                    className="font-medium text-primary hover:underline"
                  >
                    {a.rotulo} ({contratosDaAba[a.id].length})
                  </button>
                </React.Fragment>
              ))}
              .
            </p>
          )}

          {/* 4. Listagem / faixas de vencimento existentes */}
          {contViewMode === 'vencimento' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                {/* Column 1: Vencidos */}
                <div className="bg-muted/80 border border-border rounded-xl p-3 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-urgente-forte">Vencidos</span>
                    <span className="text-xs font-semibold bg-card px-2 py-0.5 rounded-md border border-border text-foreground tabular-nums">
                      {bucketVencidos.length}
                    </span>
                  </div>
                  {bucketVencidos.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-input rounded-md bg-card/60">
                      Nenhum contrato vencido
                    </div>
                  ) : (
                    <div className="space-y-3">{bucketVencidos.map(renderContinuityCard)}</div>
                  )}
                </div>

                {/* Column 2: Até 30 dias */}
                <div className="bg-muted/80 border border-border rounded-xl p-3 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-atencao-forte">Até 30 dias</span>
                    <span className="text-xs font-semibold bg-card px-2 py-0.5 rounded-md border border-border text-foreground tabular-nums">
                      {bucketAte30.length}
                    </span>
                  </div>
                  {bucketAte30.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-input rounded-md bg-card/60">
                      Nenhum contrato nesta faixa
                    </div>
                  ) : (
                    <div className="space-y-3">{bucketAte30.map(renderContinuityCard)}</div>
                  )}
                </div>

                {/* Column 3: 31 a 90 dias */}
                <div className="bg-muted/80 border border-border rounded-xl p-3 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-foreground">31 a 90 dias</span>
                    <span className="text-xs font-semibold bg-card px-2 py-0.5 rounded-md border border-border text-foreground tabular-nums">
                      {bucket31a90.length}
                    </span>
                  </div>
                  {bucket31a90.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-input rounded-md bg-card/60">
                      Nenhum contrato nesta faixa
                    </div>
                  ) : (
                    <div className="space-y-3">{bucket31a90.map(renderContinuityCard)}</div>
                  )}
                </div>

                {/* Column 4: Acima de 90 dias */}
                <div className="bg-muted/80 border border-border rounded-xl p-3 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-bom-forte">Acima de 90 dias</span>
                    <span className="text-xs font-semibold bg-card px-2 py-0.5 rounded-md border border-border text-foreground tabular-nums">
                      {bucketAcima90.length}
                    </span>
                  </div>
                  {bucketAcima90.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-input rounded-md bg-card/60">
                      Nenhum contrato nesta faixa
                    </div>
                  ) : (
                    <div className="space-y-3">{bucketAcima90.map(renderContinuityCard)}</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {continuityActiveBucketsList.length === 0 ? (
                <div className="col-span-full bg-card border border-border rounded-3xl shadow-cartao p-8 text-center text-sm text-muted-foreground">
                  Nenhum contrato em processo de encerramento ou encerrado para os filtros aplicados.
                </div>
              ) : (
                continuityActiveBucketsList.map(renderContinuityCard)
              )}
            </div>
          )}
        </div>
      )}

      {/* ADITIVOS (D-112) */}
      {subTab === 'aditivos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Controle de Aditivos — {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Todos os termos aditivos, agrupados pelo contrato original. A situação do contrato e a de cada termo são
                independentes. É preciso assumir a responsabilidade para iniciar a análise.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Exibindo <strong className="text-foreground">{aditivosExibidos}</strong> de {partyAddenda.length}{' '}
                {partyAddenda.length === 1 ? 'termo aditivo' : 'termos aditivos'}
              </span>
              {hasAditivoFilters && (
                <button
                  type="button"
                  onClick={clearAditivoFilters}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <ControlKpiCard
              title="Total de aditivos"
              count={partyAddenda.length}
              subtitle="Em qualquer situação"
              tone="neutral"
              active={aditivoGrupo === null}
              onClick={() => setAditivoGrupo(null)}
            />
            <ControlKpiCard
              title="Não encaminhados"
              count={contarAditivos('encaminhar')}
              subtitle="Em aberto, sem envio"
              tone="neutral"
              active={aditivoGrupo === 'encaminhar'}
              onClick={() => toggleAditivoCard('encaminhar')}
            />
            <ControlKpiCard
              title="Aguardando assunção"
              count={contarAditivos('assumir')}
              subtitle="Em Contratos Pendentes"
              tone="amber"
              active={aditivoGrupo === 'assumir'}
              onClick={() => toggleAditivoCard('assumir')}
            />
            <ControlKpiCard
              title="Com responsável"
              count={contarAditivos('responsavel')}
              subtitle="Em tratativa"
              tone="blue"
              active={aditivoGrupo === 'responsavel'}
              onClick={() => toggleAditivoCard('responsavel')}
            />
            <ControlKpiCard
              title="Finalizados"
              count={contarAditivos('finalizado')}
              subtitle="Assinados ou cancelados"
              tone="green"
              active={aditivoGrupo === 'finalizado'}
              onClick={() => toggleAditivoCard('finalizado')}
            />
          </div>

          <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por contrato, parte, aditivo ou responsável..."
                className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </div>
            <select
              aria-label="Situação do termo aditivo"
              value={aditivoSituacao}
              onChange={(e) => setAditivoSituacao(e.target.value as 'Todas' | AddendumStatus)}
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
            >
              <option value="Todas">Todas as situações</option>
              {SITUACOES_DO_ADITIVO.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <AditivosPorContrato grupos={gruposDeAditivos} onRegistrar={setRegistrandoAditivoEm} />
        </div>
      )}

      {/* SUB-TAB 3: DOCUMENTOS CONTROLADOS */}
      {subTab === 'documentos' && (
        <div className="space-y-4">
          {/* 1. Cabeçalho da área */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Controle de Documentos Controlados —{' '}
                {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Documentos com validade expirada permanecem classificados como vencidos até a regularização efetiva.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Exibindo <strong className="text-foreground">{filteredDocs.length}</strong> de{' '}
                {docMetrics.total}
              </span>
              {hasDocFilters && (
                <button
                  type="button"
                  onClick={clearDocFilters}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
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
                  ? `Inclui ${docMetrics.outrosNaoReg} baixado(s), substituído(s) ou em atualização`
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
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por documento, número, contrato ou parte..."
                className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </div>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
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
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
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
              <option value="Substituído">Substituído</option>
            </select>
          </div>

          {/* 4. Tabela com os registros correspondentes */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="overflow-x-auto">
              <table className="tabela w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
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
                <tbody className="divide-y divide-border text-sm">
                  {filteredDocs.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 px-4 text-center text-sm text-muted-foreground">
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
                        <tr key={doc.id} className="hover:bg-muted/40">
                          <td className="py-3 px-4 font-medium text-foreground">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="text-left hover:text-primary"
                            >
                              {doc.documento}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground">{doc.tipo}</td>
                          <td className="py-3 px-4 font-mono text-xs text-primary whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openContract(ct.id)}
                              className="hover:underline"
                            >
                              {getContractDisplayCode(ct)}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-foreground">{partyName}</td>
                          <td className="py-3 px-4 font-mono text-xs text-foreground">{doc.numero}</td>
                          <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                            {formatDateBR(doc.emissao)}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                            {doc.validadeMeses} meses
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                            {formatDateBR(doc.vencimento)}
                          </td>
                          <td className="py-3 px-4 text-xs text-foreground">{doc.responsavel}</td>
                          <td className="py-3 px-4">
                            <SituacaoDoDocumento documento={doc} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12"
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
              <h2 className="text-base font-semibold text-foreground">
                Controle de Obrigações do Jurídico —{' '}
                {partyTab === 'Cliente' ? 'Clientes' : 'Fornecedores'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Indicadores e listagem consideram exclusivamente obrigações atribuídas ao departamento Jurídico.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Exibindo <strong className="text-foreground">{filteredObligations.length}</strong> de{' '}
                {obrMetrics.total}
              </span>
              {hasObrFilters && (
                <button
                  type="button"
                  onClick={clearObrFilters}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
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
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-3.5 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-muted-foreground/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar obrigação do Jurídico, contrato ou parte..."
                className="w-full pl-9 pr-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </div>
            <select
              value={obrRespFilter}
              onChange={(e) => setObrRespFilter(e.target.value)}
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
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
              className="px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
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
          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="px-4 py-2.5 bg-muted/50 border-b border-border text-xs text-muted-foreground">
              Exibindo exclusivamente obrigações de responsabilidade do departamento{' '}
              <strong className="text-foreground">Jurídico</strong>. Atividades operacionais de outros departamentos são mantidas separadamente dentro de cada contrato.
            </div>
            <div className="overflow-x-auto">
              <table className="tabela w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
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
                <tbody className="divide-y divide-border text-sm">
                  {filteredObligations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 px-4 text-center text-sm text-muted-foreground">
                        Nenhuma obrigação do Jurídico encontrada para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredObligations.map((obr) => {
                      const ct = contracts.find((c) => c.id === obr.contratoId);
                      if (!ct) return null;
                      const partyName =
                        ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome;
                      const vencida = obrigacaoVencida(obr);
                      return (
                        <tr
                          key={obr.id}
                          className={
                            vencida
                              ? 'bg-urgente-suave/60 hover:bg-urgente-suave shadow-[inset_3px_0_0_var(--urgente)]'
                              : 'hover:bg-muted/40'
                          }
                        >
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{obr.descricao}</div>
                            {obr.exigeDocumento && (
                              <div className="text-xs text-primary mt-0.5">
                                Gera Documento Controlado ({obr.tipoDocumentoExigido})
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-primary whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openContract(ct.id)}
                              className="hover:underline"
                            >
                              {getContractDisplayCode(ct)}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-xs text-foreground">{partyName}</td>
                          <td className="py-3 px-4 text-xs text-foreground">
                            <ResponsavelDaAtividade chave={chave('obrigacoes', obr.id)} nome={obr.responsavel} />
                          </td>
                          <td
                            className={`py-3 px-4 text-xs tabular-nums whitespace-nowrap ${
                              vencida ? 'font-medium text-urgente-forte' : 'text-muted-foreground'
                            }`}
                          >
                            {formatDateBR(obr.prazo)}
                          </td>
                          <td className="py-3 px-4">
                            <SituacaoDaObrigacao obrigacao={obr} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <ExecucaoDaAtividade
                              chave={chave('obrigacoes', obr.id)}
                              senao={
                                <button
                                  type="button"
                                  onClick={() => openContract(ct.id)}
                                  className="text-xs font-medium text-muted-foreground hover:underline"
                                >
                                  Ver contrato
                                </button>
                              }
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedObligation(obr)}
                                className="px-2.5 py-1 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
                              >
                                Concluir
                              </button>
                            </ExecucaoDaAtividade>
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
        onChooseOpenClosure={(cid) => setClosureContractId(cid)}
        onDecisao={(aba) => {
          setContStageFilter('Todos');
          setSearch('');
          if (aba === 'encerramentos') {
            setContViewMode(aba);
            return;
          }
          clearAditivoFilters();
          irParaAditivos();
        }}
      />

      <ContinuityAnalysisModal
        open={Boolean(registrandoAditivoEm)}
        onClose={() => setRegistrandoAditivoEm(null)}
        contractId={registrandoAditivoEm}
        onChooseOpenClosure={(cid) => setClosureContractId(cid)}
        inicio="aditivo"
      />

      <ClosureChecklistModal
        open={Boolean(closureContractId)}
        onClose={() => setClosureContractId(null)}
        contractId={closureContractId}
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

      {reajusteAIniciar && (
        <ReajusteModal
          open
          onClose={() => setReajusteAIniciar(null)}
          contrato={reajusteAIniciar.contrato}
          reajuste={reajusteAIniciar.reajuste}
          modo={reajusteAIniciar.modo || 'iniciar'}
        />
      )}
      {reajusteAFormalizar && (
        <FormalizacaoDoReajusteModal
          contract={reajusteAFormalizar.contrato}
          processo={reajusteAFormalizar.reajuste}
          onClose={() => setReajusteAFormalizar(null)}
        />
      )}

    </div>
  );
};
