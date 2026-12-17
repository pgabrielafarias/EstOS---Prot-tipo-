import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CopyPlus,
  FileCheck2,
  FilePlus2,
  FileText,
  Ban,
  Eye,
  Pencil,
  Send,
  XCircle,
} from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import {
  formatCurrency,
  moedaDoItem,
  formatDateBR,
  formatDateTimeBR,
  getContractDisplayCode,
  totaisDaVersao,
  totaisPorMoeda,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Botao } from '../ui/Botao';
import { ValoresPorMoeda } from '../ui/ValoresPorMoeda';
import { ResumoFinanceiroQuadros } from './ResumoFinanceiroQuadros';
import { Aba, Cabecalho } from '../layout/Cabecalho';
import { ProposalDocPreviewModal } from './ProposalDocPreviewModal';
import { ProposalFormModal } from './ProposalFormModal';
import { LinkDoContrato } from '../legal/LinkDoContrato';
import { ProposalVersionSnapshot } from '../../types/estos';
import { custoDoItem, resumoFinanceiro, totalDoComponente, vendaDoItem } from '../../utils/custosDaProposta';
import { operacoesComerciaisBloqueadas } from '../../utils/versoesDaProposta';
import { prazosInformados } from '../../utils/prazosDoItem';
import { registroDeEnvio } from '../../utils/validadeDaProposta';
import { contratoTemProposta } from '../../utils/propostasVinculadas';
import { SeloDosSignatarios, TabelaDeSignatarios } from '../ui/TabelaDeSignatarios';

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
    changeProposalStatus,
    cancelProposal,
    addProposalAttachment,
    forwardProposalToContracts,
  } = useEstOS();

  const proposal = proposals.find((p) => p.id === proposalId);
  const [activeTab, setActiveTab] = useState<ProposalTab>('resumo');
  const [editOpen, setEditOpen] = useState(false);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [novaVersaoAberta, setNovaVersaoAberta] = useState(false);
  const [versaoConsultada, setVersaoConsultada] = useState<ProposalVersionSnapshot | null>(null);
  const [cancelamentoAberto, setCancelamentoAberto] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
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
  const linkedContracts = contracts.filter((c) => contratoTemProposta(c, proposal.id));
  // Um total por moeda: valores em moedas diferentes não são somados
  const totais = totaisPorMoeda(proposal.itens, proposal.descontoGeralPercentual);
  const financeiro = resumoFinanceiro(proposal.itens, proposal.descontoGeralPercentual);
  const isApproved = proposal.situacao === 'Aprovada';
  const hasLinkedContractOrRequest = linkedContracts.length > 0;
  const primaryLinked = linkedContracts[0];
  // Contrato congelado aguardando a proposta renegociada: o reencaminhamento atualiza o mesmo registro
  const linkedFrozen = linkedContracts.find((c) => c.situacao === 'Congelado');
  const forwardBlocked = hasLinkedContractOrRequest && !linkedFrozen;
  // RN01: em "Necessário reavaliação" só cabem nova versão e cancelamento; cancelada, nenhuma operação
  const emReavaliacao = proposal.situacao === 'Necessário reavaliação';
  const cancelada = proposal.situacao === 'Cancelada';
  const bloqueada = operacoesComerciaisBloqueadas(proposal);
  const envio = registroDeEnvio(proposal);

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
            {!bloqueada && (
              <Botao variante="contorno" onClick={() => setEditOpen(true)}>
                <Pencil />
                <span>Editar</span>
              </Botao>
            )}
            {!bloqueada && (
              <Botao variante="contorno" onClick={() => setDocPreviewOpen(true)}>
                <FileText />
                <span>Gerar documento</span>
              </Botao>
            )}
            {!bloqueada && proposal.situacao !== 'Aprovada' && proposal.situacao !== 'Recusada' && (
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
            {!cancelada && (
              <Botao variante="contorno" onClick={() => setNovaVersaoAberta(true)}>
                <CopyPlus />
                <span>Criar nova versão</span>
              </Botao>
            )}
            {emReavaliacao && (
              <Botao
                variante="excluir"
                onClick={() => {
                  setMotivoCancelamento('');
                  setCancelamentoAberto(true);
                }}
              >
                <Ban />
                <span>Cancelar proposta</span>
              </Botao>
            )}
            {!bloqueada && proposal.situacao !== 'Aprovada' && (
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
            {!bloqueada && proposal.situacao !== 'Recusada' && proposal.situacao !== 'Aprovada' && (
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
            {!bloqueada && (
            <Botao
              variante="laranja" tamanho="grande"
              disabled={!isApproved || forwardBlocked}
              onClick={() => forwardProposalToContracts(proposal.id)}
              title={
                linkedFrozen
                  ? isApproved
                    ? `Reencaminhar esta versão para atualizar o contrato congelado ${getContractDisplayCode(linkedFrozen)}`
                    : 'Aprove a versão renegociada para reencaminhá-la ao Jurídico'
                  : hasLinkedContractOrRequest
                  ? 'Esta proposta já foi encaminhada e possui solicitação ou contrato vinculado'
                  : isApproved
                  ? 'Encaminhar proposta aprovada diretamente para Gestão de Contratos'
                  : 'Somente propostas aprovadas podem ser encaminhadas para Contratos'
              }
            >
              <FileCheck2 />
              <span>
                {linkedFrozen
                  ? 'Reencaminhar ao Jurídico'
                  : hasLinkedContractOrRequest
                  ? 'Encaminhada para Contratos'
                  : 'Encaminhar para Contratos'}
              </span>
            </Botao>
            )}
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
            <ValoresPorMoeda totais={totais} />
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
                  <LinkDoContrato
                    contratoId={ct.id}
                    comIcone
                    className="inline-flex items-center gap-1 text-sm font-mono font-medium text-primary hover:underline"
                  >
                    <span>{getContractDisplayCode(ct)}</span>
                  </LinkDoContrato>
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
      {linkedFrozen && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-atencao-suave border border-atencao/30 rounded-lg text-xs text-atencao-forte">
          <div>
            <span className="font-semibold">
              Contrato {getContractDisplayCode(linkedFrozen)} congelado para renegociação
            </span>
            <span className="ml-1.5">
              · {linkedFrozen.congelamentos?.[0]?.motivo ? `${linkedFrozen.congelamentos[0].motivo}: ` : ''}
              {linkedFrozen.congelamentos?.[0]?.justificativa || 'Renegociação solicitada pelo Jurídico'} —{' '}
              {emReavaliacao
                ? 'esta versão não pode ser alterada: crie uma nova versão ou cancele a proposta.'
                : 'aprove a nova versão e reencaminhe: o mesmo contrato será atualizado.'}
            </span>
          </div>
          <LinkDoContrato
            contratoId={linkedFrozen.id}
            comIcone
            ocultarSemAcesso
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-atencao-forte bg-card border border-atencao/40 rounded-lg hover:bg-atencao/15 shrink-0"
          >
            <span>Abrir contrato</span>
          </LinkDoContrato>
        </div>
      )}

      {primaryLinked && !linkedFrozen && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-bom-suave border border-bom/25 rounded-lg text-xs text-bom-forte">
          <div className="flex items-start sm:items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-bom-forte shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold">
                Solicitação vinculada no Jurídico ({getContractDisplayCode(primaryLinked)})
              </span>
              <span className="text-bom-forte ml-1.5">
                · Situação atual: <strong>{primaryLinked.situacao}</strong>
                {primaryLinked.dataEncaminhamento
                  ? ` · Encaminhada em ${formatDateTimeBR(primaryLinked.dataEncaminhamento)} por ${primaryLinked.responsavelEncaminhamento}`
                  : ''}
              </span>
            </div>
          </div>
          {/* Só o Jurídico vê o atalho; o Comercial acompanha a situação pelo aviso e pela lista de propostas */}
          <LinkDoContrato
            contratoId={primaryLinked.id}
            comIcone
            ocultarSemAcesso
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-bom-forte bg-card border border-bom/40 rounded-lg hover:bg-bom/15 shrink-0"
          >
            <span>Abrir no Jurídico</span>
          </LinkDoContrato>
        </div>
      )}

      {cancelada && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 bg-muted border border-border rounded-lg text-xs text-muted-foreground">
          <Ban className="w-4 h-4 shrink-0" />
          <span>
            Proposta <strong>cancelada</strong>
            {proposal.motivoCancelamento ? ` · Motivo: ${proposal.motivoCancelamento.trim().replace(/[.\s]+$/, '')}` : ''}. Nenhuma operação
            comercial está disponível; as versões e o histórico ficam preservados.
          </span>
        </div>
      )}

      {/* D-90: alerta da proposta expirada (validade encerrada sem aprovação) */}
      {proposal.situacao === 'Expirada' && (
        <div className="flex items-start gap-2.5 px-4 py-3 bg-urgente-suave border border-urgente/25 rounded-lg text-xs text-urgente-forte">
          <AlertTriangle className="w-4 h-4 text-urgente shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-sm">Proposta expirada</div>
            <p>
              Esta proposta ultrapassou o período de validade sem aprovação do cliente. É necessário verificar com o
              Comercial se haverá negociação, atualização ou encerramento da oportunidade.
            </p>
            <p>
              Validade encerrada em <strong>{formatDateBR(proposal.expiracao?.validadeEncerrada || proposal.validade)}</strong>
              {envio ? ` · Envio registrado em ${formatDateTimeBR(envio.data)}` : ''}
              {proposal.expiracao ? ` · Expirada em ${formatDateTimeBR(proposal.expiracao.em)} (verificação automática)` : ''}
              {proposal.expiracao ? ` · Situação anterior: ${proposal.expiracao.situacaoAnterior}` : ''}.
            </p>
          </div>
        </div>
      )}

      {/* Guardrail notice if not approved */}
      {!isApproved && !bloqueada && (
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
                        <div key={c.id}>
                          <LinkDoContrato
                            contratoId={c.id}
                            comIcone
                            className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-primary hover:underline"
                          >
                            <span>{getContractDisplayCode(c)} — {c.situacao}</span>
                          </LinkDoContrato>
                        </div>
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

      {activeTab === 'dados' && (
        <div className="bg-card border border-border rounded-3xl shadow-cartao p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Signatários do cliente</h2>
            {/* Conferência do Jurídico no contrato vinculado, para acompanhamento do Comercial */}
            {primaryLinked?.conferenciaSignatarios && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Conferência do Jurídico:</span>
                <SeloDosSignatarios situacao={primaryLinked.conferenciaSignatarios.situacao} />
              </div>
            )}
          </div>
          {proposal.signatarios && proposal.signatarios.length > 0 ? (
            <TabelaDeSignatarios signatarios={proposal.signatarios} />
          ) : (
            <p className="text-xs text-muted-foreground">Nenhum signatário indicado nesta proposta.</p>
          )}
        </div>
      )}

      {activeTab === 'itens' && (
        <div className="space-y-4">
        <div className="bg-card border border-border rounded-3xl shadow-cartao overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Produtos, Serviços e Equipamentos</h2>
            {!bloqueada && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="text-xs font-medium text-primary hover:underline"
              >
                Alterar itens
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="tabela w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                  <th className="py-2.5 px-4">Categoria</th>
                  <th className="py-2.5 px-4">Descrição / Equipamento EstOS</th>
                  <th className="py-2.5 px-4">Coligada</th>
                  <th className="py-2.5 px-4 text-right">Qtd</th>
                  <th className="py-2.5 px-4">UN</th>
                  <th className="py-2.5 px-4">Moeda</th>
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
                        {prazosInformados(it.prazos).length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            Prazos: {prazosInformados(it.prazos).map((p) => `${p.rotulo} ${p.valor}`).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-foreground">
                        {it.coligada ?? proposal.empresaFornecedora}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{it.quantidade}</td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{it.unidade}</td>
                      <td className="py-2.5 px-4 text-xs text-foreground">{moedaDoItem(it)}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(it.valorUnitario, moedaDoItem(it))}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {it.descontoPercentual}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                        {formatCurrency(lineTotal, moedaDoItem(it))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-muted/50 border-t border-border font-semibold">
                  <td colSpan={8} className="py-3 px-4 text-right text-xs text-muted-foreground align-top">
                    {totais.length > 1 ? 'Totais por moeda' : 'Total geral'} ({proposal.descontoGeralPercentual > 0 ? `desconto global ${proposal.descontoGeralPercentual}%` : 'sem desconto global'}):
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm text-primary tabular-nums">
                    <ValoresPorMoeda totais={totais} className="items-end" />
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Composição de custos e resultado: informação interna, fora do documento do cliente */}
        <div className="bg-card border border-dashed border-border rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">Composição de custos e resultado</h2>
            <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutro-forte bg-neutro-suave rounded">
              Interno
            </span>
            <span className="text-xs text-muted-foreground">Não aparece no documento enviado ao cliente.</span>
          </div>
          <ResumoFinanceiroQuadros resumo={financeiro} quadroClassName="p-3 bg-muted/30 border border-border rounded-lg" />
          <ul className="divide-y divide-border border border-border rounded-lg text-xs">
            {proposal.itens.map((it) => {
              const custoItem = custoDoItem(it);
              const moeda = moedaDoItem(it); // custos e resultado na moeda do item
              const custos = it.custos || [];
              return (
                <li key={it.id} className="px-3 py-2.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {it.descricao}{' '}
                      <span className="font-normal text-muted-foreground">
                        · {it.coligada ?? proposal.empresaFornecedora}
                      </span>
                    </span>
                    <span className="flex gap-3 font-mono tabular-nums text-muted-foreground">
                      <span>
                        Custo <span className="font-semibold text-foreground">{formatCurrency(custoItem, moeda)}</span>
                      </span>
                      <span>
                        Resultado{' '}
                        <span
                          className={`font-semibold ${vendaDoItem(it) - custoItem < 0 ? 'text-urgente-forte' : 'text-bom-forte'}`}
                        >
                          {formatCurrency(vendaDoItem(it) - custoItem, moeda)}
                        </span>
                      </span>
                    </span>
                  </div>
                  {custos.length === 0 ? (
                    <div className="text-muted-foreground">Sem componentes de custo cadastrados.</div>
                  ) : (
                    <ul className="space-y-0.5 text-muted-foreground">
                      {custos.map((c) => (
                        <li key={c.id} className="flex flex-wrap justify-between gap-2">
                          <span>
                            {c.categoria || 'Sem categoria'}
                            {c.descricao ? ` — ${c.descricao}` : ''} ·{' '}
                            {c.quantidade.toLocaleString('pt-BR')} {c.unidade} × {formatCurrency(c.valorUnitario, moeda)}
                          </span>
                          <span className="font-mono tabular-nums">{formatCurrency(totalDoComponente(c), moeda)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          {proposal.descontoGeralPercentual > 0 && (
            <p className="text-xs text-muted-foreground">
              O resultado de cada item é calculado antes do desconto geral de{' '}
              {proposal.descontoGeralPercentual.toLocaleString('pt-BR')}%; os totais acima já o consideram.
            </p>
          )}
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
            <div>
              <dt className="text-xs text-muted-foreground">Data do primeiro faturamento</dt>
              <dd className="text-foreground mt-0.5">
                {proposal.dataPrimeiroFaturamento ? formatDateBR(proposal.dataPrimeiroFaturamento) : 'Não informado'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Vencimento do pagamento</dt>
              <dd className="text-foreground mt-0.5">{proposal.vencimentoPagamento || 'Não informado'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Periodicidade de faturamento</dt>
              <dd className="text-foreground mt-0.5">{proposal.periodicidadeFaturamento || 'Não informado'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Prazo de vigência</dt>
              <dd className="text-foreground mt-0.5">
                {proposal.prazoVigenciaMeses != null ? `${proposal.prazoVigenciaMeses} meses` : 'Não informado'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Período mínimo de vigência</dt>
              <dd className="text-foreground mt-0.5">
                {proposal.periodoMinimoVigenciaMeses != null
                  ? `${proposal.periodoMinimoVigenciaMeses} meses`
                  : 'Não informado'}
              </dd>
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

          {!bloqueada && (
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
          )}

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
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-foreground">
                      {v.versao}
                      {v.versao === proposal.versao && (
                        <span className="ml-2 font-sans text-xs font-medium text-muted-foreground">versão ativa</span>
                      )}
                    </span>
                    <StatusBadge status={v.situacao} />
                  </div>
                  <p className="text-xs text-foreground">{v.resumoAlteracao}</p>
                  {v.versao !== proposal.versao && v.dados && (
                    <button
                      type="button"
                      onClick={() => setVersaoConsultada(v)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver dados da versão</span>
                    </button>
                  )}
                  <div className="text-xs text-muted-foreground flex items-center justify-between tabular-nums">
                    <span>{v.usuario} · {formatDateBR(v.data)}</span>
                    <ValoresPorMoeda totais={totaisDaVersao(v)} className="items-end font-mono font-medium text-foreground" />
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

      {/* Nova versão: mesmo formulário da proposta, carregado com a última versão */}
      <ProposalFormModal
        open={novaVersaoAberta}
        onClose={() => setNovaVersaoAberta(false)}
        editingProposal={proposal}
        modo="novaVersao"
      />

      {/* Consulta dos dados guardados de uma versão anterior */}
      <ProposalFormModal
        open={Boolean(versaoConsultada)}
        onClose={() => setVersaoConsultada(null)}
        editingProposal={proposal}
        modo="consulta"
        versaoConsultada={versaoConsultada}
      />

      {/* Cancelamento da proposta */}
      <Modal
        open={cancelamentoAberto}
        onClose={() => setCancelamentoAberto(false)}
        title="Cancelar proposta"
        subtitle={`${proposal.numero} · ${proposal.versao}`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelamentoAberto(false)}
              className="px-4 py-2 text-sm font-medium text-foreground bg-card border border-input rounded-xl"
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={!motivoCancelamento.trim()}
              onClick={() => {
                cancelProposal(proposal.id, motivoCancelamento);
                setCancelamentoAberto(false);
              }}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-urgente rounded-xl hover:bg-urgente-forte disabled:opacity-50"
            >
              Confirmar cancelamento
            </button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <label className="block">
            <span className="text-xs font-medium text-foreground">Motivo do cancelamento *</span>
            <textarea
              rows={3}
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-input rounded-xl"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            A proposta passa para <strong>Cancelada</strong> e não aceita novas operações comerciais. As versões e o
            histórico ficam preservados.
            {linkedFrozen && (
              <>
                {' '}O contrato <strong>{getContractDisplayCode(linkedFrozen)}</strong>, congelado à espera desta
                proposta, será <strong>cancelado</strong>.
              </>
            )}
          </p>
        </div>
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
