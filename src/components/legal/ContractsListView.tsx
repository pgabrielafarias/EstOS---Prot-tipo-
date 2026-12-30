import React, { useEffect, useMemo, useState } from 'react';
import { Eye, FileSignature, Plus, Search, Truck, UserCheck, Users, X } from 'lucide-react';
import { ContractExpiryFilter, useEstOS } from '../../context/EstOSContext';
import {
  Contract,
  ContractAdjustment,
  ContractPartyType,
  ContractStatus,
  GroupCompany,
  Proposal,
} from '../../types/estos';
import {
  daysUntil,
  empresasParaFiltro,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  hasValidDate,
  rotuloDaEmpresa,
  totaisDoContrato,
} from '../../utils/formatters';
import { SituacaoDoContrato } from './SituacaoDoContrato';
import { situacoesOperacionais } from '../../utils/situacaoOperacional';
import { ValoresPorMoeda } from '../ui/ValoresPorMoeda';
import { Selo } from '../ui/Selo';
import { EstadoVazio } from '../ui/EstadoVazio';
import { CadastroComplementarModal } from './CadastroComplementarModal';
import { ContractFormModal } from './ContractFormModal';
import { SituacaoDoAditivo } from './SituacaoDoAditivo';
import { empresasVinculadasDoContrato, propostasDoContrato } from '../../utils/propostasVinculadas';
import {
  aditivoAguardaAssuncao,
  aditivoEmPendentes,
  cadastroPendente,
  SITUACOES_DE_SUPRIMENTOS,
  SITUACOES_GESTAO,
  SITUACOES_PENDENTES,
} from '../../utils/situacoesDoContrato';
import { contratoDeSuprimentos } from '../../utils/validacaoDeMinuta';
import { complementarPendente, progressoDoComplementar, usaCadastroComplementar } from '../../utils/cadastroComplementar';
import { dataPrevistaDoReajuste, reajusteNaoIniciado } from '../../utils/reajustes';
import {
  alertasDeControle,
  temPrazoDefinido,
  TOM_DA_SITUACAO_DO_PRAZO,
} from '../../utils/prazosDeControle';
import { Botao } from '../ui/Botao';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { SeloDaValidacaoDoContrato } from './ValidacaoDeMinuta';

// D-119: andamento do cadastro complementar na linha da Gestão de Contratos e, na D-128, na de Suprimentos
const CadastroComplementarDaLinha: React.FC<{ contrato: Contract; onAbrir: () => void }> = ({ contrato, onAbrir }) => {
  if (!complementarPendente(contrato)) {
    return <div className="mt-1 text-xs text-bom-forte">Cadastro complementar concluído</div>;
  }
  const { feitos, total } = progressoDoComplementar(contrato);
  return (
    <div className="mt-1 text-xs">
      <button type="button" onClick={onAbrir} className="text-left font-medium text-primary hover:underline">
        Realizar cadastro complementar
      </button>
      <div className="text-muted-foreground tabular-nums">
        {feitos} de {total} obrigatórios
      </div>
    </div>
  );
};

