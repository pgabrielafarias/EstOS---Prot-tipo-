import React from 'react';
import { useEstOS } from '../../context/EstOSContext';
import { Contract } from '../../types/estos';
import { situacoesOperacionais } from '../../utils/situacaoOperacional';
import { StatusBadge } from '../ui/StatusBadge';

// D-116: situação do contrato pela regra única, um selo por processo ativo (reajuste e aditivo aparecem lado a lado).
export const SituacaoDoContrato: React.FC<{
  contrato: Pick<Contract, 'id' | 'tipoParte' | 'situacao' | 'aditivos'>;
}> = ({ contrato }) => {
  const { adjustments } = useEstOS();
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {situacoesOperacionais(contrato, adjustments).map((s) => (
        <StatusBadge key={s} status={s} />
      ))}
    </span>
  );
};
