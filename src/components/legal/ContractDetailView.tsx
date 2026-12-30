import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  FilePlus2,
  FileText,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Snowflake,
  Undo2,
  UserCheck,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AddendumStatus,
  Contract,
  ContractAdjustment,
  ContractObligation,
  ContractStatus,
  ControlledDocument,
  DemandaJuridica,
  FormaDeFormalizacao,
  ObligationDepartment,
} from '../../types/estos';
import {
  daysUntil,
  formatarTotaisPorMoeda,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  hasValidDate,
  moedaDoItem,
  totaisDaVersao,
  totaisDoContrato,
  totaisPorMoeda,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { ValoresPorMoeda } from '../ui/ValoresPorMoeda';
import { StatusBadge } from '../ui/StatusBadge';
import { SituacaoDoContrato } from './SituacaoDoContrato';
import { situacoesOperacionais } from '../../utils/situacaoOperacional';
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
  situacaoDaData,
  situacaoDoDocumento,
  TOM_DA_SITUACAO_DO_PRAZO,
} from '../../utils/prazosDeControle';
import { Botao } from '../ui/Botao';
import { CampoNumerico } from '../ui/CampoNumerico';
import { CaminhoDeEtapas } from '../ui/CaminhoDeEtapas';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { ClosureChecklistModal } from './ClosureChecklistModal';
import { ContinuityAnalysisModal } from './ContinuityAnalysisModal';
import { ConferenciaDeSignatarios } from './ConferenciaDeSignatarios';
import { ContractFormModal } from './ContractFormModal';
import { ControlledDocModal } from './ControlledDocModal';
import { ObligationCompleteModal } from './ObligationCompleteModal';
import { ExecucaoDaAtividade, OpcoesDeResponsavel, ResponsavelDaAtividade } from '../atividades/AtribuicaoDaAtividade';
import { chave } from '../../utils/minhasAtividades';
import { rotuloDoResponsavel } from '../../utils/responsavelIndividual';
import { SituacaoDaObrigacao } from './SituacaoDaObrigacao';
import { SituacaoDoDocumento } from './SituacaoDoDocumento';
import { TratativasDoContrato } from './TratativasDoContrato';
import { PendenciasDoContrato } from './PendenciasDoContrato';
import { useRegistroEmFoco } from '../layout/useRegistroEmFoco';
import { DemandasDoContrato } from './DemandasDoContrato';
import { demandasDoContrato } from '../../utils/demandasJuridicas';
import { anexosDoEvento, departamentoDaPendencia, departamentosDaPendencia } from '../../utils/pendenciasDoContrato';
import { empresasVinculadasDoContrato, propostasDoContrato, propostasResolvidas } from '../../utils/propostasVinculadas';
import { PropostasVinculadas } from './PropostasVinculadas';
import { parcelaAjustada } from '../../utils/cronogramaDoContrato';
import {
  descreverInicioDaRecorrencia,
  descreverParcela,
  descreverPrimeiroFaturamentoRecorrente,
  descreverTermino,
  descreverVencimento,
  prazoProprioDoRecorrente,
  resumoDoRecorrente,
  usaRecorrente,
} from '../../utils/parcelasDePagamento';

import { categoriasDeArquivo } from '../../utils/arquivosDoContrato';
import {
  complementarPendente,
  podeAbrirComplementar,
  proximoReajuste,
  usaCadastroComplementar,
  vigenciaBloqueada,
} from '../../utils/cadastroComplementar';
import { CadastroComplementarModal } from './CadastroComplementarModal';
import { ProgressoDoComplementar } from './ProgressoDoComplementar';
import {
  cadastroPendente,
  contratoFinalizado,
  emEncerramento,
  estaEmPendentes,
  FLUXO_PRINCIPAL,
  fluxoDeSuprimentos,
  mudancaManualBloqueada,
  planejamentoAtivo,
  secaoDoContrato,
  semPlanejamento,
  SITUACOES_DE_CONTINUIDADE,
} from '../../utils/situacoesDoContrato';
import {
  aguardaFormalizacao,
  dataPrevistaDoReajuste,
  motivoParaNaoIniciar,
  nomeDaVersao,
  situacaoDoReajuste,
} from '../../utils/reajustes';
import { podeEncaminharApostilamento } from '../../utils/apostilamento';
import { aditivoSemEncaminhamento } from '../../utils/encaminhamentoAosDepartamentos';
import { EncaminhamentosDoContrato } from './EncaminhamentosDoContrato';
import { FormalizacaoDoReajusteModal } from './FormalizacaoDoReajusteModal';
import { AcessoRestrito } from '../ui/AcessoRestrito';
import { ReajustesDoContrato } from './ReajustesDoContrato';
import { SituacaoDoAditivo, textoDoEncaminhamento } from './SituacaoDoAditivo';
import { TramitacaoDoAditivo } from './TramitacaoDoAditivo';
import { ReajusteModal } from './ReajusteModal';
import {
  CATEGORIAS_DO_CADASTRO,
  contratoDeSuprimentos,
  demandaDaObrigacao,
  departamentoGestor,
  ehMinuta,
  minutasParaEncaminhar,
  nomeDaMinuta,
  podeEncaminhar,
  proximaVersaoDaMinuta,
  validacaoDoArquivo,
  validacoesDoContrato,
} from '../../utils/validacaoDeMinuta';
import { AcoesDoDocumento, LinksDosDocumentos } from './DocumentoSimulado';
import { EncaminharMinutaModal } from './EncaminharMinutaModal';
import { HistoricoDaObrigacao, SeloDaValidacao } from './ValidacaoDeMinuta';

type ContractTab =
  | 'resumo'
  | 'dados'
  | 'itens'
  | 'arquivos'
  | 'documentos'
  | 'obrigacoes'
  | 'reajustes'
  | 'continuidade'
  | 'demandas';

// Contratos cadastrados direto no Jurídico começam em "Em elaboração"
const CONTRACT_STEPS: ContractStatus[] = FLUXO_PRINCIPAL.filter(
  (s) => s !== 'Solicitação pendente' && s !== 'Em análise'
);

const CONTRACT_FULL_STEPS: ContractStatus[] = FLUXO_PRINCIPAL;

// O status muda só pelas ações do fluxo (sem lista de seleção). "Avançar" segue o fluxo principal até
// Vigente; daí em diante o caminho é a Continuidade. "Solicitação pendente" sai por "Assumir".
const ETAPAS_SEM_AVANCO_PELO_CABECALHO: ContractStatus[] = [
  'Solicitação pendente',
  'Vigente',
  'Planejamento de encerramento',
  'Em encerramento',
  'Encerrado',
];

// Registro do avanço no histórico, nas etapas que já tinham texto próprio
const NOTA_DO_AVANCO: Partial<Record<ContractStatus, string>> = {
  'Em elaboração': 'Solicitação analisada pelo Jurídico e avançada para elaboração contratual.',
  'Em análise do cliente': 'Minuta encaminhada para análise do cliente.',
  'Pendente de assinatura':
    'Análise do cliente concluída. Contrato transferido para Gestão de Contratos para assinatura.',
};

// D-119: cartão de leitura da aba Dados contratuais (rótulo e valor)
const CartaoDeDados: React.FC<{ titulo: string; dados: Array<[string, string | undefined]> }> = ({ titulo, dados }) => (
  <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
    <h2 className="text-sm font-semibold text-foreground">{titulo}</h2>
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      {dados.map(([rotulo, valor]) => (
        <div key={rotulo} className="min-w-0">
          <dt className="text-muted-foreground">{rotulo}</dt>
          <dd className="font-medium text-foreground mt-0.5 break-words">{valor || 'Não informado'}</dd>
        </div>
      ))}
    </dl>
  </div>
);

// Tramitação própria do termo aditivo, dentro da Gestão de Contratos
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

