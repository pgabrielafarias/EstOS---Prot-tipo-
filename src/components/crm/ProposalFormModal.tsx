import React, { useEffect, useState } from 'react';
import { ChevronDown, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AttachmentFile,
  CommercialItem,
  CostComponent,
  FaturamentoRecorrente,
  GroupCompany,
  ModalidadeDeFaturamento,
  Moeda,
  ItemCategory,
  ParcelaDePagamento,
  Proposal,
  ProposalStatus,
  ProposalVersionSnapshot,
  SignatarioIndicado,
  VencimentoDoPagamento,
} from '../../types/estos';
import { proximaVersao } from '../../utils/versoesDaProposta';
import { limparPrazos } from '../../utils/prazosDoItem';
import { errosDasCondicoes, limparEtapa, limparGarantia, OUTRO_EVENTO } from '../../utils/condicoesDeExecucao';
import {
  errosDasParcelas,
  errosDoRecorrente,
  EVENTOS_DE_FATURAMENTO,
  limparParcela,
  limparRecorrente,
  MODALIDADES_DE_FATURAMENTO,
  novaParcela,
  PERIODICIDADES_RECORRENTES,
  primeiroFaturamentoDasParcelas,
  recorrentePreenchido,
  REFERENCIAS_DE_VENCIMENTO,
  resumoDoRecorrente,
  TERMINOS_DA_RECORRENCIA,
  textosAnteriores,
  usaParcelas,
  usaRecorrente,
} from '../../utils/parcelasDePagamento';
import { EtapasDoItem } from './EtapasDoItem';
import { TabelaDeParcelas } from '../ui/TabelaDeParcelas';
import {
  EMPRESAS_DO_GRUPO,
  formatarTotaisPorMoeda,
  formatCurrency,
  MOEDAS,
  moedaDoItem,
  opcoesDeEmpresa,
  REFERENCE_TODAY,
  rotuloDaEmpresa,
  simboloDaMoeda,
  totaisPorMoeda,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';
import { ResumoFinanceiroQuadros } from './ResumoFinanceiroQuadros';
import { SignatariosDaProposta } from './SignatariosDaProposta';
import {
  CATEGORIAS_DE_CUSTO,
  coligadasDosItens,
  copiarItens,
  custoDoItem,
  resumoFinanceiro,
  totalDoComponente,
  vendaDoItem,
} from '../../utils/custosDaProposta';

// D-93: primeiro faturamento, periodicidade e início gerais (D-88/D-91). Não são mais editados no formulário:
// ficam gravados como estavam e aparecem como texto anterior quando não passaram ao bloco recorrente.
type CamposAnteriores = Pick<
  Proposal,
  | 'formaPrimeiroFaturamento'
  | 'dataPrimeiroFaturamento'
  | 'eventoPrimeiroFaturamento'
  | 'eventoPrimeiroFaturamentoOutro'
  | 'periodicidadeFaturamento'
  | 'periodicidadeOutra'
  | 'eventoInicioFaturamento'
  | 'eventoInicioFaturamentoOutro'
>;

const camposAnteriores = (p: CamposAnteriores): CamposAnteriores => ({
  formaPrimeiroFaturamento: p.formaPrimeiroFaturamento,
  dataPrimeiroFaturamento: p.dataPrimeiroFaturamento,
  eventoPrimeiroFaturamento: p.eventoPrimeiroFaturamento,
  eventoPrimeiroFaturamentoOutro: p.eventoPrimeiroFaturamentoOutro,
  periodicidadeFaturamento: p.periodicidadeFaturamento,
  periodicidadeOutra: p.periodicidadeOutra,
  eventoInicioFaturamento: p.eventoInicioFaturamento,
  eventoInicioFaturamentoOutro: p.eventoInicioFaturamentoOutro,
});

const juntarComE = (partes: string[]): string =>
  partes.length <= 1 ? partes.join('') : `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`;

// D-93: data prevista ou evento sem data exata (início da recorrência e primeiro faturamento recorrente).
const CampoDeMomento: React.FC<{
  rotulo: string;
  ajuda: string;
  nome: string;
  forma?: 'Data prevista' | 'Evento';
  data?: string;
  evento?: string;
  outro?: string;
  onChange: (patch: { forma?: 'Data prevista' | 'Evento'; data?: string; evento?: string; outro?: string }) => void;
}> = ({ rotulo, ajuda, nome, forma = 'Data prevista', data, evento, outro, onChange }) => (
  <div className="space-y-1.5">
    <div>
      <span className="text-xs font-medium text-foreground">{rotulo}</span>
      <span className="block text-[11px] text-muted-foreground">{ajuda}</span>
    </div>
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {(['Data prevista', 'Evento'] as const).map((f) => (
        <label key={f} className="inline-flex items-center gap-1.5">
          <input type="radio" name={nome} checked={forma === f} onChange={() => onChange({ forma: f })} />
          <span>{f === 'Data prevista' ? 'Data prevista' : 'Evento (sem data exata)'}</span>
        </label>
      ))}
    </div>
    {forma === 'Data prevista' ? (
      <input
        type="date"
        value={data || ''}
        onChange={(e) => onChange({ data: e.target.value || undefined })}
        aria-label={`${rotulo}: data prevista`}
        className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
      />
    ) : (
      <>
        <select
          value={evento || ''}
          onChange={(e) => onChange({ evento: e.target.value || undefined })}
          aria-label={`${rotulo}: evento`}
          className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
        >
          <option value="">Selecione o evento</option>
          {EVENTOS_DE_FATURAMENTO.map((ev) => (
            <option key={ev} value={ev}>
              {ev}
            </option>
          ))}
        </select>
        {evento === OUTRO_EVENTO && (
          <input
            type="text"
            value={outro || ''}
            onChange={(e) => onChange({ outro: e.target.value })}
            placeholder="Qual evento?"
            aria-label={`${rotulo}: outro evento`}
            className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
          />
        )}
      </>
    )}
  </div>
);

interface ProposalFormModalProps {
  open: boolean;
  onClose: () => void;
  editingProposal?: Proposal | null;
  presetClientId?: string;
  presetOpportunityId?: string;
  // novaVersao: mesmo formulário, gera a próxima versão da proposta; consulta: dados de uma versão anterior, só leitura
  modo?: 'editar' | 'novaVersao' | 'consulta';
  versaoConsultada?: ProposalVersionSnapshot | null;
}

export const ProposalFormModal: React.FC<ProposalFormModalProps> = ({
  open,
  onClose,
  editingProposal,
  presetClientId,
  presetOpportunityId,
  modo = 'editar',
  versaoConsultada,
}) => {
  const { clients, opportunities, equipments, users, saveProposal, createProposalNewVersion, openProposal } =
    useEstOS();
  const novaVersao = modo === 'novaVersao' && Boolean(editingProposal);
  const consulta = modo === 'consulta' && Boolean(editingProposal && versaoConsultada?.dados);

  // Group A
  const [versao, setVersao] = useState('v1.0');
  const [clienteId, setClienteId] = useState('');
  const [oportunidadeId, setOportunidadeId] = useState('');
  const [empresaFornecedora, setEmpresaFornecedora] = useState<GroupCompany>(EMPRESAS_DO_GRUPO[0]);
  const [responsavelComercial, setResponsavelComercial] = useState('Carlos Eduardo');
  const [dataEmissao, setDataEmissao] = useState(REFERENCE_TODAY);
  const [validade, setValidade] = useState('2027-01-31');
  const [situacao, setSituacao] = useState<ProposalStatus>('Em elaboração');

  // Group B
  const [titulo, setTitulo] = useState('');
  const [descricaoSolucao, setDescricaoSolucao] = useState('');

  // Group C
  const [itens, setItens] = useState<CommercialItem[]>([]);

  // Group D
  const [modeloPrecificacao, setModeloPrecificacao] = useState('Preço fechado por escopo');
  const [descontoGeralPercentual, setDescontoGeralPercentual] = useState(0);
  // Textos livres anteriores à D-91: não são mais editados; ficam gravados como "texto anterior"
  const [condicoesPagamento, setCondicoesPagamento] = useState('');
  const [parcelas, setParcelas] = useState('');
  const [prazosEntrega, setPrazosEntrega] = useState('');
  const [garantias, setGarantias] = useState('');
  const [vencimentoPagamento, setVencimentoPagamento] = useState('');
  const [prazoVigenciaMeses, setPrazoVigenciaMeses] = useState<number | null>(null);
  const [periodoMinimoVigenciaMeses, setPeriodoMinimoVigenciaMeses] = useState<number | null>(null);
  const [condicoesEspecificas, setCondicoesEspecificas] = useState('');
  // D-91: condições comerciais estruturadas
  const [parcelasPagamento, setParcelasPagamento] = useState<ParcelaDePagamento[]>([]);
  const [vencimento, setVencimento] = useState<VencimentoDoPagamento>({}); // prazo padrão + condição específica do pagamento
  // D-93: modalidade de faturamento e cobrança recorrente. Ao trocar a modalidade, os dados do bloco que deixa de
  // aparecer ficam guardados até salvar; ao salvar, o Comercial confirma o descarte.
  const [modalidadeFaturamento, setModalidadeFaturamento] = useState<ModalidadeDeFaturamento | ''>('');
  const [faturamentoRecorrente, setFaturamentoRecorrente] = useState<FaturamentoRecorrente>({});
  const [faturamentoAnterior, setFaturamentoAnterior] = useState<CamposAnteriores>({});
  const [sugestaoDeParcelasAplicada, setSugestaoDeParcelasAplicada] = useState(false);
  const [descartePendente, setDescartePendente] = useState<string[] | null>(null);

  // Group E
  const [arquivos, setArquivos] = useState<AttachmentFile[]>([]);
  const [newFileName, setNewFileName] = useState('');
  const [newFileCategory, setNewFileCategory] = useState('Proposta Word');

  // Signatários do cliente (contatos do cliente da proposta)
  const [signatarios, setSignatarios] = useState<SignatarioIndicado[]>([]);
  const [avisoSignatarios, setAvisoSignatarios] = useState('');

  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setAvisoSignatarios('');
    setDescartePendente(null);
    setSugestaoDeParcelasAplicada(false);
    if (editingProposal) {
      // Consulta: dados guardados da versão escolhida; nova versão: parte da última versão.
      // D-93: versões guardadas sem modalidade não herdam a modalidade atual.
      const base =
        consulta && versaoConsultada?.dados
          ? {
              ...editingProposal,
              modalidadeFaturamento: undefined,
              faturamentoRecorrente: undefined,
              ...versaoConsultada.dados,
              versao: versaoConsultada.versao,
              situacao: versaoConsultada.situacao,
            }
          : editingProposal;
      setVersao(base.versao);
      setClienteId(base.clienteId);
      setOportunidadeId(base.oportunidadeId);
      setEmpresaFornecedora(base.empresaFornecedora);
      setResponsavelComercial(base.responsavelComercial);
      setDataEmissao(base.dataEmissao);
      setValidade(base.validade);
      setSituacao(base.situacao);
      setTitulo(base.titulo);
      setDescricaoSolucao(base.descricaoSolucao);
      setItens(copiarItens(base.itens, base.empresaFornecedora));
      setModeloPrecificacao(base.modeloPrecificacao);
      setDescontoGeralPercentual(base.descontoGeralPercentual);
      setCondicoesPagamento(base.condicoesPagamento);
      setParcelas(base.parcelas);
      setPrazosEntrega(base.prazosEntrega);
      setGarantias(base.garantias);
      setCondicoesEspecificas(base.condicoesEspecificas);
      setVencimentoPagamento(base.vencimentoPagamento || '');
      setPrazoVigenciaMeses(base.prazoVigenciaMeses ?? null);
      setPeriodoMinimoVigenciaMeses(base.periodoMinimoVigenciaMeses ?? null);
      setParcelasPagamento((base.parcelasPagamento || []).map((x) => ({ ...x })));
      setVencimento({ ...(base.vencimento || {}) });
      setModalidadeFaturamento(base.modalidadeFaturamento || '');
      setFaturamentoRecorrente({ ...(base.faturamentoRecorrente || {}) });
      setFaturamentoAnterior(camposAnteriores(base));
      setArquivos(base.arquivos);
      setSignatarios(base.signatarios || []);
      if (novaVersao) {
        setVersao(proximaVersao(base.versao));
        setSituacao('Em elaboração');
      }
    } else {
      const targetClientId = presetClientId || clients[0]?.id || '';
      const clientOpps = opportunities.filter((o) => o.clienteId === targetClientId);
      setVersao('v1.0');
      setClienteId(targetClientId);
      setOportunidadeId(presetOpportunityId || clientOpps[0]?.id || '');
      setEmpresaFornecedora(EMPRESAS_DO_GRUPO[0]);
      setResponsavelComercial('Carlos Eduardo');
      setDataEmissao(REFERENCE_TODAY);
      setValidade('2027-01-31');
      setSituacao('Em elaboração');
      setTitulo('');
      setDescricaoSolucao('');
      setItens([
        {
          id: `pi-${Date.now()}`,
          categoria: 'Equipamento',
          descricao: '',
          quantidade: 1,
          unidade: 'UN',
          valorUnitario: 0,
          descontoPercentual: 0,
          moeda: 'BRL',
          coligada: EMPRESAS_DO_GRUPO[0],
          custos: [],
        },
      ]);
      setModeloPrecificacao('Preço fechado por fornecimento + serviços');
      setDescontoGeralPercentual(0);
      setCondicoesPagamento('');
      setParcelas('');
      setPrazosEntrega('');
      setGarantias('');
      setCondicoesEspecificas('');
      setVencimentoPagamento('');
      setPrazoVigenciaMeses(null);
      setPeriodoMinimoVigenciaMeses(null);
      // D-93: a modalidade começa sem seleção (campo obrigatório). A sugestão inicial de parcelas (30% / 40% / 30%)
      // entra quando o Comercial escolhe uma modalidade com parcelas (ver escolherModalidade).
      setParcelasPagamento([]);
      setVencimento({});
      setModalidadeFaturamento('');
      setFaturamentoRecorrente({});
      setFaturamentoAnterior({});
      setArquivos([]);
      setSignatarios([]);
    }
  }, [open, editingProposal, presetClientId, presetOpportunityId, modo, versaoConsultada]);

  const availableOpps = opportunities.filter((o) => o.clienteId === clienteId);

  const handleAddItem = () => {
    setItens((prev) => [
      ...prev,
      {
        id: `pi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        categoria: 'Serviço',
        descricao: '',
        quantidade: 1,
        unidade: 'UN',
        valorUnitario: 0,
        descontoPercentual: 0,
        moeda: 'BRL',
        coligada: empresaFornecedora,
        custos: [],
      },
    ]);
  };

  const handleUpdateItem = (idx: number, patch: Partial<CommercialItem>) => {
    setItens((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  // Composição de custos: cada componente pertence ao item e herda a coligada dele
  const alterarCustos = (idx: number, alterar: (custos: CostComponent[]) => CostComponent[]) => {
    setItens((prev) => prev.map((it, i) => (i === idx ? { ...it, custos: alterar(it.custos || []) } : it)));
  };

  const handleAddCusto = (idx: number) =>
    alterarCustos(idx, (custos) => [
      ...custos,
      {
        id: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        categoria: '',
        descricao: '',
        quantidade: 1,
        unidade: 'UN',
        valorUnitario: 0,
      },
    ]);

  const handleUpdateCusto = (idx: number, custoId: string, patch: Partial<CostComponent>) =>
    alterarCustos(idx, (custos) => custos.map((c) => (c.id === custoId ? { ...c, ...patch } : c)));

  const handleRemoveCusto = (idx: number, custoId: string) =>
    alterarCustos(idx, (custos) => custos.filter((c) => c.id !== custoId));

  const handleRemoveItem = (idx: number) => {
    if (itens.length <= 1) return;
    setItens((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSimulateAttach = () => {
    if (!newFileName.trim()) return;
    const attached: AttachmentFile = {
      id: `pa-${Date.now()}`,
      nome: newFileName.trim(),
      categoria: newFileCategory,
      versao,
      dataUpload: REFERENCE_TODAY,
      usuario: responsavelComercial,
      tamanho: '1,1 MB',
      simuladoLocal: true,
    };
    setArquivos((prev) => [attached, ...prev]);
    setNewFileName('');
  };

  // D-93: escolha da modalidade. Nada é apagado ao trocar; na proposta nova, a sugestão de parcelas que o
  // formulário já trazia (30% / 40% / 30%) entra na primeira escolha de uma modalidade com parcelas.
  const escolherModalidade = (m: ModalidadeDeFaturamento) => {
    setModalidadeFaturamento(m);
    setDescartePendente(null);
    if (usaParcelas(m) && !editingProposal && !sugestaoDeParcelasAplicada && parcelasPagamento.length === 0) {
      setParcelasPagamento([
        { ...novaParcela(), percentual: 30, evento: 'Assinatura do contrato' },
        { ...novaParcela(), percentual: 40, evento: 'Entrega do equipamento' },
        { ...novaParcela(), percentual: 30, evento: 'Comissionamento' },
      ]);
      setSugestaoDeParcelasAplicada(true);
    }
  };
  const alterarRecorrente = (patch: Partial<FaturamentoRecorrente>) => {
    setFaturamentoRecorrente((r) => ({ ...r, ...patch }));
    setDescartePendente(null);
  };

  const totaisGerais = totaisPorMoeda(itens, descontoGeralPercentual); // um total por moeda, sem conversão
  const modalidade = modalidadeFaturamento || undefined;
  const moedaSugerida: Moeda = totaisGerais.length === 1 ? totaisGerais[0].moeda : 'BRL';
  const recorrenteExibido: FaturamentoRecorrente = {
    ...faturamentoRecorrente,
    moeda: faturamentoRecorrente.moeda || moedaSugerida,
  };
  // Dados guardados de um bloco que a modalidade escolhida não usa (descartados ao salvar, com confirmação)
  const dadosForaDaModalidade = modalidade
    ? [
        ...(!usaParcelas(modalidade) && parcelasPagamento.length > 0 ? ['o cronograma de parcelas'] : []),
        ...(!usaRecorrente(modalidade) && recorrentePreenchido(faturamentoRecorrente)
          ? ['as condições de faturamento recorrente']
          : []),
      ]
    : [];
  const resumo = resumoFinanceiro(itens, descontoGeralPercentual);
  const coligadasEnvolvidas = coligadasDosItens(itens);
  // D-91: textos livres anteriores, visíveis só enquanto a estrutura correspondente estiver vazia
  const textosAnterioresVisiveis = textosAnteriores({
    itens,
    parcelasPagamento,
    condicoesPagamento,
    parcelas,
    vencimento: Object.keys(vencimento).some((k) => vencimento[k as keyof VencimentoDoPagamento]) ? vencimento : undefined,
    vencimentoPagamento,
    prazosEntrega,
    garantias,
    prazoVigenciaMeses: prazoVigenciaMeses ?? undefined,
    periodoMinimoVigenciaMeses: periodoMinimoVigenciaMeses ?? undefined,
    ...faturamentoAnterior,
    modalidadeFaturamento: modalidade,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    salvar(false);
  };

  const salvar = (confirmarDescarte: boolean) => {
    if (consulta) return;
    setDescartePendente(null);
    if (!clienteId || !titulo.trim()) {
      setError('Selecione o cliente e informe o título/objeto da proposta.');
      return;
    }
    // Componentes de custo totalmente vazios não são guardados
    const validItens = itens
      .filter((i) => i.descricao.trim() !== '')
      .map((i) => ({
        ...i,
        custos: (i.custos || []).filter(
          (c) => c.categoria.trim() !== '' || c.descricao.trim() !== '' || c.valorUnitario > 0
        ),
        prazos: limparPrazos(i.prazos),
        // D-91: só os campos pertinentes de cada etapa e da garantia são guardados
        etapas: i.etapas && i.etapas.length > 0 ? i.etapas.map(limparEtapa) : undefined,
        garantia: limparGarantia(i.garantia),
      }));
    if (validItens.length === 0) {
      setError('Cadastre ao menos um item (produto, equipamento ou serviço) na proposta.');
      return;
    }
    if (validItens.some((i) => !(i.quantidade >= 1))) {
      setError('Informe a quantidade (mínimo 1) de todos os itens da proposta.');
      return;
    }
    if (validItens.some((i) => !i.coligada)) {
      setError('Informe a coligada responsável pelo faturamento de todos os itens da proposta.');
      return;
    }

    // D-91/D-93: validações dos prazos, da garantia e das condições de pagamento da modalidade escolhida
    const totaisValidos = totaisPorMoeda(validItens, descontoGeralPercentual);
    const moedaUnica = totaisValidos.length === 1 ? totaisValidos[0].moeda : undefined;
    const recorrente: FaturamentoRecorrente = {
      ...faturamentoRecorrente,
      moeda: faturamentoRecorrente.moeda || moedaUnica || 'BRL',
    };
    const erros = [...validItens.flatMap(errosDasCondicoes)];
    if (!modalidade) erros.push('Selecione a modalidade de faturamento.');
    if (usaParcelas(modalidade)) {
      if (parcelasPagamento.length === 0) erros.push('Informe ao menos uma parcela no cronograma de parcelas.');
      erros.push(...errosDasParcelas(parcelasPagamento, totaisValidos));
    }
    if (usaRecorrente(modalidade)) erros.push(...errosDoRecorrente(recorrente));
    if ((vencimento.dias ?? 0) > 0 && !vencimento.referencia)
      erros.push('Informe a partir de quando conta o vencimento do pagamento.');
    if ((vencimento.dias ?? 0) > 0 && vencimento.referencia === OUTRO_EVENTO && !(vencimento.referenciaOutra || '').trim())
      erros.push('Descreva o evento que inicia a contagem do vencimento do pagamento.');
    if (erros.length > 0) {
      setError(Array.from(new Set(erros)).join('\n'));
      return;
    }
    setError('');
    // D-93: dados de um bloco que a modalidade não usa são descartados ao salvar, depois da confirmação
    if (dadosForaDaModalidade.length > 0 && !confirmarDescarte) {
      setDescartePendente(dadosForaDaModalidade);
      return;
    }

    const vencimentoLimpo: VencimentoDoPagamento = {
      ...((vencimento.dias ?? 0) > 0
        ? {
            dias: vencimento.dias,
            unidade: vencimento.unidade || 'dias corridos',
            referencia: vencimento.referencia,
            referenciaOutra: vencimento.referencia === OUTRO_EVENTO ? (vencimento.referenciaOutra || '').trim() : undefined,
          }
        : {}),
      ...((vencimento.condicaoEspecifica || '').trim() ? { condicaoEspecifica: vencimento.condicaoEspecifica!.trim() } : {}),
    };
    const dados = {
      clienteId,
      oportunidadeId,
      empresaFornecedora,
      responsavelComercial,
      dataEmissao,
      validade,
      titulo: titulo.trim(),
      descricaoSolucao: descricaoSolucao.trim() || titulo.trim(),
      itens: validItens,
      modeloPrecificacao,
      descontoGeralPercentual,
      // Textos anteriores à D-91: mantidos como estavam (só leitura)
      condicoesPagamento,
      parcelas,
      prazosEntrega,
      garantias,
      vencimentoPagamento: vencimentoPagamento.trim() || undefined,
      prazoVigenciaMeses: prazoVigenciaMeses ?? undefined,
      periodoMinimoVigenciaMeses: periodoMinimoVigenciaMeses ?? undefined,
      condicoesEspecificas,
      // D-91: estrutura
      parcelasPagamento:
        usaParcelas(modalidade) && parcelasPagamento.length > 0
          ? parcelasPagamento.map((p) => limparParcela(p, moedaUnica))
          : undefined,
      vencimento: Object.keys(vencimentoLimpo).length > 0 ? vencimentoLimpo : undefined,
      // D-93: modalidade e cobrança recorrente; campos gerais anteriores gravados como estavam
      modalidadeFaturamento: modalidade,
      faturamentoRecorrente: usaRecorrente(modalidade) ? limparRecorrente(recorrente, recorrente.moeda!) : undefined,
      ...faturamentoAnterior,
      arquivos,
      signatarios,
    };

    if (novaVersao && editingProposal) {
      createProposalNewVersion(editingProposal.id, dados);
      onClose();
      return;
    }

    const saved = saveProposal({ ...dados, id: editingProposal?.id, versao, situacao });
    onClose();
    if (!editingProposal && saved) {
      openProposal(saved.id);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        consulta && editingProposal && versaoConsultada
          ? `Proposta ${editingProposal.numero} · ${versaoConsultada.versao} (somente leitura)`
          : novaVersao && editingProposal
          ? `Nova versão — Proposta ${editingProposal.numero}`
          : editingProposal
          ? `Editar Proposta ${editingProposal.numero}`
          : 'Nova Proposta Comercial'
      }
      subtitle={
        consulta
          ? 'Dados guardados desta versão, preservados para consulta.'
          : novaVersao && editingProposal
          ? `Dados carregados da ${editingProposal.versao}, que fica preservada no histórico. A nova versão começa Em elaboração.`
          : 'Formulário estruturado em 5 grupos · Foco comercial no CRM'
      }
      size="2xl"
      footer={
        descartePendente && !consulta ? (
          <>
            <div className="mr-auto text-sm text-atencao-forte">
              Ao salvar com a modalidade {modalidade}, {juntarComE(descartePendente)}{' '}
              {descartePendente.length > 1 ? 'serão descartados' : descartePendente[0].startsWith('o ') ? 'será descartado' : 'serão descartadas'}.
            </div>
            <button
              type="button"
              onClick={() => setDescartePendente(null)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
            >
              Voltar e revisar
            </button>
            <button
              type="button"
              onClick={() => salvar(true)}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              Descartar e salvar
            </button>
          </>
        ) : (
        <>
          <div className="mr-auto text-sm text-muted-foreground">
            {totaisGerais.length > 1 ? 'Totais da proposta por moeda:' : 'Valor total da proposta:'}{' '}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {formatarTotaisPorMoeda(totaisGerais)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
          >
            {consulta ? 'Fechar' : 'Cancelar'}
          </button>
          {!consulta && (
            <button
              type="submit"
              form="proposal-form"
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
            >
              {novaVersao ? 'Salvar nova versão' : editingProposal ? 'Salvar alterações' : 'Salvar proposta'}
            </button>
          )}
        </>
        )
      }
    >
      <form id="proposal-form" onSubmit={handleSubmit}>
        <fieldset disabled={consulta} className="space-y-6 min-w-0">
        {error && (
          <div className="p-3 text-sm text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-lg whitespace-pre-line">
            {error}
          </div>
        )}

        {/* Grupo A */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            A. Identificação da proposta
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <span className="text-xs font-medium text-foreground">Número da proposta</span>
              <div className="mt-1 px-3 py-2 text-sm font-mono border border-border rounded-lg bg-muted/50 text-foreground">
                {editingProposal ? editingProposal.numero : 'Gerado automaticamente ao salvar'}
              </div>
            </div>
            <div>
              <span className="text-xs font-medium text-foreground">Versão</span>
              <div className="mt-1 px-3 py-2 text-sm font-mono border border-border rounded-lg bg-muted/50 text-foreground">
                {editingProposal ? versao : 'v1.0'}
              </div>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Situação</span>
              <select
                value={situacao}
                disabled={novaVersao}
                onChange={(e) => setSituacao(e.target.value as ProposalStatus)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="Rascunho">Rascunho</option>
                <option value="Em elaboração">Em elaboração</option>
                <option value="Enviada">Enviada</option>
                <option value="Em negociação">Em negociação</option>
                {(situacao === 'Necessário reavaliação' || situacao === 'Cancelada' || situacao === 'Expirada') && (
                  <option value={situacao}>{situacao}</option>
                )}
                <option value="Aprovada">Aprovada</option>
                <option value="Recusada">Recusada</option>
              </select>
            </label>

            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-foreground">Cliente *</span>
              <select
                value={clienteId}
                disabled={novaVersao}
                onChange={(e) => {
                  const nextCid = e.target.value;
                  setClienteId(nextCid);
                  // RN10: signatários de outro cliente não seguem com a proposta
                  if (signatarios.length > 0) {
                    setSignatarios([]);
                    setAvisoSignatarios('Cliente alterado: os signatários indicados do cliente anterior foram retirados da proposta.');
                  }
                  const firstOpp = opportunities.find((o) => o.clienteId === nextCid);
                  setOportunidadeId(firstOpp?.id || '');
                }}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                required
              >
                <option value="">Selecione um cliente</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.razaoSocial} ({c.cnpj})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-foreground">Oportunidade vinculada</span>
              <select
                value={oportunidadeId}
                disabled={novaVersao}
                onChange={(e) => setOportunidadeId(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="">Sem oportunidade específica</option>
                {availableOpps.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} — {o.titulo}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-foreground">Empresa fornecedora (Grupo)</span>
              <select
                value={empresaFornecedora}
                disabled={novaVersao}
                onChange={(e) => setEmpresaFornecedora(e.target.value as GroupCompany)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                {opcoesDeEmpresa(empresaFornecedora).map((c) => (
                  <option key={c} value={c}>
                    {rotuloDaEmpresa(c)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-foreground">Responsável comercial</span>
              <select
                value={responsavelComercial}
                onChange={(e) => setResponsavelComercial(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.nome}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-xs font-medium text-foreground">Emissão</span>
                <input
                  type="date"
                  value={dataEmissao}
                  onChange={(e) => setDataEmissao(e.target.value)}
                  className="mt-1 w-full px-2.5 h-10 py-2 text-xs border border-input rounded-xl"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-foreground">Validade</span>
                <input
                  type="date"
                  value={validade}
                  onChange={(e) => setValidade(e.target.value)}
                  className="mt-1 w-full px-2.5 h-10 py-2 text-xs border border-input rounded-xl"
                />
              </label>
            </div>

            <div className="md:col-span-3">
              <span className="text-xs font-medium text-foreground">Coligadas envolvidas</span>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                {coligadasEnvolvidas.length === 0 ? (
                  <span className="text-muted-foreground">Definidas pela coligada responsável de cada item.</span>
                ) : (
                  coligadasEnvolvidas.map((g) => (
                    <span
                      key={g.coligada}
                      className="px-2 py-0.5 font-medium text-foreground bg-muted border border-border rounded-full"
                    >
                      {g.coligada} · {g.itens.length} {g.itens.length === 1 ? 'item' : 'itens'}
                    </span>
                  ))
                )}
                <span className="text-muted-foreground">(conforme os itens do grupo C)</span>
              </div>
            </div>
          </div>
        </section>

        <SignatariosDaProposta
          cliente={clients.find((c) => c.id === clienteId)}
          signatarios={signatarios}
          onChange={(lista) => {
            setSignatarios(lista);
            setAvisoSignatarios('');
          }}
          aviso={avisoSignatarios}
        />

        {/* Grupo B */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            B. Objeto da proposta
          </h3>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Título da proposta *</span>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Fornecimento de scanner de raio X SVX 6040"
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              required
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-foreground">Descrição da solução ofertada</span>
            <textarea
              rows={2}
              value={descricaoSolucao}
              onChange={(e) => setDescricaoSolucao(e.target.value)}
              placeholder="Descreva a solução técnica e o escopo ofertado..."
              className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
            />
          </label>
        </section>

        {/* Grupo C */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              C. Itens da proposta (escopo)
            </h3>
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar item</span>
            </button>
          </div>
          <div className="space-y-2.5">
            {itens.map((item, idx) => {
              const itemTotal = vendaDoItem(item);
              const moeda = moedaDoItem(item); // valores do item e dos seus custos ficam nesta moeda
              const simbolo = simboloDaMoeda(moeda);
              const custoItem = custoDoItem(item);
              const custos = item.custos || [];
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end p-3 bg-muted/50 border border-border rounded-lg"
                >
                  <label className="md:col-span-2 block">
                    <span className="text-xs font-medium text-muted-foreground">Tipo</span>
                    <select
                      value={item.categoria}
                      onChange={(e) =>
                        handleUpdateItem(idx, { categoria: e.target.value as ItemCategory })
                      }
                      className="mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                    >
                      <option value="Produto">Produto</option>
                      <option value="Equipamento">Equipamento</option>
                      <option value="Serviço">Serviço</option>
                    </select>
                  </label>
                  <label className="md:col-span-3 block">
                    <span className="text-xs font-medium text-muted-foreground">Descrição *</span>
                    <input
                      type="text"
                      value={item.descricao}
                      onChange={(e) => handleUpdateItem(idx, { descricao: e.target.value })}
                      placeholder="Ex.: Scanner SVX 6040"
                      className="mt-1 w-full px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                    />
                  </label>
                  <label className="md:col-span-1 block">
                    <span className="text-xs font-medium text-muted-foreground">Qtd</span>
                    <CampoNumerico
                      min={1}
                      zeroComoVazio
                      value={item.quantidade}
                      onValueChange={(n) => handleUpdateItem(idx, { quantidade: n ?? 0 })}
                      className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                    />
                  </label>
                  <label className="md:col-span-1 block">
                    <span className="text-xs font-medium text-muted-foreground">UN</span>
                    <input
                      type="text"
                      value={item.unidade}
                      onChange={(e) => handleUpdateItem(idx, { unidade: e.target.value })}
                      className="mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                    />
                  </label>
                  <label className="md:col-span-1 block">
                    <span className="text-xs font-medium text-muted-foreground">Moeda</span>
                    <select
                      value={moeda}
                      onChange={(e) => handleUpdateItem(idx, { moeda: e.target.value as Moeda })}
                      title={MOEDAS.find((m) => m.codigo === moeda)?.nome}
                      className="mt-1 w-full px-1.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                    >
                      {MOEDAS.map((m) => (
                        <option key={m.codigo} value={m.codigo} title={`${m.nome} (${m.simbolo})`}>
                          {m.codigo}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="md:col-span-2 block">
                    <span className="text-xs font-medium text-muted-foreground">Valor unit. ({simbolo})</span>
                    <CampoNumerico
                      formato="moeda"
                      min={0}
                      zeroComoVazio
                      moeda={moeda}
                      placeholder={`${simbolo} 0,00`}
                      value={item.valorUnitario}
                      onValueChange={(n) => handleUpdateItem(idx, { valorUnitario: n ?? 0 })}
                      className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                    />
                  </label>
                  <label className="md:col-span-1 block">
                    <span className="text-xs font-medium text-muted-foreground">Desc %</span>
                    <CampoNumerico
                      formato="decimal"
                      min={0}
                      max={100}
                      passo={1}
                      zeroComoVazio
                      placeholder="0"
                      value={item.descontoPercentual}
                      onValueChange={(n) => handleUpdateItem(idx, { descontoPercentual: n ?? 0 })}
                      className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                    />
                  </label>
                  <div className="md:col-span-1 flex items-center justify-between gap-1 pb-1">
                    <span className="text-xs font-mono font-semibold text-foreground truncate" title={formatCurrency(itemTotal, moeda)}>
                      {formatCurrency(itemTotal, moeda)}
                    </span>
                    {itens.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-muted-foreground/70 hover:text-urgente p-0.5 shrink-0"
                        title="Remover item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {item.categoria === 'Equipamento' && (
                    <div className="md:col-span-12 pt-1">
                      <select
                        value={item.equipamentoEstOSId || ''}
                        onChange={(e) =>
                          handleUpdateItem(idx, { equipamentoEstOSId: e.target.value || undefined })
                        }
                        className="w-full md:w-1/2 px-2 py-1 text-xs bg-card border border-border rounded-lg text-muted-foreground"
                      >
                        <option value="">Equipamento de catálogo / novo (sem vínculo de patrimônio)</option>
                        {equipments.map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            Vincular patrimônio EstOS: {eq.patrimonio} — {eq.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <label className="md:col-span-3 block">
                    <span className="text-xs font-medium text-muted-foreground">Coligada responsável pelo faturamento *</span>
                    <select
                      value={item.coligada || ''}
                      onChange={(e) =>
                        handleUpdateItem(idx, { coligada: (e.target.value || undefined) as GroupCompany | undefined })
                      }
                      className="mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                    >
                      <option value="">Selecione a coligada</option>
                      {opcoesDeEmpresa(item.coligada).map((c) => (
                        <option key={c} value={c}>
                          {rotuloDaEmpresa(c)}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Prazos e condições de execução (D-91): etapas e garantia estruturadas, opcionais */}
                  <EtapasDoItem item={item} onChange={(patch) => handleUpdateItem(idx, patch)} />

                  {/* Composição de custos: informação interna, não vai ao documento do cliente */}
                  <details className="group md:col-span-12 bg-card border border-dashed border-border rounded-lg">
                    <summary className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0" />
                      <span className="font-medium text-foreground">Composição de custos</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutro-forte bg-neutro-suave rounded">
                        Interno
                      </span>
                      <span className="text-muted-foreground">
                        {custos.length === 0
                          ? 'Nenhum componente'
                          : `${custos.length} ${custos.length === 1 ? 'componente' : 'componentes'}`}
                      </span>
                      <span className="ml-auto flex flex-wrap gap-x-3 font-mono tabular-nums">
                        <span className="text-muted-foreground">
                          Custo <span className="font-semibold text-foreground">{formatCurrency(custoItem, moeda)}</span>
                        </span>
                        <span className="text-muted-foreground">
                          Resultado{' '}
                          <span
                            className={`font-semibold ${itemTotal - custoItem < 0 ? 'text-urgente-forte' : 'text-bom-forte'}`}
                          >
                            {formatCurrency(itemTotal - custoItem, moeda)}
                          </span>
                        </span>
                      </span>
                    </summary>
                    <div className="px-3 pb-3 space-y-2 border-t border-dashed border-border pt-2.5">
                      <p className="text-xs text-muted-foreground">
                        Custos para viabilizar este item, sob responsabilidade de{' '}
                        <span className="font-medium text-foreground">{item.coligada || 'coligada não definida'}</span>, em {simbolo} ({moeda}), a moeda do item.
                        Não aparecem no documento enviado ao cliente.
                      </p>
                      {custos.map((custo) => (
                        <div key={custo.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                          <label className="md:col-span-3 block">
                            <span className="text-xs font-medium text-muted-foreground">Categoria</span>
                            <input
                              type="text"
                              list="categorias-de-custo"
                              value={custo.categoria}
                              onChange={(e) => handleUpdateCusto(idx, custo.id, { categoria: e.target.value })}
                              placeholder="Selecione ou digite"
                              className="mt-1 w-full px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                            />
                          </label>
                          <label className="md:col-span-3 block">
                            <span className="text-xs font-medium text-muted-foreground">Descrição complementar</span>
                            <input
                              type="text"
                              value={custo.descricao}
                              onChange={(e) => handleUpdateCusto(idx, custo.id, { descricao: e.target.value })}
                              placeholder="Ex.: Técnico de campo"
                              className="mt-1 w-full px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                            />
                          </label>
                          <label className="md:col-span-1 block">
                            <span className="text-xs font-medium text-muted-foreground">Qtd</span>
                            <CampoNumerico
                              formato="decimal"
                              min={0}
                              passo={1}
                              zeroComoVazio
                              placeholder="0"
                              aria-label="Quantidade do custo"
                              value={custo.quantidade}
                              onValueChange={(n) => handleUpdateCusto(idx, custo.id, { quantidade: n ?? 0 })}
                              className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                            />
                          </label>
                          <label className="md:col-span-1 block">
                            <span className="text-xs font-medium text-muted-foreground">UN</span>
                            <input
                              type="text"
                              value={custo.unidade}
                              onChange={(e) => handleUpdateCusto(idx, custo.id, { unidade: e.target.value })}
                              className="mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                            />
                          </label>
                          <label className="md:col-span-2 block">
                            <span className="text-xs font-medium text-muted-foreground">Valor unit. ({simbolo})</span>
                            <CampoNumerico
                              formato="moeda"
                              min={0}
                              zeroComoVazio
                              moeda={moeda}
                              placeholder={`${simbolo} 0,00`}
                              aria-label="Valor unitário do custo"
                              value={custo.valorUnitario}
                              onValueChange={(n) => handleUpdateCusto(idx, custo.id, { valorUnitario: n ?? 0 })}
                              className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                            />
                          </label>
                          <div className="md:col-span-2 flex items-center justify-between gap-1 pb-1">
                            <span
                              className="text-xs font-mono font-semibold text-foreground truncate"
                              title={formatCurrency(totalDoComponente(custo), moeda)}
                            >
                              {formatCurrency(totalDoComponente(custo), moeda)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCusto(idx, custo.id)}
                              className="text-muted-foreground/70 hover:text-urgente p-0.5 shrink-0"
                              title="Remover componente de custo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleAddCusto(idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar componente de custo</span>
                      </button>
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
          <datalist id="categorias-de-custo">
            {CATEGORIAS_DE_CUSTO.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>

          {/* Resumo financeiro e coligadas: informação gerencial, derivada dos itens */}
          <div className="p-3.5 bg-muted/30 border border-dashed border-border rounded-lg space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-foreground">Resumo financeiro da proposta</span>
              <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutro-forte bg-neutro-suave rounded">
                Interno
              </span>
              <span className="text-xs text-muted-foreground">Não aparece no documento enviado ao cliente.</span>
            </div>
            <ResumoFinanceiroQuadros resumo={resumo} quadroClassName="p-2.5 bg-card border border-border rounded-lg" />
            {descontoGeralPercentual > 0 && (
              <p className="text-xs text-muted-foreground">
                O resultado de cada item é calculado antes do desconto geral de{' '}
                {descontoGeralPercentual.toLocaleString('pt-BR')}%; os totais acima já o consideram.
              </p>
            )}
            {coligadasEnvolvidas.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-medium text-foreground">Itens por coligada</div>
                <ul className="space-y-0.5 text-xs text-muted-foreground">
                  {coligadasEnvolvidas.map((g) => (
                    <li key={g.coligada}>
                      <span className="font-medium text-foreground">{g.coligada}:</span>{' '}
                      {g.itens.map((it) => it.descricao.trim() || 'Item sem descrição').join('; ')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Grupo D (D-91): condições comerciais estruturadas. Prazos de entrega e garantias ficam nos itens;
            vigência fica no contrato; período mínimo fica na etapa de locação. */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            D. Condições comerciais
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-foreground">Precificação</span>
              <input
                type="text"
                value={modeloPrecificacao}
                onChange={(e) => setModeloPrecificacao(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Desconto geral (%)</span>
              <CampoNumerico
                formato="decimal"
                min={0}
                max={100}
                passo={1}
                zeroComoVazio
                placeholder="0"
                value={descontoGeralPercentual}
                onValueChange={(n) => setDescontoGeralPercentual(n ?? 0)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
              />
            </label>
          </div>

          {/* D-93: modalidade de faturamento; cada modalidade mostra só os blocos pertinentes */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground">Modalidade de faturamento *</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Modalidade de faturamento">
              {MODALIDADES_DE_FATURAMENTO.map((m) => (
                <label
                  key={m.valor}
                  className={`flex items-start gap-2 p-2.5 text-xs border rounded-xl cursor-pointer ${
                    modalidadeFaturamento === m.valor ? 'border-primary bg-primary/5' : 'border-input bg-card hover:bg-muted/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="modalidade-faturamento"
                    className="mt-0.5"
                    checked={modalidadeFaturamento === m.valor}
                    onChange={() => escolherModalidade(m.valor)}
                  />
                  <span>
                    <span className="block font-medium text-foreground">{m.valor}</span>
                    <span className="block text-muted-foreground">{m.ajuda}</span>
                  </span>
                </label>
              ))}
            </div>
            {!modalidade && (
              <p className="text-xs text-muted-foreground">
                Selecione a modalidade para informar as parcelas e/ou a cobrança recorrente.
              </p>
            )}
            {dadosForaDaModalidade.length > 0 && (
              <p className="p-2 text-xs text-atencao-forte bg-atencao-suave border border-atencao/30 rounded-lg">
                Os dados {juntarComE(dadosForaDaModalidade.map((d) => d.replace(/^o /, 'do ').replace(/^as /, 'das ')))} continuam guardados
                enquanto o formulário estiver aberto. Se salvar com a modalidade {modalidade}, eles serão descartados (você
                confirmará antes).
              </p>
            )}
          </div>

          {usaParcelas(modalidade) && (
            <div className="p-3 space-y-2 border border-border rounded-xl">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs font-semibold text-foreground">
                  {modalidade === 'Ambos' ? 'A — Cronograma de parcelas' : 'Cronograma de parcelas'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {totaisGerais.length > 1
                    ? 'Itens em mais de uma moeda: só parcelas percentuais, somando 100%.'
                    : 'Percentual ou valor fixo; a soma precisa fechar o valor total dos itens.'}{' '}
                  Vencimento em branco = prazo padrão.
                </span>
              </div>
              <TabelaDeParcelas parcelas={parcelasPagamento} onChange={setParcelasPagamento} totais={totaisGerais} />
              <p className="text-xs text-muted-foreground">
                Primeiro faturamento:{' '}
                <span className="text-foreground">
                  {primeiroFaturamentoDasParcelas(parcelasPagamento) || 'definido pelo evento da 1ª parcela'}
                </span>
              </p>
            </div>
          )}

          {usaRecorrente(modalidade) && (
            <div className="p-3 space-y-3 border border-border rounded-xl">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs font-semibold text-foreground">
                  {modalidade === 'Ambos'
                    ? 'B — Condições de faturamento recorrente'
                    : 'Condições de faturamento recorrente'}
                </span>
                <span className="text-xs text-muted-foreground">
                  Valor e moeda próprios, apresentados separados das parcelas.
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Valor da cobrança *</span>
                  <CampoNumerico
                    formato="moeda"
                    min={0}
                    zeroComoVazio
                    moeda={recorrenteExibido.moeda}
                    placeholder={`${simboloDaMoeda(recorrenteExibido.moeda || 'BRL')} 0,00`}
                    value={faturamentoRecorrente.valor ?? null}
                    onValueChange={(n) => alterarRecorrente({ valor: n ?? undefined })}
                    className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-foreground">Moeda *</span>
                  <select
                    value={recorrenteExibido.moeda}
                    onChange={(e) => alterarRecorrente({ moeda: e.target.value as Moeda })}
                    className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                  >
                    {MOEDAS.map((m) => (
                      <option key={m.codigo} value={m.codigo}>
                        {m.codigo} — {m.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="space-y-1">
                  <label className="block">
                    <span className="text-xs font-medium text-foreground">Periodicidade *</span>
                    <select
                      value={faturamentoRecorrente.periodicidade || ''}
                      onChange={(e) => alterarRecorrente({ periodicidade: e.target.value || undefined })}
                      className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                    >
                      <option value="">Selecione</option>
                      {PERIODICIDADES_RECORRENTES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                  {faturamentoRecorrente.periodicidade === 'Outra periodicidade' && (
                    <input
                      type="text"
                      value={faturamentoRecorrente.periodicidadeOutra || ''}
                      onChange={(e) => alterarRecorrente({ periodicidadeOutra: e.target.value })}
                      placeholder="Qual periodicidade? Ex.: a cada 4 meses"
                      aria-label="Outra periodicidade"
                      className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
                    />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <CampoDeMomento
                  rotulo="Início da recorrência"
                  ajuda="Início da prestação do serviço."
                  nome="inicio-recorrencia"
                  forma={faturamentoRecorrente.formaInicio}
                  data={faturamentoRecorrente.dataInicio}
                  evento={faturamentoRecorrente.eventoInicio}
                  outro={faturamentoRecorrente.eventoInicioOutro}
                  onChange={(m) =>
                    alterarRecorrente({
                      ...('forma' in m ? { formaInicio: m.forma } : {}),
                      ...('data' in m ? { dataInicio: m.data } : {}),
                      ...('evento' in m ? { eventoInicio: m.evento } : {}),
                      ...('outro' in m ? { eventoInicioOutro: m.outro } : {}),
                    })
                  }
                />
                <CampoDeMomento
                  rotulo="Primeiro faturamento"
                  ajuda="Primeira cobrança recorrente."
                  nome="primeiro-faturamento-recorrente"
                  forma={faturamentoRecorrente.formaPrimeiroFaturamento}
                  data={faturamentoRecorrente.dataPrimeiroFaturamento}
                  evento={faturamentoRecorrente.eventoPrimeiroFaturamento}
                  outro={faturamentoRecorrente.eventoPrimeiroFaturamentoOutro}
                  onChange={(m) =>
                    alterarRecorrente({
                      ...('forma' in m ? { formaPrimeiroFaturamento: m.forma } : {}),
                      ...('data' in m ? { dataPrimeiroFaturamento: m.data } : {}),
                      ...('evento' in m ? { eventoPrimeiroFaturamento: m.evento } : {}),
                      ...('outro' in m ? { eventoPrimeiroFaturamentoOutro: m.outro } : {}),
                    })
                  }
                />
                <div className="space-y-1.5">
                  <div>
                    <span className="text-xs font-medium text-foreground">Término da recorrência</span>
                    <span className="block text-[11px] text-muted-foreground">Data, duração ou prazo indeterminado.</span>
                  </div>
                  <select
                    value={faturamentoRecorrente.termino || ''}
                    onChange={(e) =>
                      alterarRecorrente({ termino: (e.target.value || undefined) as FaturamentoRecorrente['termino'] })
                    }
                    aria-label="Término da recorrência"
                    className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                  >
                    <option value="">Não informado</option>
                    {TERMINOS_DA_RECORRENCIA.map((t) => (
                      <option key={t} value={t}>
                        {t === 'Duração' ? 'Duração (em meses)' : t}
                      </option>
                    ))}
                  </select>
                  {faturamentoRecorrente.termino === 'Data de término' && (
                    <input
                      type="date"
                      value={faturamentoRecorrente.dataTermino || ''}
                      onChange={(e) => alterarRecorrente({ dataTermino: e.target.value || undefined })}
                      aria-label="Data de término da recorrência"
                      className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
                    />
                  )}
                  {faturamentoRecorrente.termino === 'Duração' && (
                    <CampoNumerico
                      min={1}
                      zeroComoVazio
                      placeholder="Meses"
                      aria-label="Duração da recorrência em meses"
                      value={faturamentoRecorrente.duracaoMeses ?? null}
                      onValueChange={(n) => alterarRecorrente({ duracaoMeses: n ?? undefined })}
                      className="w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
                    />
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <div>
                  <span className="text-xs font-medium text-foreground">Prazo de pagamento da cobrança recorrente</span>
                  <span className="block text-[11px] text-muted-foreground">
                    Só quando negociado um prazo diferente. Em branco = prazo padrão.
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:max-w-2xl">
                  <CampoNumerico
                    min={0}
                    zeroComoVazio
                    placeholder="Dias"
                    aria-label="Dias para o pagamento da cobrança recorrente"
                    value={faturamentoRecorrente.vencimentoDias ?? null}
                    onValueChange={(n) => alterarRecorrente({ vencimentoDias: n ?? undefined })}
                    className="w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
                  />
                  <select
                    value={faturamentoRecorrente.vencimentoUnidade || 'dias corridos'}
                    onChange={(e) =>
                      alterarRecorrente({ vencimentoUnidade: e.target.value as FaturamentoRecorrente['vencimentoUnidade'] })
                    }
                    aria-label="Unidade do prazo da cobrança recorrente"
                    className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                  >
                    <option value="dias corridos">dias corridos</option>
                    <option value="dias úteis">dias úteis</option>
                  </select>
                  <select
                    value={faturamentoRecorrente.vencimentoReferencia || ''}
                    onChange={(e) => alterarRecorrente({ vencimentoReferencia: e.target.value || undefined })}
                    aria-label="Referência do prazo da cobrança recorrente"
                    className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                  >
                    <option value="">
                      {(faturamentoRecorrente.vencimentoDias ?? 0) > 0 ? 'Contado a partir de… *' : 'Contado a partir de…'}
                    </option>
                    {REFERENCIAS_DE_VENCIMENTO.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                {faturamentoRecorrente.vencimentoReferencia === OUTRO_EVENTO && (
                  <input
                    type="text"
                    value={faturamentoRecorrente.vencimentoReferenciaOutra || ''}
                    onChange={(e) => alterarRecorrente({ vencimentoReferenciaOutra: e.target.value })}
                    placeholder="Qual evento?"
                    aria-label="Outro evento do prazo da cobrança recorrente"
                    className="w-full md:max-w-2xl px-3 h-10 py-2 text-sm border border-input rounded-xl"
                  />
                )}
              </div>
            </div>
          )}

          {/* D-93: valores apresentados separados, cada um na sua moeda (não são somados) */}
          {usaRecorrente(modalidade) && (
            <div className="flex flex-wrap gap-x-6 gap-y-1 p-2.5 text-xs bg-muted/50 border border-border rounded-lg">
              {usaParcelas(modalidade) && (
                <span className="text-muted-foreground">
                  Valor do fornecimento (parcelas):{' '}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {formatarTotaisPorMoeda(totaisGerais)}
                  </span>
                </span>
              )}
              <span className="text-muted-foreground">
                Valor recorrente:{' '}
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {resumoDoRecorrente(recorrenteExibido) || 'não informado'}
                </span>
              </span>
            </div>
          )}

          {/* Prazo de pagamento padrão (D-91: vencimento) e condição específica do pagamento, juntos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <div>
                <span className="text-xs font-medium text-foreground">Prazo de pagamento (padrão)</span>
                <span className="block text-[11px] text-muted-foreground">
                  Vale para as parcelas e a cobrança recorrente sem prazo próprio.
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <CampoNumerico
                  min={0}
                  zeroComoVazio
                  placeholder="Dias"
                  aria-label="Dias para o vencimento"
                  value={vencimento.dias ?? null}
                  onValueChange={(n) => setVencimento((v) => ({ ...v, dias: n ?? undefined }))}
                  className="w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
                />
                <select
                  value={vencimento.unidade || 'dias corridos'}
                  onChange={(e) =>
                    setVencimento((v) => ({ ...v, unidade: e.target.value as VencimentoDoPagamento['unidade'] }))
                  }
                  aria-label="Unidade do vencimento"
                  className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
                >
                  <option value="dias corridos">dias corridos</option>
                  <option value="dias úteis">dias úteis</option>
                </select>
              </div>
              <select
                value={vencimento.referencia || ''}
                onChange={(e) => setVencimento((v) => ({ ...v, referencia: e.target.value || undefined }))}
                aria-label="Referência do vencimento"
                className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="">{(vencimento.dias ?? 0) > 0 ? 'Contado a partir de… *' : 'Contado a partir de…'}</option>
                {REFERENCIAS_DE_VENCIMENTO.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {vencimento.referencia === OUTRO_EVENTO && (
                <input
                  type="text"
                  value={vencimento.referenciaOutra || ''}
                  onChange={(e) => setVencimento((v) => ({ ...v, referenciaOutra: e.target.value }))}
                  placeholder="Qual evento?"
                  aria-label="Outro evento do vencimento"
                  className="w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
                />
              )}
            </div>
            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-foreground">Condição específica do pagamento (opcional)</span>
              <span className="block text-[11px] text-muted-foreground">Particularidades da execução do pagamento.</span>
              <input
                type="text"
                value={vencimento.condicaoEspecifica || ''}
                onChange={(e) => setVencimento((v) => ({ ...v, condicaoEspecifica: e.target.value }))}
                placeholder="Ex.: pagamento só às quintas-feiras; mediante nota fiscal ou aprovação da medição"
                aria-label="Condição específica do pagamento"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-foreground">Condições específicas comerciais (opcional)</span>
            <span className="block text-[11px] text-muted-foreground">
              Obrigações, exigências e condições adicionais negociadas.
            </span>
            <input
              type="text"
              value={condicoesEspecificas}
              onChange={(e) => setCondicoesEspecificas(e.target.value)}
              placeholder="Ex.: emissão de ART de instalação; seguro-garantia de 5%; documentação técnica"
              className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
            />
          </label>

          {/* Textos livres anteriores à D-91, só leitura, enquanto a estrutura não for preenchida */}
          {textosAnterioresVisiveis.length > 0 && (
            <div className="p-3 text-xs bg-muted/50 border border-border rounded-lg space-y-1">
              <div>
                <span className="font-medium text-foreground">Texto anterior</span>{' '}
                <span className="text-muted-foreground">
                  (informado antes da estrutura nova; só leitura, continua gravado na proposta)
                </span>
              </div>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-0.5">
                {textosAnterioresVisiveis.map((t) => (
                  <div key={t.rotulo}>
                    <dt className="inline text-muted-foreground">{t.rotulo}: </dt>
                    <dd className="inline text-foreground">{t.valor}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>

        {/* Grupo E */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
            E. Documentos vinculados para anexo (simulação local)
          </h3>
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex-1 min-w-[200px] block">
              <span className="text-xs font-medium text-foreground">Nome do arquivo demonstrativo</span>
              <input
                type="text"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="Ex.: Proposta_Comercial_Techscan.docx"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="w-52 block">
              <span className="text-xs font-medium text-foreground">Categoria</span>
              <select
                value={newFileCategory}
                onChange={(e) => setNewFileCategory(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl bg-card"
              >
                <option value="Proposta Word">Proposta Word</option>
                <option value="Fichas técnicas">Fichas técnicas</option>
                <option value="Documentos complementares">Documentos complementares</option>
              </select>
            </label>
            <button
              type="button"
              onClick={handleSimulateAttach}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-foreground bg-muted border border-border rounded-xl hover:bg-muted"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Simular anexo</span>
            </button>
          </div>

          {arquivos.length > 0 && (
            <ul className="divide-y divide-border border border-border rounded-lg text-xs">
              {arquivos.map((arq) => (
                <li key={arq.id} className="px-3 py-2 flex items-center justify-between gap-2 bg-muted/30">
                  <div>
                    <span className="font-medium text-foreground">{arq.nome}</span>
                    <span className="text-muted-foreground ml-2">
                      {arq.categoria} · {arq.versao} · (anexo simulado localmente)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArquivos((prev) => prev.filter((a) => a.id !== arq.id))}
                    className="text-muted-foreground/70 hover:text-urgente"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        </fieldset>
      </form>
    </Modal>
  );
};
