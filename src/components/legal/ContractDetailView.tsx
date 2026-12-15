import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FilePlus2,
  FileText,
  Inbox,
  Info,
  MessageSquarePlus,
  Pencil,
  Plus,
  RefreshCw,
  Snowflake,
  UserCheck,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AddendumStatus,
  ContractAdjustment,
  ContractObligation,
  ContractStatus,
  ControlledDocument,
  ObligationDepartment,
} from '../../types/estos';
import {
  daysUntil,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  hasValidDate,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Selo } from '../ui/Selo';
import {
  descreverPrazo,
  documentoEncerrado,
  documentoExigeAtencao,
  getDocIndicatorCategory,
  obrigacaoVencida,
  prazoDoDocumentoPorExtenso,
  prazosDeControle,
  PrazoDeControle,
  SITUACAO_DO_PRAZO_DO_DOCUMENTO,
  situacaoDoDocumento,
  TOM_DA_SITUACAO_DO_PRAZO,
} from '../../utils/prazosDeControle';
import { Botao } from '../ui/Botao';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { ClosureChecklistModal } from './ClosureChecklistModal';
import { ContinuityAnalysisModal } from './ContinuityAnalysisModal';
import { ContractFormModal } from './ContractFormModal';
import { ControlledDocModal } from './ControlledDocModal';
import { ObligationCompleteModal } from './ObligationCompleteModal';
import { SituacaoDaObrigacao } from './SituacaoDaObrigacao';
import { SituacaoDoDocumento } from './SituacaoDoDocumento';
import {
  cadastroPendente,
  contratoFinalizado,
  estaEmPendentes,
  FLUXO_PRINCIPAL,
  secaoDoContrato,
  SITUACOES_DE_CONTINUIDADE,
} from '../../utils/situacoesDoContrato';

type ContractTab =
  | 'resumo'
  | 'dados'
  | 'itens'
  | 'arquivos'
  | 'documentos'
  | 'obrigacoes'
  | 'reajustes'
  | 'continuidade';

// Contratos cadastrados direto no Jurídico começam em "Em elaboração"
const CONTRACT_STEPS: ContractStatus[] = FLUXO_PRINCIPAL.filter(
  (s) => s !== 'Solicitação pendente' && s !== 'Em análise'
);

const CONTRACT_FULL_STEPS: ContractStatus[] = FLUXO_PRINCIPAL;

// Próxima etapa do fluxo principal enquanto o contrato está em Pendentes
const PROXIMA_ETAPA_EM_PENDENTES: Partial<Record<ContractStatus, ContractStatus>> = {
  'Em análise': 'Em elaboração',
  'Em elaboração': 'Em análise do cliente',
  'Em análise do cliente': 'Pendente de assinatura',
};

const TITULO_DA_ETAPA_EM_PENDENTES: Partial<Record<ContractStatus, string>> = {
  'Solicitação pendente': 'Solicitação recebida do CRM aguardando triagem jurídica',
  'Em análise': 'Solicitação em análise e complementação jurídica',
  'Informações pendentes': 'Aguardando informações complementares do Comercial',
  Congelado: 'Contrato congelado aguardando renegociação da proposta',
  'Em elaboração': 'Contrato em elaboração pelo Jurídico',
  'Em análise do cliente': 'Minuta em análise do cliente',
};

// Tramitação própria do termo aditivo, dentro da Gestão de Contratos
const ETAPAS_DO_ADITIVO: AddendumStatus[] = [
  'Pendente',
  'Elaboração',
  'Análise',
  'Pendente de assinatura',
  'Assinado',
];

// Linha do card Próximos vencimentos: evento e data, e abaixo a situação do prazo com a cor dela.
const LinhaDeVencimento: React.FC<{
  evento: string;
  data?: string;
  situacao: PrazoDeControle['situacao'];
  descricao: string;
}> = ({ evento, data, situacao, descricao }) => (
  <div className="py-1.5 border-b border-border/60 last:border-b-0 space-y-1">
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground truncate">{evento}</span>
      <span className="font-mono font-medium text-foreground tabular-nums shrink-0">
        {data ? formatDateBR(data) : '—'}
      </span>
    </div>
    <Selo tom={TOM_DA_SITUACAO_DO_PRAZO[situacao]}>{descricao}</Selo>
  </div>
);

// Motivos predefinidos da devolução do contrato para renegociação Comercial
const MOTIVOS_DE_RENEGOCIACAO = [
  'Revisão de valores e condições comerciais',
  'Ajuste de escopo ou itens contratados',
  'Alteração de prazos de entrega ou pagamento',
  'Exigência jurídica não aceita pelo cliente',
  'Outro motivo comercial/contratual',
];

