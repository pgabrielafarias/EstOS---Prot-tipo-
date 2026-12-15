import React from 'react';
import { ContractObligation } from '../../types/estos';
import { obrigacaoVencida, situacaoDeExecucao } from '../../utils/prazosDeControle';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';

// Situação de execução da obrigação e, quando o prazo já passou sem conclusão, o indicador
// "Vencida" em vermelho ao lado. Os dois aparecem juntos: "Vencida" não substitui a situação.
export const SituacaoDaObrigacao: React.FC<{ obrigacao: ContractObligation }> = ({ obrigacao }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <StatusBadge status={situacaoDeExecucao(obrigacao)} />
    {obrigacaoVencida(obrigacao) && <Selo tom="urgente">Vencida</Selo>}
  </div>
);
