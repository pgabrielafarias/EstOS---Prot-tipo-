import React from 'react';
import { TotalPorMoeda } from '../../types/estos';
import { formatCurrency } from '../../utils/formatters';

/**
 * Lista valores de moedas diferentes, um por linha, sem somá-los.
 * Com uma só moeda, mostra apenas um valor, como antes.
 */
export function ValoresPorMoeda({
  totais,
  className = '',
  linhaClassName = '',
}: {
  totais: TotalPorMoeda[];
  className?: string;
  linhaClassName?: string;
}) {
  return (
    <span className={`inline-flex flex-col ${className}`}>
      {totais.map((t) => (
        <span key={t.moeda} className={linhaClassName}>
          {formatCurrency(t.total, t.moeda)}
        </span>
      ))}
    </span>
  );
}