export const ContractDetailView: React.FC<{ contractId: string }> = ({ contractId }) => {
  const {
    contracts,
    proposals,
    opportunities,
    controlledDocs,
    obligations,
    adjustments,
    equipments,
    users,
    nav,
    navigateTo,
    podeOperarContratos,
    openProposal,
    openClient,
    openSupplier,
    openContract,
    assumeContractRequest,
    addContractComplementaryPending,
    toggleContractComplementaryPending,
    sendContractToRenegotiation,
    advanceAddendum,
    updateContractStatus,
    addContractAttachment,
    addObligation,
    updateAdjustment,
    notify,
  } = useEstOS();

  const contract = contracts.find((c) => c.id === contractId);

  const [activeTab, setActiveTab] = useState<ContractTab>('resumo');
  const [newPendingDesc, setNewPendingDesc] = useState('');
  const [renegociacaoAberta, setRenegociacaoAberta] = useState(false);
  const [justificativaRenegociacao, setJustificativaRenegociacao] = useState('');
  const [motivoRenegociacao, setMotivoRenegociacao] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [continuityOpen, setContinuityOpen] = useState(false);
  const [closureOpen, setClosureOpen] = useState(false);
  const [newContractOriginId, setNewContractOriginId] = useState<string | null>(null);
  const [selectedObligation, setSelectedObligation] = useState<ContractObligation | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<ControlledDocument | null>(null);

  // Attachment form
  const [attachName, setAttachName] = useState('');
  const [attachCat, setAttachCat] = useState('Minutas revisadas');
  const [attachVer, setAttachVer] = useState('v2.0');

  // New obligation modal
  const [newObrModal, setNewObrModal] = useState(false);
  const [obrDesc, setObrDesc] = useState('');
  const [obrDept, setObrDept] = useState<ObligationDepartment>('Jurídico');
  const [obrResp, setObrResp] = useState('Renata Moura');
  const [obrPrazo, setObrPrazo] = useState('2026-12-30');
  const [obrPer, setObrPer] = useState<ContractObligation['periodicidade']>('Única');
  const [obrExigeDoc, setObrExigeDoc] = useState(false);
  const [obrTipoDoc, setObrTipoDoc] = useState('Apólice de Seguro');

  // Adjustment modal
  const [editingAdj, setEditingAdj] = useState<ContractAdjustment | null>(null);
  const [adjPerc, setAdjPerc] = useState('4.85');
  const [adjStatus, setAdjStatus] = useState<ContractAdjustment['situacao']>('Concluído');
  const [adjObs, setAdjObs] = useState('');

  // A tela segue o status: ao chegar em "Pendente de assinatura" o contrato passa para a Gestão de
  // Contratos (e volta para Pendentes se retornar a uma etapa anterior), sem fechar o detalhe aberto.
  const secaoDoStatus = contract ? secaoDoContrato(contract) : null;
  useEffect(() => {
    if (contract && secaoDoStatus && nav.section !== secaoDoStatus) {
      navigateTo(secaoDoStatus, { selectedContractId: contract.id, contractsTab: contract.tipoParte });
    }
  }, [secaoDoStatus]);

  // Com o cadastro pendente (não assumida, ou assumida sem cadastro salvo) não há página de detalhes:
  // volta para Pendentes, onde a solicitação é assumida e o cadastro abre na janela.
  const solicitacaoPendente = Boolean(contract && cadastroPendente(contract));
  useEffect(() => {
    if (contract && solicitacaoPendente && podeOperarContratos) openContract(contract.id);
  }, [solicitacaoPendente]);

  // Permissão: o perfil Comercial não acessa a página do contrato (acompanha pela proposta, no CRM)
  if (!podeOperarContratos) {
    return (
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-8 text-center">
        <p className="text-sm font-medium text-foreground">Acesso restrito ao Jurídico</p>
        <p className="text-sm text-muted-foreground mt-1">
          O Comercial acompanha a situação do contrato pela proposta. Cadastro, complementação e edição são feitos pelo Jurídico.
        </p>
        <button
          type="button"
          onClick={() => navigateTo('crm-propostas')}
          className="mt-3 text-sm font-medium text-primary hover:underline"
        >
          Voltar para Propostas
        </button>
      </div>
    );
  }

  if (solicitacaoPendente) return null;

  if (!contract) {
    return (
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-8 text-center">
        <p className="text-sm text-muted-foreground">Contrato não encontrado.</p>
        <button
          type="button"
          onClick={() => navigateTo('juridico-contratos')}
          className="mt-3 text-sm font-medium text-primary hover:underline"
        >
          Voltar para Gestão de Contratos
        </button>
      </div>
    );
  }

  const originProposal = contract.propostaOrigemId
    ? proposals.find((p) => p.id === contract.propostaOrigemId)
    : null;
  const originOpportunity = contract.oportunidadeOrigemId
    ? opportunities.find((o) => o.id === contract.oportunidadeOrigemId)
    : null;
  const originContinuityContract = contract.contratoOrigemContinuacaoId
    ? contracts.find((c) => c.id === contract.contratoOrigemContinuacaoId)
    : null;
  const successorContracts = contracts.filter(
    (c) => c.contratoOrigemContinuacaoId === contract.id
  );

  const contractDocs = controlledDocs.filter((d) => d.contratoId === contract.id);
  const contractObligations = obligations.filter((o) => o.contratoId === contract.id);
  const juridicoObligations = contractObligations.filter((o) => o.departamento === 'Jurídico');
  const otherDeptObligations = contractObligations.filter((o) => o.departamento !== 'Jurídico');
  const contractAdjustments = adjustments.filter((a) => a.contratoId === contract.id);
  // Prazos de controle (reajuste, renovação, término) com a mesma regra da Gestão de Contratos
  const prazosDoContrato = prazosDeControle(contract, adjustments);

  const openCommercialPendings = (contract.pendenciasComercial || []).filter((p) => !p.resolvida);

  // Pendências calculation
  const pendingObls = contractObligations.filter((o) => o.situacao !== 'Concluída');
  // Documentos que exigem regularização, pela situação real (mesma regra do Controle)
  const alertDocs = contractDocs.filter(documentoExigeAtencao);
  const pendingAdjs = contractAdjustments.filter((a) => a.situacao === 'Pendente de análise');
  const pendenciasCount =
    pendingObls.length + alertDocs.length + pendingAdjs.length + openCommercialPendings.length;

  const isFromCrmIntake =
    Boolean(contract.numeroSolicitacao) ||
    contract.situacao === 'Solicitação pendente' ||
    contract.situacao === 'Em análise';
  const activeSteps = isFromCrmIntake ? CONTRACT_FULL_STEPS : CONTRACT_STEPS;
  // Interrupções e continuidade não fazem parte da sequência: o caminho mostra a etapa de referência
  const etapaDeReferencia: ContractStatus =
    contract.situacao === 'Informações pendentes'
      ? contract.situacaoAntesDaPendencia || 'Em análise'
      : contract.situacao === 'Congelado' || contract.situacao === 'Cancelado'
      ? contract.congelamentos?.[0]?.situacaoAnterior || 'Solicitação pendente'
      : SITUACOES_DE_CONTINUIDADE.includes(contract.situacao)
      ? 'Vigente'
      : contract.situacao;
  const currentStepIdx = Math.max(0, activeSteps.indexOf(etapaDeReferencia));
  const hasValidityDates =
    hasValidDate(contract.dataInicio) && hasValidDate(contract.dataTermino);
  const daysToEnd = hasValidityDates
    ? daysUntil(contract.dataTermino)
    : Number.POSITIVE_INFINITY;
  const displayCode = getContractDisplayCode(contract);
  const finalizado = contratoFinalizado(contract);
  const isPreContractStage =
    contract.situacao === 'Solicitação pendente' || contract.situacao === 'Em análise';
  const emPendentes = estaEmPendentes(contract);
  const proximaEtapa = PROXIMA_ETAPA_EM_PENDENTES[contract.situacao];
  const podeRenegociar =
    Boolean(originProposal) &&
    emPendentes &&
    contract.situacao !== 'Solicitação pendente' &&
    contract.situacao !== 'Congelado';
  const congelamentoAtual = contract.situacao === 'Congelado' ? contract.congelamentos?.[0] : undefined;
  const opcoesDeSituacao: ContractStatus[] = (isFromCrmIntake ? CONTRACT_FULL_STEPS : CONTRACT_STEPS).filter(
    (s) => s !== 'Em encerramento' && s !== 'Encerrado'
  );

  const tabs: Array<{ id: ContractTab; label: string; count?: number }> = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'dados', label: 'Dados contratuais' },
    { id: 'itens', label: 'Produtos, serviços e equipamentos', count: contract.itens.length },
    { id: 'arquivos', label: 'Arquivos do contrato', count: contract.arquivos.length },
    { id: 'documentos', label: 'Documentos Controlados', count: contractDocs.length },
    { id: 'obrigacoes', label: 'Obrigações', count: contractObligations.length },
    { id: 'reajustes', label: 'Reajustes', count: contractAdjustments.length },
    { id: 'continuidade', label: 'Continuidade e aditivos', count: contract.aditivos.length },
  ];

  const handleStatusChange = (nextStatus: ContractStatus) => {
    if (nextStatus === 'Encerrado' && contract.situacao !== 'Encerrado') {
      notify({
        type: 'warning',
        title: 'Encerramento exige processo formal',
        description:
          'Um contrato não pode ser encerrado diretamente. Utilize a opção Encerramento na análise de Continuidade e conclua o checklist obrigatório.',
      });
      setContinuityOpen(true);
      return;
    }
    if (nextStatus === 'Em encerramento') {
      setContinuityOpen(true);
      return;
    }
    updateContractStatus(contract.id, nextStatus, 'Alteração manual da situação de formalização.');
  };

  const handleAddObligationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!obrDesc.trim()) return;
    addObligation({
      contratoId: contract.id,
      descricao: obrDesc.trim(),
      departamento: obrDept,
      responsavel: obrResp,
      prazo: obrPrazo,
      periodicidade: obrPer,
      situacao: 'Pendente',
      exigeDocumento: obrExigeDoc,
      tipoDocumentoExigido: obrExigeDoc ? obrTipoDoc : undefined,
    });
    setObrDesc('');
    setNewObrModal(false);
  };

  const handleSaveAdj = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdj) return;
    const perc = parseFloat(adjPerc) || 0;
    const novoValor =
      adjStatus === 'Concluído'
        ? editingAdj.valorAnterior * (1 + perc / 100)
        : undefined;
    updateAdjustment(editingAdj.id, {
      situacao: adjStatus,
      percentualAplicado: perc,
      valorNovo: novoValor,
      observacao: adjObs.trim() || undefined,
    });
    setEditingAdj(null);
  };

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        icone={FileText}
        voltar={
          emPendentes
            ? {
                rotulo: 'Pendentes',
                aoVoltar: () => navigateTo('juridico-pendentes', { contractsTab: contract.tipoParte }),
              }
            : {
                rotulo: `Gestão de Contratos · ${contract.tipoParte === 'Cliente' ? 'Clientes' : 'Fornecedores'}`,
                aoVoltar: () => navigateTo('juridico-contratos', { contractsTab: contract.tipoParte }),
              }
        }
        titulo={contract.titulo}
        aoLadoDoTitulo={<StatusBadge status={contract.situacao} />}
        descricao={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono font-semibold text-foreground">{displayCode}</span>
            {contract.numero && contract.numeroSolicitacao && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Solicitação {contract.numeroSolicitacao}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{contract.tipoParte}</span>
            <span aria-hidden="true">·</span>
            <span>
              {contract.tipoParte === 'Cliente' ? contract.contratanteNome : contract.contratadaNome}
            </span>
            {originProposal && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openProposal(originProposal.id)}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <span>
                    Proposta {originProposal.numero} (
                    {contract.propostaVersaoAprovada || originProposal.versao})
                  </span>
                  <ExternalLink className="size-3" />
                </button>
              </>
            )}
            {originOpportunity && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Oportunidade {originOpportunity.codigo}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              Responsável jurídico:{' '}
              <strong className="font-medium text-foreground">
                {contract.responsavelJuridico || 'A definir pelo Jurídico'}
              </strong>
            </span>
          </div>
        }
        abas={tabs.map((tab) => (
          <Aba key={tab.id} ativa={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} contador={tab.count}>
            {tab.label}
          </Aba>
        ))}
        acoes={
          <>
            {contract.situacao === 'Solicitação pendente' && (
              <Botao variante="laranja" tamanho="grande" onClick={() => assumeContractRequest(contract.id)}>
                <UserCheck />
                <span>Assumir solicitação</span>
              </Botao>
            )}
            {!finalizado && (
              <select
                aria-label="Alterar situação de formalização"
                value={contract.situacao}
                onChange={(e) => handleStatusChange(e.target.value as ContractStatus)}
                className="h-9 rounded-xl border border-input bg-card px-3 text-sm font-medium text-foreground"
              >
                {!opcoesDeSituacao.includes(contract.situacao) && contract.situacao !== 'Em encerramento' && (
                  <option value={contract.situacao} disabled>
                    {contract.situacao}
                  </option>
                )}
                {opcoesDeSituacao.map((s) => (
                  <option
                    key={s}
                    value={s}
                    disabled={s === 'Solicitação pendente' && contract.situacao !== 'Solicitação pendente'}
                  >
                    {s}
                  </option>
                ))}
                <option value="Em encerramento">Iniciar encerramento...</option>
                <option value="Encerrado">Encerrar (via checklist)</option>
              </select>
            )}
            <Botao variante="contorno" onClick={() => setEditOpen(true)}>
              <Pencil />
              <span>{isPreContractStage ? 'Complementar dados' : 'Editar'}</span>
            </Botao>
            {!finalizado && !emPendentes && (
              <Botao
                variante="laranja" tamanho="grande"
                onClick={() =>
                  contract.processoEncerramento ? setClosureOpen(true) : setContinuityOpen(true)
                }
              >
                <ClipboardCheck />
                <span>
                  {contract.processoEncerramento ? 'Checklist de encerramento' : 'Continuidade'}
                </span>
              </Botao>
            )}
          </>
        }
      />

      {/* Top horizontal summary bar (Reference 1 style, single clean box) */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-4 sm:p-5 grid grid-cols-2 md:grid-cols-5 gap-4 [&>div]:min-w-0">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {contract.tipoParte === 'Cliente' ? 'Cliente (Contratante)' : 'Fornecedor (Contratada)'}
          </div>
          {contract.tipoParte === 'Cliente' && contract.clienteId ? (
            <button
              type="button"
              onClick={() => openClient(contract.clienteId!)}
              className="text-sm font-medium text-primary hover:underline mt-0.5 text-left block truncate"
            >
              {contract.contratanteNome}
            </button>
          ) : contract.tipoParte === 'Fornecedor' && contract.fornecedorId ? (
            <button
              type="button"
              onClick={() => openSupplier(contract.fornecedorId!)}
              className="text-sm font-medium text-primary hover:underline mt-0.5 text-left block truncate"
            >
              {contract.contratadaNome}
            </button>
          ) : (
            <div className="text-sm font-medium text-foreground mt-0.5 truncate">
              {contract.tipoParte === 'Cliente' ? contract.contratanteNome : contract.contratadaNome}
            </div>
          )}
          <div className="text-xs text-muted-foreground font-mono">
            {contract.tipoParte === 'Cliente' ? contract.contratanteCnpj : contract.contratadaCnpj}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Valor</div>
          <div className="text-sm font-mono font-semibold text-foreground mt-0.5 tabular-nums">
            {formatCurrency(contract.valorTotal)}
          </div>
          <div className="text-xs text-muted-foreground font-mono tabular-nums truncate">
            {contract.valorMensalEstimado
              ? `${formatCurrency(contract.valorMensalEstimado)} / mês`
              : contract.principaisCondicoesPagamento
              ? contract.principaisCondicoesPagamento.slice(0, 32)
              : 'Condição comercial na proposta'}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Vigência</div>
          <div className="text-sm font-medium text-foreground mt-0.5 tabular-nums">
            {hasValidityDates
              ? `${formatDateBR(contract.dataInicio)} a ${formatDateBR(contract.dataTermino)}`
              : 'A definir pelo Jurídico'}
          </div>
          <div className="text-xs text-muted-foreground">
            {hasValidityDates ? (
              <>
                {contract.prazoMeses > 0 ? `${contract.prazoMeses} meses · ` : ''}
                {finalizado
                  ? contract.situacao
                  : daysToEnd < 0
                  ? `${Math.abs(daysToEnd)}d após término`
                  : `${daysToEnd}d restantes`}
              </>
            ) : (
              'Pendente de definição jurídica'
            )}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Responsáveis
          </div>
          <div className="text-sm font-medium text-foreground mt-0.5">
            {contract.responsavelJuridico || 'A definir'}
          </div>
          <div className="text-xs text-muted-foreground">
            {contract.gestorOperacional
              ? `Gestor: ${contract.gestorOperacional}`
              : contract.responsavelComercialOrigem
              ? `Comercial: ${contract.responsavelComercialOrigem}`
              : 'Gestor a definir'}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Empresa / Origem
          </div>
          <div className="text-sm font-medium text-foreground mt-0.5">{contract.empresaGrupo}</div>
          <div className="text-xs text-muted-foreground truncate">
            {originProposal
              ? `Proposta ${originProposal.numero}`
              : contract.tipoParte === 'Fornecedor'
              ? 'Cadastro direto Jurídico'
              : 'Contrato direto'}
          </div>
        </div>
      </div>

      {/* TAB 1: RESUMO (Reference 1 layout) */}
      {activeTab === 'resumo' && (
        <div className="space-y-5">
          {/* Área de trabalho do Jurídico enquanto o contrato está em Pendentes */}
          {emPendentes && (
            <div
              className={`rounded-xl border p-5 space-y-4 ${
                contract.situacao === 'Solicitação pendente' || contract.situacao === 'Informações pendentes'
                  ? 'bg-atencao-suave/70 border-atencao/30'
                  : contract.situacao === 'Congelado'
                  ? 'bg-muted/60 border-border'
                  : 'bg-primary/5 border-primary/20'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      contract.situacao === 'Solicitação pendente' || contract.situacao === 'Informações pendentes'
                        ? 'bg-atencao/15 text-atencao-forte'
                        : contract.situacao === 'Congelado'
                        ? 'bg-muted text-muted-foreground'
                        : 'bg-primary/12 text-primary'
                    }`}
                  >
                    {contract.situacao === 'Congelado' ? (
                      <Snowflake className="w-5 h-5" />
                    ) : (
                      <Inbox className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      {TITULO_DA_ETAPA_EM_PENDENTES[contract.situacao]}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {contract.dataEncaminhamento
                        ? `Encaminhada em ${formatDateTimeBR(contract.dataEncaminhamento)} por ${
                            contract.responsavelEncaminhamento || 'Comercial'
                          }. `
                        : ''}
                      {contract.dataAprovacaoProposta
                        ? `Proposta aprovada em ${formatDateBR(contract.dataAprovacaoProposta)}.`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {contract.situacao === 'Solicitação pendente' ? (
                    <button
                      type="button"
                      onClick={() => assumeContractRequest(contract.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Assumir solicitação e iniciar análise</span>
                    </button>
                  ) : (
                    <>
                      {proximaEtapa && (
                        <button
                          type="button"
                          onClick={() => setEditOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Complementar dados contratuais</span>
                        </button>
                      )}
                      {podeRenegociar && (
                        <button
                          type="button"
                          onClick={() => {
                            setMotivoRenegociacao('');
                            setJustificativaRenegociacao('');
                            setRenegociacaoAberta(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
                        >
                          <Snowflake className="w-3.5 h-3.5" />
                          <span>Encaminhar para renegociação Comercial</span>
                        </button>
                      )}
                      {proximaEtapa && (
                        <button
                          type="button"
                          onClick={() =>
                            updateContractStatus(
                              contract.id,
                              proximaEtapa,
                              proximaEtapa === 'Em elaboração'
                                ? 'Solicitação analisada pelo Jurídico e avançada para elaboração contratual.'
                                : proximaEtapa === 'Pendente de assinatura'
                                ? 'Análise do cliente concluída. Contrato transferido para Gestão de Contratos para assinatura.'
                                : 'Minuta encaminhada para análise do cliente.'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
                        >
                          <span>
                            Avançar para {proximaEtapa}
                            {proximaEtapa === 'Em elaboração' && !contract.numero ? ' (gerar nº)' : ''}
                            {proximaEtapa === 'Pendente de assinatura' ? ' (vai para Gestão)' : ''}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {contract.situacao === 'Informações pendentes' && (
                <div className="text-xs text-atencao-forte">
                  {openCommercialPendings.length} pendência(s) em aberto com o Comercial. Quando todas forem
                  respondidas, o contrato volta automaticamente para{' '}
                  <strong>{contract.situacaoAntesDaPendencia || 'Em análise'}</strong>.
                </div>
              )}

              {congelamentoAtual && (
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div>
                    Congelado em {formatDateTimeBR(congelamentoAtual.inicio)} por {congelamentoAtual.iniciadoPor}
                    {congelamentoAtual.situacaoAnterior ? ` (estava em ${congelamentoAtual.situacaoAnterior})` : ''}.
                    Proposta devolvida ao CRM como <strong>Necessário reavaliação</strong>.
                  </div>
                  {congelamentoAtual.motivo && <div>Motivo: {congelamentoAtual.motivo}</div>}
                  <div>Justificativa: {congelamentoAtual.justificativa}</div>
                  <div>
                    A contagem do período fica suspensa. Quando o Comercial reencaminhar a proposta renegociada,
                    este mesmo registro é atualizado e volta para Solicitação pendente.
                  </div>
                </div>
              )}

              {/* Commercial data received vs Legal complementation checklist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-card border border-border rounded-lg p-3.5 space-y-1.5">
                  <div className="font-semibold text-foreground">
                    Informações comerciais recebidas do CRM
                  </div>
                  <div className="text-muted-foreground">
                    <strong>Proposta / Versão:</strong>{' '}
                    {originProposal
                      ? `${originProposal.numero} (${contract.propostaVersaoAprovada || originProposal.versao})`
                      : '—'}
                    {originOpportunity ? ` · Opp. ${originOpportunity.codigo}` : ''}
                  </div>
                  <div className="text-muted-foreground">
                    <strong>Condições de pagamento:</strong>{' '}
                    {contract.principaisCondicoesPagamento || 'Não informado na proposta'}
                  </div>
                  {contract.prazosEntregaComercial && (
                    <div className="text-muted-foreground">
                      <strong>Prazos de entrega:</strong> {contract.prazosEntregaComercial}
                    </div>
                  )}
                  {contract.garantiasComercial && (
                    <div className="text-muted-foreground">
                      <strong>Garantias comerciais:</strong> {contract.garantiasComercial}
                    </div>
                  )}
                </div>

                <div className="bg-card border border-border rounded-lg p-3.5 space-y-2">
                  <div className="font-semibold text-foreground">
                    Complementações jurídicas pendentes (sem presunção automática)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Tipo contratual', ok: Boolean(contract.tipoContrato) },
                      {
                        label: 'Vigência (início/término)',
                        ok: hasValidDate(contract.dataInicio) && hasValidDate(contract.dataTermino),
                      },
                      {
                        label: 'Signatários',
                        ok: contract.representantesContratante.length > 0,
                      },
                      { label: 'Gestor operacional', ok: Boolean(contract.gestorOperacional) },
                      {
                        label: 'Renovação / Reajuste',
                        ok:
                          contract.modalidadeRenovacao !== 'Não definido' ||
                          contract.periodicidadeReajuste !== 'Não definido',
                      },
                    ].map((chk) => (
                      <span
                        key={chk.label}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs ${
                          chk.ok
                            ? 'bg-bom-suave text-bom-forte border-bom/25'
                            : 'bg-muted/50 text-muted-foreground border-border'
                        }`}
                      >
                        <span>{chk.ok ? '✓' : '○'}</span>
                        <span>{chk.label}</span>
                      </span>
                    ))}
                  </div>

                  {/* Request complementation from Commercial */}
                  {contract.situacao !== 'Congelado' && (
                  <div className="pt-1 border-t border-border/60 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newPendingDesc}
                        onChange={(e) => setNewPendingDesc(e.target.value)}
                        placeholder="Solicitar informação complementar ao Comercial..."
                        className="flex-1 px-2.5 py-1.5 text-xs bg-muted/50 border border-input rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newPendingDesc.trim()) return;
                          addContractComplementaryPending(contract.id, newPendingDesc);
                          setNewPendingDesc('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12 shrink-0"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>Registrar pendência</span>
                      </button>
                    </div>
                  </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left column (Status do contrato + Objeto) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Status stepper */}
            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Status do contrato</h2>
                <StatusBadge status={contract.situacao} />
              </div>

              <div className="pt-2 pb-1">
                <CaminhoDeEtapas
                  rotulo="Status do contrato"
                  etapas={activeSteps.map((step, idx) => ({
                    nome: step,
                    estado:
                      idx < currentStepIdx || (idx === currentStepIdx && contract.situacao === 'Encerrado')
                        ? 'feita'
                        : idx === currentStepIdx
                        ? 'atual'
                        : 'falta',
                  }))}
                />
              </div>

              <div className="p-3 bg-muted/50 border border-border rounded-lg flex items-start gap-2.5 text-xs text-muted-foreground">
                <Info className="w-4 h-4 text-muted-foreground/70 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">
                    {contract.situacao === 'Solicitação pendente'
                      ? 'Solicitação encaminhada pelo Comercial aguardando assunção.'
                      : contract.situacao === 'Em análise'
                      ? 'Em análise jurídica antes da geração do número definitivo.'
                      : contract.situacao === 'Informações pendentes'
                      ? 'Fluxo interrompido aguardando informações do Comercial.'
                      : contract.situacao === 'Congelado'
                      ? 'Fluxo interrompido aguardando renegociação da proposta.'
                      : contract.situacao === 'Em análise do cliente'
                      ? 'Minuta em análise do cliente.'
                      : contract.situacao === 'Pendente de assinatura'
                      ? 'Contrato na Gestão de Contratos aguardando assinatura.'
                      : contract.situacao === 'Assinado'
                      ? 'Contrato assinado.'
                      : contract.situacao === 'Análise de continuidade'
                      ? 'Continuidade do contrato em análise.'
                      : contract.situacao === 'Negociação do aditivo' ||
                        contract.situacao === 'Aditivo em negociação' ||
                        contract.situacao === 'Ofício em negociação'
                      ? 'Termo aditivo em tramitação; o contrato segue em execução.'
                      : contract.situacao === 'Solicitar encerramento'
                      ? 'Negociação resultou em novo contrato; encerramento a solicitar.'
                      : contract.situacao === 'Encerrado'
                      ? 'Contrato arquivado.'
                      : contract.situacao === 'Cancelado'
                      ? 'Contrato cancelado junto com a proposta comercial; não segue para formalização.'
                      : contract.situacao === 'Em encerramento'
                      ? 'Encerramento em andamento.'
                      : contract.situacao === 'Vigente'
                      ? 'Contrato em execução regular.'
                      : 'Contrato em fase de formalização.'}
                  </strong>{' '}
                  {contract.situacao === 'Cancelado'
                    ? 'O cancelamento não passa pelo checklist de encerramento; o motivo está no histórico.'
                    : isPreContractStage
                    ? 'A numeração definitiva do contrato (CT-2026-XXXX) é gerada automaticamente ao avançar para Em elaboração.'
                    : 'O vencimento da data não encerra o contrato automaticamente; o encerramento exige fluxo formal com checklist.'}
                </div>
              </div>
            </div>

            {/* Objeto */}
            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">Objeto e Referência Comercial</h2>
              <p className="text-sm text-foreground leading-relaxed">
                {contract.descricaoFormal || contract.titulo}
              </p>
              <div className="pt-3 border-t border-border/60 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-muted-foreground">Tipo contratual</div>
                  <div className="font-medium text-foreground mt-0.5">
                    {contract.tipoContrato || 'A definir pelo Jurídico'}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Origem</div>
                  <div className="font-medium text-foreground mt-0.5">
                    {originProposal ? (
                      <button
                        type="button"
                        onClick={() => openProposal(originProposal.id)}
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>
                          Proposta {originProposal.numero} (
                          {contract.propostaVersaoAprovada || originProposal.versao})
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    ) : (
                      'Cadastro manual Jurídico'
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Condição comercial principal</div>
                  <div className="font-medium text-foreground mt-0.5">
                    {contract.principaisCondicoesPagamento || 'A definir'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column (Pendências + Próximos vencimentos) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-foreground">Pendências</h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-muted text-foreground tabular-nums">
                  {pendenciasCount}
                </span>
              </div>

              {(contract.pendenciasComercial || []).length > 0 && (
                <div className="space-y-2 mb-2.5 text-xs">
                  {(contract.pendenciasComercial || []).map((pend) => (
                    <div
                      key={pend.id}
                      className={`p-2.5 border rounded-md flex items-start justify-between gap-2 ${
                        pend.resolvida
                          ? 'bg-bom-suave/50 border-bom/25 text-bom-forte'
                          : 'bg-atencao-suave border-atencao/30 text-atencao-forte'
                      }`}
                    >
                      <div>
                        <div className={`font-medium ${pend.resolvida ? 'line-through' : ''}`}>
                          {pend.descricao}
                        </div>
                        <div className="text-xs opacity-80 mt-0.5">
                          Comercial · {pend.usuario} · {formatDateTimeBR(pend.data)}
                        </div>
                        {pend.resposta && (
                          <div className="text-xs mt-1">
                            Resposta: {pend.resposta}
                            <span className="opacity-80">
                              {' '}
                              · {pend.respondidaPor}
                              {pend.respondidaEm ? ` · ${formatDateTimeBR(pend.respondidaEm)}` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleContractComplementaryPending(contract.id, pend.id)}
                        className="text-xs font-medium underline shrink-0"
                      >
                        {pend.resolvida ? 'Reabrir' : 'Atendida'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {pendenciasCount === 0 && (contract.pendenciasComercial || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground space-y-1.5">
                  <CheckCircle2 className="w-6 h-6 text-bom mx-auto" />
                  <p>Nenhuma pendência identificada</p>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {pendingObls.map((o) => {
                    // Mesma regra de Controle › Obrigações (prazosDeControle.ts)
                    const vencida = obrigacaoVencida(o);
                    return (
                      <div
                        key={o.id}
                        className={`p-2.5 border rounded-md flex items-start justify-between gap-2 ${
                          vencida ? 'bg-urgente-suave border-urgente/30' : 'bg-muted/50 border-border'
                        }`}
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div>
                            <div className="font-medium text-foreground">{o.descricao}</div>
                            <div
                              className={`mt-0.5 ${vencida ? 'text-urgente-forte' : 'text-muted-foreground'}`}
                            >
                              [{o.departamento}] · Prazo {formatDateBR(o.prazo)}
                              {hasValidDate(o.prazo) && !vencida && ' · Dentro do prazo'}
                            </div>
                          </div>
                          <SituacaoDaObrigacao obrigacao={o} />
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('obrigacoes')}
                          className="text-primary font-medium hover:underline shrink-0"
                        >
                          Ver
                        </button>
                      </div>
                    );
                  })}
                  {alertDocs.map((d) => {
                    // Vencido em vermelho; próximo do vencimento e pendente de atualização em laranja
                    const situacaoDoc = situacaoDoDocumento(d);
                    const vencido = situacaoDoc === 'Vencido';
                    const tom = vencido ? 'text-urgente-forte' : 'text-atencao-forte';
                    return (
                      <div
                        key={d.id}
                        className={`p-2.5 border rounded-md flex items-start justify-between gap-2 ${
                          vencido ? 'bg-urgente-suave border-urgente/30' : 'bg-atencao-suave border-atencao/30'
                        }`}
                      >
                        <div>
                          <div className={`font-medium ${tom}`}>{d.documento}</div>
                          <div className={`${tom} mt-0.5`}>
                            {situacaoDoc} · Venc. {formatDateBR(d.vencimento)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(d)}
                          className={`${tom} font-medium underline shrink-0`}
                        >
                          Tratar
                        </button>
                      </div>
                    );
                  })}
                  {pendingAdjs.map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 bg-primary/8 border border-primary/20 rounded-md flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-primary">
                          Reajuste {a.indice} pendente
                        </div>
                        <div className="text-primary mt-0.5">
                          Data-base {formatDateBR(a.dataBase)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('reajustes')}
                        className="text-primary font-medium underline shrink-0"
                      >
                        Analisar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
              <h2 className="text-sm font-semibold text-foreground mb-3">Próximos vencimentos</h2>
              {finalizado ||
              (!prazosDoContrato.some((p) => p.data) && contractDocs.length === 0) ? (
                <div className="py-6 text-center text-xs text-muted-foreground space-y-1.5">
                  <CalendarClock className="w-6 h-6 text-muted-foreground/70 mx-auto" />
                  <p>
                    {finalizado
                      ? 'Sem vencimentos futuros'
                      : 'Vigência e vencimentos ainda não definidos'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {/* Cada prazo com sua situação: vermelho vencido, laranja próximo (até 30 dias),
                      verde no prazo e cinza quando não definido ou não aplicável. Mesmos critérios
                      do Controle; a situação do contrato não muda com eles. */}
                  {[
                    ...prazosDoContrato.filter((p) => p.tipo === 'encerramento'),
                    ...prazosDoContrato.filter((p) => p.tipo === 'renovacao'),
                    ...prazosDoContrato.filter((p) => p.tipo === 'reajuste'),
                  ].map((p, i) => (
                    <LinhaDeVencimento
                      key={`${p.tipo}-${i}`}
                      evento={p.evento}
                      data={p.data}
                      situacao={p.situacao}
                      descricao={p.descricao}
                    />
                  ))}
                  {contractDocs
                    .filter((d) => !documentoEncerrado(d))
                    .map((d) => {
                      const situacao = hasValidDate(d.vencimento)
                        ? SITUACAO_DO_PRAZO_DO_DOCUMENTO[getDocIndicatorCategory(d)]
                        : 'indefinido';
                      return (
                        <LinhaDeVencimento
                          key={d.id}
                          evento={d.tipo}
                          data={hasValidDate(d.vencimento) ? d.vencimento : undefined}
                          situacao={situacao}
                          descricao={
                            situacao === 'indefinido'
                              ? 'Prazo não definido'
                              : getDocIndicatorCategory(d) === 'pendente_no_prazo'
                                ? `Pendente de atualização · ${descreverPrazo(situacao, d.vencimento)}`
                                : prazoDoDocumentoPorExtenso(d) ||
                                  (situacao === 'vencido' ? 'Vencido' : descreverPrazo(situacao, d.vencimento))
                          }
                        />
                      );
                    })}
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: DADOS CONTRATUAIS */}
      {activeTab === 'dados' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Partes e Representantes Legais</h2>
            <div className="p-3 bg-muted/50 border border-border rounded-md text-xs space-y-1">
              <div className="font-semibold text-foreground">Contratante</div>
              <div className="text-foreground font-medium">{contract.contratanteNome}</div>
              <div className="font-mono text-muted-foreground">CNPJ: {contract.contratanteCnpj}</div>
              {contract.representantesContratante.map((r, i) => (
                <div key={i} className="text-muted-foreground pt-1">
                  {r.tipo}: <strong>{r.nome}</strong> ({r.cargo})
                </div>
              ))}
            </div>
            <div className="p-3 bg-muted/50 border border-border rounded-md text-xs space-y-1">
              <div className="font-semibold text-foreground">Contratada</div>
              <div className="text-foreground font-medium">{contract.contratadaNome}</div>
              <div className="font-mono text-muted-foreground">CNPJ: {contract.contratadaCnpj}</div>
              {contract.representantesContratada.map((r, i) => (
                <div key={i} className="text-muted-foreground pt-1">
                  {r.tipo}: <strong>{r.nome}</strong> ({r.cargo})
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Vigência, Renovação e Reajuste
            </h2>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Início / Término</dt>
                <dd className="font-medium text-foreground tabular-nums mt-0.5">
                  {hasValidityDates
                    ? `${formatDateBR(contract.dataInicio)} a ${formatDateBR(contract.dataTermino)}`
                    : 'A definir pelo Jurídico'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Prazo / Data de eficácia</dt>
                <dd className="font-medium text-foreground tabular-nums mt-0.5">
                  {contract.prazoMeses > 0 ? `${contract.prazoMeses} meses` : 'Prazo a definir'} · Eficácia{' '}
                  {hasValidDate(contract.dataEficacia) ? formatDateBR(contract.dataEficacia) : 'A definir'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Renovação</dt>
                <dd className="font-medium text-foreground mt-0.5">
                  {contract.modalidadeRenovacao === 'Não definido'
                    ? 'Não definido'
                    : `${contract.renovacaoPermitida ? 'Permitida' : 'Não permitida'} (${contract.modalidadeRenovacao})`}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Antecedência de aviso</dt>
                <dd className="font-medium text-foreground mt-0.5">
                  {contract.prazoAntecedenciaDias > 0
                    ? `${contract.prazoAntecedenciaDias} dias`
                    : 'A definir'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Índice e periodicidade</dt>
                <dd className="font-medium text-foreground mt-0.5">
                  {contract.indiceReajuste || 'Não definido'} · {contract.periodicidadeReajuste}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Data-base de reajuste</dt>
                <dd className="font-medium text-foreground tabular-nums mt-0.5">
                  {hasValidDate(contract.dataBaseReajuste)
                    ? formatDateBR(contract.dataBaseReajuste)
                    : 'Não definida'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-2 bg-card border border-border rounded-3xl shadow-cartao p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-foreground">Rescisão</h3>
              <p>
                <strong className="text-foreground">Condições:</strong>{' '}
                {contract.condicoesRescisao || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-foreground">Motivos:</strong>{' '}
                {contract.motivosRescisao || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-foreground">Procedimentos:</strong>{' '}
                {contract.procedimentosRescisao || 'A definir pelo Jurídico'}
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-foreground">Penalidades e Condições Comerciais</h3>
              <p>
                <strong className="text-foreground">Multas:</strong>{' '}
                {contract.multasPenalidades || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-foreground">Aplicação:</strong>{' '}
                {contract.condicoesAplicacaoPenalidades || 'A definir pelo Jurídico'}
              </p>
              <p>
                <strong className="text-foreground">Resumo comercial:</strong>{' '}
                {contract.informacoesComerciaisResumo || 'Conforme proposta comercial'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRODUTOS, SERVIÇOS E EQUIPAMENTOS */}
      {activeTab === 'itens' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Escopo Contratado — Produtos, Serviços e Equipamentos
              </h2>
              <p className="text-xs text-muted-foreground">
                {originProposal
                  ? `Escopo resumido herdado da proposta ${originProposal.numero} (sem duplicação integral da proposta).`
                  : 'Itens contratados diretamente pelo Jurídico com associação opcional a equipamentos do EstOS.'}
              </p>
            </div>
            {originProposal && (
              <button
                type="button"
                onClick={() => openProposal(originProposal.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <span>Abrir proposta comercial {originProposal.numero}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {contract.itens.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Nenhum item detalhado cadastrado neste contrato.
            </div>
          ) : (
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Categoria</th>
                  <th className="py-2.5 px-4">Descrição / Equipamento EstOS</th>
                  <th className="py-2.5 px-4 text-right">Qtd</th>
                  <th className="py-2.5 px-4">UN</th>
                  <th className="py-2.5 px-4 text-right">Valor unitário</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {contract.itens.map((it) => {
                  const eq = equipments.find((e) => e.id === it.equipamentoEstOSId);
                  const total =
                    it.quantidade * it.valorUnitario * (1 - (it.descontoPercentual || 0) / 100);
                  return (
                    <tr key={it.id}>
                      <td className="py-2.5 px-4 text-xs font-medium text-foreground">{it.categoria}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-foreground">{it.descricao}</div>
                        {eq && (
                          <div className="text-xs text-primary mt-0.5">
                            Equipamento EstOS vinculado: {eq.patrimonio} · {eq.nome} ({eq.unidade})
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{it.quantidade}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{it.unidade}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(it.valorUnitario)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatCurrency(total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 4: ARQUIVOS DO CONTRATO */}
      {activeTab === 'arquivos' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Documentos Vinculados ao Contrato (Versionamento Preservado)
            </h2>
            <p className="text-xs text-muted-foreground">
              Minutas iniciais, revisadas, contrato assinado e aditivos. Anexos são simulados localmente sem sobrescrever versões anteriores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end p-3 bg-muted/50 border border-border rounded-lg">
            <label className="md:col-span-5 block">
              <span className="text-xs font-medium text-foreground">Nome do arquivo (simulado)</span>
              <input
                type="text"
                value={attachName}
                onChange={(e) => setAttachName(e.target.value)}
                placeholder="Ex.: CT-2026-0032_Minuta_Final.docx"
                className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
              />
            </label>
            <label className="md:col-span-3 block">
              <span className="text-xs font-medium text-foreground">Categoria</span>
              <select
                value={attachCat}
                onChange={(e) => setAttachCat(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-sm bg-card border border-input rounded-lg"
              >
                <option value="Minuta inicial">Minuta inicial</option>
                <option value="Minutas revisadas">Minutas revisadas</option>
                <option value="Contrato final">Contrato final</option>
                <option value="Contrato assinado">Contrato assinado</option>
                <option value="Aditivos">Aditivos</option>
                <option value="Documentos complementares">Documentos complementares</option>
              </select>
            </label>
            <label className="md:col-span-2 block">
              <span className="text-xs font-medium text-foreground">Versão</span>
              <input
                type="text"
                value={attachVer}
                onChange={(e) => setAttachVer(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono bg-card border border-input rounded-lg"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (!attachName.trim()) return;
                addContractAttachment(contract.id, {
                  nome: attachName.trim(),
                  categoria: attachCat,
                  versao: attachVer.trim() || 'v1.0',
                  tamanho: '950 KB',
                });
                setAttachName('');
              }}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Anexar</span>
            </button>
          </div>

          <table className="tabela w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="py-2 px-3">Arquivo</th>
                <th className="py-2 px-3">Categoria</th>
                <th className="py-2 px-3">Versão</th>
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3">Usuário</th>
                <th className="py-2 px-3 text-right">Tamanho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {contract.arquivos.map((arq) => (
                <tr key={arq.id}>
                  <td className="py-2.5 px-3 font-medium text-foreground">
                    {arq.nome}
                    <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                      (simulado local)
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground">{arq.categoria}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-foreground">{arq.versao}</td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground tabular-nums">
                    {formatDateBR(arq.dataUpload)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-muted-foreground">{arq.usuario}</td>
                  <td className="py-2.5 px-3 text-right text-xs text-muted-foreground tabular-nums">
                    {arq.tamanho}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: DOCUMENTOS CONTROLADOS */}
      {activeTab === 'documentos' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Documentos Controlados Vinculados
              </h2>
              <p className="text-xs text-muted-foreground">
                Apólices, ARTs, licenças e garantias com ciclo de vida próprio (renovação, substituição e baixa)
              </p>
            </div>
          </div>
          {contractDocs.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Nenhum documento controlado vinculado. Conclua uma obrigação documental na aba Obrigações para demonstrar a geração automática.
            </div>
          ) : (
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Documento</th>
                  <th className="py-2.5 px-4">Tipo</th>
                  <th className="py-2.5 px-4">Número</th>
                  <th className="py-2.5 px-4">Emissão</th>
                  <th className="py-2.5 px-4">Vencimento</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {contractDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-muted/50">
                    <td className="py-2.5 px-4 font-medium text-foreground">
                      {doc.documento}
                      {doc.obrigacaoOrigemId && (
                        <div className="text-xs text-primary">
                          Gerado automaticamente a partir de obrigação
                        </div>
                      )}
                      {doc.substituiDocumentoId && (
                        <div className="text-xs text-muted-foreground">
                          Substitui o Nº{' '}
                          {contractDocs.find((d) => d.id === doc.substituiDocumentoId)?.numero ?? '—'}
                        </div>
                      )}
                      {doc.substituidoPorDocumentoId && (
                        <div className="text-xs text-muted-foreground">
                          Substituído pelo Nº{' '}
                          {contractDocs.find((d) => d.id === doc.substituidoPorDocumentoId)?.numero ?? '—'}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground">{doc.tipo}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-foreground">{doc.numero}</td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground tabular-nums">
                      {formatDateBR(doc.emissao)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground tabular-nums">
                      {formatDateBR(doc.vencimento)}
                    </td>
                    <td className="py-2.5 px-4">
                      <SituacaoDoDocumento documento={doc} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(doc)}
                        className="px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12"
                      >
                        Gerenciar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 6: OBRIGAÇÕES */}
      {activeTab === 'obrigacoes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Obrigações Contratuais</h2>
              <p className="text-xs text-muted-foreground">
                Obrigações do Jurídico aparecem também em Controle &gt; Obrigações; tarefas operacionais de outros departamentos ficam apenas neste contrato.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewObrModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova obrigação</span>
            </button>
          </div>

          {/* Jurídico Obligations */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="px-5 py-3 bg-muted/50 border-b border-border text-xs font-semibold text-foreground">
              Obrigações de responsabilidade do Jurídico ({juridicoObligations.length})
            </div>
            {juridicoObligations.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Nenhuma obrigação jurídica registrada.
              </div>
            ) : (
              <table className="tabela w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                    <th className="py-2.5 px-4">Obrigação</th>
                    <th className="py-2.5 px-4">Responsável</th>
                    <th className="py-2.5 px-4">Prazo</th>
                    <th className="py-2.5 px-4">Periodicidade</th>
                    <th className="py-2.5 px-4">Situação</th>
                    <th className="py-2.5 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {juridicoObligations.map((obr) => {
                    const genDoc = obr.documentoGeradoId
                      ? controlledDocs.find((d) => d.id === obr.documentoGeradoId)
                      : null;
                    return (
                      <tr key={obr.id}>
                        <td className="py-3 px-4">
                          <div className="font-medium text-foreground">{obr.descricao}</div>
                          {obr.exigeDocumento && (
                            <div className="text-xs text-primary mt-0.5">
                              Exige documento: {obr.tipoDocumentoExigido}
                              {genDoc && ` → Gerado: ${genDoc.numero}`}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-foreground">{obr.responsavel}</td>
                        <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums">
                          {formatDateBR(obr.prazo)}
                        </td>
                        <td className="py-3 px-4 text-xs text-muted-foreground">{obr.periodicidade}</td>
                        <td className="py-3 px-4">
                          <SituacaoDaObrigacao obrigacao={obr} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          {obr.situacao !== 'Concluída' ? (
                            <button
                              type="button"
                              onClick={() => setSelectedObligation(obr)}
                              className="px-3 py-1.5 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
                            >
                              Executar / Concluir
                            </button>
                          ) : genDoc ? (
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(genDoc)}
                              className="text-xs font-medium text-primary hover:underline"
                            >
                              Abrir doc. gerado
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground/70">
                              Concluída em {formatDateBR(obr.dataConclusao)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Other Departments Obligations */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="px-5 py-3 bg-muted/50 border-b border-border text-xs font-semibold text-foreground">
              Obrigações operacionais de outros departamentos ({otherDeptObligations.length}) — Não exibidas na fila operacional do Jurídico
            </div>
            {otherDeptObligations.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Nenhuma obrigação de outro departamento registrada neste contrato.
              </div>
            ) : (
              <table className="tabela w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                    <th className="py-2.5 px-4">Obrigação</th>
                    <th className="py-2.5 px-4">Departamento</th>
                    <th className="py-2.5 px-4">Responsável</th>
                    <th className="py-2.5 px-4">Prazo</th>
                    <th className="py-2.5 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {otherDeptObligations.map((obr) => (
                    <tr key={obr.id}>
                      <td className="py-2.5 px-4 font-medium text-foreground">{obr.descricao}</td>
                      <td className="py-2.5 px-4 text-xs font-medium text-foreground">
                        {obr.departamento}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{obr.responsavel}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground tabular-nums">
                        {formatDateBR(obr.prazo)}
                      </td>
                      <td className="py-2.5 px-4">
                        <SituacaoDaObrigacao obrigacao={obr} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: REAJUSTES */}
      {activeTab === 'reajustes' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Histórico e Programação de Reajustes</h2>
          </div>
          {contractAdjustments.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Contrato sem programação de reajuste.
            </div>
          ) : (
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Índice</th>
                  <th className="py-2.5 px-4">Data-base</th>
                  <th className="py-2.5 px-4 text-right">Valor base</th>
                  <th className="py-2.5 px-4 text-right">Novo valor</th>
                  <th className="py-2.5 px-4">Situação</th>
                  <th className="py-2.5 px-4">Responsável</th>
                  <th className="py-2.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {contractAdjustments.map((adj) => (
                  <tr key={adj.id}>
                    <td className="py-2.5 px-4 font-medium text-foreground">
                      {adj.indice}
                      {adj.percentualAplicado ? ` (${adj.percentualAplicado}%)` : ''}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground tabular-nums">
                      {formatDateBR(adj.dataBase)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {formatCurrency(adj.valorAnterior)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                      {adj.valorNovo ? formatCurrency(adj.valorNovo) : '—'}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={adj.situacao} />
                    </td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground">{adj.responsavel}</td>
                    <td className="py-2.5 px-4 text-right">
                      {adj.situacao !== 'Concluído' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAdj(adj);
                            setAdjPerc('4.85');
                            setAdjStatus('Concluído');
                            setAdjObs('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary bg-primary/8 border border-primary/20 rounded-lg hover:bg-primary/12"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Formalizar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 8: CONTINUIDADE E ADITIVOS */}
      {activeTab === 'continuidade' && (
        <div className="space-y-5">
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-muted-foreground">Decisão de continuidade atual</div>
              <div className="flex items-center gap-2.5 mt-1">
                <StatusBadge status={contract.decisaoContinuidade} />
                {contract.decisaoContinuidadeNota && (
                  <span className="text-sm text-foreground">{contract.decisaoContinuidadeNota}</span>
                )}
              </div>
              {originContinuityContract && (
                <div className="text-xs text-muted-foreground mt-2">
                  Originado da continuidade do contrato:{' '}
                  <button
                    type="button"
                    onClick={() => openContract(originContinuityContract.id)}
                    className="font-mono text-primary hover:underline"
                  >
                    {originContinuityContract.numero}
                  </button>
                </div>
              )}
              {successorContracts.length > 0 && (
                <div className="text-xs text-muted-foreground mt-1">
                  Substituído pelo novo contrato:{' '}
                  {successorContracts.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => openContract(sc.id)}
                      className="font-mono text-primary hover:underline mr-2"
                    >
                      {sc.numero}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {contract.processoEncerramento && (
                <button
                  type="button"
                  onClick={() => setClosureOpen(true)}
                  className="px-3.5 py-2 text-xs font-medium text-atencao-forte bg-atencao-suave border border-atencao/45 rounded-xl hover:bg-atencao/15"
                >
                  Abrir Checklist de Encerramento
                </button>
              )}
              {!finalizado && (
                <button
                  type="button"
                  onClick={() => setContinuityOpen(true)}
                  className="px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
                >
                  Iniciar Análise de Continuidade
                </button>
              )}
            </div>
          </div>

          {/* Aditivos: cada um com tramitação própria, vinculada a este contrato */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border">
              <h2 className="text-sm font-semibold text-foreground">Termos aditivos e tramitação</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                O aditivo é uma atualização formal deste contrato: tramita aqui, sem passar por Pendentes, e só
                altera o contrato quando é assinado.
              </p>
            </div>
            {contract.aditivos.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Nenhum termo aditivo vinculado a este contrato.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {contract.aditivos.map((ad) => {
                  const idx = ETAPAS_DO_ADITIVO.indexOf(ad.situacaoFormalizacao);
                  const proxima = idx >= 0 ? ETAPAS_DO_ADITIVO[idx + 1] : undefined;
                  return (
                    <div key={ad.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">{ad.identificacao}</span>
                            <StatusBadge status={ad.situacaoFormalizacao} />
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {ad.finalidade} · {ad.objeto}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Documento da negociação:{' '}
                            <strong className="font-medium text-foreground">
                              {ad.tipoDocumento || 'não definido'}
                            </strong>
                            {ad.documentoNegociacao && (
                              <span className="font-mono"> · {ad.documentoNegociacao}</span>
                            )}
                            <span> · Aditivo: </span>
                            <span className="font-mono">{ad.documentoVinculado}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Iniciado em {formatDateBR(ad.dataRegistro)} por {ad.responsavel}
                            {ad.novaDataTermino && ad.finalidade === 'Renovação de prazo'
                              ? ` · Nova data de término prevista: ${formatDateBR(ad.novaDataTermino)}`
                              : ''}
                            {ad.novoValor ? ` · Novo valor previsto: ${formatCurrency(ad.novoValor)}` : ''}
                          </div>
                        </div>
                        {proxima && (
                          <button
                            type="button"
                            onClick={() => advanceAddendum(contract.id, ad.id, proxima)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90 shrink-0"
                          >
                            <span>
                              {proxima === 'Assinado' ? 'Registrar assinatura' : `Avançar para ${proxima}`}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {idx >= 0 && (
                        <CaminhoDeEtapas
                          rotulo={`Tramitação de ${ad.identificacao}`}
                          etapas={ETAPAS_DO_ADITIVO.map((etapa, i) => ({
                            nome: etapa,
                            estado:
                              i < idx || (i === idx && etapa === 'Assinado')
                                ? 'feita'
                                : i === idx
                                ? 'atual'
                                : 'falta',
                          }))}
                        />
                      )}
                      {ad.situacaoFormalizacao === 'Assinado' && (
                        <div className="p-3 bg-bom-suave/60 border border-bom/25 rounded-lg text-xs text-bom-forte">
                          Assinado{ad.dataAssinatura ? ` em ${formatDateTimeBR(ad.dataAssinatura)}` : ''}. Alterações
                          aplicadas ao contrato: {ad.alteracoesAplicadas || 'não registradas'}
                        </div>
                      )}
                      {(ad.historico || []).length > 0 && (
                        <div className="text-xs divide-y divide-border/60">
                          {(ad.historico || []).map((h) => (
                            <div key={h.id} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                              <div>
                                <span className="font-medium text-foreground">{h.acao}</span>
                                {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
                              </div>
                              <span className="text-muted-foreground/70 tabular-nums">
                                {h.usuario} · {formatDateTimeBR(h.data)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Versões da proposta recebidas pelo Jurídico para este mesmo registro */}
          {(contract.versoesPropostaRecebidas || []).length > 0 && (
            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
              <h2 className="text-sm font-semibold text-foreground mb-3">Versões da proposta recebidas</h2>
              <div className="divide-y divide-border/60 text-xs">
                {(contract.versoesPropostaRecebidas || []).map((v) => (
                  <div key={`${v.versao}-${v.data}`} className="py-2 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="font-mono font-medium text-foreground">
                        {originProposal ? `${originProposal.numero} ` : ''}
                        {v.versao}
                      </span>
                      <span className="text-muted-foreground"> — {formatCurrency(v.valorTotal)}</span>
                    </div>
                    <span className="text-muted-foreground/70 tabular-nums">
                      {v.usuario || '—'} · {v.data ? formatDateTimeBR(v.data) : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Períodos de congelamento (renegociação) */}
          {(contract.congelamentos || []).length > 0 && (
            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
              <h2 className="text-sm font-semibold text-foreground mb-3">Períodos de congelamento</h2>
              <div className="divide-y divide-border/60 text-xs">
                {(contract.congelamentos || []).map((p) => (
                  <div key={p.id} className="py-2 space-y-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-medium text-foreground">
                        {formatDateTimeBR(p.inicio)} → {p.fim ? formatDateTimeBR(p.fim) : 'em andamento'}
                      </span>
                      <span className="text-muted-foreground/70">
                        {p.iniciadoPor}
                        {p.encerradoPor ? ` · retorno: ${p.encerradoPor}` : ''}
                      </span>
                    </div>
                    <div className="text-muted-foreground">
                      {p.motivo ? `${p.motivo}: ` : ''}
                      {p.justificativa}
                      {p.versaoProposta ? ` · Versão congelada: ${p.versaoProposta}` : ''}
                      {p.versaoRetorno ? ` · Versão de retorno: ${p.versaoRetorno}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Histórico completo do contrato */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <h2 className="text-sm font-semibold text-foreground mb-3">Histórico do Contrato</h2>
            <div className="divide-y divide-border/60 text-xs">
              {contract.historico.map((h) => (
                <div key={h.id} className="py-2 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-medium text-foreground">{h.acao}</span>
                    {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
                  </div>
                  <span className="text-muted-foreground/70 tabular-nums">
                    {h.usuario} · {formatDateTimeBR(h.data)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal
        open={renegociacaoAberta}
        onClose={() => setRenegociacaoAberta(false)}
        title="Encaminhar Contrato para Renegociação Comercial"
        subtitle={`${displayCode} · ${contract.titulo}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRenegociacaoAberta(false)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!motivoRenegociacao || !justificativaRenegociacao.trim()}
              onClick={() => {
                sendContractToRenegotiation(contract.id, motivoRenegociacao, justificativaRenegociacao);
                setRenegociacaoAberta(false);
              }}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90 disabled:opacity-50"
            >
              Congelar contrato e devolver ao Comercial
            </button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-3">
            <div>
              <dt className="text-xs text-muted-foreground">Número da solicitação</dt>
              <dd className="font-mono font-medium text-foreground">{contract.numeroSolicitacao || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Proposta vinculada</dt>
              <dd className="font-mono font-medium text-foreground">
                {originProposal
                  ? `${originProposal.numero} · ${contract.propostaVersaoAprovada || originProposal.versao}`
                  : '—'}
              </dd>
            </div>
          </dl>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Motivo da renegociação *</span>
            <select
              value={motivoRenegociacao}
              onChange={(e) => setMotivoRenegociacao(e.target.value)}
              className="mt-1 w-full px-3 h-10 py-2 text-sm bg-card border border-input rounded-xl"
            >
              <option value="">Selecione o motivo</option>
              {MOTIVOS_DE_RENEGOCIACAO.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Justificativa detalhada *</span>
            <textarea
              rows={4}
              value={justificativaRenegociacao}
              onChange={(e) => setJustificativaRenegociacao(e.target.value)}
              placeholder="Pontos que precisam ser renegociados com o cliente."
              className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            O contrato fica <strong>Congelado</strong> em Pendentes, a contagem do período é suspensa e a análise
            jurídica fica bloqueada. A proposta volta ao CRM como <strong>Necessário reavaliação</strong>. Quando o
            Comercial aprovar e reencaminhar a nova versão, este mesmo registro volta para Solicitação pendente.
          </p>
        </div>
      </Modal>

      <ContractFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        defaultPartyType={contract.tipoParte}
        editingContract={contract}
      />

      <ContractFormModal
        open={Boolean(newContractOriginId)}
        onClose={() => setNewContractOriginId(null)}
        defaultPartyType={contract.tipoParte}
        presetContinuityOriginId={newContractOriginId}
      />

      <ContinuityAnalysisModal
        open={continuityOpen}
        onClose={() => setContinuityOpen(false)}
        contractId={contract.id}
        onChooseNewContract={(originId) => setNewContractOriginId(originId)}
        onChooseOpenClosure={() => setClosureOpen(true)}
      />

      <ClosureChecklistModal
        open={closureOpen}
        onClose={() => setClosureOpen(false)}
        contractId={contract.id}
      />

      <ObligationCompleteModal
        open={Boolean(selectedObligation)}
        onClose={() => setSelectedObligation(null)}
        obligation={selectedObligation}
      />

      <ControlledDocModal
        open={Boolean(selectedDoc)}
        onClose={() => setSelectedDoc(null)}
        doc={selectedDoc}
      />

      {/* New Obligation Modal */}
      <Modal
        open={newObrModal}
        onClose={() => setNewObrModal(false)}
        title="Cadastrar Obrigação Contratual"
        subtitle={displayCode}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setNewObrModal(false)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="new-obr-form"
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl"
            >
              Salvar obrigação
            </button>
          </>
        }
      >
        <form id="new-obr-form" onSubmit={handleAddObligationSubmit} className="space-y-3.5">
          <label className="block">
            <span className="text-xs font-medium text-foreground">Descrição da obrigação *</span>
            <input
              type="text"
              value={obrDesc}
              onChange={(e) => setObrDesc(e.target.value)}
              placeholder="Ex.: Providenciar renovação de seguro garantia"
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-foreground">Departamento responsável</span>
              <select
                value={obrDept}
                onChange={(e) => setObrDept(e.target.value as ObligationDepartment)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="Jurídico">Jurídico</option>
                <option value="Engenharia">Engenharia</option>
                <option value="Operações">Operações</option>
                <option value="Financeiro">Financeiro</option>
                <option value="Comercial">Comercial</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Responsável</span>
              <select
                value={obrResp}
                onChange={(e) => setObrResp(e.target.value)}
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
              <span className="text-xs font-medium text-foreground">Prazo</span>
              <input
                type="date"
                value={obrPrazo}
                onChange={(e) => setObrPrazo(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Periodicidade</span>
              <select
                value={obrPer}
                onChange={(e) =>
                  setObrPer(e.target.value as ContractObligation['periodicidade'])
                }
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="Única">Única</option>
                <option value="Mensal">Mensal</option>
                <option value="Trimestral">Trimestral</option>
                <option value="Anual">Anual</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={obrExigeDoc}
              onChange={(e) => setObrExigeDoc(e.target.checked)}
            />
            <span>Exige emissão/anexo de Documento Controlado ao concluir</span>
          </label>
          {obrExigeDoc && (
            <label className="block">
              <span className="text-xs font-medium text-foreground">Tipo de documento exigido</span>
              <select
                value={obrTipoDoc}
                onChange={(e) => setObrTipoDoc(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="Apólice de Seguro">Apólice de Seguro</option>
                <option value="ART">ART</option>
                <option value="Licença Técnica">Licença Técnica</option>
                <option value="Garantia Contratual">Garantia Contratual</option>
                <option value="Certidão / Alvará">Certidão / Alvará</option>
              </select>
            </label>
          )}
        </form>
      </Modal>

      {/* Formalize adjustment modal */}
      <Modal
        open={Boolean(editingAdj)}
        onClose={() => setEditingAdj(null)}
        title="Analisar e Formalizar Reajuste"
        subtitle={editingAdj ? `${displayCode} · Índice ${editingAdj.indice}` : ''}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingAdj(null)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="adj-form"
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl"
            >
              Salvar reajuste
            </button>
          </>
        }
      >
        {editingAdj && (
          <form id="adj-form" onSubmit={handleSaveAdj} className="space-y-3.5">
            <div className="text-xs text-muted-foreground p-3 bg-muted/50 border border-border rounded-md">
              Valor atual: <strong className="font-mono">{formatCurrency(editingAdj.valorAnterior)}</strong> ·
              Data-base: <strong>{formatDateBR(editingAdj.dataBase)}</strong>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-foreground">Percentual (%)</span>
                <input
                  type="number"
                  step="0.01"
                  value={adjPerc}
                  onChange={(e) => setAdjPerc(e.target.value)}
                  className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Situação</span>
                <select
                  value={adjStatus}
                  onChange={(e) =>
                    setAdjStatus(e.target.value as ContractAdjustment['situacao'])
                  }
                  className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                >
                  <option value="Pendente de análise">Pendente de análise</option>
                  <option value="Em formalização">Em formalização</option>
                  <option value="Concluído">Concluído (aplicar ao contrato)</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Observação / Instrumento</span>
              <input
                type="text"
                value={adjObs}
                onChange={(e) => setAdjObs(e.target.value)}
                placeholder="Ex.: Apostilamento nº 01/2026"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
          </form>
        )}
      </Modal>
    </div>
  );
};