function matchesExpiryBucket(
  dataTermino: string,
  situacao: ContractStatus,
  bucket: ContractExpiryFilter
): boolean {
  if (bucket === 'todos') return true;
  if (
    situacao === 'Encerrado' ||
    situacao === 'Cancelado' ||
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

// Coluna "Alertas de controle" da Gestão de Contratos: um selo por prazo vencido (vermelho) ou
// próximo (laranja); "Nenhum alerta" em verde quando os prazos definidos estão em dia e cinza quando
// nenhum prazo está definido ou o contrato está encerrado. Não substitui a coluna Situação.
// Reajuste (pedido de 18/12/2026): o alerta de reajuste próximo mostra a data prevista (D-117: o vencido, não). D-101: o processo não começa
// pela lista (só no registro do contrato e no Controle). D-102: o alerta vem só do reajuste ainda não
// iniciado; o reajuste em negociação deixa de ser alerta de início (o "Acompanhar" da D-101 saiu daqui).
const AlertasDeControleDaLinha: React.FC<{
  contrato: Contract;
  adjustments: ContractAdjustment[];
}> = ({ contrato, adjustments }) => {
  // D-102: o alerta vem do reajuste ainda não iniciado mais antigo; o em negociação não é mais alerta de início
  const previsto = adjustments
    .filter((a) => a.contratoId === contrato.id && reajusteNaoIniciado(a))
    .sort((a, b) => dataPrevistaDoReajuste(a).localeCompare(dataPrevistaDoReajuste(b)))[0];
  const dataDoReajuste = previsto ? dataPrevistaDoReajuste(previsto) : undefined;
  const alertas = alertasDeControle(contrato, adjustments);
  // D-115: só aviso, enquanto houver termo aditivo em Pendente de assinatura; a assinatura é concluída em Controle ›
  // Aditivos ou no registro do contrato
  const aguardandoAssinatura = contrato.aditivos.filter((a) => a.situacaoFormalizacao === 'Pendente de assinatura');
  const seloDeAssinatura = aguardandoAssinatura.length > 0 && (
    <Selo tom="atencao" title={`Termo aditivo aguardando assinatura: ${aguardandoAssinatura.map((a) => a.identificacao).join(', ')}. Concluir em Controle › Aditivos ou na aba Continuidade e aditivos do contrato.`}>
      Aditivo a assinar
    </Selo>
  );
  if (alertas.length === 0 && seloDeAssinatura) return <div className="flex flex-col items-start gap-1">{seloDeAssinatura}</div>;
  if (alertas.length === 0) {
    return temPrazoDefinido(contrato, adjustments) ? (
      <Selo tom="bom">Nenhum alerta</Selo>
    ) : (
      <Selo tom="neutro">{contrato.situacao === 'Encerrado' || contrato.situacao === 'Cancelado' ? 'Não aplicável' : 'Sem prazos definidos'}</Selo>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1">
      {seloDeAssinatura}
      {alertas.map((a) =>
        a.tipo === 'reajuste' && dataDoReajuste ? (
          <div key={a.tipo} className="flex flex-col items-start gap-0.5">
            <Selo tom={TOM_DA_SITUACAO_DO_PRAZO[a.situacao]}>{a.rotulo}</Selo>
            {/* D-117: "Reajuste vencido" aparece sem a data */}
            {a.situacao !== 'vencido' && (
              <span className="text-[11px] text-muted-foreground tabular-nums">{formatDateBR(dataDoReajuste)}</span>
            )}
          </div>
        ) : (
          <Selo key={a.tipo} tom={TOM_DA_SITUACAO_DO_PRAZO[a.situacao]}>
            {a.rotulo}
          </Selo>
        )
      )}
    </div>
  );
};

// D-97: coluna "Empresas vinculadas": a empresa representante e, abaixo, as coligadas do contrato (mesma regra
// do registro do contrato); "Nenhuma" quando não há coligadas. D-131: igual na Gestão de Contratos, em Pendentes e em
// Suprimentos, no lugar de "Contratante (EstOS)", que repetia a representante.
const EmpresasVinculadasDaLinha: React.FC<{ contrato: Contract; proposals: Proposal[] }> = ({
  contrato,
  proposals,
}) => {
  const { representantes, coligadas } = empresasVinculadasDoContrato(contrato, proposals);
  const nomes = (lista: GroupCompany[]) => lista.filter(Boolean).join(', ');
  return (
    <dl className="space-y-1.5">
      <div>
        <dt className="text-[11px] font-medium text-muted-foreground">Representante</dt>
        <dd className="font-medium text-foreground">{nomes(representantes) || '—'}</dd>
      </div>
      <div>
        <dt className="text-[11px] font-medium text-muted-foreground">Coligadas</dt>
        {coligadas.length > 0 ? (
          <dd className="text-foreground">{nomes(coligadas)}</dd>
        ) : (
          <dd className="text-muted-foreground/70 italic">Nenhuma</dd>
        )}
      </div>
    </dl>
  );
};

// Jurídico › Contratos usa esta lista em duas telas, e o status decide em qual o contrato aparece
// (regra única em utils/situacoesDoContrato):
// - Pendentes: da solicitação do Comercial até "Em análise do cliente"; na aba Fornecedores,
//   "Cadastrar contrato" abre o mesmo cadastro manual da Gestão (D-89);
// - Gestão de Contratos: a partir de "Pendente de assinatura".
// D-123: Suprimentos › Contratos de Fornecedores usa a mesma lista, só com os contratos que Suprimentos gere, em todas as
// etapas, e com o resultado da validação jurídica da minuta.

export const ContractsListView: React.FC<{ modo: 'pendentes' | 'gestao' | 'suprimentos' }> = ({ modo }) => {
  const {
    contracts: todosOsContratos,
    proposals,
    opportunities,
    adjustments,
    nav,
    navigateTo,
    openContract,
    openProposal,
    openClient,
    openSupplier,
    assumeContractRequest,
    assumirAditivo,
    clearPendingProposalForContract,
    limparCadastroDaSolicitacao,
    podeOperarContratos,
  } = useEstOS();

  const pendentes = modo === 'pendentes';
  const suprimentos = modo === 'suprimentos';
  const contracts = useMemo(
    () => (suprimentos ? todosOsContratos.filter(contratoDeSuprimentos) : todosOsContratos),
    [todosOsContratos, suprimentos]
  );
  const activeTab: ContractPartyType = suprimentos ? 'Fornecedor' : nav.contractsTab;
  // "Ofício em negociação" só existe para fornecedor.
  const situacoesDaTela = (pendentes ? SITUACOES_PENDENTES : suprimentos ? SITUACOES_DE_SUPRIMENTOS : SITUACOES_GESTAO).filter(
    (s) => activeTab !== 'Cliente' || s !== 'Ofício em negociação'
  );
  // D-116: com dois processos ativos, o contrato aparece nas duas situações
  const temSituacao = (c: Contract, s: ContractStatus) => situacoesOperacionais(c, adjustments).includes(s);
  const doRecorte = (c: (typeof contracts)[number]) => situacoesDaTela.includes(c.situacao);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ContractStatus>('Todos');
  const [companyFilter, setCompanyFilter] = useState<'Todas' | GroupCompany>('Todas');
  const [typeFilter, setTypeFilter] = useState<string>('Todos');
  const [expiryFilter, setExpiryFilter] = useState<ContractExpiryFilter>('todos');
  const [modalOpen, setModalOpen] = useState(false);
  // Solicitação pendente: o cadastro abre na janela do contrato, sobre esta lista (sem página de detalhes)
  const [cadastroId, setCadastroId] = useState<string | null>(null);
  const solicitacaoEmCadastro = cadastroId ? contracts.find((c) => c.id === cadastroId) || null : null;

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

  // Pedido vindo de outra tela (links do CRM, proposta, cliente): abre a janela ao chegar em Pendentes
  useEffect(() => {
    if (nav.cadastroDaSolicitacaoId) {
      setCadastroId(nav.cadastroDaSolicitacaoId);
      limparCadastroDaSolicitacao();
    }
  }, [nav.cadastroDaSolicitacaoId]);

  // Sequência obrigatória: Solicitação pendente só pode ser assumida (nada abre); assumida com o
  // cadastro pendente abre a janela de cadastro; com o cadastro feito, abre o registro do contrato.
  // openContract recusa o perfil Comercial; o atalho direto para a janela também respeita a permissão.
  const abrirRegistro = (ct: Contract) => {
    if (ct.situacao === 'Solicitação pendente') return;
    if (cadastroPendente(ct) && podeOperarContratos) setCadastroId(ct.id);
    else openContract(ct.id);
  };
  const rotuloDeAbrir = (ct: Contract) =>
    cadastroPendente(ct) ? 'Abrir cadastro' : ct.situacao === 'Em análise' ? 'Abrir registro do contrato' : 'Abrir';

  // D-119: cadastro complementar aberto pela linha do contrato em "Pendente de assinatura"
  const [complementarId, setComplementarId] = useState<string | null>(null);
  const contratoDoComplementar = contracts.find((c) => c.id === complementarId);

  const handleCloseModal = () => {
    setModalOpen(false);
    if (nav.pendingProposalIdForContract) {
      clearPendingProposalForContract();
    }
  };

  const baseMatches = (c: (typeof contracts)[number]) => {
    const q = search.trim().toLowerCase();
    const matchesStatus = statusFilter === 'Todos' || temSituacao(c, statusFilter);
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
      propostasDoContrato(c).some((v) =>
        (proposals.find((p) => p.id === v.propostaId)?.numero || '').toLowerCase().includes(q)
      ) ||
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
    () => contracts.filter((c) => c.tipoParte === activeTab && baseMatches(c)),
    [contracts, adjustments, modo, activeTab, search, statusFilter, companyFilter, typeFilter, expiryFilter]
  );

  // Termos aditivos encaminhados da aba atual (D-112: os não encaminhados ficam em Controle › Aditivos)
  const demandasDeAditivo = pendentes
    ? contracts
        .filter((c) => c.tipoParte === activeTab)
        .flatMap((c) => c.aditivos.filter(aditivoEmPendentes).map((aditivo) => ({ contrato: c, aditivo })))
    : [];

  const switchPartyTab = (tab: ContractPartyType) => {
    navigateTo(pendentes ? 'juridico-pendentes' : 'juridico-contratos', {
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
        titulo={pendentes ? 'Pendentes' : suprimentos ? 'Contratos de Fornecedores' : 'Gestão de Contratos'}
        descricao={
          pendentes
            ? 'Contratos em tramitação, da solicitação do Comercial até a análise do cliente'
            : suprimentos
            ? 'Contratos cadastrados e geridos por Suprimentos, com a validação jurídica da minuta'
            : 'Assinatura, vigência e acervo contratual'
        }
        acoes={
          pendentes ? (
            // D-89: em Pendentes, só na aba Fornecedores; abre o mesmo cadastro manual da Gestão de Contratos
            activeTab === 'Fornecedor' ? (
              <Botao variante="laranja" tamanho="grande" onClick={() => setModalOpen(true)}>
                <Plus />
                <span>Cadastrar contrato</span>
              </Botao>
            ) : undefined
          ) : (
          <Botao variante="laranja" tamanho="grande" onClick={() => setModalOpen(true)}>
            <Plus />
            <span>
              {activeTab === 'Cliente' ? 'Novo contrato de cliente' : 'Novo contrato de fornecedor'}
            </span>
          </Botao>
          )
        }
        abas={suprimentos ? undefined : (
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
        )}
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
              placeholder={pendentes ? `Buscar ${activeTab === 'Cliente' ? 'pendentes de clientes' : 'pendentes de fornecedores'} por nº, solicitação, proposta, objeto ou parte...` : `Buscar ${activeTab === 'Cliente' ? 'contratos de clientes' : 'contratos de fornecedores'} por nº, solicitação, proposta, objeto ou parte...`}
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
            {empresasParaFiltro(contracts.map((c) => c.empresaGrupo)).map((c) => (
              <option key={c} value={c}>
                {rotuloDaEmpresa(c)}
              </option>
            ))}
          </select>
        </div>

        {/* Status quick-filter pills with clear differentiation of Solicitação pendente / Em análise */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/60">
          {(['Todos', ...situacoesDaTela] as const).map((st) => {
            const daTela = contracts.filter((c) => c.tipoParte === activeTab && doRecorte(c));
            const count = st === 'Todos' ? daTela.length : daTela.filter((c) => temSituacao(c, st)).length;
            const active = statusFilter === st;
            const isPendingAlert =
              (st === 'Solicitação pendente' || st === 'Informações pendentes') && count > 0;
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
            titulo={pendentes ? 'Nenhum contrato pendente encontrado' : 'Nenhum contrato encontrado'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela tabela-compacta w-full border-collapse text-left [--respiro-da-coluna:5px]">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-3 px-4">Número</th>
                  <th className="py-3 px-4">Objeto</th>
                  <th className="py-3 px-4">
                    {activeTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}
                  </th>
                  {activeTab === 'Cliente' && <th className="py-3 px-4">Proposta de origem</th>}
                  <th className="py-3 px-4">Empresas vinculadas</th>
                  <th className="py-3 px-4 text-right">Valor</th>
                  <th className="py-3 px-4">Vigência</th>
                  <th className="py-3 px-4">{suprimentos ? 'Gestor' : 'Responsável'}</th>
                  <th className="py-3 px-4">Situação</th>
                  {suprimentos && <th className="py-3 px-4">Validação jurídica</th>}
                  {!pendentes && <th className="py-3 px-4">Alertas de controle</th>}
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
                  // A cor da identificação acompanha o status, não o tipo do registro (SOL ou CT):
                  // amarelo enquanto aguarda (Solicitação pendente, Informações pendentes),
                  // cinza no Congelado (mesmo tom do selo) e azul nas demais etapas.
                  const corDaIdentificacao =
                    ct.situacao === 'Solicitação pendente' || ct.situacao === 'Informações pendentes'
                      ? 'text-atencao-forte'
                      : ct.situacao === 'Congelado'
                        ? 'text-muted-foreground'
                        : 'text-primary';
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
                        {ct.situacao === 'Solicitação pendente' ? (
                          <span className={`font-semibold ${corDaIdentificacao}`}>{displayCode}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => abrirRegistro(ct)}
                            className={`font-semibold hover:underline ${corDaIdentificacao}`}
                          >
                            {displayCode}
                          </button>
                        )}
                        {isRequestOnly ? (
                          <div className={`font-sans text-xs mt-0.5 ${corDaIdentificacao}`}>
                            {ct.contratoOrigemContinuacaoId ? 'Novo contrato' : ct.dataEncaminhamento ? 'Solicitação CRM' : 'Cadastro manual'} · Aguardando nº
                          </div>
                        ) : ct.numeroSolicitacao ? (
                          <div className="font-sans text-xs text-muted-foreground/70 mt-0.5">
                            Solic.: {ct.numeroSolicitacao}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 font-medium text-foreground max-w-[260px]">
                        {ct.situacao === 'Solicitação pendente' ? (
                          <span>{ct.titulo}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => abrirRegistro(ct)}
                            className="text-left hover:text-primary"
                          >
                            {ct.titulo}
                          </button>
                        )}
                        <div className="text-xs text-muted-foreground">
                          {ct.tipoContrato || (suprimentos ? 'Tipo contratual a definir' : 'Tipo contratual a definir pelo Jurídico')}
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
                      {activeTab === 'Cliente' && (
                        <td className="py-3 px-4 text-xs">
                          {originProp ? (
                            <div>
                              <button
                                type="button"
                                onClick={() => openProposal(originProp.id)}
                                className="text-left font-mono text-primary hover:underline"
                              >
                                {originProp.numero} ({ct.propostaVersaoAprovada || originProp.versao})
                              </button>
                              {/* D-88: demais propostas vinculadas ao mesmo contrato */}
                              {propostasDoContrato(ct).length > 1 && (
                                <span
                                  className="ml-1 text-muted-foreground"
                                  title={propostasDoContrato(ct)
                                    .map((v) => proposals.find((p) => p.id === v.propostaId)?.numero)
                                    .filter(Boolean)
                                    .join(', ')}
                                >
                                  +{propostasDoContrato(ct).length - 1}
                                </span>
                              )}
                              {originOpp && (
                                <div className="text-xs text-muted-foreground font-mono">
                                  {originOpp.codigo}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground/70">Legado / Direto</span>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-4 text-xs">
                        <EmpresasVinculadasDaLinha contrato={ct} proposals={proposals} />
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium text-foreground tabular-nums whitespace-nowrap">
                        <ValoresPorMoeda totais={totaisDoContrato(ct)} className="items-end" />
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums">
                        {/* D-97: início e término em duas linhas, para a tabela caber sem rolagem lateral */}
                        {hasValidityDates ? (
                          <div className="whitespace-nowrap">
                            <div>{formatDateBR(ct.dataInicio)}</div>
                            <div>a {formatDateBR(ct.dataTermino)}</div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/70 italic">Vigência a definir</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-foreground">
                        {(suprimentos ? ct.gestorOperacional : ct.responsavelJuridico) || (
                          <span className="text-muted-foreground/70 italic">{suprimentos ? 'A definir' : 'Aguardando assunção'}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <SituacaoDoContrato contrato={ct} />
                        {!pendentes && ct.situacao === 'Pendente de assinatura' && usaCadastroComplementar(ct) && (
                          <CadastroComplementarDaLinha contrato={ct} onAbrir={() => setComplementarId(ct.id)} />
                        )}
                      </td>
                      {suprimentos && (
                        <td className="py-3 px-4">
                          <SeloDaValidacaoDoContrato contratoId={ct.id} />
                        </td>
                      )}
                      {!pendentes && (
                        <td className="py-3 px-4">
                          <AlertasDeControleDaLinha
                            contrato={ct}
                            adjustments={adjustments}
                          />
                        </td>
                      )}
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
                          {/* Solicitação pendente: só "Assumir" (não abre cadastro nem registro) */}
                          {ct.situacao !== 'Solicitação pendente' && (
                            <button
                              type="button"
                              onClick={() => abrirRegistro(ct)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-foreground bg-card border border-border rounded-lg hover:bg-muted/50"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{rotuloDeAbrir(ct)}</span>
                            </button>
                          )}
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

      {/* Pedido de 18/12/2026: termos aditivos em Em análise, Em elaboração ou Em análise do cliente aparecem
          em Pendentes como demanda do contrato original (sem criar outro contrato). */}
      {pendentes && demandasDeAditivo.length > 0 && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Termos aditivos em tramitação</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Termos aditivos encaminhados para análise jurídica, até a análise do cliente. É preciso assumir a
              responsabilidade antes da análise; depois, "Abrir" leva ao termo, na aba Continuidade e aditivos do contrato.
              Em Pendente de assinatura, o termo aditivo é concluído em Controle › Aditivos ou no registro do contrato.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-3 px-4">Contrato de origem</th>
                  <th className="py-3 px-4">{activeTab === 'Cliente' ? 'Cliente' : 'Fornecedor'}</th>
                  <th className="py-3 px-4">Termo aditivo</th>
                  <th className="py-3 px-4">Documento de origem</th>
                  <th className="py-3 px-4">Situação do aditivo</th>
                  <th className="py-3 px-4">Entrada</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {demandasDeAditivo.map(({ contrato: ct, aditivo: ad }) => {
                  // D-106: aqui só se assume, consulta e abre; nenhuma etapa avança ou retorna por esta tela. Antes de
                  // assumir, só "Assumir" (como a solicitação pendente de contrato novo).
                  const aguardaAssuncao = aditivoAguardaAssuncao(ad);
                  return (
                  <tr key={ad.id}>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-mono font-medium text-foreground">{getContractDisplayCode(ct)}</div>
                      <div className="mt-1 text-[11px] text-muted-foreground">Situação do contrato</div>
                      <SituacaoDoContrato contrato={ct} />
                    </td>
                    <td className="py-3 px-4 text-xs text-foreground">
                      {ct.tipoParte === 'Cliente' ? ct.contratanteNome : ct.contratadaNome}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-medium text-foreground">{ad.identificacao}</div>
                      <div className="text-muted-foreground">{ad.finalidade}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="text-foreground">{ad.tipoDocumento || '—'}</div>
                      {ad.documentoNegociacao && (
                        <div className="font-mono text-[11px] text-muted-foreground">{ad.documentoNegociacao}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <SituacaoDoAditivo aditivo={ad} />
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums">{formatDateBR(ad.dataRegistro)}</td>
                    <td className="py-3 px-4 text-xs text-foreground">
                      {ad.assumidoPor ? (
                        <>
                          <div>{ad.assumidoPor}</div>
                          {ad.dataAssuncao && (
                            <div className="text-muted-foreground tabular-nums">{formatDateTimeBR(ad.dataAssuncao)}</div>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground/70 italic">Sem responsável</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        {aguardaAssuncao ? (
                          <Botao variante="principal" tamanho="pequeno" onClick={() => assumirAditivo(ct.id, ad.id)}>
                            <UserCheck />
                            Assumir responsabilidade
                          </Botao>
                        ) : (
                          <Botao
                            variante="contorno"
                            tamanho="pequeno"
                            onClick={() => openContract(ct.id, 'continuidade', ad.id)}
                          >
                            <Eye />
                            Abrir
                          </Botao>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ContractFormModal
        open={modalOpen}
        onClose={handleCloseModal}
        defaultPartyType={activeTab}
        presetProposalId={nav.pendingProposalIdForContract}
      />

      {contratoDoComplementar && (
        <CadastroComplementarModal open onClose={() => setComplementarId(null)} contract={contratoDoComplementar} />
      )}

      {/* Cadastro da solicitação pendente: mesma janela usada para complementar os dados contratuais */}
      <ContractFormModal
        open={Boolean(solicitacaoEmCadastro)}
        onClose={() => setCadastroId(null)}
        defaultPartyType={solicitacaoEmCadastro?.tipoParte || activeTab}
        editingContract={solicitacaoEmCadastro}
      />
    </div>
  );
};
