import React, { useEffect, useState } from 'react';
import { ChevronDown, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AttachmentFile,
  CommercialItem,
  CostComponent,
  GroupCompany,
  Moeda,
  ItemCategory,
  Proposal,
  ProposalStatus,
  ProposalVersionSnapshot,
  SignatarioIndicado,
} from '../../types/estos';
import { proximaVersao } from '../../utils/versoesDaProposta';
import { CAMPOS_DE_PRAZO, limparPrazos } from '../../utils/prazosDoItem';
import { formatarTotaisPorMoeda, formatCurrency, MOEDAS, moedaDoItem, REFERENCE_TODAY, simboloDaMoeda, totaisPorMoeda } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { CampoNumerico } from '../ui/CampoNumerico';
import { ResumoFinanceiroQuadros } from './ResumoFinanceiroQuadros';
import { SignatariosDaProposta } from './SignatariosDaProposta';
import {
  CATEGORIAS_DE_CUSTO,
  COLIGADAS,
  coligadasDosItens,
  copiarItens,
  custoDoItem,
  resumoFinanceiro,
  totalDoComponente,
  vendaDoItem,
} from '../../utils/custosDaProposta';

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
  const [empresaFornecedora, setEmpresaFornecedora] = useState<GroupCompany>('Techscan');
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
  const [condicoesPagamento, setCondicoesPagamento] = useState('30% na assinatura, 40% na entrega, 30% após aceite');
  const [parcelas, setParcelas] = useState('3 parcelas');
  const [prazosEntrega, setPrazosEntrega] = useState('45 dias corridos após assinatura');
  const [garantias, setGarantias] = useState('12 meses contra defeitos de fabricação');
  const [condicoesEspecificas, setCondicoesEspecificas] = useState('');
  // Faturamento e vigência (D-88): opcionais, vazios quando não informados
  const [dataPrimeiroFaturamento, setDataPrimeiroFaturamento] = useState('');
  const [vencimentoPagamento, setVencimentoPagamento] = useState('');
  const [periodicidadeFaturamento, setPeriodicidadeFaturamento] = useState('');
  const [prazoVigenciaMeses, setPrazoVigenciaMeses] = useState<number | null>(null);
  const [periodoMinimoVigenciaMeses, setPeriodoMinimoVigenciaMeses] = useState<number | null>(null);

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
    if (editingProposal) {
      // Consulta: dados guardados da versão escolhida; nova versão: parte da última versão
      const base =
        consulta && versaoConsultada?.dados
          ? { ...editingProposal, ...versaoConsultada.dados, versao: versaoConsultada.versao, situacao: versaoConsultada.situacao }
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
      setDataPrimeiroFaturamento(base.dataPrimeiroFaturamento || '');
      setVencimentoPagamento(base.vencimentoPagamento || '');
      setPeriodicidadeFaturamento(base.periodicidadeFaturamento || '');
      setPrazoVigenciaMeses(base.prazoVigenciaMeses ?? null);
      setPeriodoMinimoVigenciaMeses(base.periodoMinimoVigenciaMeses ?? null);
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
      setEmpresaFornecedora('Techscan');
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
          coligada: 'Techscan',
          custos: [],
        },
      ]);
      setModeloPrecificacao('Preço fechado por fornecimento + serviços');
      setDescontoGeralPercentual(0);
      setCondicoesPagamento('30% na assinatura, 40% na entrega, 30% após comissionamento');
      setParcelas('3 parcelas');
      setPrazosEntrega('45 dias corridos após assinatura');
      setGarantias('12 meses de garantia integral');
      setCondicoesEspecificas('');
      setDataPrimeiroFaturamento('');
      setVencimentoPagamento('');
      setPeriodicidadeFaturamento('');
      setPrazoVigenciaMeses(null);
      setPeriodoMinimoVigenciaMeses(null);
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

  const totaisGerais = totaisPorMoeda(itens, descontoGeralPercentual); // um total por moeda, sem conversão
  const resumo = resumoFinanceiro(itens, descontoGeralPercentual);
  const coligadasEnvolvidas = coligadasDosItens(itens);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (consulta) return;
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
      setError('Informe a coligada responsável de todos os itens da proposta.');
      return;
    }

    if (novaVersao && editingProposal) {
      createProposalNewVersion(editingProposal.id, {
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
        condicoesPagamento,
        parcelas,
        prazosEntrega,
        garantias,
        condicoesEspecificas,
        dataPrimeiroFaturamento: dataPrimeiroFaturamento || undefined,
        vencimentoPagamento: vencimentoPagamento.trim() || undefined,
        periodicidadeFaturamento: periodicidadeFaturamento.trim() || undefined,
        prazoVigenciaMeses: prazoVigenciaMeses ?? undefined,
        periodoMinimoVigenciaMeses: periodoMinimoVigenciaMeses ?? undefined,
        arquivos,
        signatarios,
      });
      onClose();
      return;
    }

    const saved = saveProposal({
      id: editingProposal?.id,
      versao,
      clienteId,
      oportunidadeId,
      empresaFornecedora,
      responsavelComercial,
      dataEmissao,
      validade,
      situacao,
      titulo: titulo.trim(),
      descricaoSolucao: descricaoSolucao.trim() || titulo.trim(),
      itens: validItens,
      modeloPrecificacao,
      descontoGeralPercentual,
      condicoesPagamento,
      parcelas,
      prazosEntrega,
      garantias,
      condicoesEspecificas,
      dataPrimeiroFaturamento: dataPrimeiroFaturamento || undefined,
      vencimentoPagamento: vencimentoPagamento.trim() || undefined,
      periodicidadeFaturamento: periodicidadeFaturamento.trim() || undefined,
      prazoVigenciaMeses: prazoVigenciaMeses ?? undefined,
      periodoMinimoVigenciaMeses: periodoMinimoVigenciaMeses ?? undefined,
      arquivos,
      signatarios,
    });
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
      }
    >
      <form id="proposal-form" onSubmit={handleSubmit}>
        <fieldset disabled={consulta} className="space-y-6 min-w-0">
        {error && (
          <div className="p-3 text-sm text-urgente-forte bg-urgente-suave border border-urgente/25 rounded-lg">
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
                <option value="EBCO">EBCO</option>
                <option value="Techscan">Techscan</option>
                <option value="Seabox">Seabox</option>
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
                    <span className="text-xs font-medium text-muted-foreground">Coligada responsável *</span>
                    <select
                      value={item.coligada || ''}
                      onChange={(e) =>
                        handleUpdateItem(idx, { coligada: (e.target.value || undefined) as GroupCompany | undefined })
                      }
                      className="mt-1 w-full px-2 py-1.5 text-xs bg-card border border-input rounded-lg"
                    >
                      <option value="">Selecione a coligada</option>
                      {COLIGADAS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Prazos do item (D-88): opcionais, em texto */}
                  <details className="group md:col-span-12 bg-card border border-dashed border-border rounded-lg">
                    <summary className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0" />
                      <span className="font-medium text-foreground">Prazos do item</span>
                      <span className="text-muted-foreground">
                        {(() => {
                          const n = CAMPOS_DE_PRAZO.filter(({ campo }) => (item.prazos?.[campo] || '').trim() !== '').length;
                          return n === 0 ? 'Nenhum prazo informado' : `${n} ${n === 1 ? 'prazo informado' : 'prazos informados'}`;
                        })()}
                      </span>
                    </summary>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 px-3 pb-3">
                      {CAMPOS_DE_PRAZO.map(({ campo, rotulo }) => (
                        <label key={campo} className="block">
                          <span className="text-xs font-medium text-muted-foreground">{rotulo}</span>
                          <input
                            type="text"
                            value={item.prazos?.[campo] || ''}
                            onChange={(e) =>
                              handleUpdateItem(idx, { prazos: { ...(item.prazos || {}), [campo]: e.target.value } })
                            }
                            placeholder="Ex.: 60 dias após a assinatura"
                            className="mt-1 w-full px-2.5 py-1.5 text-xs bg-card border border-input rounded-lg"
                          />
                        </label>
                      ))}
                    </div>
                  </details>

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

        {/* Grupo D */}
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
            <label className="block md:col-span-2">
              <span className="text-xs font-medium text-foreground">Condições de pagamento</span>
              <input
                type="text"
                value={condicoesPagamento}
                onChange={(e) => setCondicoesPagamento(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Parcelas</span>
              <input
                type="text"
                value={parcelas}
                onChange={(e) => setParcelas(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Prazos de entrega</span>
              <input
                type="text"
                value={prazosEntrega}
                onChange={(e) => setPrazosEntrega(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Garantias</span>
              <input
                type="text"
                value={garantias}
                onChange={(e) => setGarantias(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Condições específicas</span>
              <input
                type="text"
                value={condicoesEspecificas}
                onChange={(e) => setCondicoesEspecificas(e.target.value)}
                placeholder="Ex.: Seguro garantia / ART..."
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Data do primeiro faturamento</span>
              <input
                type="date"
                value={dataPrimeiroFaturamento}
                onChange={(e) => setDataPrimeiroFaturamento(e.target.value)}
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Vencimento do pagamento</span>
              <input
                type="text"
                value={vencimentoPagamento}
                onChange={(e) => setVencimentoPagamento(e.target.value)}
                placeholder="Ex.: 30 dias após o faturamento"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Periodicidade de faturamento</span>
              <input
                type="text"
                value={periodicidadeFaturamento}
                onChange={(e) => setPeriodicidadeFaturamento(e.target.value)}
                placeholder="Ex.: Mensal"
                className="mt-1 w-full px-3 h-10 py-2 text-sm border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Prazo de vigência (meses)</span>
              <CampoNumerico
                min={0}
                value={prazoVigenciaMeses}
                onValueChange={setPrazoVigenciaMeses}
                className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-foreground">Período mínimo de vigência (meses)</span>
              <CampoNumerico
                min={0}
                value={periodoMinimoVigenciaMeses}
                onValueChange={setPeriodoMinimoVigenciaMeses}
                className="mt-1 w-full px-3 h-10 py-2 text-sm font-mono border border-input rounded-xl"
              />
            </label>
          </div>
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
