import React from 'react';
import { ObrigacaoDeEncerramento } from '../../types/estos';
import { obrigacaoResolvida, prazoDaObrigacao, rotuloDaObrigatoriedade } from '../../utils/planejamentoDeEncerramento';
import { Selo } from '../ui/Selo';
import { StatusBadge } from '../ui/StatusBadge';

/** D-132: status da obrigação e, ao lado, o que mais pede atenção, sem trocar o status. */
export const SinaisDaObrigacao: React.FC<{ obrigacao: ObrigacaoDeEncerramento; soStatus?: boolean }> = ({ obrigacao: o, soStatus }) => {
  const prazo = prazoDaObrigacao(o);
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <StatusBadge status={o.status} />
      {prazo === 'Vencida' && <Selo tom="urgente">Prazo vencido</Selo>}
      {!soStatus && prazo === 'Próxima do vencimento' && <Selo tom="atencao">Próxima do vencimento</Selo>}
      {o.pedidoDeNaoAplicavel && <Selo tom="atencao">Pedido de "Não aplicável"</Selo>}
      {!o.encaminhadaEm && !obrigacaoResolvida(o) && <Selo tom="neutro">Não encaminhada</Selo>}
      {!soStatus && <Selo tom={o.obrigatoria ? 'marca' : 'neutro'}>{rotuloDaObrigatoriedade(o)}</Selo>}
    </span>
  );
};
