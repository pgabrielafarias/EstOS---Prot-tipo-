import React from 'react';
import { Contract, GroupCompany, LinhaDoReajuste, ModeloDoReajuste } from '../../types/estos';
import { formatCurrency, formatDateBR, getContractDisplayCode } from '../../utils/formatters';
import { formatarTotais, totaisDasLinhas } from '../../utils/reajustes';

// Documento demonstrativo do reajuste (pedido de 18/12/2026). Proposta e Ofício têm exatamente o mesmo
// conteúdo; muda só a apresentação: cabeçalho de proposta comercial ou de ofício (carta).

export interface DadosDoDocumentoDoReajuste {
  modelo: ModeloDoReajuste;
  identificacao: string;
  documento?: string;
  dataElaboracao: string;
  indice: string;
  percentual: number | null;
  linhas: LinhaDoReajuste[];
  dataPrevistaAplicacao: string;
  condicoesComerciais?: string;
  justificativa?: string;
}

interface Props {
  contrato: Contract;
  representantes: GroupCompany[];
  coligadas: GroupCompany[];
  dados: DadosDoDocumentoDoReajuste;
}

/** Quem emite o documento (empresa do grupo) e a quem se dirige (cliente ou fornecedor). */
export const partesDoReajuste = (c: Contract) =>
  c.tipoParte === 'Cliente'
    ? {
        emissor: { nome: c.contratadaNome, cnpj: c.contratadaCnpj },
        destinatario: { nome: c.contratanteNome, cnpj: c.contratanteCnpj },
        papel: 'Cliente',
      }
    : {
        emissor: { nome: c.contratanteNome, cnpj: c.contratanteCnpj },
        destinatario: { nome: c.contratadaNome, cnpj: c.contratadaCnpj },
        papel: 'Fornecedor',
      };