// D-123: com `demandaDeOrigem`, o Jurídico consulta o contrato que Suprimentos encaminhou: dados, itens e arquivos, sem
// nenhuma ação sobre o contrato.
export const ContractDetailView: React.FC<{ contractId: string; demandaDeOrigem?: DemandaJuridica }> = ({
  contractId,
  demandaDeOrigem,
}) => {
  const {
    contracts,
    proposals,
    opportunities,
    controlledDocs,
    obligations,
    adjustments,
    equipments,
    nav,
    navigateTo,
    podeOperarContratos,
    podeOperarDemandas,
    podeOperarSuprimentos,
    demandas,
    contratoDaDemanda,
    openDemanda,
    openProposal,
    openClient,
    openSupplier,
    openContract,
    abrirPlanejamento,
    assumeContractRequest,
    sendContractToRenegotiation,
    advanceAddendum,
    updateContractStatus,
    addContractAttachment,
    addObligation,
    abrirEncaminhamentoAosDepartamentos,
    notify,
  } = useEstOS();

  const consulta = Boolean(demandaDeOrigem);
  const contract = demandaDeOrigem ? contratoDaDemanda(demandaDeOrigem) : contracts.find((c) => c.id === contractId);
  const deSuprimentos = contratoDeSuprimentos(contract);
  const aDefinir = deSuprimentos ? 'A definir' : 'A definir pelo Jurídico';

  // Aba inicial: a pedida na abertura (ex.: Reajustes, a partir de um alerta ou de Pendentes)
  // D-128: 'analises' leva à obrigação de validação, em Obrigações, com o histórico de análises aberto
  // D-137: 'checklist' leva à aba Continuidade, com o Checklist de Encerramento aberto
  const pedeHistorico = nav.abaDoContrato === 'analises';
  const pedeChecklist = nav.abaDoContrato === 'checklist';
  const abaPedida = (pedeHistorico ? 'obrigacoes' : pedeChecklist ? 'continuidade' : nav.abaDoContrato) as ContractTab | null | undefined;
  const obrigacaoDeValidacaoId = validacoesDoContrato(demandas, contractId)[0]?.validacao.obrigacaoId ?? null;
  const [activeTab, setActiveTab] = useState<ContractTab>(abaPedida || (consulta ? 'dados' : 'resumo'));
  const [historicoAberto, setHistoricoAberto] = useState(pedeHistorico ? obrigacaoDeValidacaoId : null);
  const verHistoricoDeAnalises = () => {
    setHistoricoAberto(obrigacaoDeValidacaoId);
    setActiveTab('obrigacoes');
  };
  useEffect(() => {
    if (pedeHistorico) verHistoricoDeAnalises();
    else if (abaPedida) setActiveTab(abaPedida);
  }, [contractId, nav.abaDoContrato]);
  // D-111: aberto por um termo aditivo (Controle › Aditivos), o registro vai direto a ele
  const aditivoSelecionado = nav.aditivoDoContrato || null;
  useEffect(() => {
    if (aditivoSelecionado && activeTab === 'continuidade')
      document.getElementById(`aditivo-${aditivoSelecionado}`)?.scrollIntoView({ block: 'start' });
  }, [contractId, aditivoSelecionado, activeTab]);
  useRegistroEmFoco(activeTab);
  const [renegociacaoAberta, setRenegociacaoAberta] = useState(false);
  const [justificativaRenegociacao, setJustificativaRenegociacao] = useState('');
  const [motivoRenegociacao, setMotivoRenegociacao] = useState('');
  // Contrato com várias propostas: a que vai para renegociação (D-88)
  const [propostaRenegociacao, setPropostaRenegociacao] = useState('');
  const [retornoAberto, setRetornoAberto] = useState(false);
  const [motivoRetorno, setMotivoRetorno] = useState('');
  const [tentouRetornar, setTentouRetornar] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [continuityOpen, setContinuityOpen] = useState(false);
  const [complementarAberto, setComplementarAberto] = useState(false);
  const [closureOpen, setClosureOpen] = useState(pedeChecklist);
  const [selectedObligation, setSelectedObligation] = useState<ContractObligation | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<ControlledDocument | null>(null);

  // Attachment form
  const [attachName, setAttachName] = useState('');
  const [attachCat, setAttachCat] = useState(deSuprimentos ? CATEGORIAS_DO_CADASTRO[0] : 'Minuta elaborada pelo Jurídico');
  const [attachVer, setAttachVer] = useState(deSuprimentos ? 'v1.0' : 'v2.0');

  // New obligation modal
  const [newObrModal, setNewObrModal] = useState(false);
  const [obrDesc, setObrDesc] = useState('');
  const [obrDept, setObrDept] = useState<ObligationDepartment>(contract ? departamentoGestor(contract) : 'Jurídico');
  const [obrResp, setObrResp] = useState(''); // D-134: opcional; vazio, fica para o departamento assumir
  const [obrPrazo, setObrPrazo] = useState('2026-12-30');
  const [obrPer, setObrPer] = useState<ContractObligation['periodicidade']>('Única');
  const [obrExigeDoc, setObrExigeDoc] = useState(false);
  const [obrTipoDoc, setObrTipoDoc] = useState('Apólice de Seguro');

  // D-124: confirmação do encaminhamento da minuta ao Jurídico
  const [encaminhando, setEncaminhando] = useState(false);

  // Reajuste iniciado pelo alerta do card Pendências (abre direto a escolha do modelo)
  const [reajusteAIniciar, setReajusteAIniciar] = useState<ContractAdjustment | null>(null);
  const [reajusteAFormalizar, setReajusteAFormalizar] = useState<ContractAdjustment | null>(null); // D-130

  // A tela segue o status: ao chegar em "Pendente de assinatura" o contrato passa para a Gestão de
  // Contratos (e volta para Pendentes se retornar a uma etapa anterior), sem fechar o detalhe aberto.
  const secaoDoStatus = contract && !consulta ? secaoDoContrato(contract) : null;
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
      // D-130: com o cabeçalho, para o sino das notificações aparecer também aqui
      <AcessoRestrito
        tela="Gestão de Contratos"
        area="Jurídico"
        descricao="O Comercial acompanha a situação do contrato pela proposta. Cadastro, complementação e edição são feitos pelo Jurídico."
        acao={<Botao onClick={() => navigateTo('crm-propostas')}>Voltar para Propostas</Botao>}
      />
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
  // Propostas comerciais vinculadas (D-88), na versão do vínculo; a de origem é a primeira da lista
  const vinculosDoContrato = propostasDoContrato(contract);
  const propostasDoVinculo = propostasResolvidas(contract, proposals);
  // D-91: anexos das propostas vinculadas que ainda não estão entre os arquivos do contrato
  const anexosDasPropostas = propostasDoVinculo.flatMap((p) =>
    p.arquivos
      .filter((a) => !contract.arquivos.some((c) => c.nome === a.nome))
      .map((arquivo) => ({ arquivo, proposta: `${p.numero} ${p.versao}` }))
  );
  // D-91: parcelas formalizadas agrupadas pela proposta de origem (ou incluídas pelo Jurídico)
  const parcelasDoContrato = contract.parcelasPagamento || [];
  const gruposDeParcelas = [
    ...propostasDoVinculo.map((p) => ({
      chave: p.id,
      titulo: `Proposta ${p.numero} (${p.versao})`,
      parcelas: parcelasDoContrato.filter((x) => x.propostaId === p.id),
      moeda: (() => {
        const t = totaisPorMoeda(p.itens, p.descontoGeralPercentual);
        return t.length === 1 ? t[0].moeda : undefined;
      })(),
    })),
    {
      chave: 'contrato',
      titulo: propostasDoVinculo.length > 0 ? 'Incluídas pelo Jurídico' : '',
      parcelas: parcelasDoContrato.filter((x) => !x.propostaId),
      moeda: undefined,
    },
  ].filter((g) => g.parcelas.length > 0);
  const temPropostas = propostasDoVinculo.length > 0;
  // Empresas representantes das propostas (D-87/D-88) e coligadas dos itens sem as representantes;
  // a mesma regra da coluna "Empresas vinculadas" da Gestão de Contratos (D-97)
  const { representantes: empresasRepresentantes, coligadas: coligadasEnvolvidas } = empresasVinculadasDoContrato(
    contract,
    proposals
  );
  // Links para cada proposta vinculada: "Proposta PROP-X (v1.0), PROP-Y (v2.0)"
  const linksDasPropostas = (classe: string) =>
    vinculosDoContrato.map((v, i) => {
      const p = proposals.find((x) => x.id === v.propostaId);
      if (!p) return null;
      return (
        <React.Fragment key={v.propostaId}>
          {i > 0 && <span className="text-muted-foreground">, </span>}
          <button type="button" onClick={() => openProposal(p.id)} className={classe}>
            <span>
              {i === 0 ? (vinculosDoContrato.length > 1 ? 'Propostas ' : 'Proposta ') : ''}
              {p.numero} ({v.versao || p.versao})
            </span>
            <ExternalLink className="size-3" />
          </button>
        </React.Fragment>
      );
    });
  const originOpportunity = contract.oportunidadeOrigemId
    ? opportunities.find((o) => o.id === contract.oportunidadeOrigemId)
    : null;
  const originContinuityContract = contract.contratoOrigemContinuacaoId
    ? contracts.find((c) => c.id === contract.contratoOrigemContinuacaoId)
    : null;
  const successorContracts = contracts.filter(
    (c) => c.contratoOrigemContinuacaoId === contract.id
  );

  // D-124: rodadas de validação da minuta pelo Jurídico, da mais recente para a mais antiga (só nos contratos de Suprimentos)
  const analises = deSuprimentos ? validacoesDoContrato(demandas, contract.id) : [];
  const ultimaAnalise = analises[0];
  // A versão das minutas de Suprimentos segue a sequência, porque identifica cada rodada
  const versaoAutomatica = deSuprimentos && ehMinuta({ categoria: attachCat }) ? proximaVersaoDaMinuta(contract.arquivos) : undefined;

  const contractDocs = controlledDocs.filter((d) => d.contratoId === contract.id);
  const contractObligations = obligations.filter((o) => o.contratoId === contract.id);
  const contractAdjustments = adjustments.filter((a) => a.contratoId === contract.id);
  // Prazos de controle (reajuste, renovação, término) com a mesma regra da Gestão de Contratos
  const prazosDoContrato = prazosDeControle(contract, adjustments);

  const openCommercialPendings = (contract.pendenciasComercial || []).filter((p) => !p.resolvida);

  // Pendências calculation
  const pendingObls = contractObligations.filter((o) => o.situacao !== 'Concluída');
  // Documentos que exigem regularização, pela situação real (mesma regra do Controle)
  const alertDocs = contractDocs.filter(documentoExigeAtencao);
  // D-102: reajuste próximo do vencimento ou vencido (alerta de início, com "Iniciar reajuste") e reajuste em
  // negociação (acompanhamento até a decisão do cliente). Um por registro, sem duplicar.
  const pendingAdjs = contractAdjustments.filter((a) =>
    ['Próximo do vencimento', 'Vencido', 'Reajuste em negociação'].includes(situacaoDoReajuste(a))
  );
  const motivoParaNaoIniciarReajuste = motivoParaNaoIniciar(contract, adjustments);
  // D-130: reajuste aprovado sem a formalização concluída e instrumento sem o encaminhamento aos departamentos
  const encaminharInstrumento = (forma: FormaDeFormalizacao, id: string) =>
    abrirEncaminhamentoAosDepartamentos({ contratoId: contract.id, forma, id });
  const pendenciasDaFormalizacao: Array<{ id: string; titulo: string; detalhe: string; rotulo: string; acao: () => void }> = [
    ...contractAdjustments.filter(aguardaFormalizacao).map((a) => ({
      id: a.id,
      titulo: `${nomeDaVersao(a)} aprovado`,
      detalhe: 'Falta escolher entre termo aditivo e apostilamento',
      rotulo: 'Escolher formalização',
      acao: () => setReajusteAFormalizar(a),
    })),
    ...(contract.apostilamentos || [])
      .filter((a) => a.situacao !== 'Concluído')
      .map((a) => ({
        id: a.id,
        titulo: `${a.identificacao}: ${a.situacao}`,
        detalhe: podeEncaminharApostilamento(a)
          ? 'Falta o encaminhamento aos departamentos'
          : a.situacao === 'Aguardando apostilamento'
          ? 'Falta receber o documento do cliente'
          : 'Falta cadastrar as alterações formalizadas',
        ...(podeEncaminharApostilamento(a)
          ? { rotulo: 'Encaminhar', acao: () => encaminharInstrumento('Apostilamento', a.id) }
          : { rotulo: 'Acompanhar', acao: () => setActiveTab('reajustes') }),
      })),
    ...contract.aditivos.filter(aditivoSemEncaminhamento).map((a) => ({
      id: a.id,
      titulo: `${a.identificacao} assinado`,
      detalhe: 'Falta o encaminhamento aos departamentos',
      rotulo: 'Encaminhar',
      acao: () => encaminharInstrumento('Termo aditivo', a.id),
    })),
  ];
  const pendenciasCount =
    pendingObls.length +
    alertDocs.length +
    pendingAdjs.length +
    pendenciasDaFormalizacao.length +
    openCommercialPendings.length;

  const isFromCrmIntake =
    Boolean(contract.numeroSolicitacao) ||
    contract.situacao === 'Solicitação pendente' ||
    contract.situacao === 'Em análise';
  const etapasDoFluxo = deSuprimentos
    ? fluxoDeSuprimentos(contract.situacao === 'Em negociação' || analises.some((d) => d.validacao.resultado === 'Reprovada'))
    : isFromCrmIntake
    ? CONTRACT_FULL_STEPS
    : CONTRACT_STEPS;
  const activeSteps = semPlanejamento(contract)
    ? etapasDoFluxo.filter((s) => s !== 'Planejamento de encerramento')
    : etapasDoFluxo;
  const planejamento = planejamentoAtivo(contract);
  // Interrupções e continuidade não fazem parte da sequência: o caminho mostra a etapa de referência
  const etapaDeReferencia: ContractStatus =
    contract.situacao === 'Informações pendentes'
      ? contract.situacaoAntesDaPendencia || 'Em análise'
      : contract.situacao === 'Congelado' || contract.situacao === 'Cancelado'
      ? contract.congelamentos?.[0]?.situacaoAnterior || 'Solicitação pendente'
      : SITUACOES_DE_CONTINUIDADE.includes(contract.situacao)
      ? 'Vigente'
      : contract.situacao;
  // D-116: processos ativos (reajuste, aditivo, ofício) do contrato em vigor
  const situacoes = situacoesOperacionais(contract, adjustments);
  const reajusteAtivo = situacoes.includes('Reajuste em negociação');
  const aditivoAtivo = situacoes.some((s) => s === 'Aditivo em negociação' || s === 'Ofício em negociação');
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
  // D-119: contrato de cliente em duas etapas (pré-cadastro e cadastro complementar), no mesmo registro
  const deCliente = contract.tipoParte === 'Cliente';
  // D-128: o contrato de Suprimentos também tem o cadastro complementar, com vigência, renovação e reajuste
  const comComplementar = usaCadastroComplementar(contract);
  const rotuloDoCadastro = deCliente
    ? isPreContractStage
      ? 'Pré-cadastro'
      : 'Editar pré-cadastro'
    : isPreContractStage
    ? 'Complementar dados'
    : 'Editar';
  const aguardaAssinatura = comComplementar && !consulta && contract.situacao === 'Pendente de assinatura';
  const faltaComplementar = aguardaAssinatura && complementarPendente(contract);
  const documentoAssinado = contract.arquivos.find((a) => a.id === contract.documentoAssinadoId);
  const reajustePrevisto =
    contract.periodicidadeReajuste === 'Anual' || contract.periodicidadeReajuste === 'Semestral'
      ? proximoReajuste({ ...contract, periodicidadeReajuste: contract.periodicidadeReajuste })
      : undefined;
  // Avançar e voltar só valem dentro do fluxo principal; interrupções (Informações pendentes,
  // Congelado), continuidade e reajustes ou aditivos em andamento mudam por ações próprias.
  const posicaoNoFluxo = reajusteAtivo || aditivoAtivo ? -1 : activeSteps.indexOf(contract.situacao);
  // D-124: no contrato de Suprimentos, até a assinatura, só o encaminhamento e a decisão do Jurídico mudam a situação
  const mudancaManual = (etapa: ContractStatus | undefined) =>
    etapa && !mudancaManualBloqueada(contract, etapa) ? etapa : undefined;
  const proximaEtapa: ContractStatus | undefined =
    posicaoNoFluxo >= 0 && !ETAPAS_SEM_AVANCO_PELO_CABECALHO.includes(contract.situacao)
      ? mudancaManual(activeSteps[posicaoNoFluxo + 1])
      : undefined;
  const etapaAnterior: ContractStatus | undefined =
    posicaoNoFluxo > 0 &&
    !emEncerramento(contract) &&
    contract.situacao !== 'Encerrado' &&
    activeSteps[posicaoNoFluxo - 1] !== 'Solicitação pendente'
      ? mudancaManual(activeSteps[posicaoNoFluxo - 1])
      : undefined;
  const podeRenegociar =
    temPropostas &&
    emPendentes &&
    contract.situacao !== 'Solicitação pendente' &&
    contract.situacao !== 'Congelado';
  // Pendências do contrato (D-107: qualquer departamento): mesmas etapas em que o registro já era oferecido
  // D-128: em Suprimentos, em qualquer situação; a análise da minuta continua pedida pelo encaminhamento
  const podeRegistrarPendencia =
    deSuprimentos || (emPendentes && contract.situacao !== 'Solicitação pendente' && contract.situacao !== 'Congelado');
  const congelamentoAtual = contract.situacao === 'Congelado' ? contract.congelamentos?.[0] : undefined;

  const ABAS_DA_CONSULTA: ContractTab[] = ['dados', 'itens', 'arquivos'];
  const tabs = (
    [
    { id: 'resumo', label: 'Resumo' },
    { id: 'dados', label: 'Dados contratuais' },
    { id: 'itens', label: 'Produtos, serviços e equipamentos', count: contract.itens.length },
    { id: 'arquivos', label: 'Arquivos do contrato', count: contract.arquivos.length },
    { id: 'documentos', label: 'Documentos Controlados', count: contractDocs.length },
    { id: 'obrigacoes', label: 'Obrigações', count: contractObligations.length },
    { id: 'reajustes', label: 'Reajustes', count: contractAdjustments.length },
    { id: 'continuidade', label: 'Continuidade e aditivos', count: contract.aditivos.length },
    // D-120: demandas jurídicas relacionadas, visíveis só para o Jurídico
    ...(podeOperarDemandas
      ? [{ id: 'demandas' as const, label: 'Demandas Jurídicas', count: demandasDoContrato(demandas, contract.id).length }]
      : []),
    ] as Array<{ id: ContractTab; label: string; count?: number }>
  ).filter((t) => !consulta || ABAS_DA_CONSULTA.includes(t.id));

  const avancarEtapa = () => {
    if (!proximaEtapa) return;
    // D-128 e D-143: avançar para Vigente abre o cadastro complementar, que faz a mudança ao ser concluído
    if (vigenciaBloqueada(contract, proximaEtapa)) {
      setComplementarAberto(true);
      return;
    }
    updateContractStatus(contract.id, proximaEtapa, NOTA_DO_AVANCO[proximaEtapa]);
  };

  // D-124: sem minuta nova anexada não há o que encaminhar; a pessoa vai direto para onde se anexa
  const encaminharAoJuridico = () => {
    if (minutasParaEncaminhar(contract, demandas).length > 0) {
      setEncaminhando(true);
      return;
    }
    setAttachCat(CATEGORIAS_DO_CADASTRO[0]);
    setActiveTab('arquivos');
    notify({
      type: 'warning',
      title: ultimaAnalise ? 'Anexe a nova versão da minuta' : 'Anexe a minuta do contrato',
      description: ultimaAnalise
        ? `A ${nomeDaMinuta(ultimaAnalise.validacao, contract)} já foi analisada. O encaminhamento usa a versão nova.`
        : 'O encaminhamento ao Jurídico precisa de uma minuta em Arquivos do contrato.',
    });
  };

  // D-124: o que falta no contrato de Suprimentos até a assinatura
  const recadoDaValidacao: { titulo: string; texto: string } | undefined =
    contract.situacao === 'Pendente de análise'
      ? {
          titulo: 'Contrato cadastrado, ainda não encaminhado ao Jurídico.',
          texto: 'Com a minuta em Arquivos do contrato, use "Encaminhar ao Jurídico".',
        }
      : contract.situacao === 'Aguardando aprovação' && ultimaAnalise
      ? {
          titulo: `${nomeDaMinuta(ultimaAnalise.validacao, contract)} em validação no Jurídico.`,
          texto: `Demanda ${ultimaAnalise.codigo}, ${ultimaAnalise.situacao}. A situação do contrato muda com a decisão do Jurídico.`,
        }
      : contract.situacao === 'Em negociação' && ultimaAnalise
      ? {
          titulo: `${nomeDaMinuta(ultimaAnalise.validacao, contract)} reprovada pelo Jurídico.`,
          texto: 'Negocie os ajustes com o fornecedor, anexe a nova versão em Arquivos do contrato e encaminhe novamente.',
        }
      : undefined;

  const abrirRetorno = () => {
    setMotivoRetorno('');
    setTentouRetornar(false);
    setRetornoAberto(true);
  };

  // Voltar uma etapa exige o motivo, que fica no histórico do contrato
  const confirmarRetorno = (e: React.FormEvent) => {
    e.preventDefault();
    if (!etapaAnterior) return;
    if (!motivoRetorno.trim()) {
      setTentouRetornar(true);
      return;
    }
    updateContractStatus(
      contract.id,
      etapaAnterior,
      `Etapa retornada de ${contract.situacao} para ${etapaAnterior}. Motivo: ${motivoRetorno.trim()}`
    );
    setRetornoAberto(false);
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
    setObrResp('');
    setNewObrModal(false);
  };

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        icone={FileText}
        voltar={
          demandaDeOrigem
            ? { rotulo: `Demanda ${demandaDeOrigem.codigo}`, aoVoltar: () => openDemanda(demandaDeOrigem.id) }
            : deSuprimentos
            ? { rotulo: 'Contratos de Fornecedores', aoVoltar: () => navigateTo('suprimentos-contratos') }
            : emPendentes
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
        aoLadoDoTitulo={<SituacaoDoContrato contrato={contract} />}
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
            {temPropostas && (
              <>
                <span aria-hidden="true">·</span>
                <span>{linksDasPropostas('inline-flex items-center gap-1 font-medium text-primary hover:underline')}</span>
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
              {deSuprimentos ? 'Gestor' : 'Responsável jurídico'}:{' '}
              <strong className="font-medium text-foreground">
                {(deSuprimentos ? contract.gestorOperacional : contract.responsavelJuridico) || aDefinir}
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
          consulta ? (
            <Selo tom="marca">Contrato de Suprimentos · somente consulta</Selo>
          ) : (
          <>
            {contract.situacao === 'Solicitação pendente' && (
              <Botao variante="laranja" tamanho="grande" onClick={() => assumeContractRequest(contract.id)}>
                <UserCheck />
                <span>Assumir solicitação</span>
              </Botao>
            )}
            {/* Sem lista de status: cada mudança acontece pela ação do fluxo correspondente */}
            <Botao variante="contorno" onClick={() => setEditOpen(true)}>
              <Pencil />
              <span>{rotuloDoCadastro}</span>
            </Botao>
            {/* D-119: em "Pendente de assinatura" a ação fica no cartão do cadastro complementar, logo abaixo */}
            {podeAbrirComplementar(contract) && !aguardaAssinatura && (
              <Botao variante="contorno" onClick={() => setComplementarAberto(true)}>
                <ClipboardList />
                <span>Dados definitivos</span>
              </Botao>
            )}
            {podeRenegociar && (
              <Botao
                variante="contorno"
                onClick={() => {
                  setMotivoRenegociacao('');
                  setPropostaRenegociacao(vinculosDoContrato.length > 1 ? '' : vinculosDoContrato[0]?.propostaId || '');
                  setJustificativaRenegociacao('');
                  setRenegociacaoAberta(true);
                }}
              >
                <Snowflake />
                <span>Encaminhar para renegociação Comercial</span>
              </Botao>
            )}
            {etapaAnterior && (
              <Botao variante="contorno" onClick={abrirRetorno}>
                <Undo2 />
                <span>Voltar para {etapaAnterior}</span>
              </Botao>
            )}
            {proximaEtapa && (
              <Botao variante="principal" onClick={avancarEtapa}>
                <span>
                  Avançar para {proximaEtapa}
                  {proximaEtapa === 'Em elaboração' && !contract.numero ? ' (gerar nº)' : ''}
                  {proximaEtapa === 'Pendente de assinatura' ? ' (vai para Gestão)' : ''}
                </span>
                <ArrowRight />
              </Botao>
            )}
            {podeEncaminhar(contract) && podeOperarSuprimentos && (
              <Botao variante="laranja" tamanho="grande" onClick={encaminharAoJuridico}>
                <Send />
                <span>Encaminhar ao Jurídico</span>
              </Botao>
            )}
            {!finalizado && !emPendentes && (
              <Botao
                variante="laranja" tamanho="grande"
                onClick={() =>
                  contract.processoEncerramento
                    ? setClosureOpen(true)
                    : planejamento
                    ? abrirPlanejamento(contract.id)
                    : setContinuityOpen(true)
                }
              >
                <ClipboardCheck />
                <span>
                  {contract.processoEncerramento
                    ? 'Checklist de encerramento'
                    : planejamento
                    ? 'Planejamento de encerramento'
                    : 'Continuidade'}
                </span>
              </Botao>
            )}
          </>
          )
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
              className="text-sm font-medium text-primary hover:underline mt-0.5 text-left block max-w-full truncate"
            >
              {contract.contratanteNome}
            </button>
          ) : contract.tipoParte === 'Fornecedor' && contract.fornecedorId ? (
            <button
              type="button"
              onClick={() => openSupplier(contract.fornecedorId!)}
              className="text-sm font-medium text-primary hover:underline mt-0.5 text-left block max-w-full truncate"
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
            {/* Valor total em reais e, abaixo, os totais em outras moedas vindos da proposta (sem conversão) */}
            <ValoresPorMoeda totais={totaisDoContrato(contract)} />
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
              : aDefinir}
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
              deSuprimentos ? 'Pendente de definição' : 'Pendente de definição jurídica'
            )}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Responsáveis
          </div>
          <div className="text-sm font-medium text-foreground mt-0.5">
            {(deSuprimentos ? contract.gestorOperacional : contract.responsavelJuridico) || 'A definir'}
          </div>
          <div className="text-xs text-muted-foreground">
            {deSuprimentos
              ? 'Gestor do contrato'
              : contract.gestorOperacional
              ? `Gestor: ${contract.gestorOperacional}`
              : contract.responsavelComercialOrigem
              ? `Comercial: ${contract.responsavelComercialOrigem}`
              : 'Gestor a definir'}
          </div>
          {/* D-108: departamento responsável pelo contrato de fornecedor (cliente: D-119, no cadastro complementar) */}
          {(contract.tipoParte === 'Fornecedor' || contract.departamentoResponsavel) && (
            <div className="text-xs text-muted-foreground">
              Departamento: {contract.departamentoResponsavel || 'a definir'}
            </div>
          )}
        </div>

        {temPropostas ? (
          // Empresas representantes das propostas e, abaixo, as demais coligadas dos itens do escopo.
          // Informativo: não define as partes do contrato, que seguem com o Jurídico nos dados contratuais.
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Empresa representante
            </div>
            <div className="text-sm font-medium text-foreground mt-0.5">{empresasRepresentantes.join(', ')}</div>
            {coligadasEnvolvidas.length > 0 && (
              <div
                className="text-xs text-muted-foreground truncate"
                title={`Coligadas envolvidas: ${coligadasEnvolvidas.join(', ')}`}
              >
                Coligadas envolvidas: {coligadasEnvolvidas.join(', ')}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Empresa / Origem
            </div>
            <div className="text-sm font-medium text-foreground mt-0.5">{contract.empresaGrupo}</div>
            <div className="text-xs text-muted-foreground truncate">
              {deSuprimentos ? 'Cadastro de Suprimentos' : contract.tipoParte === 'Fornecedor' ? 'Cadastro direto Jurídico' : 'Contrato direto'}
            </div>
          </div>
        )}
      </div>

      {aguardaAssinatura && (
        <ProgressoDoComplementar
          contract={contract}
          onAbrir={() => setComplementarAberto(true)}
          onVerPreCadastro={() => setActiveTab('dados')}
        />
      )}

      {/* TAB 1: RESUMO (Reference 1 layout) */}
      {activeTab === 'resumo' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left column (Status do contrato + Tratativas + Objeto) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Status stepper */}
            <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Status do contrato</h2>
                <SituacaoDoContrato contrato={contract} />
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
                    {recadoDaValidacao
                      ? recadoDaValidacao.titulo
                      : contract.situacao === 'Solicitação pendente'
                      ? 'Solicitação encaminhada pelo Comercial aguardando assunção.'
                      : contract.situacao === 'Em análise'
                      ? 'Em análise jurídica antes da geração do número definitivo.'
                      : contract.situacao === 'Informações pendentes'
                      ? 'Fluxo interrompido aguardando o atendimento de pendências.'
                      : contract.situacao === 'Congelado'
                      ? 'Fluxo interrompido aguardando renegociação da proposta.'
                      : contract.situacao === 'Em análise do cliente'
                      ? 'Minuta em análise do cliente.'
                      : contract.situacao === 'Pendente de assinatura'
                      ? deSuprimentos
                        ? 'Contrato aguardando assinatura.'
                        : 'Contrato na Gestão de Contratos aguardando assinatura.'
                      : reajusteAtivo && aditivoAtivo
                      ? 'Reajuste e termo aditivo em andamento; o contrato segue em execução.'
                      : reajusteAtivo
                      ? 'Reajuste em negociação; o contrato segue em execução.'
                      : aditivoAtivo
                      ? 'Termo aditivo em andamento; o contrato segue em execução.'
                      : contract.situacao === 'Análise de continuidade'
                      ? 'Continuidade do contrato em análise.'
                      : contract.situacao === 'Solicitar encerramento'
                      ? 'Negociação resultou em novo contrato; encerramento a solicitar.'
                      : contract.situacao === 'Encerrado'
                      ? 'Contrato arquivado.'
                      : contract.situacao === 'Cancelado'
                      ? 'Contrato cancelado junto com a proposta comercial; não segue para formalização.'
                      : contract.situacao === 'Planejamento de encerramento'
                      ? 'Encerramento em planejamento: os departamentos executam as obrigações antes do checklist.'
                      : contract.situacao === 'Em encerramento'
                      ? 'Encerramento em andamento.'
                      : contract.situacao === 'Vigente'
                      ? 'Contrato em execução regular.'
                      : 'Contrato em fase de formalização.'}
                  </strong>{' '}
                  {recadoDaValidacao
                    ? recadoDaValidacao.texto
                    : contract.situacao === 'Cancelado'
                    ? 'O cancelamento não passa pelo checklist de encerramento; o motivo está no histórico.'
                    : isPreContractStage
                    ? 'A numeração definitiva do contrato (CT-2026-XXXX) é gerada automaticamente ao avançar para Em elaboração.'
                    : 'O vencimento da data não encerra o contrato automaticamente; o encerramento exige fluxo formal com checklist.'}

                  {contract.situacao === 'Em negociação' && ultimaAnalise && (
                    <div className="mt-1.5 space-y-1">
                      <p className="break-words whitespace-pre-line text-foreground">{ultimaAnalise.validacao.justificativa}</p>
                      <button type="button" onClick={verHistoricoDeAnalises} className="font-medium text-primary hover:underline">
                        Ver histórico de análises
                      </button>
                    </div>
                  )}

                  {/* Avisos que ficavam no antigo bloco de análise: pendências em aberto e congelamento */}
                  {contract.situacao === 'Informações pendentes' && (
                    <p className="mt-1.5 text-atencao-forte">
                      {openCommercialPendings.length} pendência(s) em aberto (
                      {[...new Set(openCommercialPendings.map(departamentoDaPendencia))].join(', ')}). Quando todas forem
                      concluídas, o contrato volta automaticamente para{' '}
                      <strong>{contract.situacaoAntesDaPendencia || 'Em análise'}</strong>.
                    </p>
                  )}
                  {congelamentoAtual && (
                    <div className="mt-1.5 space-y-0.5">
                      <p>
                        Congelado em {formatDateTimeBR(congelamentoAtual.inicio)} por {congelamentoAtual.iniciadoPor}
                        {congelamentoAtual.situacaoAnterior ? ` (estava em ${congelamentoAtual.situacaoAnterior})` : ''}.
                        Proposta devolvida ao CRM como <strong>Necessário reavaliação</strong>.
                      </p>
                      {congelamentoAtual.motivo && <p>Motivo: {congelamentoAtual.motivo}</p>}
                      <p>Justificativa: {congelamentoAtual.justificativa}</p>
                      <p>
                        A contagem do período fica suspensa. Quando o Comercial reencaminhar a proposta renegociada,
                        este mesmo registro é atualizado e volta para Solicitação pendente.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tratativas do Jurídico (independentes das Pendências) */}
            <TratativasDoContrato contract={contract} codigo={displayCode} />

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
                    {contract.tipoContrato || aDefinir}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Origem</div>
                  <div className="font-medium text-foreground mt-0.5">
                    {temPropostas ? (
                      linksDasPropostas('text-primary hover:underline inline-flex items-center gap-1')
                    ) : (
                      deSuprimentos ? 'Cadastro de Suprimentos' : 'Cadastro manual Jurídico'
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

              {/* D-107: pendências direcionadas ao departamento que deve atendê-las (clientes e fornecedores).
                  D-128: em Suprimentos, separadas do que vem das obrigações, como a validação do Jurídico */}
              {deSuprimentos && (
                <h3 className="mb-2 text-xs font-semibold text-foreground">Registradas por Suprimentos</h3>
              )}
              <PendenciasDoContrato contract={contract} podeRegistrar={podeRegistrarPendencia} />
              {deSuprimentos && pendenciasCount > openCommercialPendings.length && (
                <h3 className="mb-2 border-t border-border/60 pt-3 text-xs font-semibold text-foreground">
                  Obrigações e alertas do contrato
                </h3>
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
                  {pendingAdjs.map((a) => {
                    const aguardando = a.situacao === 'Reajuste em negociação';
                    const data = dataPrevistaDoReajuste(a);
                    const vencido = !aguardando && situacaoDoReajuste(a) === 'Vencido';
                    const podeIniciar = !aguardando && !motivoParaNaoIniciarReajuste;
                    return (
                      <div
                        key={a.id}
                        className="p-2.5 bg-primary/8 border border-primary/20 rounded-md flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-medium text-primary">
                            {aguardando
                              ? `${a.identificacao || 'Reajuste'} em negociação · etapa ${a.etapa || '—'}`
                              : `${a.identificacao || 'Reajuste'} (${a.indice}) ${vencido ? 'vencido' : 'próximo do vencimento'}`}
                          </div>
                          <div className="text-primary mt-0.5">
                            {aguardando
                              ? `${a.modelo} · data prevista ${formatDateBR(data)}`
                              : `${vencido ? 'Data ultrapassada' : 'Data prevista'} ${formatDateBR(data)}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            podeIniciar ? setReajusteAIniciar(a) : setActiveTab('reajustes')
                          }
                          className="text-primary font-medium underline shrink-0"
                        >
                          {podeIniciar ? 'Iniciar reajuste' : 'Acompanhar'}
                        </button>
                      </div>
                    );
                  })}
                  {pendenciasDaFormalizacao.map((p) => (
                    <div
                      key={p.id}
                      className="p-2.5 bg-atencao-suave border border-atencao/30 rounded-md flex items-start justify-between gap-2 text-atencao-forte"
                    >
                      <div>
                        <div className="font-medium">{p.titulo}</div>
                        <div className="mt-0.5">{p.detalhe}</div>
                      </div>
                      <button type="button" onClick={p.acao} className="font-medium underline shrink-0">
                        {p.rotulo}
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
          {/* Propostas comerciais vinculadas (D-88): referência do CRM, só leitura, um bloco por proposta,
              separada do cadastro feito pelo Jurídico */}
          {temPropostas && (
            <div className="lg:col-span-2 rounded-3xl border border-primary/20 bg-primary/5 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Propostas comerciais vinculadas</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Referência {propostasDoVinculo.length > 1 ? 'das propostas aprovadas' : 'da proposta aprovada'}, lida
                    do CRM na versão vinculada. Não substitui os dados do cadastro contratual abaixo.
                  </p>
                </div>
                <Selo tom="marca">Origem: CRM · somente leitura</Selo>
              </div>
              {(contract.numeroSolicitacao || contract.dataEncaminhamento) && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Solicitação</dt>
                    <dd className="font-medium text-foreground mt-0.5">
                      <span className="font-mono">{contract.numeroSolicitacao || '—'}</span>
                      {contract.dataEncaminhamento && (
                        <span className="block text-muted-foreground font-normal">
                          Encaminhada em {formatDateTimeBR(contract.dataEncaminhamento)} por{' '}
                          {contract.responsavelEncaminhamento || 'Comercial'}
                        </span>
                      )}
                      {contract.dataAprovacaoProposta && (
                        <span className="block text-muted-foreground font-normal">
                          Proposta aprovada em {formatDateBR(contract.dataAprovacaoProposta)}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              )}
              <PropostasVinculadas
                propostas={propostasDoVinculo}
                onAbrir={openProposal}
                abertas={propostasDoVinculo.length === 1}
              />
            </div>
          )}

          {originProposal && (
            <div className="lg:col-span-2 -mb-2">
              <h2 className="text-sm font-semibold text-foreground">Cadastro contratual</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Dados preenchidos e complementados pelo Jurídico em "{rotuloDoCadastro}"
                {podeAbrirComplementar(contract)
                  ? ` e, os definitivos, em "${faltaComplementar ? 'Realizar cadastro complementar' : 'Dados definitivos'}"`
                  : ''}
                .
              </p>
            </div>
          )}

          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Partes e Representantes Legais</h2>
            <div className="p-3 bg-muted/50 border border-border rounded-md text-xs space-y-1">
              <div className="font-semibold text-foreground">Contratante</div>
              <div className="text-foreground font-medium">{contract.contratanteNome}</div>
              <div className="font-mono text-muted-foreground">CNPJ: {contract.contratanteCnpj}</div>
              {/* Com signatários recebidos do CRM, a lista e a situação aparecem na conferência abaixo */}
              {!contract.conferenciaSignatarios &&
                contract.representantesContratante.map((r, i) => (
                  <div key={i} className="text-muted-foreground pt-1">
                    {r.tipo}: <strong>{r.nome}</strong> ({r.cargo})
                  </div>
                ))}
            </div>
            {contract.conferenciaSignatarios && (
              <>
                <ConferenciaDeSignatarios conferencia={contract.conferenciaSignatarios} somenteLeitura />
                {contract.conferenciaSignatarios.situacao !== 'Confirmado' && (
                  <p className="text-xs text-muted-foreground">
                    A conferência é feita no cadastro do contrato, em "{rotuloDoCadastro}".
                  </p>
                )}
              </>
            )}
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
                    : aDefinir}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Prazo / Data máxima de execução</dt>
                <dd className="font-medium text-foreground tabular-nums mt-0.5">
                  {contract.prazoMeses > 0 ? `${contract.prazoMeses} meses` : 'Prazo a definir'} · Data máxima de execução{' '}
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
                    : comComplementar && contract.modalidadeRenovacao === 'Não renovável'
                    ? 'Não aplicável'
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
              {comComplementar && (
                <>
                  <div>
                    <dt className="text-muted-foreground">Prazo para manifestação</dt>
                    <dd className="font-medium text-foreground tabular-nums mt-0.5">
                      {contract.modalidadeRenovacao === 'Não renovável'
                        ? 'Não aplicável'
                        : hasValidDate(contract.dataLimiteManifestacao)
                        ? formatDateBR(contract.dataLimiteManifestacao)
                        : 'Não definido'}
                      {contract.responsavelRenovacao ? ` · ${contract.responsavelRenovacao}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Próximo reajuste</dt>
                    <dd className="font-medium text-foreground tabular-nums mt-0.5">
                      {reajustePrevisto
                        ? `${formatDateBR(reajustePrevisto.data)}${reajustePrevisto.previstos === 0 ? ' (fora da vigência)' : ''}`
                        : contract.periodicidadeReajuste === 'Sem reajuste'
                        ? 'Não possui reajuste'
                        : 'Não definido'}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>

          {/* D-119: contrato de cliente — o negociado no pré-cadastro e o que o cadastro complementar define */}
          {deCliente && (
            <>
              <CartaoDeDados
                titulo="Condições negociadas"
                dados={[
                  ['Local de execução', contract.localExecucao],
                  ['Prazo estimado', contract.prazoEstimadoExecucao],
                  ['Condições de entrega', contract.prazosEntregaComercial],
                  ['Garantias', contract.garantiasComercial],
                  ['Responsável comercial', contract.responsavelComercialOrigem],
                  ...(contract.referenciaComercial
                    ? ([
                        [
                          'Referência comercial original',
                          `${formatCurrency(contract.referenciaComercial.valorTotal)}${
                            contract.referenciaComercial.principaisCondicoesPagamento
                              ? ` · ${contract.referenciaComercial.principaisCondicoesPagamento}`
                              : ''
                          }`,
                        ],
                      ] as Array<[string, string]>)
                    : []),
                ]}
              />
              <CartaoDeDados
                titulo="Formalização e gestão"
                dados={[
                  ['Data de assinatura', hasValidDate(contract.dataAssinatura) ? formatDateBR(contract.dataAssinatura) : ''],
                  ['Documento assinado', documentoAssinado && `${documentoAssinado.nome} (${documentoAssinado.versao})`],
                  ['Gestor operacional', contract.gestorOperacional],
                  ['Departamento responsável', contract.departamentoResponsavel],
                  ['Marcos de faturamento', contract.marcosFaturamento],
                  ['Condições financeiras específicas', contract.condicoesFinanceiras],
                  ['Execução e fiscalização', contract.condicoesExecucao],
                  ['Observações para a gestão', contract.observacoesGestao],
                ]}
              />
            </>
          )}

          {/* D-91: condições de pagamento formalizadas no contrato */}
          <div className="lg:col-span-2 bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Condições de pagamento</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Formalizadas no cadastro do contrato. Quando o Jurídico ajusta uma parcela, a condição negociada na proposta
                continua registrada.
              </p>
            </div>
            {gruposDeParcelas.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhuma parcela registrada.
                {contract.principaisCondicoesPagamento ? ` Condições informadas: ${contract.principaisCondicoesPagamento}` : ''}
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {gruposDeParcelas.map((g) => (
                  <div key={g.chave} className="space-y-1">
                    {g.titulo && <div className="font-semibold text-foreground">{g.titulo}</div>}
                    <ul className="space-y-1">
                      {g.parcelas.map((p, i) => (
                        <li key={p.id}>
                          <span className="text-foreground">{descreverParcela(p, i, g.moeda)}</span>
                          {p.original && parcelaAjustada(p) && (
                            <span className="block text-atencao-forte">
                              Negociada na proposta: {descreverParcela(p.original, i, g.moeda)}
                              {p.alteradaPor ? ` · Ajustada por ${p.alteradaPor} em ${formatDateTimeBR(p.alteradaEm)}` : ''}
                            </span>
                          )}
                          {p.propostaId && !p.original && (
                            <span className="block text-muted-foreground">Incluída pelo Jurídico (não consta da proposta).</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            {/* D-93: cobrança recorrente negociada na proposta, só leitura (não se soma às parcelas) */}
            {propostasDoVinculo.some((p) => usaRecorrente(p.modalidadeFaturamento)) && (
              <div className="pt-2.5 border-t border-border space-y-1 text-xs">
                <div className="font-semibold text-foreground">Faturamento recorrente (da proposta, só leitura)</div>
                <ul className="space-y-1">
                  {propostasDoVinculo
                    .filter((p) => usaRecorrente(p.modalidadeFaturamento))
                    .map((p) => {
                      const r = p.faturamentoRecorrente;
                      const detalhes = [
                        descreverInicioDaRecorrencia(r) && `início: ${descreverInicioDaRecorrencia(r)}`,
                        descreverPrimeiroFaturamentoRecorrente(r) &&
                          `primeiro faturamento: ${descreverPrimeiroFaturamentoRecorrente(r)}`,
                        descreverTermino(r) && `término: ${descreverTermino(r)}`,
                        `prazo de pagamento: ${prazoProprioDoRecorrente(r) || (descreverVencimento(p.vencimento) ? 'prazo padrão' : 'não informado')}`,
                      ].filter(Boolean);
                      return (
                        <li key={p.id}>
                          <span className="text-foreground">
                            {propostasDoVinculo.length > 1 ? `${p.numero}: ` : ''}
                            {resumoDoRecorrente(r) || 'Valor não informado'}
                          </span>
                          <span className="block text-muted-foreground">{detalhes.join(' · ')}</span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </div>

          {/* D-99: o bloco "Cronograma de execução" foi retirado do registro a pedido (os dados continuam salvos) */}

          <div className="lg:col-span-2 bg-card border border-border rounded-3xl shadow-cartao p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-foreground">Rescisão</h3>
              <p>
                <strong className="text-foreground">Condições:</strong>{' '}
                {contract.condicoesRescisao || aDefinir}
              </p>
              <p>
                <strong className="text-foreground">Motivos:</strong>{' '}
                {contract.motivosRescisao || aDefinir}
              </p>
              <p>
                <strong className="text-foreground">Procedimentos:</strong>{' '}
                {contract.procedimentosRescisao || aDefinir}
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-foreground">Penalidades e Condições Comerciais</h3>
              <p>
                <strong className="text-foreground">Multas:</strong>{' '}
                {contract.multasPenalidades || aDefinir}
              </p>
              <p>
                <strong className="text-foreground">Aplicação:</strong>{' '}
                {contract.condicoesAplicacaoPenalidades || aDefinir}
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
                {propostasDoVinculo.length > 1
                  ? `Escopo herdado das propostas ${propostasDoVinculo.map((p) => p.numero).join(', ')}, cada item com a sua proposta (sem duplicação integral das propostas).`
                  : originProposal
                  ? `Escopo resumido herdado da proposta ${originProposal.numero} (sem duplicação integral da proposta).`
                  : `Itens contratados ${deSuprimentos ? 'por Suprimentos' : 'diretamente pelo Jurídico'} com associação opcional a equipamentos do EstOS.`}
              </p>
            </div>
            {propostasDoVinculo.length > 1 ? (
              <span className="text-xs">
                {linksDasPropostas('inline-flex items-center gap-1 font-medium text-primary hover:underline')}
              </span>
            ) : (
              originProposal && (
                <button
                  type="button"
                  onClick={() => openProposal(originProposal.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <span>Abrir proposta comercial {originProposal.numero}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )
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
                  {/* Proposta de origem de cada item, quando o contrato tem mais de uma (D-88) */}
                  {propostasDoVinculo.length > 1 && <th className="py-2.5 px-4">Proposta</th>}
                  {/* Coligada por item, herdada da proposta (só quando os itens a trazem) */}
                  {contract.itens.some((it) => it.coligada) && <th className="py-2.5 px-4">Coligada</th>}
                  <th className="py-2.5 px-4 text-right">Qtd</th>
                  <th className="py-2.5 px-4">UN</th>
                  {/* Moeda por item, herdada da proposta (só quando os itens a trazem) */}
                  {contract.itens.some((it) => it.moeda) && <th className="py-2.5 px-4">Moeda</th>}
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
                    <tr key={`${it.propostaOrigemId || ''}-${it.id}`}>
                      <td className="py-2.5 px-4 text-xs font-medium text-foreground">{it.categoria}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-foreground">{it.descricao}</div>
                        {eq && (
                          <div className="text-xs text-primary mt-0.5">
                            Equipamento EstOS vinculado: {eq.patrimonio} · {eq.nome} ({eq.unidade})
                          </div>
                        )}
                      </td>
                      {propostasDoVinculo.length > 1 && (
                        <td className="py-2.5 px-4 text-xs font-mono text-foreground">
                          {proposals.find((p) => p.id === it.propostaOrigemId)?.numero || '—'}
                        </td>
                      )}
                      {contract.itens.some((i) => i.coligada) && (
                        <td className="py-2.5 px-4 text-xs text-foreground">{it.coligada || '—'}</td>
                      )}
                      <td className="py-2.5 px-4 text-right tabular-nums">{it.quantidade}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{it.unidade}</td>
                      {contract.itens.some((i) => i.moeda) && (
                        <td className="py-2.5 px-4 text-xs text-foreground">{moedaDoItem(it)}</td>
                      )}
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(it.valorUnitario, moedaDoItem(it))}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatCurrency(total, moedaDoItem(it))}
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
              {deSuprimentos
                ? 'Minutas do fornecedor, contrato assinado, aditivos e anexos complementares.'
                : 'Proposta comercial aprovada, minutas do cliente e do Jurídico, contrato assinado, aditivos e anexos complementares.'}{' '}
              Anexos são simulados localmente sem sobrescrever versões anteriores.
            </p>
          </div>

          <div hidden={consulta} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end p-3 bg-muted/50 border border-border rounded-lg">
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
                {/* D-91: categorias dos documentos do contrato (arquivos já gravados mantêm a categoria antiga) */}
                {categoriasDeArquivo(contract.tipoParte).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-2 block">
              <span className="text-xs font-medium text-foreground">Versão</span>
              <input
                type="text"
                value={versaoAutomatica ?? attachVer}
                onChange={(e) => setAttachVer(e.target.value)}
                readOnly={Boolean(versaoAutomatica)}
                title={versaoAutomatica && 'A versão da minuta segue a sequência'}
                className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono bg-card border border-input rounded-lg read-only:bg-muted/50"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (!attachName.trim()) return;
                addContractAttachment(contract.id, {
                  nome: attachName.trim(),
                  categoria: attachCat,
                  versao: versaoAutomatica ?? (attachVer.trim() || 'v1.0'),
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

          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2 px-3">Arquivo</th>
                  <th className="py-2 px-3">Categoria</th>
                  <th className="py-2 px-3">Versão</th>
                  <th className="py-2 px-3">Data</th>
                  <th className="py-2 px-3">Usuário</th>
                  <th className="py-2 px-3 text-right">Tamanho</th>
                  {deSuprimentos && <th className="py-2 px-3">Documento</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {contract.arquivos.map((arq) => {
                  const validacao = deSuprimentos ? validacaoDoArquivo(arq.id, contract.id, demandas) : undefined;
                  return (
                  <tr key={arq.id}>
                    <td className="py-2.5 px-3 font-medium text-foreground">
                      {arq.nome}
                      <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                        (simulado local)
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">
                      {/* Anexos herdados da proposta no encaminhamento: identificados como proposta comercial aprovada */}
                      {arq.observacao?.startsWith('Anexo herdado da proposta') ? (
                        <>
                          <span className="text-foreground">Proposta comercial aprovada</span>
                          <span className="block">
                            {arq.categoria} · {arq.observacao.replace('Anexo herdado da proposta ', 'proposta ')}
                          </span>
                        </>
                      ) : (
                        arq.categoria
                      )}
                      {validacao && (
                        <span className="mt-1 block">
                          <Selo tom={validacao.tom}>{validacao.rotulo}</Selo>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-foreground">{arq.versao}</td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground tabular-nums">
                      {formatDateBR(arq.dataUpload)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">{arq.usuario}</td>
                    <td className="py-2.5 px-3 text-right text-xs text-muted-foreground tabular-nums">
                      {arq.tamanho}
                    </td>
                    {deSuprimentos && (
                      <td className="py-2.5 px-3">
                        <AcoesDoDocumento arquivo={arq} subtitulo={displayCode} />
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* D-91: anexos das propostas vinculadas que não estão no contrato, lidos do CRM (sem cópia) */}
          {anexosDasPropostas.length > 0 && (
            <div className="space-y-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Proposta comercial aprovada · anexos no CRM</h3>
                <p className="text-xs text-muted-foreground">
                  Lidos da proposta, na versão vinculada; não são copiados para o contrato.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="tabela w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                      <th className="py-2 px-3">Arquivo</th>
                      <th className="py-2 px-3">Categoria no CRM</th>
                      <th className="py-2 px-3">Proposta</th>
                      <th className="py-2 px-3">Data</th>
                      <th className="py-2 px-3">Usuário</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {anexosDasPropostas.map(({ arquivo, proposta }) => (
                      <tr key={`${proposta}-${arquivo.id}`}>
                        <td className="py-2.5 px-3 font-medium text-foreground">{arquivo.nome}</td>
                        <td className="py-2.5 px-3 text-xs text-muted-foreground">{arquivo.categoria}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-foreground">{proposta}</td>
                        <td className="py-2.5 px-3 text-xs text-muted-foreground tabular-nums">
                          {formatDateBR(arquivo.dataUpload)}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-muted-foreground">{arquivo.usuario}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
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
                  <tr key={doc.id} data-registro={doc.id} className="hover:bg-muted/50">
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
                {deSuprimentos
                  ? 'Obrigações do contrato. A de validação da minuta é do Jurídico: criada no encaminhamento, reúne o histórico de análises e termina com a aprovação.'
                  : 'Obrigações do Jurídico aparecem também em Controle > Obrigações; tarefas operacionais de outros departamentos ficam apenas neste contrato.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setNewObrModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova obrigação</span>
              </button>
            </div>
          </div>

          <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
            {contractObligations.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Nenhuma obrigação registrada neste contrato.
              </div>
            ) : (
              <div className="@container overflow-x-auto">
                <table className="tabela w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                      <th className="py-2.5 px-4">Obrigação</th>
                      <th className="py-2.5 px-4">Departamento</th>
                      <th className="py-2.5 px-4">Responsável</th>
                      <th className="py-2.5 px-4">Prazo</th>
                      <th className="py-2.5 px-4">Periodicidade</th>
                      <th className="py-2.5 px-4">Situação</th>
                      <th className="py-2.5 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {contractObligations.map((obr) => {
                      const genDoc = obr.documentoGeradoId
                        ? controlledDocs.find((d) => d.id === obr.documentoGeradoId)
                        : null;
                      // D-123: a obrigação de validação mostra o responsável e o resultado da demanda
                      const demanda = demandaDaObrigacao(obr, demandas);
                      return (
                        <React.Fragment key={obr.id}>
                          <tr data-registro={obr.id}>
                            <td className="py-3 px-4">
                              <div className="font-medium text-foreground">{obr.descricao}</div>
                              {obr.exigeDocumento && (
                                <div className="text-xs text-primary mt-0.5">
                                  Exige documento: {obr.tipoDocumentoExigido}
                                  {genDoc && ` → Gerado: ${genDoc.numero}`}
                                </div>
                              )}
                              {demanda && <div className="mt-0.5 text-xs text-muted-foreground">Demanda {demanda.codigo}</div>}
                            </td>
                            <td className="py-3 px-4 text-xs font-medium text-foreground">{obr.departamento}</td>
                            <td className="py-3 px-4 text-xs text-foreground">
                              {demanda ? (
                                rotuloDoResponsavel(demanda.responsavel)
                              ) : (
                                <ResponsavelDaAtividade chave={chave('obrigacoes', obr.id)} nome={obr.responsavel} />
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-muted-foreground tabular-nums">
                              {formatDateBR(obr.prazo)}
                            </td>
                            <td className="py-3 px-4 text-xs text-muted-foreground">{obr.periodicidade}</td>
                            <td className="py-3 px-4">
                              <SituacaoDaObrigacao obrigacao={obr} />
                              {demanda && (
                                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                  Resultado: <SeloDaValidacao demanda={demanda} />
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {demanda ? (
                                <button
                                  type="button"
                                  onClick={() => setHistoricoAberto(historicoAberto === obr.id ? null : obr.id)}
                                  aria-expanded={historicoAberto === obr.id}
                                  className="text-xs font-medium text-primary hover:underline"
                                >
                                  {historicoAberto === obr.id ? 'Recolher histórico de análises' : 'Visualizar histórico de análises'}
                                </button>
                              ) : obr.situacao !== 'Concluída' ? (
                                <ExecucaoDaAtividade
                                  chave={chave('obrigacoes', obr.id)}
                                  senao={<span className="text-xs text-muted-foreground/70">—</span>}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setSelectedObligation(obr)}
                                    className="px-3 py-1.5 text-xs font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
                                  >
                                    Executar / Concluir
                                  </button>
                                </ExecucaoDaAtividade>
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
                          {/* D-128: o histórico de análises faz parte da obrigação de validação */}
                          {demanda && historicoAberto === obr.id && (
                            <tr>
                              <td colSpan={7} className="px-4 py-4">
                                {/* Na tela estreita a tabela rola de lado, e o histórico fica na largura visível */}
                                <div className="sticky left-4 w-[calc(100cqw-2rem)]">
                                  <HistoricoDaObrigacao contrato={contract} obrigacaoId={obr.id} />
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 7: REAJUSTES (pedido de 18/12/2026: processo de reajuste completo) */}
      {activeTab === 'reajustes' && (
        <ReajustesDoContrato contract={contract} onAbrirContinuidade={() => setActiveTab('continuidade')} />
      )}

      {/* TAB 9: DEMANDAS JURÍDICAS (D-120) */}
      {activeTab === 'demandas' && podeOperarDemandas && <DemandasDoContrato contratoId={contract.id} />}

      {/* TAB 8: CONTINUIDADE E ADITIVOS */}
      {activeTab === 'continuidade' && (
        <div className="space-y-5">
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-3">
                <div className="text-xs text-muted-foreground">Situação do contrato</div>
                <div className="mt-1">
                  <SituacaoDoContrato contrato={contract} />
                </div>
              </div>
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

            <div className="flex flex-wrap items-center gap-2">
              {planejamento && (
                <button
                  type="button"
                  onClick={() => abrirPlanejamento(contract.id)}
                  className="px-3.5 py-2 text-xs font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
                >
                  Abrir Planejamento de Encerramento
                </button>
              )}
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
                O aditivo é uma atualização formal deste contrato e só o altera quando a assinatura é confirmada.
                Encaminhado ou não para Contratos Pendentes, precisa de um responsável para iniciar a análise. As ações
                são as mesmas de Controle › Aditivos, sobre o mesmo termo, inclusive anexar o documento assinado e confirmar a
                assinatura.
              </p>
            </div>
            {contract.aditivos.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Nenhum termo aditivo vinculado a este contrato.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {contract.aditivos.map((ad) => {
                  // D-106: a condução da tramitação (etapas, ações, pendências, documentos e histórico) fica em TramitacaoDoAditivo;
                  // a aba Reajustes só consulta. D-115: a assinatura também é concluída aqui.
                  const reajusteDeOrigem = ad.reajusteId ? adjustments.find((a) => a.id === ad.reajusteId) : undefined;
                  return (
                    <div
                      key={ad.id}
                      id={`aditivo-${ad.id}`}
                      aria-current={ad.id === aditivoSelecionado ? 'true' : undefined}
                      className={`p-5 space-y-3 scroll-mt-32 ${
                        ad.id === aditivoSelecionado ? 'bg-primary/5 ring-2 ring-inset ring-primary/30' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">{ad.identificacao}</span>
                            <SituacaoDoAditivo aditivo={ad} />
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
                            Registrado em {formatDateBR(ad.dataRegistro)} por {ad.responsavel}
                            {ad.novaDataTermino && ad.finalidade === 'Renovação de prazo'
                              ? ` · Nova data de término prevista: ${formatDateBR(ad.novaDataTermino)}`
                              : ''}
                            {ad.novoValor ? ` · Novo valor previsto: ${formatCurrency(ad.novoValor)}` : ''}
                            {` · Encaminhamento para Contratos Pendentes: ${textoDoEncaminhamento(ad)}`}
                          </div>
                          {reajusteDeOrigem && (
                            <div className="text-xs text-muted-foreground">
                              Reajuste de origem:{' '}
                              <strong className="font-medium text-foreground">{nomeDaVersao(reajusteDeOrigem)}</strong>
                              {reajusteDeOrigem.documentoGerado && (
                                <span className="font-mono"> · {reajusteDeOrigem.documentoGerado}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <TramitacaoDoAditivo
                        contract={contract}
                        aditivo={ad}
                        onIrParaReajustes={() => setActiveTab('reajustes')}
                      />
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
                        {(() => {
                          const p = v.propostaId ? proposals.find((x) => x.id === v.propostaId) : originProposal;
                          return p ? `${p.numero} ` : '';
                        })()}
                        {v.versao}
                      </span>
                      <span className="text-muted-foreground"> — {formatarTotaisPorMoeda(totaisDaVersao(v))}</span>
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

          {/* D-130: comunicações enviadas aos departamentos, com o reajuste e o instrumento de origem */}
          <EncaminhamentosDoContrato contract={contract} />

          {/* Histórico completo do contrato */}
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <h2 className="text-sm font-semibold text-foreground mb-3">Histórico do Contrato</h2>
            <div className="divide-y divide-border/60 text-xs">
              {contract.historico.map((h) => (
                <div key={h.id} className="py-2 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-medium text-foreground">{h.acao}</span>
                    {h.detalhe && <span className="text-muted-foreground"> — {h.detalhe}</span>}
                    <LinksDosDocumentos arquivos={anexosDoEvento(contract, h)} subtitulo={`${displayCode} · ${h.acao}`} />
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
              disabled={!motivoRenegociacao || !justificativaRenegociacao.trim() || !propostaRenegociacao}
              onClick={() => {
                sendContractToRenegotiation(contract.id, motivoRenegociacao, justificativaRenegociacao, propostaRenegociacao);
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
              <dt className="text-xs text-muted-foreground">
                {vinculosDoContrato.length > 1 ? 'Propostas vinculadas' : 'Proposta vinculada'}
              </dt>
              <dd className="font-mono font-medium text-foreground">
                {vinculosDoContrato.length > 0
                  ? vinculosDoContrato
                      .map((v) => `${proposals.find((p) => p.id === v.propostaId)?.numero || '—'} · ${v.versao}`)
                      .join(', ')
                  : '—'}
              </dd>
            </div>
          </dl>
          {vinculosDoContrato.length > 1 && (
            <label className="block">
              <span className="text-xs font-medium text-foreground">Proposta a renegociar *</span>
              <select
                value={propostaRenegociacao}
                onChange={(e) => setPropostaRenegociacao(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="">Selecione a proposta</option>
                {vinculosDoContrato.map((v) => {
                  const p = proposals.find((x) => x.id === v.propostaId);
                  return (
                    <option key={v.propostaId} value={v.propostaId}>
                      {p?.numero || v.propostaId} ({v.versao}) — {p?.titulo}
                    </option>
                  );
                })}
              </select>
              <span className="mt-1 block text-xs text-muted-foreground">
                Só essa proposta volta ao CRM como &quot;Necessário reavaliação&quot;; na volta, só o bloco e os itens dela
                são atualizados.
              </span>
            </label>
          )}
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

      {/* Retorno de etapa: única forma de voltar o status, sempre com o motivo registrado */}
      <Modal
        open={retornoAberto && Boolean(etapaAnterior)}
        onClose={() => setRetornoAberto(false)}
        title={`Voltar para ${etapaAnterior ?? ''}`}
        subtitle={`${displayCode} · ${contract.titulo}`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRetornoAberto(false)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="retorno-de-etapa-form"
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              Voltar etapa
            </button>
          </>
        }
      >
        <form id="retorno-de-etapa-form" onSubmit={confirmarRetorno} noValidate className="space-y-3 text-sm">
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-3">
            <div>
              <dt className="text-xs text-muted-foreground">Etapa atual</dt>
              <dd className="font-medium text-foreground">{contract.situacao}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Volta para</dt>
              <dd className="font-medium text-foreground">{etapaAnterior}</dd>
            </div>
          </dl>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Motivo do retorno *</span>
            <textarea
              rows={4}
              value={motivoRetorno}
              onChange={(e) => setMotivoRetorno(e.target.value)}
              aria-invalid={tentouRetornar && !motivoRetorno.trim()}
              className={`mt-1 w-full px-3 py-1.5 text-sm bg-card border rounded-lg ${
                tentouRetornar && !motivoRetorno.trim() ? 'border-urgente' : 'border-input'
              }`}
              autoFocus
            />
            {tentouRetornar && !motivoRetorno.trim() && (
              <span className="mt-1 block text-xs text-urgente-forte">Informe o motivo do retorno.</span>
            )}
          </label>
          <p className="text-xs text-muted-foreground">O motivo fica registrado no histórico do contrato.</p>
        </form>
      </Modal>

      <ContractFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        defaultPartyType={contract.tipoParte}
        editingContract={contract}
      />

      <CadastroComplementarModal
        open={complementarAberto}
        onClose={() => setComplementarAberto(false)}
        contract={contract}
      />

      <ContinuityAnalysisModal
        open={continuityOpen}
        onClose={() => setContinuityOpen(false)}
        contractId={contract.id}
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
                onChange={(e) => {
                  setObrDept(e.target.value as ObligationDepartment);
                  setObrResp('');
                }}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                {/* D-123: em Suprimentos, a obrigação do Jurídico é só a validação da minuta, que tem ação própria */}
                {departamentosDaPendencia(contract).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Responsável (opcional)</span>
              <select
                value={obrResp}
                onChange={(e) => setObrResp(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <OpcoesDeResponsavel departamento={obrDept} />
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

      {encaminhando && (
        <EncaminharMinutaModal contrato={contract} onClose={() => setEncaminhando(false)} />
      )}

      {/* Reajuste iniciado pelo card Pendências */}
      <ReajusteModal
        open={Boolean(reajusteAIniciar)}
        onClose={() => setReajusteAIniciar(null)}
        contrato={contract}
        reajuste={reajusteAIniciar}
      />
      {reajusteAFormalizar && (
        <FormalizacaoDoReajusteModal
          contract={contract}
          processo={reajusteAFormalizar}
          onClose={() => setReajusteAFormalizar(null)}
        />
      )}

    </div>
  );
};
