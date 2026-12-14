import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CopyPlus,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  FileText,
  Pencil,
  Send,
  XCircle,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  calculateProposalItemsTotal,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Botao } from '../ui/Botao';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { ProposalDocPreviewModal } from './ProposalDocPreviewModal';
import { ProposalFormModal } from './ProposalFormModal';

type ProposalTab =
  | 'resumo'
  | 'dados'
  | 'itens'
  | 'condicoes'
  | 'arquivos'
  | 'historico';

export const ProposalDetailView: React.FC<{ proposalId: string }> = ({ proposalId }) => {
  const {
    proposals,
    clients,
    opportunities,
    contracts,
    equipments,
    navigateTo,
    openClient,
    openContract,
    changeProposalStatus,
    createProposalNewVersion,
    addProposalAttachment,
    forwardProposalToContracts,
  } = useEstOS();

  const proposal = proposals.find((p) => p.id === proposalId);
  const [activeTab, setActiveTab] = useState<ProposalTab>('resumo');
  const [editOpen, setEditOpen] = useState(false);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [versionNote, setVersionNote] = useState('');
  const [refuseModalOpen, setRefuseModalOpen] = useState(false);
  const [refuseNote, setRefuseNote] = useState('');
  const [newAttachName, setNewAttachName] = useState('');
  const [newAttachCat, setNewAttachCat] = useState('Proposta Word');

  if (!proposal) {
    return (
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-8 text-center">
        <p className="text-sm text-muted-foreground">Proposta não encontrada.</p>
        <button
          type="button"
          onClick={() => navigateTo('crm-propostas')}
          className="mt-3 text-sm font-medium text-primary hover:underline"
        >
          Voltar para propostas
        </button>
      </div>
    );
  }

  const client = clients.find((c) => c.id === proposal.clienteId);
  const opportunity = opportunities.find((o) => o.id === proposal.oportunidadeId);
  const linkedContracts = contracts.filter((c) => c.propostaOrigemId === proposal.id);
  const total = calculateProposalItemsTotal(proposal.itens, proposal.descontoGeralPercentual);
  const isApproved = proposal.situacao === 'Aprovada';
  const hasLinkedContractOrRequest = linkedContracts.length > 0;
  const primaryLinked = linkedContracts[0];

  const tabs: Array<{ id: ProposalTab; label: string; count?: number }> = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'dados', label: 'Dados da proposta' },
    { id: 'itens', label: 'Produtos, serviços e equipamentos', count: proposal.itens.length },
    { id: 'condicoes', label: 'Condições comerciais' },
    { id: 'arquivos', label: 'Arquivos da proposta', count: proposal.arquivos.length },
    { id: 'historico', label: 'Histórico e versões', count: proposal.versoes.length },
  ];

  return (
    <div className="entrada-em-cascata space-y-6">
      <Cabecalho
        voltar={{
          rotulo: 'Propostas',
          aoVoltar: () => navigateTo('crm-propostas'),
        }}
        titulo={proposal.titulo}
        aoLadoDoTitulo={<StatusBadge status={proposal.situacao} />}
        descricao={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono font-medium text-foreground">
              {proposal.numero} · {proposal.versao}
            </span>
            <span aria-hidden="true">·</span>
            <span>Fornecedora: {proposal.empresaFornecedora}</span>
            <span aria-hidden="true">·</span>
            {client && (
              <button
                type="button"
                onClick={() => openClient(client.id)}
                className="font-medium text-primary hover:underline"
              >
                {client.razaoSocial}
              </button>
            )}
            <span aria-hidden="true">·</span>
            <span>Responsável: {proposal.responsavelComercial}</span>
          </div>
        }
        abas={tabs.map((tab) => (
          <Aba key={tab.id} ativa={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} contador={tab.count}>
            {tab.label}
          </Aba>
        ))}
        acoes={
          <>
            <Botao variante="contorno" onClick={() => setEditOpen(true)}>
              <Pencil />
              <span>Editar</span>
            </Botao>
            <Botao variante="contorno" onClick={() => setDocPreviewOpen(true)}>
              <FileText />
              <span>Gerar documento</span>
            </Botao>
            {proposal.situacao !== 'Aprovada' && proposal.situacao !== 'Recusada' && (
              <Botao
                variante="contorno"
                onClick={() =>
                  changeProposalStatus(
                    proposal.id,
                    'Enviada',
                    'Envio comercial registrado no protótipo (sem disparo real de e-mail).'
                  )
                }
              >
                <Send />
                <span>Registrar envio</span>
              </Botao>
            )}
            <Botao
              variante="contorno"
              onClick={() => {
                setVersionNote('');
                setVersionModalOpen(true);
              }}
            >
              <CopyPlus />
              <span>Criar nova versão</span>
            </Botao>
            {proposal.situacao !== 'Aprovada' && (
              <Botao
                variante="contorno"
                className="text-bom-forte [&_svg]:text-bom"
                onClick={() =>
                  changeProposalStatus(proposal.id, 'Aprovada', 'Aprovação comercial simulada pelo usuário.')
                }
              >
                <CheckCircle2 />
                <span>Aprovar</span>
              </Botao>
            )}
            {proposal.situacao !== 'Recusada' && proposal.situacao !== 'Aprovada' && (
              <Botao
                variante="excluir"
                onClick={() => {
                  setRefuseNote('');
                  setRefuseModalOpen(true);
                }}
              >
                <XCircle />
                <span>Recusar</span>
              </Botao>
            )}
            <Botao
              variante="laranja" tamanho="grande"
              disabled={!isApproved || hasLinkedContractOrRequest}
              onClick={() => forwardProposalToContracts(proposal.id)}
              title={
                hasLinkedContractOrRequest
                  ? 'Esta proposta já foi encaminhada e possui solicitação ou contrato vinculado'
                  : isApproved
                  ? 'Encaminhar proposta aprovada diretamente para Gestão de Contratos'
                  : 'Somente propostas aprovadas podem ser encaminhadas para Contratos'
              }
            >
              <FileCheck2 />
              <span>
                {hasLinkedContractOrRequest ? 'Encaminhada para Contratos' : 'Encaminhar para Contratos'}
              </span>
            </Botao>
          </>
        }
      />

      {/* Summary strip */}
      <div className="bg-card border border-border rounded-3xl shadow-cartao p-4 sm:p-5 grid grid-cols-2 md:grid-cols-5 gap-4 [&>div]:min-w-0">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Cliente</div>
          <div className="text-sm font-medium text-foreground mt-0.5 truncate">
            {client?.nomeFantasia || '—'}
          </div>
          <div className="text-xs text-muted-foreground truncate">{opportunity?.codigo || 'Sem oportunidade'}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Valor Total</div>
          <div className="text-sm font-mono font-semibold text-foreground mt-0.5 tabular-nums">
            {formatCurrency(total)}
          </div>
          <div className="text-xs text-muted-foreground">{proposal.itens.length} item(ns) no escopo</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Emissão / Validade</div>
          <div className="text-sm font-medium text-foreground mt-0.5 tabular-nums">
            {formatDateBR(proposal.dataEmissao)} · {formatDateBR(proposal.validade)}
          </div>
          <div className="text-xs text-muted-foreground">Versão {proposal.versao}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Fornecedora</div>
          <div className="text-sm font-medium text-foreground mt-0.5">{proposal.empresaFornecedora}</div>
          <div className="text-xs text-muted-foreground">{proposal.responsavelComercial}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Solicitação / Contrato
          </div>
          {linkedContracts.length > 0 ? (
            <div className="mt-0.5 space-y-1">
              {linkedContracts.map((ct) => (
                <div key={ct.id} className="flex flex-col items-start gap-0.5">
                  <button
                    type="button"
                    onClick={() => openContract(ct.id)}
                    className="inline-flex items-center gap-1 text-sm font-mono font-medium text-primary hover:underline"
                  >
                    <span>{getContractDisplayCode(ct)}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                  <span className="text-xs text-muted-foreground">{ct.situacao}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground mt-1">
              {isApproved
                ? 'Pronta para encaminhar para Contratos'
                : 'Aguardando aprovação comercial'}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation banner when already forwarded */}
      {primaryLinked && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-bom-suave border border-bom/25 rounded-lg text-xs text-bom-forte">
          <div className="flex items-start sm:items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-bom-forte shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold">
                Solicitação vinculada em Gestão de Contratos ({getContractDisplayCode(primaryLinked)})
              </span>
              <span className="text-bom-forte ml-1.5">
                · Situação atual: <strong>{primaryLinked.situacao}</strong>
                {primaryLinked.dataEncaminhamento
                  ? ` · Encaminhada em ${formatDateTimeBR(primaryLinked.dataEncaminhamento)} por ${primaryLinked.responsavelEncaminhamento}`
                  : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openContract(primaryLinked.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-bom-forte bg-card border border-bom/40 rounded-lg hover:bg-bom/15 shrink-0"
          >
            <span>Abrir em Gestão de Contratos</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Guardrail notice if not approved */}
      {!isApproved && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 bg-atencao-suave border border-atencao/30 rounded-lg text-xs text-atencao-forte">
          <AlertTriangle className="w-4 h-4 text-atencao shrink-0" />
          <span>
            Regra comercial: o encaminhamento para Gestão de Contratos só é habilitado após a proposta atingir a situação{' '}
            <strong>Aprovada</strong>.
          </span>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'resumo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Objeto e Solução Ofertada</h2>
            <p className="text-sm text-foreground leading-relaxed">{proposal.descricaoSolucao}</p>
            <div className="pt-3 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Condições de pagamento</div>
                <div className="font-medium text-foreground mt-0.5">{proposal.condicoesPagamento}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Prazo de entrega e garantia</div>
                <div className="font-medium text-foreground mt-0.5">
                  {proposal.prazosEntrega} · {proposal.garantias}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Vínculos e Origem</h2>
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Cliente</dt>
                <dd>
                  {client ? (
                    <button
                      type="button"
                      onClick={() => openClient(client.id)}
                      className="font-medium text-primary hover:underline text-left"
                    >
                      {client.razaoSocial}
                    </button>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Oportunidade</dt>
                <dd className="text-foreground">
                  {opportunity ? `${opportunity.codigo} — ${opportunity.titulo}` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Solicitação / Contrato vinculado</dt>
                <dd className="mt-1">
                  {linkedContracts.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Ainda não encaminhada para Contratos</span>
                  ) : (
                    <div className="space-y-1">
                      {linkedContracts.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => openContract(c.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-primary hover:underline"
                        >
                          <span>{getContractDisplayCode(c)} — {c.situacao}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'dados' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Identificação e Objeto da Proposta</h2>
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Número</dt>
              <dd className="font-mono font-medium text-foreground">{proposal.numero}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Versão ativa</dt>
              <dd className="font-mono text-foreground">{proposal.versao}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Empresa fornecedora</dt>
              <dd className="text-foreground">{proposal.empresaFornecedora}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Responsável comercial</dt>
              <dd className="text-foreground">{proposal.responsavelComercial}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Data de emissão</dt>
              <dd className="tabular-nums text-foreground">{formatDateBR(proposal.dataEmissao)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Validade</dt>
              <dd className="tabular-nums text-foreground">{formatDateBR(proposal.validade)}</dd>
            </div>
            <div className="md:col-span-3">
              <dt className="text-xs text-muted-foreground">Título</dt>
              <dd className="font-medium text-foreground">{proposal.titulo}</dd>
            </div>
            <div className="md:col-span-3">
              <dt className="text-xs text-muted-foreground">Descrição da solução ofertada</dt>
              <dd className="text-foreground mt-1 leading-relaxed">{proposal.descricaoSolucao}</dd>
            </div>
          </dl>
        </div>
      )}

      {activeTab === 'itens' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Produtos, Serviços e Equipamentos</h2>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="text-xs font-medium text-primary hover:underline"
            >
              Alterar itens
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Categoria</th>
                  <th className="py-2.5 px-4">Descrição / Equipamento EstOS</th>
                  <th className="py-2.5 px-4 text-right">Qtd</th>
                  <th className="py-2.5 px-4">UN</th>
                  <th className="py-2.5 px-4 text-right">Valor Unitário</th>
                  <th className="py-2.5 px-4 text-right">Desc.</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {proposal.itens.map((it) => {
                  const eq = equipments.find((e) => e.id === it.equipamentoEstOSId);
                  const lineTotal =
                    it.quantidade * it.valorUnitario * (1 - (it.descontoPercentual || 0) / 100);
                  return (
                    <tr key={it.id}>
                      <td className="py-2.5 px-4 text-xs font-medium text-foreground">{it.categoria}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-foreground">{it.descricao}</div>
                        {eq && (
                          <div className="text-xs text-muted-foreground">
                            Patrimônio EstOS: {eq.patrimonio} · {eq.modelo}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{it.quantidade}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{it.unidade}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(it.valorUnitario)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {it.descontoPercentual}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                        {formatCurrency(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-muted/50 border-t border-border font-semibold">
                  <td colSpan={6} className="py-3 px-4 text-right text-xs text-muted-foreground">
                    Total geral ({proposal.descontoGeralPercentual > 0 ? `desconto global ${proposal.descontoGeralPercentual}%` : 'sem desconto global'}):
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm text-primary tabular-nums">
                    {formatCurrency(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'condicoes' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Condições Comerciais</h2>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Modelo de precificação</dt>
              <dd className="font-medium text-foreground mt-0.5">{proposal.modeloPrecificacao}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Desconto geral aplicado</dt>
              <dd className="font-mono text-foreground mt-0.5">{proposal.descontoGeralPercentual}%</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Condições de pagamento</dt>
              <dd className="text-foreground mt-0.5">{proposal.condicoesPagamento}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Parcelas</dt>
              <dd className="text-foreground mt-0.5">{proposal.parcelas}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Prazos de entrega</dt>
              <dd className="text-foreground mt-0.5">{proposal.prazosEntrega}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Garantias</dt>
              <dd className="text-foreground mt-0.5">{proposal.garantias}</dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-xs text-muted-foreground">Condições específicas</dt>
              <dd className="text-foreground mt-0.5">{proposal.condicoesEspecificas || 'Nenhuma condição específica registrada.'}</dd>
            </div>
          </dl>
        </div>
      )}

      {activeTab === 'arquivos' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Arquivos da Proposta</h2>
              <p className="text-xs text-muted-foreground">
                Proposta Word, fichas técnicas e documentos complementares (armazenamento simulado localmente — versões anteriores preservadas)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2.5 p-3 bg-muted/50 border border-border rounded-lg">
            <label className="flex-1 min-w-[220px] block">
              <span className="text-xs font-medium text-foreground">Simular novo anexo</span>
              <input
                type="text"
                value={newAttachName}
                onChange={(e) => setNewAttachName(e.target.value)}
                placeholder="Ex.: Ficha_Tecnica_Atualizada.pdf"
                className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
              />
            </label>
            <label className="w-52 block">
              <span className="text-xs font-medium text-foreground">Categoria</span>
              <select
                value={newAttachCat}
                onChange={(e) => setNewAttachCat(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 text-sm bg-card border border-input rounded-lg"
              >
                <option value="Proposta Word">Proposta Word</option>
                <option value="Fichas técnicas">Fichas técnicas</option>
                <option value="Documentos complementares">Documentos complementares</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                if (!newAttachName.trim()) return;
                addProposalAttachment(proposal.id, {
                  nome: newAttachName.trim(),
                  categoria: newAttachCat,
                  versao: proposal.versao,
                  tamanho: '1,3 MB',
                });
                setNewAttachName('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Anexar (simulado)</span>
            </button>
          </div>

          {proposal.arquivos.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhum arquivo anexado.</p>
          ) : (
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2 px-3">Arquivo</th>
                  <th className="py-2 px-3">Categoria</th>
                  <th className="py-2 px-3">Versão</th>
                  <th className="py-2 px-3">Data</th>
                  <th className="py-2 px-3">Responsável</th>
                  <th className="py-2 px-3 text-right">Tamanho</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {proposal.arquivos.map((arq) => (
                  <tr key={arq.id}>
                    <td className="py-2.5 px-3 font-medium text-foreground">
                      {arq.nome}
                      <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                        (simulado)
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">{arq.categoria}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-foreground">{arq.versao}</td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground tabular-nums">{formatDateBR(arq.dataUpload)}</td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">{arq.usuario}</td>
                    <td className="py-2.5 px-3 text-right text-xs text-muted-foreground tabular-nums">{arq.tamanho}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'historico' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <h2 className="text-sm font-semibold text-foreground mb-3">Versionamento da proposta</h2>
            <div className="divide-y divide-border/60">
              {proposal.versoes.map((v, idx) => (
                <div key={idx} className="py-3 space-y-1 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-foreground">{v.versao}</span>
                    <StatusBadge status={v.situacao} />
                  </div>
                  <p className="text-xs text-foreground">{v.resumoAlteracao}</p>
                  <div className="text-xs text-muted-foreground flex items-center justify-between tabular-nums">
                    <span>{v.usuario} · {formatDateBR(v.data)}</span>
                    <span className="font-mono font-medium text-foreground">{formatCurrency(v.valorTotal)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-3xl shadow-cartao p-5">
            <h2 className="text-sm font-semibold text-foreground mb-3">Histórico de eventos</h2>
            <div className="divide-y divide-border/60">
              {proposal.historico.map((h) => (
                <div key={h.id} className="py-2.5 text-sm">
                  <div className="font-medium text-foreground">{h.acao}</div>
                  {h.detalhe && <div className="text-xs text-muted-foreground mt-0.5">{h.detalhe}</div>}
                  <div className="text-xs text-muted-foreground/70 mt-0.5 tabular-nums">
                    {h.usuario} · {formatDateTimeBR(h.data)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ProposalFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingProposal={proposal}
      />

      <ProposalDocPreviewModal
        open={docPreviewOpen}
        onClose={() => setDocPreviewOpen(false)}
        proposal={proposal}
        client={client}
        opportunity={opportunity}
      />

      {/* New version modal */}
      <Modal
        open={versionModalOpen}
        onClose={() => setVersionModalOpen(false)}
        title="Criar Nova Versão da Proposta"
        subtitle={`${proposal.numero} (atual ${proposal.versao}) — A versão anterior permanecerá preservada no histórico`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setVersionModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                createProposalNewVersion(
                  proposal.id,
                  versionNote.trim() || 'Revisão comercial de escopo e condições.'
                );
                setVersionModalOpen(false);
              }}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl"
            >
              Gerar nova versão
            </button>
          </>
        }
      >
        <label className="block">
          <span className="text-xs font-medium text-foreground">Resumo da alteração nesta versão</span>
          <textarea
            rows={3}
            value={versionNote}
            onChange={(e) => setVersionNote(e.target.value)}
            placeholder="Ex.: Ajuste de desconto comercial e prazo de instalação conforme negociação."
            className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
          />
        </label>
      </Modal>

      {/* Refuse modal */}
      <Modal
        open={refuseModalOpen}
        onClose={() => setRefuseModalOpen(false)}
        title="Registrar Recusa da Proposta"
        subtitle={proposal.numero}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRefuseModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                changeProposalStatus(
                  proposal.id,
                  'Recusada',
                  refuseNote.trim() || 'Recusa registrada pelo comercial.'
                );
                setRefuseModalOpen(false);
              }}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-urgente rounded-xl hover:bg-urgente-forte"
            >
              Confirmar recusa
            </button>
          </>
        }
      >
        <label className="block">
          <span className="text-xs font-medium text-foreground">Motivo da recusa</span>
          <textarea
            rows={3}
            value={refuseNote}
            onChange={(e) => setRefuseNote(e.target.value)}
            placeholder="Ex.: Restrição orçamentária ou escolha de concorrente."
            className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
          />
        </label>
      </Modal>
    </div>
  );
};