const TabelaDeValores: React.FC<{ linhas: LinhaDoReajuste[] }> = ({ linhas }) => {
  const atuais = totaisDasLinhas(linhas, 'valorAtual');
  const propostos = totaisDasLinhas(linhas, 'valorProposto');
  return (
    <table className="w-full text-left border-collapse border border-border text-xs">
      <thead>
        <tr className="border-b border-border bg-muted/45 font-semibold text-muted-foreground [&>th]:h-9">
          <th className="p-2">Item ou serviço</th>
          <th className="p-2 text-right">Qtd</th>
          <th className="p-2 text-right">Unitário atual</th>
          <th className="p-2 text-right">Unitário proposto</th>
          <th className="p-2 text-right">Total atual</th>
          <th className="p-2 text-right">Total proposto</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {linhas.map((l, i) => (
          <tr key={l.itemId || `${l.moeda}-${i}`}>
            <td className="p-2">{l.descricao}</td>
            <td className="p-2 text-right tabular-nums">{l.quantidade ?? '—'}</td>
            <td className="p-2 text-right font-mono tabular-nums">
              {l.valorUnitarioAtual !== undefined ? formatCurrency(l.valorUnitarioAtual, l.moeda) : '—'}
            </td>
            <td className="p-2 text-right font-mono tabular-nums">
              {l.valorUnitarioProposto !== undefined ? formatCurrency(l.valorUnitarioProposto, l.moeda) : '—'}
            </td>
            <td className="p-2 text-right font-mono tabular-nums">{formatCurrency(l.valorAtual, l.moeda)}</td>
            <td className="p-2 text-right font-mono font-semibold tabular-nums">{formatCurrency(l.valorProposto, l.moeda)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-muted/50 font-semibold">
          <td colSpan={4} className="p-2.5 text-right">Totais dos itens reajustados</td>
          <td className="p-2.5 text-right font-mono tabular-nums">{formatarTotais(atuais)}</td>
          <td className="p-2.5 text-right font-mono text-primary tabular-nums">{formatarTotais(propostos)}</td>
        </tr>
      </tfoot>
    </table>
  );
};

export const DocumentoDoReajuste: React.FC<Props> = ({ contrato, representantes, coligadas, dados }) => {
  const { emissor, destinatario, papel } = partesDoReajuste(contrato);
  const codigo = getContractDisplayCode(contrato);
  const percentual =
    dados.percentual !== null ? `${dados.percentual.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%` : '—';
  const empresas = (
    <>
      <div>Empresa representante: {representantes.filter(Boolean).join(', ') || '—'}</div>
      <div>Coligadas: {coligadas.length > 0 ? coligadas.join(', ') : 'Nenhuma'}</div>
    </>
  );
  // Conteúdo comum aos dois modelos, na mesma ordem
  const corpo = (
    <>
      <div>
        <h4 className="font-semibold text-foreground mb-1">1. Objeto</h4>
        <p className="text-muted-foreground leading-relaxed">
          Reajuste dos valores do contrato <span className="font-mono text-foreground">{codigo}</span> — {contrato.titulo},
          pelo índice <strong className="text-foreground">{dados.indice || 'não informado'}</strong>, com percentual de{' '}
          <strong className="text-foreground">{percentual}</strong>, aplicável a partir de{' '}
          <strong className="text-foreground">{formatDateBR(dados.dataPrevistaAplicacao)}</strong>.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-foreground mb-2">2. Valores atuais e propostos</h4>
        <TabelaDeValores linhas={dados.linhas} />
      </div>
      <div className="space-y-1 text-xs">
        <h4 className="text-sm font-semibold text-foreground mb-1">3. Condições comerciais</h4>
        <p className="whitespace-pre-line">{dados.condicoesComerciais?.trim() || 'Não informadas.'}</p>
      </div>
      <div className="space-y-1 text-xs">
        <h4 className="text-sm font-semibold text-foreground mb-1">4. Justificativa e observações</h4>
        <p className="whitespace-pre-line">{dados.justificativa?.trim() || 'Não informadas.'}</p>
      </div>
    </>
  );

  if (dados.modelo === 'Ofício') {
    return (
      <div className="border border-input rounded-lg p-8 bg-card space-y-6 text-sm text-foreground">
        <div className="text-center border-b border-border pb-4">
          <div className="font-bold text-base text-foreground uppercase tracking-wide">{emissor.nome || '—'}</div>
          <div className="text-xs text-muted-foreground font-mono">CNPJ: {emissor.cnpj || '—'}</div>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3 text-xs">
          <div className="font-semibold text-foreground">
            OFÍCIO {dados.identificacao.toUpperCase()} · {codigo}
          </div>
          <div className="text-muted-foreground">Emitido em {formatDateBR(dados.dataElaboracao)}</div>
        </div>
        <div className="text-xs space-y-0.5">
          <div>Ao(À) {papel === 'Cliente' ? 'cliente' : 'fornecedor'}:</div>
          <div className="font-semibold text-foreground">{destinatario.nome || '—'}</div>
          <div className="font-mono">CNPJ: {destinatario.cnpj || '—'}</div>
        </div>
        <div className="text-xs">
          <span className="font-semibold">Assunto:</span> Reajuste contratual — contrato {codigo}
        </div>
        <div className="text-xs text-muted-foreground space-y-0.5">{empresas}</div>
        <p className="text-xs leading-relaxed">Prezados Senhores, comunicamos as condições de reajuste abaixo.</p>
        {corpo}
        <div className="pt-6 text-xs space-y-6">
          <p>Atenciosamente,</p>
          <div className="w-64 border-t border-foreground/50 pt-1">
            <div className="font-semibold">{emissor.nome || '—'}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-input rounded-lg p-8 bg-card space-y-6 text-sm text-foreground">
      <div className="flex items-start justify-between border-b-2 border-primary pb-4">
        <div>
          <div className="font-sans font-bold text-lg text-primary">{emissor.nome || '—'}</div>
          <div className="text-xs text-muted-foreground font-mono">CNPJ: {emissor.cnpj || '—'}</div>
        </div>
        <div className="text-right">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Proposta Comercial de Reajuste
          </div>
          <div className="font-mono font-bold text-base text-foreground">
            {codigo} · {dados.identificacao}
          </div>
          <div className="text-xs text-muted-foreground">Emissão: {formatDateBR(dados.dataElaboracao)}</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 bg-muted/50 p-4 rounded-md border border-border text-xs">
        <div>
          <div className="font-semibold text-foreground mb-1">{papel === 'Cliente' ? 'CONTRATANTE / CLIENTE' : 'FORNECEDOR'}</div>
          <div className="font-medium text-foreground">{destinatario.nome || '—'}</div>
          <div>CNPJ: {destinatario.cnpj || '—'}</div>
        </div>
        <div>
          <div className="font-semibold text-foreground mb-1">CONTRATO DE ORIGEM</div>
          <div>
            {codigo} — {contrato.titulo}
          </div>
          {empresas}
        </div>
      </div>
      {corpo}
    </div>
  );
};
