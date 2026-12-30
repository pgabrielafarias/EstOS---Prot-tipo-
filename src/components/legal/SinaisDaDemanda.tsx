import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useEstOS } from '../../context/EstOSContext';
import { DemandaJuridica, PrioridadeDaDemanda } from '../../types/estos';
import { formatDateBR } from '../../utils/formatters';
import { prazoDaDemanda, TOM_DA_PRIORIDADE } from '../../utils/demandasJuridicas';
import { Botao } from '../ui/Botao';
import { Selo } from '../ui/Selo';

// D-120: prioridade e prazo da demanda, iguais na lista, no registro da demanda e na aba do contrato.

/** Ação da linha que só abre o registro original, na lista de demandas e na aba do contrato. */
export const BotaoAbrirDemanda: React.FC<{ demanda: Pick<DemandaJuridica, 'id' | 'codigo'> }> = ({ demanda }) => {
  const { openDemanda } = useEstOS();
  return (
    <Botao
      variante="contorno"
      tamanho="pequeno"
      className="w-full px-2.5"
      aria-label={`Abrir demanda ${demanda.codigo}`}
      onClick={() => openDemanda(demanda.id)}
    >
      <ArrowRight />
      Abrir demanda
    </Botao>
  );
};

export const SeloDePrioridade: React.FC<{ prioridade: PrioridadeDaDemanda | '' }> = ({ prioridade }) =>
  prioridade ? <Selo tom={TOM_DA_PRIORIDADE[prioridade]}>{prioridade}</Selo> : null;

/** A data e, só quando pede atenção, o selo de vencida ou próxima do vencimento. */
export const PrazoDaDemanda: React.FC<{ demanda: Pick<DemandaJuridica, 'situacao' | 'prazo'>; className?: string }> = ({
  demanda,
  className = '',
}) => {
  const prazo = prazoDaDemanda(demanda);
  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      {/* D-124: só a demanda encaminhada por Suprimentos pode não ter prazo */}
      <span className="tabular-nums">{demanda.prazo ? formatDateBR(demanda.prazo) : 'Sem prazo'}</span>
      {(prazo === 'Vencida' || prazo === 'Próxima do vencimento') && (
        <Selo tom={prazo === 'Vencida' ? 'urgente' : 'atencao'}>{prazo}</Selo>
      )}
    </span>
  );
};
