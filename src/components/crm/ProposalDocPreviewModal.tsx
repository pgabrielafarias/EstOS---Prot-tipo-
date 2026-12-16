import React from 'react';
import { Printer } from 'lucide-react';
import { Client, Opportunity, Proposal } from '../../types/estos';
import {
  formatCurrency,
  moedaDoItem,
  formatDateBR,
  GROUP_COMPANIES,
  totaisPorMoeda,
} from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { ValoresPorMoeda } from '../ui/ValoresPorMoeda';

interface ProposalDocPreviewModalProps {
  open: boolean;
  onClose: () => void;
  proposal: Proposal;
  client?: Client;
  opportunity?: Opportunity;
}

export const ProposalDocPreviewModal: React.FC<ProposalDocPreviewModalProps> = ({
  open,
  onClose,
  proposal,
  client,
  opportunity,
}) => {
  const company = GROUP_COMPANIES[proposal.empresaFornecedora];
  // Um total por moeda: valores em moedas diferentes não são somados
  const totais = totaisPorMoeda(proposal.itens, proposal.descontoGeralPercentual);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Documento Demonstrativo — ${proposal.numero} (${proposal.versao})`}
      subtitle="Pré-visualização simulada do arquivo Word/PDF gerado pelo CRM · Sem armazenamento real"
      size="xl"
      footer={
        <>
          <span className="mr-auto text-xs text-atencao-forte">
            Documento demonstrativo gerado em ambiente local — não representa envio ou arquivo definitivo.
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-xl hover:bg-muted/50"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / Salvar PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-xl hover:bg-primary/90"
          >
            Fechar
          </button>
        </>
      }
    >
      <div className="border border-input rounded-lg p-8 bg-card space-y-6 text-sm text-foreground">
        {/* Document Header */}
        <div className="flex items-start justify-between border-b-2 border-primary pb-4">
          <div>
            <div className="font-sans font-bold text-lg text-primary">
              {company.razaoSocial}
            </div>
            <div className="text-xs text-muted-foreground font-mono">CNPJ: {company.cnpj}</div>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Proposta Comercial
            </div>
            <div className="font-mono font-bold text-base text-foreground">
              {proposal.numero} · {proposal.versao}
            </div>
            <div className="text-xs text-muted-foreground">
              Emissão: {formatDateBR(proposal.dataEmissao)} · Validade: {formatDateBR(proposal.validade)}
            </div>
          </div>
        </div>

        {/* Client Info */}
        <div className="grid grid-cols-2 gap-4 bg-muted/50 p-4 rounded-md border border-border text-xs">
          <div>
            <div className="font-semibold text-foreground mb-1">CONTRATANTE / CLIENTE</div>
            <div className="font-medium text-foreground">{client?.razaoSocial || '—'}</div>
            <div>CNPJ: {client?.cnpj || '—'}</div>
            <div>{client?.cidadeUf || ''}</div>
          </div>
          <div>
            <div className="font-semibold text-foreground mb-1">REFERÊNCIA COMERCIAL</div>
            <div>Responsável: {proposal.responsavelComercial}</div>
            <div>Oportunidade: {opportunity ? `${opportunity.codigo} — ${opportunity.titulo}` : '—'}</div>
            <div>Situação atual: {proposal.situacao}</div>
          </div>
        </div>

        {/* Object */}
        <div>
          <h4 className="font-semibold text-foreground mb-1">1. Objeto da Proposta</h4>
          <p className="font-medium text-foreground mb-1">{proposal.titulo}</p>
          <p className="text-muted-foreground leading-relaxed">{proposal.descricaoSolucao}</p>
        </div>

        {/* Scope table */}
        <div>
          <h4 className="font-semibold text-foreground mb-2">2. Escopo e Valores</h4>
          <table className="w-full text-left border-collapse border border-border text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/45 text-xs font-semibold text-muted-foreground [&>th]:h-10">
                <th className="p-2">Tipo</th>
                <th className="p-2">Descrição</th>
                <th className="p-2 text-right">Qtd</th>
                <th className="p-2">UN</th>
                <th className="p-2 text-right">Unitário</th>
                <th className="p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {proposal.itens.map((it) => {
                const lineTotal =
                  it.quantidade * it.valorUnitario * (1 - (it.descontoPercentual || 0) / 100);
                return (
                  <tr key={it.id}>
                    <td className="p-2">{it.categoria}</td>
                    <td className="p-2">{it.descricao}</td>
                    <td className="p-2 text-right tabular-nums">{it.quantidade}</td>
                    <td className="p-2">{it.unidade}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{formatCurrency(it.valorUnitario, moedaDoItem(it))}</td>
                    <td className="p-2 text-right font-mono font-semibold tabular-nums">{formatCurrency(lineTotal, moedaDoItem(it))}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-muted/50 font-semibold">
                <td colSpan={5} className="p-2.5 text-right align-top">
                  {totais.length > 1 ? 'Valor Total da Proposta por moeda:' : 'Valor Total da Proposta:'}
                </td>
                <td className="p-2.5 text-right font-mono text-sm text-primary tabular-nums">
                  <ValoresPorMoeda totais={totais} className="items-end" />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Commercial terms */}
        <div className="space-y-1.5 text-xs">
          <h4 className="text-sm font-semibold text-foreground mb-1">3. Condições Comerciais</h4>
          <p><span className="font-semibold">Precificação:</span> {proposal.modeloPrecificacao}</p>
          <p><span className="font-semibold">Pagamento:</span> {proposal.condicoesPagamento} ({proposal.parcelas})</p>
          <p><span className="font-semibold">Prazos de entrega:</span> {proposal.prazosEntrega}</p>
          <p><span className="font-semibold">Garantias:</span> {proposal.garantias}</p>
          {proposal.condicoesEspecificas && (
            <p><span className="font-semibold">Condições específicas:</span> {proposal.condicoesEspecificas}</p>
          )}
        </div>
      </div>
    </Modal>
  );
};
