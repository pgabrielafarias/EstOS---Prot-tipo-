import React from 'react';
import { formatCurrency } from '../../utils/formatters';
import { formatarMargem, ResumoFinanceiro } from '../../utils/custosDaProposta';

/**
 * Quadros do resumo financeiro interno da proposta (venda, custo, resultado, margem).
 * Cada moeda tem sua própria linha em cada quadro; moedas diferentes não são somadas.
 */
export function ResumoFinanceiroQuadros({
  resumo,
  quadroClassName,
}: {
  resumo: ResumoFinanceiro[];
  quadroClassName: string;
}) {
  const variasMoedas = resumo.length > 1;
  const linha = 'mt-0.5 text-sm font-mono font-semibold tabular-nums';
  // Com mais de uma moeda, a margem leva o código da moeda para identificar a linha
  const rotuloMargem = (r: ResumoFinanceiro) => (variasMoedas ? `${r.moeda} ${formatarMargem(r.margem)}` : formatarMargem(r.margem));

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
      <div className={quadroClassName}>
        <div className="text-xs text-muted-foreground">Valor total de venda</div>
        {resumo.map((r) => (
          <div key={r.moeda} className={`${linha} text-foreground`}>
            {formatCurrency(r.venda, r.moeda)}
          </div>
        ))}
      </div>
      <div className={quadroClassName}>
        <div className="text-xs text-muted-foreground">Custo total</div>
        {resumo.map((r) => (
          <div key={r.moeda} className={`${linha} text-foreground`}>
            {formatCurrency(r.custo, r.moeda)}
          </div>
        ))}
      </div>
      <div className={quadroClassName}>
        <div className="text-xs text-muted-foreground">Resultado bruto</div>
        {resumo.map((r) => (
          <div key={r.moeda} className={`${linha} ${r.resultado < 0 ? 'text-urgente-forte' : 'text-bom-forte'}`}>
            {formatCurrency(r.resultado, r.moeda)}
          </div>
        ))}
      </div>
      <div className={quadroClassName}>
        <div className="text-xs text-muted-foreground">Margem bruta</div>
        {resumo.map((r) => (
          <div
            key={r.moeda}
            className={`${linha} ${r.margem !== null && r.margem < 0 ? 'text-urgente-forte' : 'text-foreground'}`}
          >
            {rotuloMargem(r)}
          </div>
        ))}
      </div>
    </div>
  );
}
