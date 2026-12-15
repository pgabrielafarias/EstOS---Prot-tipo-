import React, { useEffect, useState } from 'react';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  AttachmentFile,
  CommercialItem,
  GroupCompany,
  ItemCategory,
  Proposal,
  ProposalStatus,
  ProposalVersionSnapshot,
} from '../../types/estos';
import { proximaVersao } from '../../utils/versoesDaProposta';
import { calculateProposalItemsTotal, formatCurrency, REFERENCE_TODAY } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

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

  // Group E
  const [arquivos, setArquivos] = useState<AttachmentFile[]>([]);
  const [newFileName, setNewFileName] = useState('');
  const [newFileCategory, setNewFileCategory] = useState('Proposta Word');

  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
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
      setItens(base.itens);
      setModeloPrecificacao(base.modeloPrecificacao);
      setDescontoGeralPercentual(base.descontoGeralPercentual);
      setCondicoesPagamento(base.condicoesPagamento);
      setParcelas(base.parcelas);
      setPrazosEntrega(base.prazosEntrega);
      setGarantias(base.garantias);
      setCondicoesEspecificas(base.condicoesEspecificas);
      setArquivos(base.arquivos);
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
        },
      ]);
      setModeloPrecificacao('Preço fechado por fornecimento + serviços');
      setDescontoGeralPercentual(0);
      setCondicoesPagamento('30% na assinatura, 40% na entrega, 30% após comissionamento');
      setParcelas('3 parcelas');
      setPrazosEntrega('45 dias corridos após assinatura');
      setGarantias('12 meses de garantia integral');
      setCondicoesEspecificas('');
      setArquivos([]);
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
      },
    ]);
  };

  const handleUpdateItem = (idx: number, patch: Partial<CommercialItem>) => {
    setItens((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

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

  const totalGeral = calculateProposalItemsTotal(itens, descontoGeralPercentual);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (consulta) return;
    if (!clienteId || !titulo.trim()) {
      setError('Selecione o cliente e informe o título/objeto da proposta.');
      return;
    }
    const validItens = itens.filter((i) => i.descricao.trim() !== '');
    if (validItens.length === 0) {
      setError('Cadastre ao menos um item (produto, equipamento ou serviço) na proposta.');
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
        arquivos,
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
      arquivos,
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
            Valor total da proposta:{' '}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {formatCurrency(totalGeral)}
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
                {(situacao === 'Necessário reavaliação' || situacao === 'Cancelada') && (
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
          </div>
        </section>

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
              const itemTotal =
                item.quantidade * item.valorUnitario * (1 - (item.descontoPercentual || 0) / 100);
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
                  <label className="md:col-span-4 block">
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
                    <input
                      type="number"
                      min={1}
                      value={item.quantidade}
                      onChange={(e) =>
                        handleUpdateItem(idx, { quantidade: Math.max(1, Number(e.target.value)) })
                      }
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
                  <label className="md:col-span-2 block">
                    <span className="text-xs font-medium text-muted-foreground">Valor unit. (R$)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.valorUnitario}
                      onChange={(e) =>
                        handleUpdateItem(idx, { valorUnitario: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                    />
                  </label>
                  <label className="md:col-span-1 block">
                    <span className="text-xs font-medium text-muted-foreground">Desc %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={item.descontoPercentual}
                      onChange={(e) =>
                        handleUpdateItem(idx, { descontoPercentual: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full px-2 py-1.5 text-xs font-mono bg-card border border-input rounded-lg"
                    />
                  </label>
                  <div className="md:col-span-1 flex items-center justify-between gap-1 pb-1">
                    <span className="text-xs font-mono font-semibold text-foreground truncate" title={formatCurrency(itemTotal)}>
                      {formatCurrency(itemTotal)}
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
                </div>
              );
            })}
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
              <input
                type="number"
                min={0}
                max={100}
                value={descontoGeralPercentual}
                onChange={(e) => setDescontoGeralPercentual(Number(e.target.value) || 0)}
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
